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
