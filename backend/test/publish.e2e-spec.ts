import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { insertPerson, insertSite } from './utils/fixtures.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

const UNKNOWN_PERSON_ID = '64b7f0c2a1b2c3d4e5f60718';

const QUIET_ROOM = `<!doctype html>
<html>
  <head><title>The Quiet Room</title></head>
  <body>
    <h1>The Quiet Room</h1>
    <p>A reading room where the radiators hum and nobody whispers.</p>
    <p>Next door is <a href="lighthouse.zz">the lighthouse</a>.</p>
  </body>
</html>`;

describe('POST /api/sites (publish)', () => {
  let app: NestExpressApplication;
  let ayeshaId: string;
  let waniyaId: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(app);
    ayeshaId = await insertPerson(app, { slug: 'ayesha', name: 'Ayesha' });
    waniyaId = await insertPerson(app, { slug: 'waniya', name: 'Waniya' });
    await insertSite(app, {
      address: 'lighthouse.zz',
      title: 'Lighthouse Log',
      authorId: waniyaId,
    });
  });

  afterAll(async () => {
    await app?.close();
  });

  function publish(body: unknown) {
    return request(app.getHttpServer())
      .post('/api/sites')
      .send(body as object);
  }

  it('publishes a site that can be opened at once', async () => {
    const response = await publish({
      address: ' Quiet-Room.ZZ ',
      html: QUIET_ROOM,
      authorId: ayeshaId,
    }).expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      address: 'quiet-room.zz',
      title: 'The Quiet Room',
      author: { id: ayeshaId, name: 'Ayesha' },
      publishedAt: expect.any(String),
    });

    const site = await request(app.getHttpServer())
      .get('/api/sites/quiet-room.zz')
      .expect(200);
    expect(site.body).toMatchObject({
      address: 'quiet-room.zz',
      title: 'The Quiet Room',
      author: { id: ayeshaId, name: 'Ayesha' },
    });
    expect(site.body.html).toContain('nobody whispers');
    expect(site.body.html).toContain('<a href="lighthouse.zz">');
  });

  it('stores the sanitized page, never the raw one', async () => {
    const hostile = readFileSync(
      resolve(import.meta.dirname, 'fixtures/hostile-page.html'),
      'utf8',
    );
    await publish({
      address: 'hostile.zz',
      html: hostile,
      authorId: ayeshaId,
    }).expect(201);

    const site = await request(app.getHttpServer())
      .get('/api/sites/hostile.zz')
      .expect(200);
    expect(site.body.html).not.toContain('<script');
    expect(site.body.html).not.toContain('onerror');
    expect(site.body.html).not.toContain('evil.example');
    expect(site.body.html).toContain('ordinary prose and must survive');
  });

  it('repairs links that pointed nowhere: a visit to the address now finds the site', async () => {
    await request(app.getHttpServer())
      .post(`/api/people/${waniyaId}/visits`)
      .send({ address: 'foghorn.zz', via: 'typed' })
      .expect(201)
      .expect((response) => expect(response.body.found).toBe(false));

    await publish({
      address: 'foghorn.zz',
      html: '<h1>The Foghorn</h1><p>Two long notes, every minute.</p>',
      authorId: ayeshaId,
    }).expect(201);

    const visit = await request(app.getHttpServer())
      .post(`/api/people/${waniyaId}/visits`)
      .send({ address: 'foghorn.zz', via: 'link', referrer: 'lighthouse.zz' })
      .expect(201);
    expect(visit.body).toMatchObject({ found: true, title: 'The Foghorn' });
  });

  it.each(['lighthouse.zz', 'LightHouse.ZZ'])(
    'refuses %j with 409 ADDRESS_TAKEN and leaves the original untouched',
    async (address) => {
      const response = await publish({
        address,
        html: '<h1>An impostor</h1>',
        authorId: ayeshaId,
      }).expect(409);
      expect(response.body).toMatchObject({
        statusCode: 409,
        code: 'ADDRESS_TAKEN',
        address: 'lighthouse.zz',
      });

      const original = await request(app.getHttpServer())
        .get('/api/sites/lighthouse.zz')
        .expect(200);
      expect(original.body).toMatchObject({
        title: 'Lighthouse Log',
        author: { id: waniyaId },
      });
    },
  );

  it('lets exactly one of two simultaneous publishes of a new address win', async () => {
    const body = (title: string) => ({
      address: 'race.zz',
      html: `<h1>${title}</h1>`,
      authorId: ayeshaId,
    });
    const [first, second] = await Promise.all([
      publish(body('First')),
      publish(body('Second')),
    ]);

    expect([first.status, second.status].sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
  });

  it.each([
    ['an invalid address', { address: 'not an address', html: '<p>Hi</p>' }],
    [
      'an address outside the small web',
      { address: 'google.com', html: '<p>Hi</p>' },
    ],
    ['empty HTML', { address: 'empty.zz', html: '   ' }],
    [
      'HTML over 100,000 characters',
      { address: 'big.zz', html: `<p>${'x'.repeat(100_000)}</p>` },
    ],
  ])('rejects %s with 400 VALIDATION_FAILED', async (_label, fields) => {
    const response = await publish({ ...fields, authorId: ayeshaId }).expect(
      400,
    );
    expect(response.body.code).toBe('VALIDATION_FAILED');
  });

  it('rejects a client-supplied title with 400 (the title is derived)', async () => {
    const response = await publish({
      address: 'titled.zz',
      html: '<p>Hi</p>',
      authorId: ayeshaId,
      title: 'Chosen by the client',
    }).expect(400);
    expect(response.body.code).toBe('VALIDATION_FAILED');
  });

  it('answers 404 PERSON_NOT_FOUND for an unknown author and 400 for a malformed id', async () => {
    const unknown = await publish({
      address: 'orphan.zz',
      html: '<p>Hi</p>',
      authorId: UNKNOWN_PERSON_ID,
    }).expect(404);
    expect(unknown.body.code).toBe('PERSON_NOT_FOUND');

    const malformed = await publish({
      address: 'orphan.zz',
      html: '<p>Hi</p>',
      authorId: 'ayesha',
    }).expect(400);
    expect(malformed.body.code).toBe('VALIDATION_FAILED');
  });

  it('answers 422 EMPTY_AFTER_SANITIZE when only a script is left', async () => {
    const response = await publish({
      address: 'only-script.zz',
      html: '<script>alert(1)</script>',
      authorId: ayeshaId,
    }).expect(422);
    expect(response.body.code).toBe('EMPTY_AFTER_SANITIZE');

    await request(app.getHttpServer())
      .get('/api/sites/only-script.zz')
      .expect(404);
  });

  it('answers 413 for a request body over the 256 KB limit', async () => {
    const response = await publish({
      address: 'huge.zz',
      html: 'x'.repeat(300_000),
      authorId: ayeshaId,
    }).expect(413);
    expect(response.body).toMatchObject({
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
    });
  });
});
