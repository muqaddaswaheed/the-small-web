import { describe, expect, it } from "vitest";
import { initialBrowserState, withCurrentScroll } from "./navigation.reducer";
import type { BrowserState } from "./navigation.types";
import {
  BROWSER_STATE_KEY,
  loadBrowserState,
  parsePersisted,
  saveBrowserState,
} from "./persisted-state";

const site = {
  id: "s1",
  address: "saltmarsh.zz",
  title: "Saltmarsh at Low Tide",
  html: "<p>" + "Barnacles. ".repeat(50) + "</p>",
  author: { id: "w", name: "Waniya" },
  publishedAt: "2026-12-01T08:00:00.000Z",
};

const state: BrowserState = {
  ...initialBrowserState,
  activePersonId: "muqaddas",
  sessions: {
    muqaddas: {
      index: 1,
      entries: [
        { id: "e1", scrollY: 184, page: { kind: "site", address: "saltmarsh.zz", site } },
        { id: "e2", scrollY: 0, page: { kind: "nowhere", address: "foghorn.zz" } },
      ],
    },
    ali: {
      index: 0,
      entries: [
        {
          id: "a1",
          scrollY: 90,
          page: {
            kind: "search",
            query: "lamp",
            results: [
              {
                address: "moths.zz",
                title: "Moth Night",
                titleHighlights: [],
                author: { id: "a", name: "Ayesha" },
                snippet: "…under the lamp…",
                highlights: [[11, 15]],
                score: 1.1,
              },
            ],
          },
        },
      ],
    },
    abdullah: { index: -1, entries: [] },
  },
  pending: { requestId: "r", target: { kind: "site", address: "ferry.zz" }, via: "typed" },
  error: "Couldn't reach the small web.",
  notice: "That visit couldn't be saved to history.",
};

/** In-memory Storage that refuses values over `limit` characters, like a full quota. */
function memoryStorage(limit = Infinity): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => {
      if (value.length > limit) throw new DOMException("Quota exceeded", "QuotaExceededError");
      data.set(key, value);
    },
  };
}

describe("persisted browser state", () => {
  it("brings back every person's stack and who was browsing, but not loads or messages", () => {
    const storage = memoryStorage();
    saveBrowserState(storage, state);
    expect(loadBrowserState(storage)).toEqual({
      ...initialBrowserState,
      activePersonId: "muqaddas",
      sessions: state.sessions,
    });
  });

  it("keeps the stacks without the pages' HTML when storage is full", () => {
    const storage = memoryStorage(1000);
    saveBrowserState(storage, state);
    const loaded = loadBrowserState(storage);
    expect(loaded?.sessions.muqaddas.entries.map((entry) => entry.page)).toEqual([
      { kind: "unloaded", address: "saltmarsh.zz" },
      { kind: "nowhere", address: "foghorn.zz" }, // a Nowhere page is kept as it was left
    ]);
    expect(loaded?.sessions.muqaddas.entries[0].scrollY).toBe(184);
    // Search results are kept whole: searching again might find something else.
    expect(loaded?.sessions.ali).toEqual(state.sessions.ali);
  });

  it("keeps nothing when even the smaller form does not fit", () => {
    const storage = memoryStorage(50);
    storage.setItem(BROWSER_STATE_KEY, "stale");
    saveBrowserState(storage, state);
    expect(storage.getItem(BROWSER_STATE_KEY)).toBeNull();
  });

  it("saves the current page's live scroll position", () => {
    const storage = memoryStorage();
    saveBrowserState(storage, withCurrentScroll(state, 512));
    expect(loadBrowserState(storage)?.sessions.muqaddas.entries[1].scrollY).toBe(512);
  });

  it("starts fresh from anything that is not well formed", () => {
    const valid = JSON.parse(JSON.stringify({ version: 1, activePersonId: "muqaddas", sessions: state.sessions }));
    expect(parsePersisted(valid)).not.toBeNull();

    const broken = (change: (copy: typeof valid) => void) => {
      const copy = structuredClone(valid);
      change(copy);
      return parsePersisted(copy);
    };
    expect(broken((c) => (c.version = 0))).toBeNull();
    expect(broken((c) => (c.activePersonId = 7))).toBeNull();
    expect(broken((c) => (c.sessions.muqaddas.index = 2))).toBeNull();
    expect(broken((c) => (c.sessions.muqaddas.index = -1))).toBeNull();
    expect(broken((c) => (c.sessions.muqaddas.entries[0].page.address = "javascript:alert(1)"))).toBeNull();
    expect(broken((c) => (c.sessions.muqaddas.entries[0].page.kind = "search"))).toBeNull();
    expect(broken((c) => delete c.sessions.muqaddas.entries[0].page.site.html)).toBeNull();
    expect(broken((c) => (c.sessions.muqaddas.entries[1].scrollY = -5))).toBeNull();
    expect(broken((c) => (c.sessions.muqaddas.entries[1].id = ""))).toBeNull();
    const result = (c: typeof valid) => c.sessions.ali.entries[0].page.results[0];
    expect(broken((c) => (c.sessions.ali.entries[0].page.query = "  "))).toBeNull();
    expect(broken((c) => (c.sessions.ali.entries[0].page.results = "lots"))).toBeNull();
    expect(broken((c) => (result(c).address = "https://evil.example"))).toBeNull();
    expect(broken((c) => (result(c).highlights = [[11, 99]]))).toBeNull();
    expect(broken((c) => (result(c).highlights = [[4, 2]]))).toBeNull();
    expect(broken((c) => (result(c).titleHighlights = "all"))).toBeNull();
    expect(broken((c) => delete result(c).author.name)).toBeNull();

    const storage = memoryStorage();
    storage.setItem(BROWSER_STATE_KEY, "{not json");
    expect(loadBrowserState(storage)).toBeNull();
    expect(loadBrowserState(memoryStorage())).toBeNull();
  });
});
