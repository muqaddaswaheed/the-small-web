/** Shapes of the NestJS API's requests and responses (backend/src/modules/<feature>/dto). */

export type VisitVia =
  | "typed"
  | "link"
  | "back"
  | "forward"
  | "history"
  | "search"
  | "publish";

export interface Person {
  id: string;
  slug: string;
  name: string;
}

export interface SiteAuthor {
  id: string;
  name: string;
}

/** A published site. `html` is already sanitized by the API, and is still only ever shown in the sandboxed frame. */
export interface Site {
  id: string;
  address: string;
  title: string;
  html: string;
  author: SiteAuthor;
  publishedAt: string;
}

export interface Visit {
  id: string;
  address: string;
  title: string | null;
  found: boolean;
  via: VisitVia;
  referrer: string | null;
  at: string;
}

/** One page of a person's history, newest first. */
export interface VisitPage {
  items: Visit[];
  /** Pass back as `cursor` for the next (older) page; null on the last page. */
  nextCursor: string | null;
}

/** A highlighted range of a plain-text string: [start, end) as JavaScript string indexes. */
export type TextRange = [start: number, end: number];

/** One site matching a search. Plain text only; highlights are ranges into it. */
export interface SearchResult {
  address: string;
  title: string;
  titleHighlights: TextRange[];
  author: SiteAuthor;
  snippet: string;
  highlights: TextRange[];
  score: number;
}

export interface SearchResponse {
  /** The query as the API searched it (trimmed). */
  query: string;
  /** Best match first. */
  results: SearchResult[];
}

export interface RecordVisitInput {
  address: string;
  via: VisitVia;
  referrer: string | null;
}

/** Every API error has this body. */
export interface ApiErrorBody {
  statusCode: number;
  error: string;
  code: string;
  message: string;
  [detail: string]: unknown;
}
