import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { Env } from '../config/env.schema.js';
import { SeedModule } from './seed.module.js';
import { SeedService, type SeedReport } from './seed.service.js';

/**
 * `npm run seed` (idempotent) or `npm run seed:reset` (delete all people,
 * sites and visits first). Uses the database in backend/.env.
 */
function printReport(report: SeedReport): void {
  for (const [collection, counts] of Object.entries(report)) {
    console.log(
      `  ${collection.padEnd(7)} inserted ${String(counts.inserted).padStart(3)}` +
        `   updated ${String(counts.updated).padStart(3)}` +
        `   unchanged ${String(counts.unchanged).padStart(3)}`,
    );
  }
}

async function main(): Promise<void> {
  const reset = process.argv.includes('--reset');
  if (
    reset &&
    process.env.NODE_ENV === 'production' &&
    !process.argv.includes('--force')
  ) {
    console.error(
      'Refusing to reset with NODE_ENV=production. Add --force if you mean it.',
    );
    process.exitCode = 1;
    return;
  }

  const app = await NestFactory.createApplicationContext(SeedModule, {
    logger: ['error', 'warn'],
  });
  try {
    const database = app
      .get<ConfigService<Env, true>>(ConfigService)
      .get('MONGODB_DB_NAME', { infer: true });
    console.log(
      `${reset ? 'Resetting and seeding' : 'Seeding'} database "${database}"`,
    );
    printReport(await app.get(SeedService).run({ reset }));
  } finally {
    await app.close();
  }
}

await main();
