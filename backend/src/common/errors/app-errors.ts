import { HttpException, HttpStatus } from '@nestjs/common';
import { STATUS_CODES } from 'node:http';

/**
 * Every error response has this shape. `code` is stable and meant for the
 * frontend to branch on; `message` is for people.
 */
export interface ErrorBody {
  statusCode: number;
  error: string;
  code: string;
  message: string | string[];
  [detail: string]: unknown;
}

/** The standard reason phrase for a status: 404 → "Not Found". */
export function reasonPhrase(status: number): string {
  return STATUS_CODES[status] ?? 'Error';
}

/** A code derived from the reason phrase, for errors without a specific one: 404 → "NOT_FOUND". */
export function defaultErrorCode(status: number): string {
  return reasonPhrase(status)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_');
}

export function errorBody(
  status: number,
  message: string | string[],
  code = defaultErrorCode(status),
  details: Record<string, unknown> = {},
): ErrorBody {
  return {
    ...details,
    statusCode: status,
    error: reasonPhrase(status),
    code,
    message,
  };
}

/** An HTTP error with a machine-readable `code` and optional extra fields. */
export class AppError extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: string,
    message: string | string[],
    details: Record<string, unknown> = {},
  ) {
    super(errorBody(status, message, code, details), status);
  }
}

export class ValidationFailedError extends AppError {
  constructor(messages: string[]) {
    super(HttpStatus.BAD_REQUEST, 'VALIDATION_FAILED', messages);
  }
}

export class InvalidAddressError extends AppError {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      'INVALID_ADDRESS',
      'Not a valid address (expected something like lighthouse.zz)',
    );
  }
}

export class InvalidIdError extends AppError {
  constructor(field: string) {
    super(HttpStatus.BAD_REQUEST, 'INVALID_ID', `${field} is not a valid id`);
  }
}

export class InvalidCursorError extends AppError {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      'INVALID_CURSOR',
      'The cursor is not valid; start again from the first page',
    );
  }
}

export class PersonNotFoundError extends AppError {
  constructor(personId: string) {
    super(
      HttpStatus.NOT_FOUND,
      'PERSON_NOT_FOUND',
      `No person with id ${personId}`,
      { personId },
    );
  }
}

/** The "Nowhere" answer: a valid address with no site published at it. */
export class SiteNotFoundError extends AppError {
  constructor(address: string) {
    super(
      HttpStatus.NOT_FOUND,
      'SITE_NOT_FOUND',
      `Nothing lives at ${address}`,
      {
        address,
      },
    );
  }
}

export class DatabaseUnavailableError extends AppError {
  constructor() {
    super(
      HttpStatus.SERVICE_UNAVAILABLE,
      'DATABASE_UNAVAILABLE',
      'The database cannot be reached',
    );
  }
}
