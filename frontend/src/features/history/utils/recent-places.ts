import type { Visit } from "@/services/api-types";

export interface RecentPlace {
  address: string;
  title: string;
}

/** The latest distinct sites in a history (newest first). Nowhere is left out: there is nothing to go back to. */
export function recentPlaces(visits: readonly Visit[], limit: number): RecentPlace[] {
  const places: RecentPlace[] = [];
  const seen = new Set<string>();
  for (const visit of visits) {
    if (places.length >= limit) break;
    if (!visit.found || seen.has(visit.address)) continue;
    seen.add(visit.address);
    places.push({ address: visit.address, title: visit.title ?? visit.address });
  }
  return places;
}
