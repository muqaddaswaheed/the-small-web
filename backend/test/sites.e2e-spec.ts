import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { insertPerson, insertSite } from './utils/fixtures.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

describe('GET /api/sites/:address', () => {
  let app: NestExpressApplication;
  let ayeshaId: string;
  let siteId: string;

  const html = '<h1>Lighthouse Log</h1><p>The lamp is lit at dusk.</p>';

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    ayeshaId = await insertPerson(app, {
      slug: 'ayesha',
      name: 'Ayesha',
    });
    siteId = await insertSite(app, {
      address: 'lighthouse.zz',
      title: 'Lighthouse Log',
      authorId: ayeshaId,
      html,
    });
  });

  afterAll(async () => {
    await app?.close();
  });

  it('returns the site with its HTML and author', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/sites/lighthouse.zz')
      .expect(200);

    expect(response.body).toEqual({
      id: siteId,
      address: 'lighthouse.zz',
      title: 'Lighthouse Log',
      html,
      author: { id: ayeshaId, name: 'Ayesha' },
      publishedAt: '2026-12-01T08:00:00.000Z',
    });
  });

  it('normalizes the address before looking it up', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/sites/LightHouse.ZZ')
      .expect(200);

    expect(response.body.address).toBe('lighthouse.zz');
  });

  it('answers 404 SITE_NOT_FOUND (the Nowhere page) for a valid address with no site', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/sites/ghost.zz')
      .expect(404);

    expect(response.body).toEqual({
      statusCode: 404,
      error: 'Not Found',
      code: 'SITE_NOT_FOUND',
      message: 'Nothing lives at ghost.zz',
      address: 'ghost.zz',
    });
  });

  it.each(['bad_addr', 'google.com', 'light%20house.zz'])(
    'answers 400 INVALID_ADDRESS for %j',
    async (address) => {
      const response = await request(app.getHttpServer())
        .get(`/api/sites/${address}`)
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'INVALID_ADDRESS',
      });
    },
  );

  it('answers unknown routes with the same error shape', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/nothing-here')
      .expect(404);

    expect(response.body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      code: 'NOT_FOUND',
    });
  });
});
