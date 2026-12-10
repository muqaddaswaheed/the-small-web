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
