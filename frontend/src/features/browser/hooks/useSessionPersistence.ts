import { useEffect } from "react";
import { withCurrentScroll } from "../model/navigation.reducer";
import type { NavigationStore } from "../model/navigation.store";
import { saveBrowserState } from "../model/persisted-state";

const SAVE_DELAY_MS = 250;

/**
 * Keeps the stacks in sessionStorage: shortly after each change, and at once
 * when the tab is hidden or reloaded (with the current page's live scroll).
 */
export function useSessionPersistence(store: NavigationStore, readScrollY: () => number): void {
  useEffect(() => {
    let timer: number | undefined;
    const save = () => {
      window.clearTimeout(timer);
      timer = undefined;
      saveBrowserState(window.sessionStorage, withCurrentScroll(store.getState(), readScrollY()));
    };
    const unsubscribe = store.subscribe(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(save, SAVE_DELAY_MS);
    });
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") save();
    };
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      unsubscribe();
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (timer !== undefined) save();
    };
  }, [store, readScrollY]);
}
