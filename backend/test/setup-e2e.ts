import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Use the same MongoDB server as development (backend/.env when present,
// otherwise the local default), but always a separate *_test database.
const envFile = resolve(import.meta.dirname, '..', '.env');
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}
process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017';
process.env.MONGODB_DB_NAME = 'small_web_test';
process.env.NODE_ENV = 'test';
