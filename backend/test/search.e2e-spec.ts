import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import type { SearchResponse } from '../src/modules/search/index.js';
import { SeedModule, SeedService } from '../src/seed/index.js';
import { createTestApp, resetDatabase } from './utils/test-app.js';

/** Searches the seeded small web, where words were planted so that search has to choose. */
describe('GET /api/search', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp([SeedModule]);
    await resetDatabase(app);
    await app.get(SeedService).run();
  });

  afterAll(async () => {
    await app?.close();
  });

  async function search(q: string): Promise<SearchResponse> {
    const response = await request(app.getHttpServer())
      .get('/api/search')
      .query({ q })
      .expect(200);
    return response.body as SearchResponse;
  }

  const addresses = (body: SearchResponse) =>
    body.results.map((result) => result.address);
  const marked = (text: string, ranges: [number, number][]) =>
    ranges.map(([start, end]) => text.slice(start, end).toLowerCase());

  it('finds a word that is only in the body of a page, not its title', async () => {
    const body = await search('barnacle');
    expect(addresses(body)).toEqual(['saltmarsh.zz']);
    expect(body.results[0].title).toBe('Saltmarsh at Low Tide');
    const words = marked(body.results[0].snippet, body.results[0].highlights);
    expect(words.length).toBeGreaterThan(0);
    expect(words.every((word) => word.startsWith('barnacle'))).toBe(true);
  });

  it('ranks a title match first, and gives the same order every time', async () => {
    const first = await search('tide');
    expect(first.results.length).toBeGreaterThanOrEqual(3);
    expect(first.results[0].address).toBe('saltmarsh.zz');
    expect(first.results[0].titleHighlights).toEqual([[17, 21]]); // "Tide"
    const scores = first.results.map((result) => result.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);

    const again = await search('tide');
    expect(addresses(again)).toEqual(addresses(first));
  });

  it('returns plain-text snippets with the word highlighted, and no HTML or page text', async () => {
    const body = await search('lamp');
    expect(addresses(body).sort()).toEqual([
      'lighthouse.zz',
      'moths.zz',
      'typewriter.zz',
    ]);
    for (const result of body.results) {
      expect(result.snippet).not.toMatch(/[<>]/);
      expect(result.snippet.length).toBeLessThanOrEqual(162);
      expect(
        marked(result.snippet, result.highlights).some((word) =>
          word.startsWith('lamp'),
        ),
      ).toBe(true);
      expect(Object.keys(result).sort()).toEqual([
        'address',
        'author',
        'highlights',
        'score',
        'snippet',
        'title',
        'titleHighlights',
      ]);
      expect(result.author.name).toMatch(/\w/);
    }
  });

  it('never matches markup', async () => {
    expect((await search('div')).results).toEqual([]);
    expect((await search('script')).results).toEqual([]);
  });

  it('understands quoted phrases and excluded words', async () => {
    expect(addresses(await search('"night ferry"')).sort()).toEqual([
      'ferry.zz',
      'lighthouse.zz',
    ]);
    const withoutSaltmarsh = addresses(await search('tide -barnacle'));
    expect(withoutSaltmarsh.length).toBeGreaterThanOrEqual(2);
    expect(withoutSaltmarsh).not.toContain('saltmarsh.zz');
  });

  it('answers an empty list when nothing matches, and copes with odd input', async () => {
    expect(await search('xylophone')).toEqual({
      query: 'xylophone',
      results: [],
    });
    expect((await search('the')).results).toEqual([]); // stop words only
    expect((await search('"unclosed quote')).results).toEqual([]);
    expect((await search('  lamp  ')).query).toBe('lamp');
  });

  it('finds a page as soon as it is published', async () => {
    const people = await request(app.getHttpServer())
      .get('/api/people')
      .expect(200);
    const ali = (people.body as { id: string; slug: string }[]).find(
      (person) => person.slug === 'ali',
    );
    await request(app.getHttpServer())
      .post('/api/sites')
      .send({
        address: 'quinces.zz',
        html: '<h1>Quince Jelly</h1><p>Boil the quinces slowly until they blush.</p>',
        authorId: ali?.id,
      })
      .expect(201);

    const body = await search('quince');
    expect(addresses(body)).toEqual(['quinces.zz']);
    expect(body.results[0].author.name).toBe('Ali');
  });

  it.each([
    ['an empty query', { q: '' }],
    ['a blank query', { q: '   ' }],
    ['no query', {}],
    ['a query over 100 characters', { q: 'a'.repeat(101) }],
    ['a limit of 0', { q: 'tide', limit: '0' }],
    ['an unknown parameter', { q: 'tide', page: '2' }],
  ])('answers 400 VALIDATION_FAILED for %s', async (_name, query) => {
    const response = await request(app.getHttpServer())
      .get('/api/search')
      .query(query)
      .expect(400);
    expect(response.body).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
    });
  });

  it('caps the number of results at the limit', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/search')
      .query({ q: 'tide', limit: '2' })
      .expect(200);
    expect((response.body as SearchResponse).results).toHaveLength(2);
  });
});
