import {
  Injectable,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';
import { InvalidIdError } from '../errors/app-errors.js';

/** A MongoDB ObjectId as 24 hexadecimal characters. */
export const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

/** Checks an id path parameter (such as `:personId`), or answers 400 `INVALID_ID`. */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<unknown, string> {
  transform(value: unknown, metadata: ArgumentMetadata): string {
    if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
      throw new InvalidIdError(metadata.data ?? 'id');
    }
    return value.toLowerCase();
  }
}
