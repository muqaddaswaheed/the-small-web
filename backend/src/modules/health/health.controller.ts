import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
// mongoose is CommonJS: under Node's ESM loader only some names (e.g. Types)
// work as named imports. Import types with `import type`, values via default.
import mongoose, { type Connection } from 'mongoose';

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  /** The API is up and can reach MongoDB. */
  @Get()
  async check(): Promise<{ status: 'ok'; db: 'up' }> {
    const db = this.connection.db;
    if (
      this.connection.readyState !== mongoose.ConnectionStates.connected ||
      !db
    ) {
      throw new ServiceUnavailableException({ status: 'error', db: 'down' });
    }
    try {
      await db.admin().ping();
    } catch {
      throw new ServiceUnavailableException({ status: 'error', db: 'down' });
    }
    return { status: 'ok', db: 'up' };
  }
}
