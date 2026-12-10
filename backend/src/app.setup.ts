import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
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
  app.enableShutdownHooks();
}
