import { apiRequest } from "./api-client";
import type { SearchResponse } from "./api-types";

/** Longest query the API accepts. */
export const MAX_QUERY_LENGTH = 100;

/** `GET /search?q=`: every site, by what is written in it, best match first. */
export function searchSites(query: string, signal?: AbortSignal): Promise<SearchResponse> {
  const params = new URLSearchParams({ q: query });
  return apiRequest<SearchResponse>(`/search?${params}`, { signal });
}
