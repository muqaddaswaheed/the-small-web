import { z } from 'zod';
import { addressSchema } from '../../../common/address/address.schema.js';
import { visitViaSchema } from '../visit-via.js';

/**
 * `POST /people/:personId/visits`. Whether a site was found, and its title,
 * are looked up by the server, so the client cannot send them.
 */
export const recordVisitSchema = z.strictObject({
  address: addressSchema,
  via: visitViaSchema,
  referrer: addressSchema.nullable().default(null),
});

export type RecordVisitInput = z.infer<typeof recordVisitSchema>;
