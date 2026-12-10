import { apiRequest } from "./api-client";
import type { Site } from "./api-types";

/** `GET /sites/:address`. A 404 `SITE_NOT_FOUND` means nothing lives there. */
export function getSite(address: string, signal?: AbortSignal): Promise<Site> {
  return apiRequest<Site>(`/sites/${encodeURIComponent(address)}`, { signal });
}
