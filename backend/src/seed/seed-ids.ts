import { createHash } from 'node:crypto';
import mongoose from 'mongoose';

/**
 * A deterministic ObjectId for a seed key such as `person:muqaddas`: the
 * first 12 bytes of its SHA-256. The same key gives the same id on every run
 * and every machine.
 */
export function seedId(key: string): mongoose.Types.ObjectId {
  const bytes = createHash('sha256').update(key).digest().subarray(0, 12);
  return new mongoose.Types.ObjectId(bytes);
}
