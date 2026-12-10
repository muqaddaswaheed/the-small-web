import {
  StandardSchemaValidationPipe,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';
import { ValidationFailedError } from '../errors/app-errors.js';

type Issues = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0];

/** One readable line per problem, prefixed with the field: `via: Invalid option: …`. */
export function formatIssues(issues: Issues): string[] {
  return issues.map((issue) => {
    const path = (issue.path ?? [])
      .map((segment) =>
        typeof segment === 'object' ? String(segment.key) : String(segment),
      )
      .join('.');
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}

/**
 * Validates every route parameter that declares a Zod `schema`
 * (`@Body({ schema })`, `@Query({ schema })`) and answers 400
 * `VALIDATION_FAILED`. Parameters without a schema pass through untouched.
 */
export function createValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      new ValidationFailedError(formatIssues(issues)),
  });
}
