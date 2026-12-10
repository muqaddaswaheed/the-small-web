import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { type Types } from 'mongoose';
import {
  ADDRESS_PATTERN,
  MAX_ADDRESS_LENGTH,
} from '../../../common/address/address.util.js';

export const MAX_SITE_HTML_LENGTH = 100_000;
export const MAX_SITE_TITLE_LENGTH = 200;

/** One published page. Sites are immutable: there is no edit or delete. */
@Schema({ collection: 'sites', timestamps: true, versionKey: false })
export class Site {
  /** Normalized address, unique: the unique index is what makes duplicate publishing safe under races. */
  @Prop({
    type: String,
    required: true,
    unique: true,
    maxlength: MAX_ADDRESS_LENGTH,
    match: ADDRESS_PATTERN,
  })
  address: string;

  /** From `<title>`, else the first `<h1>`, else the address. */
  @Prop({ type: String, required: true, maxlength: MAX_SITE_TITLE_LENGTH })
  title: string;

  /** Sanitized HTML. Only the single-site read returns it. */
  @Prop({ type: String, required: true, maxlength: MAX_SITE_HTML_LENGTH })
  html: string;

  /** Plain text derived from `html`, for search and snippets. */
  @Prop({ type: String, default: '' })
  bodyText: string;

  /** Normalized addresses this page links to; they may point nowhere. */
  @Prop({ type: [String], default: [] })
  outboundLinks: string[];

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Person', required: true })
  authorId: Types.ObjectId;

  @Prop({ type: Date, required: true })
  publishedAt: Date;
}

export const SiteSchema = SchemaFactory.createForClass(Site);
SiteSchema.index(
  { title: 'text', address: 'text', bodyText: 'text' },
  {
    name: 'site_text',
    weights: { title: 5, address: 3, bodyText: 1 },
    default_language: 'english',
  },
);

/** A site as read with `.lean()`. */
export type SiteRecord = Site & { _id: Types.ObjectId };
