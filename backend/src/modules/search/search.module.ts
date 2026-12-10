import { Module } from '@nestjs/common';
import { PeopleModule } from '../people/index.js';
import { SitesModule } from '../sites/index.js';
import { SearchController } from './search.controller.js';
import { SearchService } from './search.service.js';

@Module({
  imports: [SitesModule, PeopleModule],
  controllers: [SearchController],
  providers: [SearchService],
})
export class SearchModule {}
