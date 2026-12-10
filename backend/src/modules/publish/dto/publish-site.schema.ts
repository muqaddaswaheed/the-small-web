import { z } from 'zod';
import { addressSchema } from '../../../common/address/address.schema.js';
import { OBJECT_ID_PATTERN } from '../../../common/object-id/parse-object-id.pipe.js';
import { MAX_SITE_HTML_LENGTH } from '../../sites/index.js';

/** `POST /sites`: an address, a page of HTML, and who is publishing it. The title is derived. */
export const publishSiteSchema = z.strictObject({
  address: addressSchema,
  html: z
    .string()
    .max(MAX_SITE_HTML_LENGTH)
    .refine((html) => html.trim().length > 0, { message: 'HTML is empty' }),
  authorId: z.string().regex(OBJECT_ID_PATTERN, 'Not a valid id'),
});

export type PublishSiteInput = z.infer<typeof publishSiteSchema>;
