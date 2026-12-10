import type { SearchResult, Site, VisitVia } from "@/services/api-types";

/** How a page was arrived at; recorded with each visit. */
export type Via = VisitVia;

/** Where a navigation is headed: an address, or a search. */
export type Target = { kind: "site"; address: string } | { kind: "search"; query: string };

/**
 * What an entry shows. It is a snapshot: Back and Forward show it again as it
 * was, without fetching, so a page gone back to is the page that was left.
 */
export type Page =
  | { kind: "site"; address: string; site: Site }
  | { kind: "nowhere"; address: string }
  /**
   * A site page whose snapshot could not be kept across a reload (browser
   * storage was full). It is fetched again when shown; sites never change,
   * so it comes back the same.
   */
  | { kind: "unloaded"; address: string }
  /**
   * Search results, kept as they were found: going back to them shows the
   * same results in the same order, even if something has been published since.
   * A search is not an address, so it is never recorded as a visit.
   */
  | { kind: "search"; query: string; results: SearchResult[] };

/** One page in a person's Back/Forward stack, with the scroll it was left at. */
export interface Entry {
  id: string;
  page: Page;
  scrollY: number;
}

/** A person's Back/Forward stack. `index` -1 means the start page. */
export interface Session {
  entries: Entry[];
  index: number;
}

export interface PendingNavigation {
  requestId: string;
  target: Target;
  via: Via;
}

export interface BrowserState {
  activePersonId: string | null;
  /** One stack per person, so switching person and back finds everything as it was. */
  sessions: Record<string, Session>;
  /** A navigation that is loading; the current page stays on screen until it commits. */
  pending: PendingNavigation | null;
  /** Why the last navigation failed (the API could not be reached, for example). */
  error: string | null;
  /** A problem that did not stop browsing, such as a visit that could not be saved. */
  notice: string | null;
}

export type NavigationAction =
  | { type: "SWITCH_PERSON"; personId: string; departingScrollY: number }
  | { type: "NAVIGATE_START"; requestId: string; target: Target; via: Via }
  | {
      type: "NAVIGATE_COMMIT";
      requestId: string;
      entryId: string;
      page: Page;
      departingScrollY: number;
    }
  | { type: "NAVIGATE_FAIL"; requestId: string; message: string }
  | { type: "NAVIGATE_CANCEL" }
  | { type: "GO"; delta: -1 | 1; departingScrollY: number }
  /** An unloaded entry's snapshot has been fetched again. */
  | { type: "SNAPSHOT_LOADED"; entryId: string; page: Page }
  /** A person who no longer exists (after a reload): their stack is dropped. */
  | { type: "FORGET_PERSON"; personId: string }
  | { type: "SHOW_ERROR"; message: string }
  | { type: "SHOW_NOTICE"; message: string }
  | { type: "DISMISS_MESSAGES" };
