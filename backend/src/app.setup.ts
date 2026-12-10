import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { HttpErrorFilter } from './common/filters/http-error.filter.js';
import { createValidationPipe } from './common/validation/validation.pipe.js';
import type { Env } from './config/env.schema.js';

/** Request bodies above this size are rejected (a site's HTML is capped well below it). */
export const JSON_BODY_LIMIT = '256kb';

/**
 * Global HTTP configuration, shared by main.ts and the e2e tests so that
 * tests exercise exactly the app that runs in production.
 */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.setGlobalPrefix('api');
  app.use(helmet());
  app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }) });
  app.useBodyParser('json', { limit: JSON_BODY_LIMIT });
  // Validates every @Body/@Query/@Param that declares a Zod `schema`.
  app.useGlobalPipes(createValidationPipe());
  // One error shape for every response: { statusCode, error, code, message }.
  app.useGlobalFilters(new HttpErrorFilter());
  app.enableShutdownHooks();
}
