import { z } from 'zod';

export const DEFAULT_HISTORY_PAGE_SIZE = 30;
export const MAX_HISTORY_PAGE_SIZE = 100;

/** `GET /people/:personId/visits?cursor=&limit=` */
export const listVisitsSchema = z.strictObject({
  cursor: z.string().min(1).max(200).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_HISTORY_PAGE_SIZE)
    .default(DEFAULT_HISTORY_PAGE_SIZE),
});

export type ListVisitsQuery = z.infer<typeof listVisitsSchema>;
