import { apiRequest } from "./api-client";
import type { Person } from "./api-types";

/** `GET /people`, sorted by name. */
export function listPeople(signal?: AbortSignal): Promise<Person[]> {
  return apiRequest<Person[]>("/people", { signal });
}
