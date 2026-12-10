import type { VisitRecord } from '../schemas/visit.schema.js';
import type { VisitVia } from '../visit-via.js';

export interface VisitResponse {
  id: string;
  address: string;
  title: string | null;
  found: boolean;
  via: VisitVia;
  referrer: string | null;
  at: string;
}

/** One page of a person's history, newest first. */
export interface VisitPage {
  items: VisitResponse[];
  /** Pass back as `?cursor=` for the next (older) page; null on the last page. */
  nextCursor: string | null;
}

export function toVisitResponse(visit: VisitRecord): VisitResponse {
  return {
    id: visit._id.toString(),
    address: visit.address,
    title: visit.title,
    found: visit.found,
    via: visit.via,
    referrer: visit.referrer,
    at: visit.at.toISOString(),
  };
}
