import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { Person } from '../modules/people/index.js';
import { processPageHtml } from '../modules/publish/index.js';
import { Site } from '../modules/sites/index.js';
import { Visit } from '../modules/visits/index.js';
import { SEED_PEOPLE } from './data/people.data.js';
import { SEED_SITES } from './data/sites/index.js';
import { SEED_TRAILS } from './data/trails.data.js';
import { generateVisits } from './data/visit-generator.js';
import { seedId } from './seed-ids.js';

export interface UpsertCounts {
  inserted: number;
  updated: number;
  unchanged: number;
}

export interface SeedReport {
  people: UpsertCounts;
  sites: UpsertCounts;
  visits: UpsertCounts;
}

/** Creation time recorded on seeded people (fixed, so runs are identical). */
const SEED_PEOPLE_CREATED_AT = new Date('2026-11-01T00:00:00.000Z');

function countsOf(result: {
  upsertedCount: number;
  matchedCount: number;
  modifiedCount: number;
}): UpsertCounts {
  return {
    inserted: result.upsertedCount,
    updated: result.modifiedCount,
    unchanged: result.matchedCount - result.modifiedCount,
  };
}

/**
 * Seeds people, sites and an hour of visits. Idempotent: everything is
 * upserted by its natural key (slug, address, seedKey) with deterministic
 * ids, so a second run inserts nothing and changes nothing. Timestamps are
 * fixed rather than "now" for the same reason.
 */
@Injectable()
export class SeedService {
  constructor(
    @InjectModel(Person.name) private readonly people: Model<Person>,
    @InjectModel(Site.name) private readonly sites: Model<Site>,
    @InjectModel(Visit.name) private readonly visits: Model<Visit>,
  ) {}

  /** With `reset`, all people, sites and visits are deleted first, so only seed data remains. */
  async run(options: { reset?: boolean } = {}): Promise<SeedReport> {
    // The upserts rely on the unique indexes, so make sure they exist first.
    await this.people.syncIndexes();
    await this.sites.syncIndexes();
    await this.visits.syncIndexes();

    if (options.reset) {
      await this.visits.deleteMany({});
      await this.sites.deleteMany({});
      await this.people.deleteMany({});
    }

    const people = await this.seedPeople();
    const personIds = await this.personIdsBySlug();
    const sites = await this.seedSites(personIds);
    const visits = await this.seedVisits(personIds);
    return { people, sites, visits };
  }

  private async seedPeople(): Promise<UpsertCounts> {
    const result = await this.people.bulkWrite(
      SEED_PEOPLE.map((person) => ({
        updateOne: {
          filter: { slug: person.slug },
          update: {
            $set: { name: person.name },
            $setOnInsert: {
              _id: seedId(`person:${person.slug}`),
              createdAt: SEED_PEOPLE_CREATED_AT,
              updatedAt: SEED_PEOPLE_CREATED_AT,
            },
          },
          upsert: true,
        },
      })),
      { timestamps: false },
    );
    return countsOf(result);
  }

  /** Looked up rather than assumed: a person created before the seed keeps their own id. */
  private async personIdsBySlug(): Promise<Map<string, Types.ObjectId>> {
    const people = await this.people
      .find({ slug: { $in: SEED_PEOPLE.map((person) => person.slug) } })
      .select({ slug: 1 })
      .lean<{ _id: Types.ObjectId; slug: string }[]>()
      .exec();
    return new Map(people.map((person) => [person.slug, person._id]));
  }

  private async seedSites(
    personIds: Map<string, Types.ObjectId>,
  ): Promise<UpsertCounts> {
    const operations = SEED_SITES.map((site) => {
      // Exactly what publishing does: sanitize, then derive title, text and links.
      const page = processPageHtml(site.html, site.address);
      const authorId = personIds.get(site.authorSlug);
      if (!page.hasContent || !authorId) {
        throw new Error(`Seed site ${site.address} is empty or has no author`);
      }
      const publishedAt = new Date(site.publishedAt);
      return {
        updateOne: {
          filter: { address: site.address },
          update: {
            $set: {
              title: page.title,
              html: page.html,
              bodyText: page.bodyText,
              outboundLinks: page.outboundLinks,
              authorId,
              publishedAt,
            },
            $setOnInsert: {
              _id: seedId(`site:${site.address}`),
              createdAt: publishedAt,
              updatedAt: publishedAt,
            },
          },
          upsert: true,
        },
      };
    });
    return countsOf(
      await this.sites.bulkWrite(operations, { timestamps: false }),
    );
  }

  private async seedVisits(
    personIds: Map<string, Types.ObjectId>,
  ): Promise<UpsertCounts> {
    const generated = generateVisits(SEED_TRAILS);

    // Whether a visit found a site is a fact about the database, as it is
    // when the API records a visit.
    const addresses = [...new Set(generated.map((visit) => visit.address))];
    const sites = await this.sites
      .find({ address: { $in: addresses } })
      .select({ address: 1, title: 1 })
      .lean<{ _id: Types.ObjectId; address: string; title: string }[]>()
      .exec();
    const siteByAddress = new Map(sites.map((site) => [site.address, site]));

    const operations = generated.map((visit) => {
      const site = siteByAddress.get(visit.address);
      const personId = personIds.get(visit.personSlug);
      if (!personId) {
        throw new Error(`Seed visit ${visit.seedKey} has an unknown person`);
      }
      return {
        updateOne: {
          filter: { seedKey: visit.seedKey },
          update: {
            $set: {
              personId,
              address: visit.address,
              siteId: site?._id ?? null,
              title: site?.title ?? null,
              found: site !== undefined,
              via: visit.via,
              referrer: visit.referrer,
              at: visit.at,
            },
            $setOnInsert: { _id: seedId(`visit:${visit.seedKey}`) },
          },
          upsert: true,
        },
      };
    });
    return countsOf(
      await this.visits.bulkWrite(operations, { timestamps: false }),
    );
  }
}
