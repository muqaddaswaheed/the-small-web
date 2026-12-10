import { z } from 'zod';

/** How a person arrived at a page. */
export const VISIT_VIAS = [
  'typed',
  'link',
  'back',
  'forward',
  'history',
  'search',
  'publish',
] as const;

export type VisitVia = (typeof VISIT_VIAS)[number];

export const visitViaSchema = z.enum(VISIT_VIAS);
