import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { Types } from 'mongoose';

export const PERSON_SLUG_PATTERN = /^[a-z0-9-]{2,40}$/;

/** Someone who browses and publishes. There are no accounts: people are picked from a list. */
@Schema({ collection: 'people', timestamps: true, versionKey: false })
export class Person {
  /** Natural key, such as `muqaddas`; the seed upserts by it. */
  @Prop({
    type: String,
    required: true,
    unique: true,
    match: PERSON_SLUG_PATTERN,
  })
  slug: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 60,
  })
  name: string;
}

export const PersonSchema = SchemaFactory.createForClass(Person);
PersonSchema.index({ name: 1 });

/** A person as read with `.lean()`. */
export type PersonRecord = Person & { _id: Types.ObjectId };
