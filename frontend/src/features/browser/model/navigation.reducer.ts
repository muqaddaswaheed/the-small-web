import type {
  BrowserState,
  Entry,
  NavigationAction,
  Page,
  Session,
} from "./navigation.types";

export const EMPTY_SESSION: Session = { entries: [], index: -1 };

export const initialBrowserState: BrowserState = {
  activePersonId: null,
  sessions: {},
  pending: null,
  error: null,
  notice: null,
};

export function sessionOf(state: BrowserState, personId: string): Session {
  return state.sessions[personId] ?? EMPTY_SESSION;
}

function cleanScroll(scrollY: number): number {
  return Number.isFinite(scrollY) ? Math.max(0, Math.round(scrollY)) : 0;
}

/** The session with the scroll position saved into the page being left. */
function withDepartingScroll(session: Session, scrollY: number): Session {
  const current = session.entries[session.index];
  const y = cleanScroll(scrollY);
  if (!current || current.scrollY === y) return session;
  const entries = session.entries.slice();
  entries[session.index] = { ...current, scrollY: y };
  return { ...session, entries };
}

/**
 * The state with the current page's live scroll position written into its
 * entry: what to keep when the tab is reloaded or closed.
 */
export function withCurrentScroll(state: BrowserState, scrollY: number): BrowserState {
  const personId = state.activePersonId;
  if (personId === null) return state;
  const session = sessionOf(state, personId);
  const saved = withDepartingScroll(session, scrollY);
  return saved === session ? state : { ...state, sessions: withSession(state, personId, saved) };
}

/** Two pages are "the same place" when they are at the same address, or are the same search. */
function samePlace(a: Page, b: Page): boolean {
  if (a.kind === "search" || b.kind === "search") {
    return a.kind === "search" && b.kind === "search" && a.query === b.query;
  }
  return a.address === b.address;
}

function withSession(
  state: BrowserState,
  personId: string,
  session: Session,
): Record<string, Session> {
  return { ...state.sessions, [personId]: session };
}

/**
 * The Back/Forward model, as a pure function. The rules a browser keeps:
 * - a new page drops everything ahead of the current one (forward is lost);
 * - going to the page already shown replaces it rather than stacking a copy;
 * - Back and Forward move through the stack and show each page as it was left;
 * - a response that arrives after the user has moved on is ignored.
 */
export function navigationReducer(
  state: BrowserState,
  action: NavigationAction,
): BrowserState {
  switch (action.type) {
    case "SWITCH_PERSON": {
      if (action.personId === state.activePersonId) return state;
      const departing = state.activePersonId;
      const sessions =
        departing === null
          ? state.sessions
          : withSession(
              state,
              departing,
              withDepartingScroll(
                sessionOf(state, departing),
                action.departingScrollY,
              ),
            );
      return {
        ...state,
        activePersonId: action.personId,
        sessions,
        pending: null,
        error: null,
        notice: null,
      };
    }

    case "NAVIGATE_START": {
      if (state.activePersonId === null) return state;
      const { requestId, target, via } = action;
      return { ...state, pending: { requestId, target, via }, error: null };
    }

    case "NAVIGATE_COMMIT": {
      const personId = state.activePersonId;
      if (personId === null || state.pending?.requestId !== action.requestId) {
        return state; // stale: the user has moved on since this load started
      }
      const session = withDepartingScroll(
        sessionOf(state, personId),
        action.departingScrollY,
      );
      const entry: Entry = { id: action.entryId, page: action.page, scrollY: 0 };
      const current = session.entries[session.index];

      let next: Session;
      if (current && samePlace(current.page, action.page)) {
        const entries = session.entries.slice();
        entries[session.index] = entry;
        next = { entries, index: session.index };
      } else {
        const entries = [...session.entries.slice(0, session.index + 1), entry];
        next = { entries, index: entries.length - 1 };
      }
      return {
        ...state,
        sessions: withSession(state, personId, next),
        pending: null,
        error: null,
      };
    }

    case "NAVIGATE_FAIL":
      if (state.pending?.requestId !== action.requestId) return state;
      return { ...state, pending: null, error: action.message };

    case "NAVIGATE_CANCEL":
      return state.pending === null ? state : { ...state, pending: null };

    case "GO": {
      const personId = state.activePersonId;
      if (personId === null) return state;
      const session = sessionOf(state, personId);
      const index = session.index + action.delta;
      if (index < 0 || index >= session.entries.length) return state;
      const saved = withDepartingScroll(session, action.departingScrollY);
      return {
        ...state,
        sessions: withSession(state, personId, { ...saved, index }),
        pending: null,
        error: null,
      };
    }

    case "SNAPSHOT_LOADED": {
      const personId = state.activePersonId;
      if (personId === null) return state;
      const session = sessionOf(state, personId);
      const at = session.entries.findIndex((entry) => entry.id === action.entryId);
      if (at < 0 || session.entries[at].page.kind !== "unloaded") return state;
      const entries = session.entries.slice();
      entries[at] = { ...entries[at], page: action.page };
      return { ...state, sessions: withSession(state, personId, { ...session, entries }) };
    }

    case "FORGET_PERSON": {
      const active = state.activePersonId === action.personId;
      if (!active && !(action.personId in state.sessions)) return state;
      const sessions = { ...state.sessions };
      delete sessions[action.personId];
      return active
        ? { ...state, sessions, activePersonId: null, pending: null, error: null }
        : { ...state, sessions };
    }

    case "SHOW_ERROR":
      return { ...state, error: action.message };

    case "SHOW_NOTICE":
      return { ...state, notice: action.message };

    case "DISMISS_MESSAGES":
      return state.error === null && state.notice === null
        ? state
        : { ...state, error: null, notice: null };
  }
}
