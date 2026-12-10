import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { insertPerson } from './utils/fixtures.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

describe('GET /api/people', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(app);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('returns an empty list when nobody exists yet', async () => {
    await request(app.getHttpServer()).get('/api/people').expect(200, []);
  });

  it('lists people sorted by name, with only id, slug and name', async () => {
    const waniyaId = await insertPerson(app, {
      slug: 'waniya',
      name: 'Waniya',
    });
    const muqaddasId = await insertPerson(app, {
      slug: 'muqaddas',
      name: 'Muqaddas',
    });

    const response = await request(app.getHttpServer())
      .get('/api/people')
      .expect(200);

    expect(response.body).toEqual([
      { id: muqaddasId, slug: 'muqaddas', name: 'Muqaddas' },
      { id: waniyaId, slug: 'waniya', name: 'Waniya' },
    ]);
  });
});
