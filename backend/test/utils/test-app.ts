import type { Type } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';

function assertTestDatabase(name: string | undefined): void {
  if (!name?.endsWith('_test')) {
    throw new Error(
      `Refusing to run e2e tests against database "${name}": its name must end in _test.`,
    );
  }
}

/**
 * Boots the real app (same global setup as main.ts) against the *_test
 * database, plus any extra modules a suite needs (such as the seed).
 */
export async function createTestApp(
  extraModules: Type[] = [],
): Promise<NestExpressApplication> {
  assertTestDatabase(process.env.MONGODB_DB_NAME);
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule, ...extraModules],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return app;
}

/**
 * Empties every collection of the test database and makes sure each model's
 * indexes exist (the unique ones are part of what the tests check). Clearing
 * rather than dropping the database needs only read-write rights, which is
 * all a typical Atlas user has. Guarded so it can never touch a real database.
 */
export async function resetDatabase(
  app: NestExpressApplication,
): Promise<void> {
  const connection = app.get<Connection>(getConnectionToken());
  assertTestDatabase(connection.db?.databaseName);
  await Promise.all(
    Object.values(connection.models).map(async (model) => {
      await model.createIndexes();
      await model.deleteMany({});
    }),
  );
}
