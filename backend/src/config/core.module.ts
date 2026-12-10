import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { envSchema, type Env } from './env.schema.js';

/**
 * Validated configuration plus the single MongoDB connection.
 * Imported by AppModule (HTTP) and by the seed's standalone context.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        uri: config.get('MONGODB_URI', { infer: true }),
        dbName: config.get('MONGODB_DB_NAME', { infer: true }),
        serverSelectionTimeoutMS: 5_000,
        retryAttempts: 2,
        retryDelay: 1_000,
      }),
    }),
  ],
})
export class CoreModule {}
