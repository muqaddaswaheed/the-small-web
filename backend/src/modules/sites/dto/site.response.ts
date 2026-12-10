import type { PersonResponse } from '../../people/index.js';
import type { SitePage } from '../sites.repository.js';

export interface SiteAuthor {
  id: string;
  name: string;
}

export interface SiteResponse {
  id: string;
  address: string;
  title: string;
  html: string;
  author: SiteAuthor;
  publishedAt: string;
}

export function toSiteResponse(
  site: SitePage,
  author: PersonResponse | undefined,
): SiteResponse {
  const authorId = site.authorId.toString();
  return {
    id: site._id.toString(),
    address: site.address,
    title: site.title,
    html: site.html,
    author: { id: authorId, name: author?.name ?? 'Unknown author' },
    publishedAt: site.publishedAt.toISOString(),
  };
}
