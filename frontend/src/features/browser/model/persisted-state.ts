import { isValidAddress } from "@/lib/address";
import type { SearchResult, Site, TextRange } from "@/services/api-types";
import { MAX_QUERY_LENGTH } from "@/services/search.service";
import { initialBrowserState } from "./navigation.reducer";
import type { BrowserState, Entry, Page, Session } from "./navigation.types";

/**
 * Each person's Back/Forward stack is kept in sessionStorage, so reloading the
 * tab finds everyone where they were. sessionStorage belongs to this tab only
 * and is cleared when the tab closes, like a browser's own session history.
 */
export const BROWSER_STATE_KEY = "small-web:browser";
const VERSION = 1;

interface Persisted {
  version: number;
  activePersonId: string | null;
  sessions: Record<string, Session>;
}

/**
 * Without snapshots, site pages are stored as `unloaded` and fetched again when
 * shown. Search results are small and are kept: searching again could give
 * different results, and a page gone back to should be the page that was left.
 */
function withoutSnapshots(sessions: Record<string, Session>): Record<string, Session> {
  const result: Record<string, Session> = {};
  for (const [personId, session] of Object.entries(sessions)) {
    result[personId] = {
      index: session.index,
      entries: session.entries.map((entry) =>
        entry.page.kind === "site"
          ? { ...entry, page: { kind: "unloaded", address: entry.page.address } }
          : entry,
      ),
    };
  }
  return result;
}

/**
 * Writes the stacks (not the pending load or messages). If storage is full,
 * tries again without the pages' HTML; if even that fails, keeps nothing
 * rather than something stale.
 */
export function saveBrowserState(storage: Storage, state: BrowserState): void {
  const write = (sessions: Record<string, Session>) => {
    const persisted: Persisted = { version: VERSION, activePersonId: state.activePersonId, sessions };
    storage.setItem(BROWSER_STATE_KEY, JSON.stringify(persisted));
  };
  try {
    write(state.sessions);
  } catch {
    try {
      write(withoutSnapshots(state.sessions));
    } catch {
      try {
        storage.removeItem(BROWSER_STATE_KEY);
      } catch {
        // Storage is unavailable: the stacks simply do not survive a reload.
      }
    }
  }
}

/** The stacks saved in this tab, or `null` if there are none or they are not well formed. */
export function loadBrowserState(storage: Storage): BrowserState | null {
  let raw: string | null;
  try {
    raw = storage.getItem(BROWSER_STATE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  try {
    return parsePersisted(JSON.parse(raw));
  } catch {
    return null;
  }
}

const isString = (value: unknown): value is string => typeof value === "string";
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseSite(value: unknown): Site | null {
  if (!isObject(value) || !isObject(value.author)) return null;
  const { id, address, title, html, publishedAt, author } = value;
  if (![id, address, title, html, publishedAt, author.id, author.name].every(isString)) return null;
  return {
    id: id as string,
    address: address as string,
    title: title as string,
    html: html as string,
    publishedAt: publishedAt as string,
    author: { id: author.id as string, name: author.name as string },
  };
}

function parseRanges(value: unknown, length: number): TextRange[] | null {
  if (!Array.isArray(value)) return null;
  const ranges: TextRange[] = [];
  for (const range of value) {
    if (!Array.isArray(range) || range.length !== 2) return null;
    const [start, end] = range as unknown[];
    if (!Number.isInteger(start) || !Number.isInteger(end)) return null;
    if ((start as number) < 0 || (start as number) >= (end as number) || (end as number) > length) {
      return null;
    }
    ranges.push([start as number, end as number]);
  }
  return ranges;
}

function parseSearchResult(value: unknown): SearchResult | null {
  if (!isObject(value) || !isObject(value.author)) return null;
  const { address, title, snippet, score, author } = value;
  if (!isString(address) || !isValidAddress(address)) return null;
  if (!isString(title) || !isString(snippet) || !isString(author.id) || !isString(author.name)) {
    return null;
  }
  if (typeof score !== "number" || !Number.isFinite(score)) return null;
  const titleHighlights = parseRanges(value.titleHighlights, title.length);
  const highlights = parseRanges(value.highlights, snippet.length);
  if (titleHighlights === null || highlights === null) return null;
  return {
    address,
    title,
    titleHighlights,
    author: { id: author.id, name: author.name },
    snippet,
    highlights,
    score,
  };
}

function parseSearchPage(value: Record<string, unknown>): Page | null {
  const { query, results } = value;
  if (!isString(query) || query.trim() === "" || query.length > MAX_QUERY_LENGTH) return null;
  if (!Array.isArray(results)) return null;
  const parsed = results.map(parseSearchResult);
  if (parsed.some((result) => result === null)) return null;
  return { kind: "search", query, results: parsed as SearchResult[] };
}

function parsePage(value: unknown): Page | null {
  if (isObject(value) && value.kind === "search") return parseSearchPage(value);
  if (!isObject(value) || !isString(value.address) || !isValidAddress(value.address)) return null;
  const { address } = value;
  switch (value.kind) {
    case "site": {
      const site = parseSite(value.site);
      return site ? { kind: "site", address, site } : null;
    }
    case "nowhere":
    case "unloaded":
      return { kind: value.kind, address };
    default:
      return null;
  }
}

function parseEntry(value: unknown): Entry | null {
  if (!isObject(value) || !isString(value.id) || value.id === "") return null;
  const { scrollY } = value;
  if (typeof scrollY !== "number" || !Number.isFinite(scrollY) || scrollY < 0) return null;
  const page = parsePage(value.page);
  return page ? { id: value.id, page, scrollY } : null;
}

function parseSession(value: unknown): Session | null {
  if (!isObject(value) || !Array.isArray(value.entries)) return null;
  const entries = value.entries.map(parseEntry);
  if (entries.some((entry) => entry === null)) return null;
  const { index } = value;
  if (typeof index !== "number" || !Number.isInteger(index)) return null;
  if (index < -1 || index >= entries.length || (index === -1 && entries.length > 0)) return null;
  return { entries: entries as Entry[], index };
}

/** Strict: anything unexpected (an older format, a hand edit) means starting fresh. */
export function parsePersisted(value: unknown): BrowserState | null {
  if (!isObject(value) || value.version !== VERSION || !isObject(value.sessions)) return null;
  const { activePersonId } = value;
  if (activePersonId !== null && !isString(activePersonId)) return null;

  const sessions: Record<string, Session> = {};
  for (const [personId, raw] of Object.entries(value.sessions)) {
    const session = parseSession(raw);
    if (session === null) return null;
    sessions[personId] = session;
  }
  return { ...initialBrowserState, activePersonId, sessions };
}
