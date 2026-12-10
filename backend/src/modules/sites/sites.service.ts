import { Injectable } from '@nestjs/common';
import { SiteNotFoundError } from '../../common/errors/app-errors.js';
import { PeopleService } from '../people/index.js';
import { toSiteResponse, type SiteResponse } from './dto/site.response.js';
import { SitesRepository } from './sites.repository.js';

@Injectable()
export class SitesService {
  constructor(
    private readonly sites: SitesRepository,
    private readonly people: PeopleService,
  ) {}

  /** The site at a normalized address, or 404 `SITE_NOT_FOUND` (the "Nowhere" page). */
  async getByAddress(address: string): Promise<SiteResponse> {
    const site = await this.sites.findPageByAddress(address);
    if (!site) {
      throw new SiteNotFoundError(address);
    }
    const authorId = site.authorId.toString();
    const authors = await this.people.findByIds([authorId]);
    return toSiteResponse(site, authors.get(authorId));
  }
}
