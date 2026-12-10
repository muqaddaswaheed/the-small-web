import type { VisitVia } from '../../modules/visits/index.js';

export interface SeedPerson {
  /** Natural key: the seed upserts people by it. */
  slug: string;
  name: string;
}

export interface SeedSite {
  /** Natural key: the seed upserts sites by it. */
  address: string;
  authorSlug: string;
  /** Fixed, so seeding is deterministic. */
  publishedAt: string;
  /** Raw HTML, processed exactly like a publish (sanitized, title and text derived). */
  html: string;
}

/** Going somewhere new: the next page is given. */
export interface ForwardStep {
  via: Extract<VisitVia, 'typed' | 'link' | 'search' | 'history'>;
  to: string;
}

/** Back or forward through the trail's own stack: the page follows from the stack. */
export interface StackStep {
  via: Extract<VisitVia, 'back' | 'forward'>;
}

export type TrailStep = ForwardStep | StackStep;

/** One sitting at the browser: a fresh stack of pages, walked step by step. */
export interface SeedTrail {
  personSlug: string;
  /** Minutes after the anchor time; pushed later if the person's previous trail is still going. */
  startMinute: number;
  steps: TrailStep[];
}
