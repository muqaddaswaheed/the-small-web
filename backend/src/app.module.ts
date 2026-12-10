import { Module } from '@nestjs/common';
import { CoreModule } from './config/core.module.js';
import { FEATURE_MODULES } from './modules/index.js';

@Module({
  imports: [CoreModule, ...FEATURE_MODULES],
})
export class AppModule {}
