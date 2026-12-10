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

/** Boots the real app (same global setup as main.ts) against the *_test database. */
export async function createTestApp(): Promise<NestExpressApplication> {
  assertTestDatabase(process.env.MONGODB_DB_NAME);
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return app;
}

/** Drops the test database. Guarded so it can never touch a real one. */
export async function resetDatabase(app: NestExpressApplication): Promise<void> {
  const connection = app.get<Connection>(getConnectionToken());
  assertTestDatabase(connection.db?.databaseName);
  await connection.dropDatabase();
}
