import { describe, expect, it } from "vitest";
import { initialBrowserState, navigationReducer, withCurrentScroll } from "./navigation.reducer";
import {
  activeSession,
  backEntry,
  canGoBack,
  canGoForward,
  currentEntry,
  forwardEntry,
  pageLabel,
} from "./navigation.selectors";
import type { BrowserState, Entry, NavigationAction, Page } from "./navigation.types";

function site(address: string): Page {
  return {
    kind: "site",
    address,
    site: {
      id: `id-${address}`,
      address,
      title: address,
      html: "<p>Some prose.</p>",
      author: { id: "author", name: "Waniya" },
      publishedAt: "2026-12-01T08:00:00.000Z",
    },
  };
}

function nowhere(address: string): Page {
  return { kind: "nowhere", address };
}

function search(query: string, ...addresses: string[]): Page {
  return {
    kind: "search",
    query,
    results: addresses.map((address) => ({
      address,
      title: address,
      titleHighlights: [],
      author: { id: "author", name: "Waniya" },
      snippet: `Something about ${query}.`,
      highlights: [],
      score: 1,
    })),
  };
}

/** Where an entry is: its address, or `search for "…"`. */
const where = (entry: Entry | null) => (entry === null ? null : pageLabel(entry.page));

let counter = 0;

function run(state: BrowserState, ...actions: NavigationAction[]): BrowserState {
  return actions.reduce(navigationReducer, state);
}

/** Starts and commits a navigation, leaving the current page at `departingScrollY`. */
function visit(state: BrowserState, page: Page, departingScrollY = 0): BrowserState {
  const requestId = `request-${++counter}`;
  return run(
    state,
    {
      type: "NAVIGATE_START",
      requestId,
      target:
        page.kind === "search"
          ? { kind: "search", query: page.query }
          : { kind: "site", address: page.address },
      via: page.kind === "search" ? "search" : "typed",
    },
    {
      type: "NAVIGATE_COMMIT",
      requestId,
      entryId: `entry-${counter}`,
      page,
      departingScrollY,
    },
  );
}

function addresses(state: BrowserState): string[] {
  return activeSession(state).entries.map((entry) => pageLabel(entry.page));
}

const back = (departingScrollY = 0): NavigationAction => ({
  type: "GO",
  delta: -1,
  departingScrollY,
});
const forward = (departingScrollY = 0): NavigationAction => ({
  type: "GO",
  delta: 1,
  departingScrollY,
});
const switchTo = (personId: string, departingScrollY = 0): NavigationAction => ({
  type: "SWITCH_PERSON",
  personId,
  departingScrollY,
});

const muqaddas = run(initialBrowserState, switchTo("muqaddas"));

