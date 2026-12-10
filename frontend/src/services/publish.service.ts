import { apiRequest } from "./api-client";
import type { PublishedSite, PublishSiteInput } from "./api-types";

/** Longest page of HTML the API accepts, in characters. */
export const MAX_HTML_LENGTH = 100_000;

/** `POST /sites`. The API sanitizes the HTML, derives the title, and refuses an address that is taken (409). */
export function publishSite(input: PublishSiteInput): Promise<PublishedSite> {
  return apiRequest<PublishedSite>("/sites", { method: "POST", body: input });
}
