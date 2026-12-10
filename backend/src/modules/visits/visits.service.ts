import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { InvalidCursorError } from '../../common/errors/app-errors.js';
import { PeopleService } from '../people/index.js';
import { SitesRepository } from '../sites/index.js';
import type { ListVisitsQuery } from './dto/list-visits.schema.js';
import type { RecordVisitInput } from './dto/record-visit.schema.js';
import {
  toVisitResponse,
  type VisitPage,
  type VisitResponse,
} from './dto/visit.response.js';
import { decodeHistoryCursor, encodeHistoryCursor } from './history-cursor.js';
import { Visit, type VisitRecord } from './schemas/visit.schema.js';

@Injectable()
export class VisitsService {
  constructor(
    @InjectModel(Visit.name) private readonly visits: Model<Visit>,
    private readonly people: PeopleService,
    private readonly sites: SitesRepository,
  ) {}

  /**
   * Records that a person arrived at an address. The server decides the time,
   * whether a site lives there, and its title, so a client can't forge them.
   */
  async record(
    personId: string,
    input: RecordVisitInput,
  ): Promise<VisitResponse> {
    await this.people.getOrThrow(personId);
    const site = await this.sites.findSummaryByAddress(input.address);

    const visit = await this.visits.create({
      personId,
      address: input.address,
      via: input.via,
      referrer: input.referrer,
      found: site !== null,
      siteId: site?._id ?? null,
      title: site?.title ?? null,
      at: new Date(),
    });
    return toVisitResponse(visit.toObject<VisitRecord>());
  }

  /**
   * One page of a person's history, newest first. Keyset pagination on
   * `(at, _id)`: new visits never shift older pages, so scrolling down never
   * shows a row twice or skips one.
   */
  async list(personId: string, query: ListVisitsQuery): Promise<VisitPage> {
    await this.people.getOrThrow(personId);

    let olderThan = {};
    if (query.cursor !== undefined) {
      const cursor = decodeHistoryCursor(query.cursor);
      if (!cursor) {
        throw new InvalidCursorError();
      }
      olderThan = {
        $or: [
          { at: { $lt: cursor.at } },
          { at: cursor.at, _id: { $lt: cursor.id } },
        ],
      };
    }

    // One extra row tells us whether an older page exists, without counting.
    const rows = await this.visits
      .find({ personId, ...olderThan })
      .sort({ at: -1, _id: -1 })
      .limit(query.limit + 1)
      .lean<VisitRecord[]>()
      .exec();

    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    const nextCursor =
      rows.length > query.limit && last
        ? encodeHistoryCursor({ at: last.at, id: last._id.toString() })
        : null;

    return { items: items.map(toVisitResponse), nextCursor };
  }
}
