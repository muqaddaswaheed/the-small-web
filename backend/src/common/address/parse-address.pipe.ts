import { Injectable, type PipeTransform } from '@nestjs/common';
import { InvalidAddressError } from '../errors/app-errors.js';
import { parseAddress } from './address.util.js';

/** Turns an `:address` path parameter into a normalized address, or answers 400 `INVALID_ADDRESS`. */
@Injectable()
export class ParseAddressPipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    const address = typeof value === 'string' ? parseAddress(value) : null;
    if (address === null) {
      throw new InvalidAddressError();
    }
    return address;
  }
}