describe("navigationReducer", () => {
  it("starts on the start page, with nowhere to go back or forward", () => {
    expect(currentEntry(muqaddas)).toBeNull();
    expect(canGoBack(muqaddas)).toBe(false);
    expect(canGoForward(muqaddas)).toBe(false);
  });

  it("does not navigate before someone is browsing", () => {
    const state = visit(initialBrowserState, site("a.zz"));
    expect(state.pending).toBeNull();
    expect(currentEntry(state)).toBeNull();
  });

  it("keeps the current page on screen while the next one loads", () => {
    const onA = visit(muqaddas, site("a.zz"));
    const loading = navigationReducer(onA, {
      type: "NAVIGATE_START",
      requestId: "slow",
      target: { kind: "site", address: "b.zz" },
      via: "link",
    });
    expect(loading.pending).toMatchObject({ requestId: "slow", via: "link" });
    expect(where(currentEntry(loading))).toBe("a.zz");
  });

  it("shows a Nowhere page like any other page", () => {
    const state = visit(visit(muqaddas, site("a.zz")), nowhere("ghost.zz"));
    expect(currentEntry(state)?.page).toEqual(nowhere("ghost.zz"));
    expect(where(backEntry(state))).toBe("a.zz");
  });

  it("ignores a response that arrives after a newer navigation started", () => {
    const state = run(
      visit(muqaddas, site("a.zz")),
      { type: "NAVIGATE_START", requestId: "old", target: { kind: "site", address: "b.zz" }, via: "link" },
      { type: "NAVIGATE_START", requestId: "new", target: { kind: "site", address: "c.zz" }, via: "typed" },
    );
    const late = navigationReducer(state, {
      type: "NAVIGATE_COMMIT",
      requestId: "old",
      entryId: "late",
      page: site("b.zz"),
      departingScrollY: 0,
    });
    expect(late).toBe(state);

    const done = navigationReducer(state, {
      type: "NAVIGATE_COMMIT",
      requestId: "new",
      entryId: "c",
      page: site("c.zz"),
      departingScrollY: 0,
    });
    expect(addresses(done)).toEqual(["a.zz", "c.zz"]);
    expect(done.pending).toBeNull();
  });

  it("ignores a response that arrives after Back was pressed", () => {
    const onB = visit(visit(muqaddas, site("a.zz")), site("b.zz"));
    const state = run(
      onB,
      { type: "NAVIGATE_START", requestId: "slow", target: { kind: "site", address: "c.zz" }, via: "link" },
      back(),
      { type: "NAVIGATE_COMMIT", requestId: "slow", entryId: "c", page: site("c.zz"), departingScrollY: 0 },
    );
    expect(where(currentEntry(state))).toBe("a.zz");
    expect(addresses(state)).toEqual(["a.zz", "b.zz"]);
  });

  it("keeps the stack as it was when a load fails, and says why", () => {
    const onA = visit(muqaddas, site("a.zz"));
    const failed = run(
      onA,
      { type: "NAVIGATE_START", requestId: "r", target: { kind: "site", address: "b.zz" }, via: "typed" },
      { type: "NAVIGATE_FAIL", requestId: "r", message: "Couldn't reach the small web." },
    );
    expect(failed.sessions).toBe(onA.sessions);
    expect(failed.pending).toBeNull();
    expect(failed.error).toBe("Couldn't reach the small web.");

    const dismissed = navigationReducer(failed, { type: "DISMISS_MESSAGES" });
    expect(dismissed.error).toBeNull();
  });

  it("cancels a pending load, and then ignores its response", () => {
    const state = run(
      visit(muqaddas, site("a.zz")),
      { type: "NAVIGATE_START", requestId: "r", target: { kind: "site", address: "b.zz" }, via: "typed" },
      { type: "NAVIGATE_CANCEL" },
      { type: "NAVIGATE_COMMIT", requestId: "r", entryId: "b", page: site("b.zz"), departingScrollY: 0 },
    );
    expect(state.pending).toBeNull();
    expect(addresses(state)).toEqual(["a.zz"]);
  });

  it("goes back and forward through A, B, C, D and stops at the ends", () => {
    let state = muqaddas;
    for (const address of ["a.zz", "b.zz", "c.zz", "d.zz"]) {
      state = visit(state, site(address));
    }

    state = run(state, back(), back(), back());
    expect(where(currentEntry(state))).toBe("a.zz");
    expect(canGoBack(state)).toBe(false);
    expect(navigationReducer(state, back())).toBe(state);

    state = run(state, forward(), forward(), forward());
    expect(where(currentEntry(state))).toBe("d.zz");
    expect(canGoForward(state)).toBe(false);
    expect(navigationReducer(state, forward())).toBe(state);
  });

  it("loses the forward pages when a new page is visited after going back", () => {
    let state = visit(visit(visit(muqaddas, site("a.zz")), site("b.zz")), site("c.zz"));
    state = navigationReducer(state, back());
    expect(where(forwardEntry(state))).toBe("c.zz");

    state = visit(state, site("e.zz"));
    expect(addresses(state)).toEqual(["a.zz", "b.zz", "e.zz"]);
    expect(canGoForward(state)).toBe(false);
  });

  it("replaces the page instead of stacking a copy when going where it already is", () => {
    let state = visit(visit(muqaddas, site("a.zz")), site("b.zz"));
    state = navigationReducer(state, back(400));
    const before = currentEntry(state);

    state = visit(state, site("a.zz"), 250);
    expect(addresses(state)).toEqual(["a.zz", "b.zz"]);
    expect(activeSession(state).index).toBe(0);
    expect(currentEntry(state)?.id).not.toBe(before?.id); // a fresh render
    expect(currentEntry(state)?.scrollY).toBe(0); // like reloading the page
  });

  it("remembers where each page was scrolled to when it was left", () => {
    let state = visit(muqaddas, site("a.zz"));
    state = visit(state, site("b.zz"), 300); // left A at 300
    state = navigationReducer(state, back(120)); // left B at 120
    expect(currentEntry(state)).toMatchObject({ scrollY: 300 });
    expect(forwardEntry(state)).toMatchObject({ scrollY: 120 });

    state = navigationReducer(state, forward(Number.NaN));
    expect(currentEntry(state)).toMatchObject({ scrollY: 120 });
    expect(backEntry(state)).toMatchObject({ scrollY: 0 }); // NaN is stored as 0
  });

  it("gives each person their own stack, kept exactly as they left it", () => {
    let state = visit(visit(muqaddas, site("a.zz")), site("b.zz"));
    state = navigationReducer(state, switchTo("ali", 640));
    expect(currentEntry(state)).toBeNull();
    expect(canGoBack(state)).toBe(false);

    state = visit(state, site("x.zz"));
    state = navigationReducer(state, switchTo("muqaddas"));
    expect(currentEntry(state)).toMatchObject({ scrollY: 640 });
    expect(where(currentEntry(state))).toBe("b.zz");
    expect(where(backEntry(state))).toBe("a.zz");

    state = navigationReducer(state, switchTo("ali"));
    expect(addresses(state)).toEqual(["x.zz"]);
  });

  it("cancels a pending load when the person changes, and ignores switching to the same person", () => {
    const loading = navigationReducer(muqaddas, {
      type: "NAVIGATE_START",
      requestId: "r",
      target: { kind: "site", address: "a.zz" },
      via: "typed",
    });
    expect(navigationReducer(loading, switchTo("ali")).pending).toBeNull();
    expect(navigationReducer(loading, switchTo("muqaddas"))).toBe(loading);
  });
});

