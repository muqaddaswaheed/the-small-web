import type { SiteAuthor } from '../../sites/index.js';

/** What `POST /sites` returns. The browser then loads the stored page like any other. */
export interface PublishedSiteResponse {
  id: string;
  address: string;
  title: string;
  author: SiteAuthor;
  publishedAt: string;
}
