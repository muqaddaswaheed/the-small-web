import { apiRequest } from "./api-client";
import type { RecordVisitInput, Visit } from "./api-types";

/** `POST /people/:personId/visits`. The API stamps the time and looks the address up. */
export function recordVisit(
  personId: string,
  input: RecordVisitInput,
): Promise<Visit> {
  return apiRequest<Visit>(
    `/people/${encodeURIComponent(personId)}/visits`,
    { method: "POST", body: input },
  );
}