describe("search results in the stack", () => {
  it("are a page like any other: opening a result stacks on top, Back returns to them as they were", () => {
    let state = visit(muqaddas, site("a.zz"));
    const results = search("tide", "saltmarsh.zz", "ferry.zz");
    state = visit(state, results);
    state = visit(state, site("ferry.zz"), 420); // left the results scrolled to 420
    expect(addresses(state)).toEqual(["a.zz", 'search for "tide"', "ferry.zz"]);

    state = navigationReducer(state, back());
    expect(currentEntry(state)).toMatchObject({ page: results, scrollY: 420 });
  });

  it("replaces the results when the same search is run again, and stacks a different one", () => {
    let state = visit(visit(muqaddas, search("tide", "a.zz")), search("tide", "a.zz", "b.zz"));
    expect(addresses(state)).toEqual(['search for "tide"']);
    expect(currentEntry(state)?.page).toEqual(search("tide", "a.zz", "b.zz"));

    state = visit(state, search("lamp", "c.zz"));
    expect(addresses(state)).toEqual(['search for "tide"', 'search for "lamp"']);
  });

  it("never treats a search as the same place as an address", () => {
    const state = visit(visit(muqaddas, site("tide.zz")), search("tide.zz"));
    expect(addresses(state)).toEqual(["tide.zz", 'search for "tide.zz"']);
  });

  it("loses the pages ahead when a result is opened after going back", () => {
    let state = visit(visit(visit(muqaddas, search("tide", "a.zz", "b.zz")), site("a.zz")), site("x.zz"));
    state = run(state, back(), back());
    expect(where(currentEntry(state))).toBe('search for "tide"');

    state = visit(state, site("b.zz"));
    expect(addresses(state)).toEqual(['search for "tide"', "b.zz"]);
    expect(canGoForward(state)).toBe(false);
  });
});

describe("after a reload", () => {
  /** Muqaddas on B (left at 0), with A behind her stored without its copy, left at 300. */
  const restored: BrowserState = {
    ...muqaddas,
    sessions: {
      muqaddas: {
        index: 1,
        entries: [
          { id: "a", page: { kind: "unloaded", address: "a.zz" }, scrollY: 300 },
          { id: "b", page: site("b.zz"), scrollY: 0 },
        ],
      },
    },
  };

  it("puts a fetched copy back into an unloaded page, keeping where it was left", () => {
    const state = run(restored, back(), { type: "SNAPSHOT_LOADED", entryId: "a", page: site("a.zz") });
    expect(currentEntry(state)).toEqual({ id: "a", page: site("a.zz"), scrollY: 300 });
    expect(addresses(state)).toEqual(["a.zz", "b.zz"]);
  });

  it("only ever fills in an unloaded page", () => {
    expect(
      navigationReducer(restored, { type: "SNAPSHOT_LOADED", entryId: "b", page: site("other.zz") }),
    ).toBe(restored);
    expect(
      navigationReducer(restored, { type: "SNAPSHOT_LOADED", entryId: "gone", page: site("a.zz") }),
    ).toBe(restored);
  });

  it("forgets someone who no longer exists, and asks who is browsing if it was them", () => {
    const both = navigationReducer(visit(restored, site("c.zz")), switchTo("ali"));
    const withoutMuqaddas = navigationReducer(both, { type: "FORGET_PERSON", personId: "muqaddas" });
    expect(Object.keys(withoutMuqaddas.sessions)).toEqual([]);
    expect(withoutMuqaddas.activePersonId).toBe("ali");

    const withoutAnyone = navigationReducer(restored, { type: "FORGET_PERSON", personId: "muqaddas" });
    expect(withoutAnyone.activePersonId).toBeNull();
    expect(withoutAnyone.sessions).toEqual({});
    expect(navigationReducer(withoutAnyone, { type: "FORGET_PERSON", personId: "muqaddas" })).toBe(
      withoutAnyone,
    );
  });

  it("writes the live scroll into the page on screen, for saving", () => {
    const saved = withCurrentScroll(restored, 512.4);
    expect(currentEntry(saved)?.scrollY).toBe(512);
    expect(backEntry(saved)?.scrollY).toBe(300);
    expect(withCurrentScroll(saved, 512)).toBe(saved);
    expect(withCurrentScroll(initialBrowserState, 99)).toBe(initialBrowserState);
  });
});
