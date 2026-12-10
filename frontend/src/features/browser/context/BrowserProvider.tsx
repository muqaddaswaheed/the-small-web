"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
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
import { createNavigationStore } from "../model/navigation.store";
import {
  canGoBack,
  canGoForward,
  currentEntry,
} from "../model/navigation.selectors";
import type { Via } from "../model/navigation.types";
import { describeLoadError, loadPage } from "../model/page-loader";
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
 * pages, cancelling stale loads, recording visits in order, capturing scroll).
 */
export function BrowserProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [store] = useState(() => createNavigationStore());
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const readScrollRef = useRef<(() => number) | null>(null);
  const loadingRef = useRef<AbortController | null>(null);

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

    const readScroll = () => readScrollRef.current?.() ?? 0;

    const stopLoading = () => {
      loadingRef.current?.abort();
      loadingRef.current = null;
    };

    /** Records the page now on screen as a visit. */
    const recordCurrent = (personId: string, via: Via, referrer: string | null) => {
      const entry = currentEntry(store.getState());
      if (entry) void record(personId, { address: entry.page.address, via, referrer });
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
      navigate,
      async followLink(href) {
        // A forged or odd href can at worst do what clicking a real link does.
        const address = parseAddress(href);
        if (address === null) return;
        const from = currentEntry(store.getState())?.page.address ?? null;
        await navigate({ kind: "site", address }, "link", from);
      },
      back: () => go(-1),
      forward: () => go(1),
      cancel() {
        stopLoading();
        store.dispatch({ type: "NAVIGATE_CANCEL" });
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
  }, [queryClient, store]);

  return (
    <BrowserActionsContext value={actions}>
      <BrowserStateContext value={state}>{children}</BrowserStateContext>
    </BrowserActionsContext>
  );
}
