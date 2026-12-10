import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Site, type SiteRecord } from './schemas/site.schema.js';

/** What a page needs to render. */
export type SitePage = Pick<
  SiteRecord,
  '_id' | 'address' | 'title' | 'html' | 'authorId' | 'publishedAt'
>;

/** Enough to label a visit: no HTML, no text. */
export type SiteSummary = Pick<SiteRecord, '_id' | 'address' | 'title'>;

/** A text-search match: the text is for building a snippet, never sent whole. */
export type SiteSearchHit = Pick<
  SiteRecord,
  '_id' | 'address' | 'title' | 'bodyText' | 'authorId'
> & { score: number };

/** A site to insert; the author is given by id. */
export type NewSite = Omit<Site, 'authorId'> & { authorId: string };

/** MongoDB's duplicate-key error code (a unique index refused the write). */
const DUPLICATE_KEY = 11000;

function isDuplicateKeyError(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === DUPLICATE_KEY;
}

/**
 * The one place that reads the `sites` collection, shared by every module
 * that needs sites. Only `findPageByAddress` returns `html`.
 */
@Injectable()
export class SitesRepository {
  constructor(@InjectModel(Site.name) private readonly sites: Model<Site>) {}

  findPageByAddress(address: string): Promise<SitePage | null> {
    return this.sites
      .findOne({ address })
      .select({ address: 1, title: 1, html: 1, authorId: 1, publishedAt: 1 })
      .lean<SitePage>()
      .exec();
  }

  findSummaryByAddress(address: string): Promise<SiteSummary | null> {
    return this.sites
      .findOne({ address })
      .select({ address: 1, title: 1 })
      .lean<SiteSummary>()
      .exec();
  }

  /**
   * Sites whose title, address or text match, best first, through the
   * `site_text` index. Ties are broken by address, so the order is stable.
   */
  textSearch(query: string, limit: number): Promise<SiteSearchHit[]> {
    return this.sites
      .find({ $text: { $search: query } })
      .select({
        score: { $meta: 'textScore' },
        address: 1,
        title: 1,
        bodyText: 1,
        authorId: 1,
      })
      .sort({ score: { $meta: 'textScore' }, address: 1 })
      .limit(limit)
      .lean<SiteSearchHit[]>()
      .exec();
  }

  /**
   * Inserts a site, or returns null when its address is already taken. The
   * unique index decides, not a prior lookup, so two simultaneous publishes
   * of one address can never both succeed.
   */
  async insertIfAddressFree(site: NewSite): Promise<SiteRecord | null> {
    try {
      const created = await this.sites.create(site);
      return created.toObject<SiteRecord>();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return null;
      }
      throw error;
    }
  }
}
