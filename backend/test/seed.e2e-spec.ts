import { getModelToken } from '@nestjs/mongoose';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Model } from 'mongoose';
import request from 'supertest';
import { Person } from '../src/modules/people/index.js';
import { Site } from '../src/modules/sites/index.js';
import { Visit } from '../src/modules/visits/index.js';
import { SeedModule, SeedService } from '../src/seed/index.js';
import { insertPerson, insertSite } from './utils/fixtures.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

describe('seed', () => {
  let app: NestExpressApplication;
  let seed: SeedService;

  beforeAll(async () => {
    app = await createTestApp([SeedModule]);
    seed = app.get(SeedService);
  });

  beforeEach(async () => {
    await resetDatabase(app);
  });

  afterAll(async () => {
    await app?.close();
  });

  /** Everything the seed wrote, in a stable order, ids included. */
  async function snapshot() {
    const model = <T>(name: string) => app.get<Model<T>>(getModelToken(name));
    const [people, sites, visits] = await Promise.all([
      model<Person>(Person.name).find().sort({ slug: 1 }).lean().exec(),
      model<Site>(Site.name).find().sort({ address: 1 }).lean().exec(),
      model<Visit>(Visit.name).find().sort({ seedKey: 1 }).lean().exec(),
    ]);
    return { people, sites, visits };
  }

  it('fills an empty database with 5 people, 10 sites and about an hour of visits', async () => {
    const report = await seed.run();

    expect(report.people).toEqual({ inserted: 5, updated: 0, unchanged: 0 });
    expect(report.sites).toEqual({ inserted: 10, updated: 0, unchanged: 0 });
    expect(report.visits.inserted).toBe(90);
  });

  it('changes nothing when run a second time', async () => {
    await seed.run();
    const before = await snapshot();

    const report = await seed.run();

    expect(report).toEqual({
      people: { inserted: 0, updated: 0, unchanged: 5 },
      sites: { inserted: 0, updated: 0, unchanged: 10 },
      visits: { inserted: 0, updated: 0, unchanged: 90 },
    });
    expect(await snapshot()).toEqual(before);
  });

  it('writes the same ids and content after a reset', async () => {
    await seed.run({ reset: true });
    const first = await snapshot();

    await seed.run({ reset: true });

    expect(await snapshot()).toEqual(first);
  });

  it('with --reset, removes anything that is not seed data', async () => {
    const strangerId = await insertPerson(app, {
      slug: 'stranger',
      name: 'Stranger',
    });
    await insertSite(app, {
      address: 'leftover.zz',
      title: 'Leftover',
      authorId: strangerId,
    });

    await seed.run({ reset: true });

    await request(app.getHttpServer())
      .get('/api/sites/leftover.zz')
      .expect(404);
    const people = await request(app.getHttpServer())
      .get('/api/people')
      .expect(200);
    expect(
      people.body.map((person: { slug: string }) => person.slug).sort(),
    ).toEqual(['abdullah', 'ali', 'ayesha', 'muqaddas', 'waniya']);
  });

  it('without --reset, keeps other data and the ids of people who already existed', async () => {
    const muqaddasId = await insertPerson(app, {
      slug: 'muqaddas',
      name: 'Muqaddas',
    });
    const strangerId = await insertPerson(app, {
      slug: 'stranger',
      name: 'Stranger',
    });

    const report = await seed.run();

    expect(report.people).toEqual({ inserted: 4, updated: 0, unchanged: 1 });
    const people = await request(app.getHttpServer())
      .get('/api/people')
      .expect(200);
    const ids = people.body.map((person: { id: string }) => person.id);
    expect(ids).toContain(muqaddasId);
    expect(ids).toContain(strangerId);
  });

  it('is served by the API like any published data', async () => {
    await seed.run();
    const server = app.getHttpServer();

    const site = await request(server)
      .get('/api/sites/saltmarsh.zz')
      .expect(200);
    expect(site.body).toMatchObject({
      address: 'saltmarsh.zz',
      title: 'Saltmarsh at Low Tide',
      author: { name: 'Waniya' },
    });
    expect(site.body.html).not.toMatch(/<script/i);

    const people = await request(server).get('/api/people').expect(200);
    const muqaddas = people.body.find(
      (person: { slug: string }) => person.slug === 'muqaddas',
    );
    const history = await request(server)
      .get(`/api/people/${muqaddas.id}/visits?limit=100`)
      .expect(200);

    const items: { address: string; found: boolean; at: string }[] =
      history.body.items;
    expect(items).toHaveLength(35);
    // Newest first, and the broken links were visited and recorded as Nowhere.
    const times = items.map((item) => Date.parse(item.at));
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(items.some((item) => !item.found)).toBe(true);
  });
});
