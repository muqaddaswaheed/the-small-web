import { z } from 'zod';
import { isValidAddress, normalizeAddress } from './address.util.js';

/** A request field holding an address: normalized, then checked (400 when invalid). */
export const addressSchema = z
  .string()
  .transform(normalizeAddress)
  .refine(isValidAddress, {
    message: 'Not a valid address (expected something like lighthouse.zz)',
  });
