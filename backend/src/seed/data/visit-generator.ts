import type { VisitVia } from '../../modules/visits/index.js';
import type { SeedTrail } from './seed-data.types.js';

/** Seeded browsing happens between 09:00 and 10:00 on this (fixed) morning. */
export const SEED_ANCHOR = new Date('2026-12-01T09:00:00.000Z');

/** Time spent on each page before the next step, in seconds. */
const MIN_DWELL_SECONDS = 20;
const MAX_DWELL_SECONDS = 120;
/** At least this long between two sittings of the same person. */
const MIN_GAP_SECONDS = 60;

export interface GeneratedVisit {
  /** `${personSlug}/${trailIndex}/${stepIndex}`: makes seeding idempotent. */
  seedKey: string;
  personSlug: string;
  address: string;
  via: VisitVia;
  /** The page the link was on, for `via: link`. */
  referrer: string | null;
  at: Date;
}

/** mulberry32: a tiny, fast, seedable PRNG. Same seed, same sequence. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** FNV-1a: turns a key into a 32-bit PRNG seed. */
function hashKey(key: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Walks every trail through its own browser-like stack and stamps each step
 * with a time. Deterministic: no clock, no Math.random. Throws if a trail
 * steps back or forward past the end of its stack.
 */
export function generateVisits(
  trails: readonly SeedTrail[],
  anchor: Date = SEED_ANCHOR,
): GeneratedVisit[] {
  const visits: GeneratedVisit[] = [];
  const trailCount = new Map<string, number>();
  const lastVisitAt = new Map<string, number>();

  for (const trail of trails) {
    const trailIndex = trailCount.get(trail.personSlug) ?? 0;
    trailCount.set(trail.personSlug, trailIndex + 1);
    const trailKey = `${trail.personSlug}/${trailIndex}`;
    const random = mulberry32(hashKey(trailKey));

    const previous = lastVisitAt.get(trail.personSlug);
    let at = Math.max(
      anchor.getTime() + trail.startMinute * 60_000,
      previous === undefined ? 0 : previous + MIN_GAP_SECONDS * 1_000,
    );

    const stack: string[] = [];
    let index = -1;

    trail.steps.forEach((step, stepIndex) => {
      const current = index >= 0 ? stack[index] : null;
      let address: string;

      if ('to' in step) {
        // Going somewhere new drops everything ahead of the current page.
        stack.splice(index + 1);
        stack.push(step.to);
        index = stack.length - 1;
        address = step.to;
      } else {
        const target = step.via === 'back' ? index - 1 : index + 1;
        if (target < 0 || target >= stack.length) {
          throw new Error(`${trailKey}/${stepIndex}: cannot go ${step.via}`);
        }
        index = target;
        address = stack[index];
      }

      if (stepIndex > 0) {
        const dwell =
          MIN_DWELL_SECONDS +
          Math.floor(random() * (MAX_DWELL_SECONDS - MIN_DWELL_SECONDS + 1));
        at += dwell * 1_000;
      }

      visits.push({
        seedKey: `${trailKey}/${stepIndex}`,
        personSlug: trail.personSlug,
        address,
        via: step.via,
        referrer: step.via === 'link' ? current : null,
        at: new Date(at),
      });
    });

    lastVisitAt.set(trail.personSlug, at);
  }

  return visits;
}
