import { envSchema } from './env.schema.js';

const LOCAL_URI = 'mongodb://127.0.0.1:27017';

describe('envSchema', () => {
  it('applies defaults when only MONGODB_URI is given', () => {
    expect(envSchema.parse({ MONGODB_URI: LOCAL_URI })).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      MONGODB_URI: LOCAL_URI,
      MONGODB_DB_NAME: 'small_web',
      CORS_ORIGINS: ['http://localhost:3000'],
    });
  });

  it('rejects a missing MONGODB_URI', () => {
    expect(envSchema.safeParse({}).success).toBe(false);
  });

  it('rejects a URI that is not a MongoDB connection string', () => {
    expect(
      envSchema.safeParse({ MONGODB_URI: 'http://localhost:27017' }).success,
    ).toBe(false);
  });

  it('accepts an Atlas SRV connection string', () => {
    const uri = 'mongodb+srv://user:secret@cluster0.example.mongodb.net/';
    expect(envSchema.parse({ MONGODB_URI: uri }).MONGODB_URI).toBe(uri);
  });

  it('coerces PORT from the string the environment provides', () => {
    expect(envSchema.parse({ MONGODB_URI: LOCAL_URI, PORT: '5000' }).PORT).toBe(
      5000,
    );
  });

  it('splits and trims CORS_ORIGINS', () => {
    const env = envSchema.parse({
      MONGODB_URI: LOCAL_URI,
      CORS_ORIGINS: 'http://localhost:3000, https://example.test ,',
    });
    expect(env.CORS_ORIGINS).toEqual([
      'http://localhost:3000',
      'https://example.test',
    ]);
  });

  it('rejects an invalid database name', () => {
    expect(
      envSchema.safeParse({ MONGODB_URI: LOCAL_URI, MONGODB_DB_NAME: 'a b' })
        .success,
    ).toBe(false);
  });
});
