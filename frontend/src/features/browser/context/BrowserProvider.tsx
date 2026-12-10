"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { historyQueryKey } from "@/features/history/history-keys";
import { createVisitRecorder } from "@/features/history/visit-recorder";
import { parseAddress } from "@/lib/address";
import { isAbortError } from "@/services/api-client";
import { recordVisit } from "@/services/visits.service";
import { useSessionPersistence } from "../hooks/useSessionPersistence";
import { initialBrowserState } from "../model/navigation.reducer";
import { createNavigationStore } from "../model/navigation.store";
import {
  canGoBack,
  canGoForward,
  currentEntry,
  pageAddress,
} from "../model/navigation.selectors";
import type { Via } from "../model/navigation.types";
import { describeLoadError, loadPage } from "../model/page-loader";
import { loadBrowserState } from "../model/persisted-state";
import {
  BrowserActionsContext,
  BrowserStateContext,
  type BrowserActions,
} from "./browser-context";

function createId(): string {
  return crypto.randomUUID();
}

/**
 * Runs the browser: the pure navigation model plus its side effects (loading
 * pages, cancelling stale loads, recording visits in order, capturing scroll,
 * and keeping every stack across a reload of the tab).
 */
export function BrowserProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // The browser only ever renders in the page, so the saved stacks can be read at once.
  const [store] = useState(() =>
    createNavigationStore(loadBrowserState(window.sessionStorage) ?? initialBrowserState),
  );
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const readScrollRef = useRef<(() => number) | null>(null);
  const loadingRef = useRef<AbortController | null>(null);
  const [snapshotAttempt, setSnapshotAttempt] = useState(0);

  const readScroll = useCallback(() => readScrollRef.current?.() ?? 0, []);
  useSessionPersistence(store, readScroll);

  // A page whose snapshot was not kept across the reload is fetched again when shown.
  const shown = currentEntry(state);
  const unloadedId = shown?.page.kind === "unloaded" ? shown.id : null;
  const unloadedAddress = shown?.page.kind === "unloaded" ? shown.page.address : null;
  useEffect(() => {
    if (unloadedId === null || unloadedAddress === null) return;
    const controller = new AbortController();
    loadPage({ kind: "site", address: unloadedAddress }, controller.signal).then(
      (page) => store.dispatch({ type: "SNAPSHOT_LOADED", entryId: unloadedId, page }),
      (error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        store.dispatch({ type: "SHOW_ERROR", message: describeLoadError(error) });
      },
    );
    return () => controller.abort();
  }, [store, unloadedId, unloadedAddress, snapshotAttempt]);

  const actions = useMemo<BrowserActions>(() => {
    const record = createVisitRecorder({
      send: recordVisit,
      onRecorded: (personId) =>
        void queryClient.invalidateQueries({ queryKey: historyQueryKey(personId) }),
      onFailed: () =>
        store.dispatch({
          type: "SHOW_NOTICE",
          message: "That visit couldn't be saved to history.",
        }),
    });

    const stopLoading = () => {
      loadingRef.current?.abort();
      loadingRef.current = null;
    };

    /** Records the page now on screen as a visit. Search results are not an address, so they are not visits. */
    const recordCurrent = (personId: string, via: Via, referrer: string | null) => {
      const entry = currentEntry(store.getState());
      const address = entry ? pageAddress(entry.page) : null;
      if (address !== null) void record(personId, { address, via, referrer });
    };

    const navigate: BrowserActions["navigate"] = async (target, via, referrer = null) => {
      const personId = store.getState().activePersonId;
      if (personId === null) return;

      stopLoading();
      const controller = new AbortController();
      loadingRef.current = controller;
      const requestId = createId();
      store.dispatch({ type: "NAVIGATE_START", requestId, target, via });

      try {
        const page = await loadPage(target, controller.signal);
        if (controller.signal.aborted) return;
        const entryId = createId();
        const after = store.dispatch({
          type: "NAVIGATE_COMMIT",
          requestId,
          entryId,
          page,
          departingScrollY: readScroll(),
        });
        if (currentEntry(after)?.id === entryId) recordCurrent(personId, via, referrer);
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) return;
        store.dispatch({
          type: "NAVIGATE_FAIL",
          requestId,
          message: describeLoadError(error),
        });
      } finally {
        if (loadingRef.current === controller) loadingRef.current = null;
      }
    };

    const go = (delta: -1 | 1) => {
      const before = store.getState();
      const personId = before.activePersonId;
      const possible = delta < 0 ? canGoBack(before) : canGoForward(before);
      if (personId === null || !possible) return;
      stopLoading();
      store.dispatch({ type: "GO", delta, departingScrollY: readScroll() });
      recordCurrent(personId, delta < 0 ? "back" : "forward", null);
    };

    return {
      selectPerson(personId) {
        stopLoading();
        store.dispatch({ type: "SWITCH_PERSON", personId, departingScrollY: readScroll() });
      },
      forgetPerson(personId) {
        if (store.getState().activePersonId === personId) stopLoading();
        store.dispatch({ type: "FORGET_PERSON", personId });
      },
      navigate,
      async followLink(href) {
        // A forged or odd href can at worst do what clicking a real link does.
        const address = parseAddress(href);
        if (address === null) return;
        const entry = currentEntry(store.getState());
        const from = entry ? pageAddress(entry.page) : null;
        await navigate({ kind: "site", address }, "link", from);
      },
      back: () => go(-1),
      forward: () => go(1),
      cancel() {
        stopLoading();
        store.dispatch({ type: "NAVIGATE_CANCEL" });
      },
      retrySnapshot() {
        store.dispatch({ type: "DISMISS_MESSAGES" });
        setSnapshotAttempt((attempt) => attempt + 1);
      },
      dismissMessages() {
        store.dispatch({ type: "DISMISS_MESSAGES" });
      },
      registerScroll(readScrollY) {
        readScrollRef.current = readScrollY;
        return () => {
          if (readScrollRef.current === readScrollY) readScrollRef.current = null;
        };
      },
    };
  }, [queryClient, store, readScroll]);

  return (
    <BrowserActionsContext value={actions}>
      <BrowserStateContext value={state}>{children}</BrowserStateContext>
    </BrowserActionsContext>
  );
}
