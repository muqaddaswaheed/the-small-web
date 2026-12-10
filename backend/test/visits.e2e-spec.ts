import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { insertPerson, insertSite, insertVisits } from './utils/fixtures.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

const UNKNOWN_PERSON_ID = '64b7f0c2a1b2c3d4e5f60718';

describe('visits and history', () => {
  let app: NestExpressApplication;
  let muqaddasId: string;
  let waniyaId: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(app);
    muqaddasId = await insertPerson(app, {
      slug: 'muqaddas',
      name: 'Muqaddas',
    });
    waniyaId = await insertPerson(app, {
      slug: 'waniya',
      name: 'Waniya',
    });
    await insertSite(app, {
      address: 'lighthouse.zz',
      title: 'Lighthouse Log',
      authorId: waniyaId,
    });
  });

  afterAll(async () => {
    await app?.close();
  });

  function postVisit(personId: string, body: unknown) {
    return request(app.getHttpServer())
      .post(`/api/people/${personId}/visits`)
      .send(body as object);
  }

  function getHistory(personId: string, query = '') {
    return request(app.getHttpServer()).get(
      `/api/people/${personId}/visits${query}`,
    );
  }

  describe('POST /api/people/:personId/visits', () => {
    it('records a visit to a site, with the title the server looked up', async () => {
      const before = Date.now();
      const response = await postVisit(muqaddasId, {
        address: 'lighthouse.zz',
        via: 'typed',
      }).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        address: 'lighthouse.zz',
        title: 'Lighthouse Log',
        found: true,
        via: 'typed',
        referrer: null,
        at: expect.any(String),
      });
      const at = Date.parse(response.body.at);
      expect(at).toBeGreaterThanOrEqual(before - 1_000);
      expect(at).toBeLessThanOrEqual(Date.now() + 1_000);
    });

    it('records a visit to Nowhere as not found', async () => {
      const response = await postVisit(muqaddasId, {
        address: 'foghorn.zz',
        via: 'link',
        referrer: 'lighthouse.zz',
      }).expect(201);

      expect(response.body).toMatchObject({
        address: 'foghorn.zz',
        title: null,
        found: false,
        via: 'link',
        referrer: 'lighthouse.zz',
      });
    });

    it('normalizes the address and the referrer', async () => {
      const response = await postVisit(muqaddasId, {
        address: ' LightHouse.ZZ/ ',
        via: 'link',
        referrer: 'Ferry.ZZ',
      }).expect(201);

      expect(response.body).toMatchObject({
        address: 'lighthouse.zz',
        referrer: 'ferry.zz',
        found: true,
      });
    });

    it.each([
      ['an invalid address', { address: 'not an address', via: 'typed' }],
      ['an unknown via', { address: 'lighthouse.zz', via: 'teleport' }],
      ['a missing via', { address: 'lighthouse.zz' }],
      [
        'an invalid referrer',
        { address: 'lighthouse.zz', via: 'link', referrer: 'x' },
      ],
      [
        'a client-supplied found',
        { address: 'ghost.zz', via: 'typed', found: true },
      ],
    ])('rejects %s with 400 VALIDATION_FAILED', async (_label, body) => {
      const response = await postVisit(muqaddasId, body).expect(400);
      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: expect.any(Array),
      });
    });

    it('rejects malformed JSON with 400', async () => {
      const response = await request(app.getHttpServer())
        .post(`/api/people/${muqaddasId}/visits`)
        .set('Content-Type', 'application/json')
        .send('{"address": ')
        .expect(400);
      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'BAD_REQUEST',
      });
    });

    it('answers 400 INVALID_ID for a malformed person id and 404 PERSON_NOT_FOUND for an unknown one', async () => {
      const body = { address: 'lighthouse.zz', via: 'typed' };
      const malformed = await postVisit('not-an-id', body).expect(400);
      expect(malformed.body.code).toBe('INVALID_ID');

      const unknown = await postVisit(UNKNOWN_PERSON_ID, body).expect(404);
      expect(unknown.body.code).toBe('PERSON_NOT_FOUND');
    });
  });

  describe('GET /api/people/:personId/visits', () => {
    it('shows each person only their own history', async () => {
      await postVisit(muqaddasId, {
        address: 'lighthouse.zz',
        via: 'typed',
      }).expect(201);
      await postVisit(waniyaId, { address: 'foghorn.zz', via: 'typed' }).expect(
        201,
      );

      const waniya = await getHistory(waniyaId).expect(200);
      expect(
        waniya.body.items.map((visit: { address: string }) => visit.address),
      ).toEqual(['foghorn.zz']);

      const muqaddas = await getHistory(muqaddasId).expect(200);
      expect(
        muqaddas.body.items.map((visit: { address: string }) => visit.address),
      ).toEqual(['lighthouse.zz']);
    });

    it('pages through history newest first, with no duplicates or gaps', async () => {
      const start = Date.parse('2026-12-01T09:00:00.000Z');
      const visits = Array.from({ length: 35 }, (_, i) => ({
        address: `page-${i}.zz`,
        // Visits 4 and 5 share a timestamp and straddle the page boundary
        // (page one ends at visit 5), so the cursor's _id tie-break is tested.
        at: new Date(start + (i === 5 ? 4 : i) * 60_000),
      }));
      const ids = await insertVisits(app, muqaddasId, visits);
      const newestFirst = [...ids].reverse();

      const first = await getHistory(muqaddasId).expect(200);
      expect(first.body.items).toHaveLength(30);
      expect(first.body.nextCursor).toEqual(expect.any(String));

      const second = await getHistory(
        muqaddasId,
        `?cursor=${encodeURIComponent(first.body.nextCursor)}`,
      ).expect(200);
      expect(second.body.items).toHaveLength(5);
      expect(second.body.nextCursor).toBeNull();

      const seen = [...first.body.items, ...second.body.items].map(
        (visit: { id: string }) => visit.id,
      );
      expect(seen).toEqual(newestFirst);
    });

    it('honours limit', async () => {
      await insertVisits(app, muqaddasId, [
        { address: 'a.zz', at: new Date('2026-12-01T09:00:00.000Z') },
        { address: 'b.zz', at: new Date('2026-12-01T09:01:00.000Z') },
        { address: 'c.zz', at: new Date('2026-12-01T09:02:00.000Z') },
      ]);

      const response = await getHistory(muqaddasId, '?limit=2').expect(200);
      expect(
        response.body.items.map((visit: { address: string }) => visit.address),
      ).toEqual(['c.zz', 'b.zz']);
      expect(response.body.nextCursor).toEqual(expect.any(String));
    });

    it.each(['?limit=0', '?limit=101', '?limit=ten', '?page=2'])(
      'rejects %s with 400 VALIDATION_FAILED',
      async (query) => {
        const response = await getHistory(muqaddasId, query).expect(400);
        expect(response.body.code).toBe('VALIDATION_FAILED');
      },
    );

    it('rejects a forged cursor with 400 INVALID_CURSOR', async () => {
      const response = await getHistory(muqaddasId, '?cursor=forged').expect(
        400,
      );
      expect(response.body.code).toBe('INVALID_CURSOR');
    });

    it('answers 400 INVALID_ID for a malformed person id and 404 PERSON_NOT_FOUND for an unknown one', async () => {
      const malformed = await getHistory('not-an-id').expect(400);
      expect(malformed.body.code).toBe('INVALID_ID');

      const unknown = await getHistory(UNKNOWN_PERSON_ID).expect(404);
      expect(unknown.body).toMatchObject({
        code: 'PERSON_NOT_FOUND',
        personId: UNKNOWN_PERSON_ID,
      });
    });
  });
});
