import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { type Types } from 'mongoose';
import {
  ADDRESS_PATTERN,
  MAX_ADDRESS_LENGTH,
} from '../../../common/address/address.util.js';
import { VISIT_VIAS, type VisitVia } from '../visit-via.js';

/**
 * One arrival of a person at an address. History is a query over visits,
 * newest first; nothing else stores it.
 */
@Schema({ collection: 'visits', versionKey: false })
export class Visit {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Person', required: true })
  personId: Types.ObjectId;

  /** The address asked for, whether or not a site lives there. */
  @Prop({
    type: String,
    required: true,
    maxlength: MAX_ADDRESS_LENGTH,
    match: ADDRESS_PATTERN,
  })
  address: string;

  /** The site found at the time of the visit; null for Nowhere. */
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Site', default: null })
  siteId: Types.ObjectId | null;

  /** The site's title at the time, so history rows need no join. */
  @Prop({ type: String, default: null })
  title: string | null;

  /** False when nothing lived at the address (the Nowhere page). */
  @Prop({ type: Boolean, required: true })
  found: boolean;

  @Prop({ type: String, required: true, enum: VISIT_VIAS })
  via: VisitVia;

  /** The address of the page the followed link was on. */
  @Prop({
    type: String,
    default: null,
    maxlength: MAX_ADDRESS_LENGTH,
    match: ADDRESS_PATTERN,
  })
  referrer: string | null;

  /** Set by the server when the visit is recorded. */
  @Prop({ type: Date, required: true })
  at: Date;

  /** Only on seeded visits: the key that makes seeding idempotent. */
  @Prop({ type: String })
  seedKey?: string;
}

export const VisitSchema = SchemaFactory.createForClass(Visit);
// History pages: newest first, with _id as the tie-breaker for a stable cursor.
VisitSchema.index({ personId: 1, at: -1, _id: -1 });
VisitSchema.index(
  { seedKey: 1 },
  { unique: true, partialFilterExpression: { seedKey: { $exists: true } } },
);

/** A visit as read with `.lean()`. */
export type VisitRecord = Visit & { _id: Types.ObjectId };
