import { Controller, Get, Query } from '@nestjs/common';
import { searchQuerySchema, type SearchQuery } from './dto/search.schema.js';
import type { SearchResponse } from './dto/search-result.response.js';
import { SearchService } from './search.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  search(
    @Query({ schema: searchQuerySchema }) query: SearchQuery,
  ): Promise<SearchResponse> {
    return this.searchService.search(query);
  }
}
