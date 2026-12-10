// Checks that MONGODB_URI (from backend/.env or the environment) reaches a
// MongoDB server. It reports which kind of server answered, and never prints
// the connection string or its password.
import mongoose from 'mongoose';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME ?? 'small_web';

if (!uri) {
  console.error(
    'MONGODB_URI is not set. Create backend/.env from backend/.env.example first.',
  );
  process.exit(1);
}

const kind = uri.startsWith('mongodb+srv://')
  ? 'Atlas (mongodb+srv)'
  : /@?(127\.0\.0\.1|localhost)[:/]/.test(uri)
    ? 'local'
    : 'remote';

const secrets = [uri];
try {
  const { password } = new URL(uri);
  if (password) secrets.push(password, decodeURIComponent(password));
} catch {
  // Not parseable as a URL; the driver will report the problem below.
}
const redact = (text) =>
  secrets.reduce((out, secret) => out.split(secret).join('***'), String(text));

try {
  const connection = await mongoose
    .createConnection(uri, { dbName, serverSelectionTimeoutMS: 8_000 })
    .asPromise();
  await connection.db.admin().ping();
  console.log(`OK: reached ${kind} MongoDB, database "${dbName}".`);
  await connection.close();
} catch (error) {
  console.error(
    `FAILED to reach ${kind} MongoDB: ${error?.name ?? 'Error'}: ${redact(error?.message)}`,
  );
  process.exit(1);
}
