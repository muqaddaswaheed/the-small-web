import { apiRequest } from "./api-client";
import type { RecordVisitInput, Visit, VisitPage } from "./api-types";

function visitsPath(personId: string): string {
  return `/people/${encodeURIComponent(personId)}/visits`;
}

/** `POST /people/:personId/visits`. The API stamps the time and looks the address up. */
export function recordVisit(personId: string, input: RecordVisitInput): Promise<Visit> {
  return apiRequest<Visit>(visitsPath(personId), { method: "POST", body: input });
}

/** `GET /people/:personId/visits`: one page of history, newest first. */
export function listVisits(
  personId: string,
  { cursor, limit }: { cursor?: string | null; limit?: number } = {},
  signal?: AbortSignal,
): Promise<VisitPage> {
  const query = new URLSearchParams();
  if (cursor) query.set("cursor", cursor);
  if (limit !== undefined) query.set("limit", String(limit));
  const search = query.size > 0 ? `?${query}` : "";
  return apiRequest<VisitPage>(`${visitsPath(personId)}${search}`, { signal });
}
