import { Injectable } from '@nestjs/common';
import {
  AddressTakenError,
  EmptyAfterSanitizeError,
  HtmlTooLargeError,
} from '../../common/errors/app-errors.js';
import { PeopleService } from '../people/index.js';
import { MAX_SITE_HTML_LENGTH, SitesRepository } from '../sites/index.js';
import type { PublishSiteInput } from './dto/publish-site.schema.js';
import type { PublishedSiteResponse } from './dto/published-site.response.js';
import { processPageHtml } from './html/html-processor.js';

@Injectable()
export class PublishService {
  constructor(
    private readonly people: PeopleService,
    private readonly sites: SitesRepository,
  ) {}

  /**
   * Publishes a page: the author must exist, the HTML is sanitized and must
   * still show something, and the address must be free (409 otherwise).
   */
  async publish(input: PublishSiteInput): Promise<PublishedSiteResponse> {
    const author = await this.people.getOrThrow(input.authorId);

    const page = processPageHtml(input.html, input.address);
    if (!page.hasContent) {
      throw new EmptyAfterSanitizeError();
    }
    if (page.html.length > MAX_SITE_HTML_LENGTH) {
      throw new HtmlTooLargeError(MAX_SITE_HTML_LENGTH);
    }

    const site = await this.sites.insertIfAddressFree({
      address: input.address,
      title: page.title,
      html: page.html,
      bodyText: page.bodyText,
      outboundLinks: page.outboundLinks,
      authorId: author.id,
      publishedAt: new Date(),
    });
    if (!site) {
      throw new AddressTakenError(input.address);
    }

    return {
      id: site._id.toString(),
      address: site.address,
      title: site.title,
      author: { id: author.id, name: author.name },
      publishedAt: site.publishedAt.toISOString(),
    };
  }
}
