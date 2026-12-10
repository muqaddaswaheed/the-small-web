import { createContext } from "react";
import type { BrowserState, Target, Via } from "../model/navigation.types";

export interface BrowserActions {
  /** Chooses who is browsing; their stack is shown exactly as they left it. */
  selectPerson(personId: string): void;
  /** Drops a person who no longer exists (their saved stack came back after a reload). */
  forgetPerson(personId: string): void;
  /** Loads a target as a new page (forward pages are lost) and records the visit. */
  navigate(target: Target, via: Via, referrer?: string | null): Promise<void>;
  /** A link clicked inside a site; `href` is checked before anything happens. */
  followLink(href: string): Promise<void>;
  back(): void;
  forward(): void;
  /** Stops a page that is still loading (Esc in the address bar). */
  cancel(): void;
  /** Tries again to fetch a page whose snapshot was not kept across a reload. */
  retrySnapshot(): void;
  dismissMessages(): void;
  /** The page on screen tells the browser how to read its scroll position. Returns an unregister function. */
  registerScroll(readScrollY: () => number): () => void;
}

export const BrowserStateContext = createContext<BrowserState | null>(null);
export const BrowserActionsContext = createContext<BrowserActions | null>(null);
