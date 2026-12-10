import { initialBrowserState, navigationReducer } from "./navigation.reducer";
import type { BrowserState, NavigationAction } from "./navigation.types";

export interface NavigationStore {
  getState(): BrowserState;
  dispatch(action: NavigationAction): BrowserState;
  subscribe(listener: () => void): () => void;
}

/**
 * Holds the browser state outside React (read with useSyncExternalStore), so
 * an action handler can read the state its own dispatch produced, at once.
 */
export function createNavigationStore(
  initial: BrowserState = initialBrowserState,
): NavigationStore {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    dispatch(action) {
      const next = navigationReducer(state, action);
      if (next !== state) {
        state = next;
        listeners.forEach((listener) => listener());
      }
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
