import { z } from 'zod';

export const MAX_QUERY_LENGTH = 100;
export const DEFAULT_SEARCH_LIMIT = 20;
export const MAX_SEARCH_LIMIT = 50;

/** `GET /search?q=&limit=` */
export const searchQuerySchema = z.strictObject({
  q: z
    .string()
    .trim()
    .min(1, 'Type something to search for')
    .max(
      MAX_QUERY_LENGTH,
      `Keep searches under ${MAX_QUERY_LENGTH} characters`,
    ),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_SEARCH_LIMIT)
    .default(DEFAULT_SEARCH_LIMIT),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
