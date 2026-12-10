import { Injectable } from '@nestjs/common';
import { PeopleService } from '../people/index.js';
import { SitesRepository } from '../sites/index.js';
import type { SearchQuery } from './dto/search.schema.js';
import type { SearchResponse } from './dto/search-result.response.js';
import { buildSnippet, highlightRanges, parseQuery } from './snippet.js';

@Injectable()
export class SearchService {
  constructor(
    private readonly sites: SitesRepository,
    private readonly people: PeopleService,
  ) {}

  /** Every site by what is written in it (and its title and address), best match first. */
  async search({ q, limit }: SearchQuery): Promise<SearchResponse> {
    const hits = await this.sites.textSearch(q, limit);
    const authors = await this.people.findByIds(
      hits.map((hit) => hit.authorId.toString()),
    );
    const parsed = parseQuery(q);

    return {
      query: q,
      results: hits.map((hit) => {
        const authorId = hit.authorId.toString();
        const snippet = buildSnippet(hit.bodyText, parsed);
        return {
          address: hit.address,
          title: hit.title,
          titleHighlights: highlightRanges(hit.title, parsed.stems),
          author: {
            id: authorId,
            name: authors.get(authorId)?.name ?? 'Unknown author',
          },
          snippet: snippet.text,
          highlights: snippet.highlights,
          score: Math.round(hit.score * 1000) / 1000,
        };
      }),
    };
  }
}
