import type { SiteAuthor } from '../../sites/index.js';
import type { Range } from '../snippet.js';

/** One matching site. Everything is plain text; highlights are character ranges into it. */
export interface SearchResult {
  address: string;
  title: string;
  titleHighlights: Range[];
  author: SiteAuthor;
  snippet: string;
  highlights: Range[];
  /** MongoDB's relevance score; results are already sorted by it. */
  score: number;
}

export interface SearchResponse {
  /** The query as searched (trimmed). */
  query: string;
  results: SearchResult[];
}
