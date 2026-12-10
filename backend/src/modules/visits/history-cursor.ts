import { z } from 'zod';
import { OBJECT_ID_PATTERN } from '../../common/object-id/parse-object-id.pipe.js';

/** The position after the last visit of a page: history is ordered by `(at, _id)`, newest first. */
export interface HistoryCursor {
  at: Date;
  id: string;
}

const payloadSchema = z.strictObject({
  at: z.iso.datetime(),
  id: z.string().regex(OBJECT_ID_PATTERN),
});

/** An opaque string for the client to send back as `?cursor=`. */
export function encodeHistoryCursor(cursor: HistoryCursor): string {
  const payload = { at: cursor.at.toISOString(), id: cursor.id };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

/** The cursor, or `null` when the string was not produced by `encodeHistoryCursor`. */
export function decodeHistoryCursor(value: string): HistoryCursor | null {
  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  const result = payloadSchema.safeParse(json);
  return result.success
    ? { at: new Date(result.data.at), id: result.data.id }
    : null;
}
