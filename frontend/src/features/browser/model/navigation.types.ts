import type { Site, VisitVia } from "@/services/api-types";

/** How a page was arrived at; recorded with each visit. */
export type Via = VisitVia;

/** Where a navigation is headed. */
export type Target = { kind: "site"; address: string };

/**
 * What an entry shows. It is a snapshot: Back and Forward show it again as it
 * was, without fetching, so a page gone back to is the page that was left.
 */
export type Page =
  | { kind: "site"; address: string; site: Site }
  | { kind: "nowhere"; address: string };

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
  | { type: "SHOW_NOTICE"; message: string }
  | { type: "DISMISS_MESSAGES" };
