import { EMPTY_SESSION, sessionOf } from "./navigation.reducer";
import type { BrowserState, Entry, Page, Session } from "./navigation.types";

/** The address a page lives at, or `null` for search results. */
export function pageAddress(page: Page): string | null {
  return page.kind === "search" ? null : page.address;
}

/** A short name for a page, for tooltips: `saltmarsh.zz`, or `search for "tide"`. */
export function pageLabel(page: Page): string {
  return page.kind === "search" ? `search for "${page.query}"` : page.address;
}

export function activeSession(state: BrowserState): Session {
  return state.activePersonId === null
    ? EMPTY_SESSION
    : sessionOf(state, state.activePersonId);
}

/** The page on screen, or `null` for the start page. */
export function currentEntry(state: BrowserState): Entry | null {
  const session = activeSession(state);
  return session.entries[session.index] ?? null;
}

/** Where Back would go, or `null` at the start of the stack. */
export function backEntry(state: BrowserState): Entry | null {
  const session = activeSession(state);
  return session.index > 0 ? session.entries[session.index - 1] : null;
}

/** Where Forward would go, or `null` at the end of the stack. */
export function forwardEntry(state: BrowserState): Entry | null {
  const session = activeSession(state);
  return session.entries[session.index + 1] ?? null;
}

export function canGoBack(state: BrowserState): boolean {
  return backEntry(state) !== null;
}

export function canGoForward(state: BrowserState): boolean {
  return forwardEntry(state) !== null;
}
