import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Model } from 'mongoose';
import { Person } from '../../src/modules/people/index.js';
import { Site } from '../../src/modules/sites/index.js';
import { Visit, type VisitVia } from '../../src/modules/visits/index.js';

function modelOf<T>(app: NestExpressApplication, name: string): Model<T> {
  return app.get<Model<T>>(getModelToken(name));
}

/** Inserts a person and returns their id. */
export async function insertPerson(
  app: NestExpressApplication,
  person: { slug: string; name: string },
): Promise<string> {
  const created = await modelOf<Person>(app, Person.name).create(person);
  return created._id.toString();
}

/** Inserts a site directly (bypassing publish) and returns its id. */
export async function insertSite(
  app: NestExpressApplication,
  site: { address: string; title: string; authorId: string; html?: string },
): Promise<string> {
  const html = site.html ?? `<h1>${site.title}</h1><p>Some prose.</p>`;
  const created = await modelOf<Site>(app, Site.name).create({
    ...site,
    html,
    bodyText: html.replace(/<[^>]+>/g, ' '),
    outboundLinks: [],
    publishedAt: new Date('2026-12-01T08:00:00.000Z'),
  });
  return created._id.toString();
}

/** Inserts visits for one person, each at the given time, and returns their ids in input order. */
export async function insertVisits(
  app: NestExpressApplication,
  personId: string,
  visits: { address: string; at: Date; via?: VisitVia }[],
): Promise<string[]> {
  const created = await modelOf<Visit>(app, Visit.name).insertMany(
    visits.map((visit) => ({
      personId,
      address: visit.address,
      at: visit.at,
      via: visit.via ?? 'typed',
      found: false,
      siteId: null,
      title: null,
      referrer: null,
    })),
  );
  return created.map((visit) => visit._id.toString());
}
