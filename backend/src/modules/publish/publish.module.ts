import { Module } from '@nestjs/common';
import { PeopleModule } from '../people/index.js';
import { SitesModule } from '../sites/index.js';
import { PublishController } from './publish.controller.js';
import { PublishService } from './publish.service.js';

@Module({
  imports: [PeopleModule, SitesModule],
  controllers: [PublishController],
  providers: [PublishService],
})
export class PublishModule {}
