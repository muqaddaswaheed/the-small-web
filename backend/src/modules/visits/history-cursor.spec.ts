import { decodeHistoryCursor, encodeHistoryCursor } from './history-cursor.js';

describe('history cursor', () => {
  const cursor = {
    at: new Date('2026-12-01T09:30:15.123Z'),
    id: '64b7f0c2a1b2c3d4e5f60718',
  };

  it('decodes what it encodes', () => {
    expect(decodeHistoryCursor(encodeHistoryCursor(cursor))).toEqual(cursor);
  });

  it('is URL-safe', () => {
    expect(encodeHistoryCursor(cursor)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each([
    ['garbage', 'not a cursor'],
    ['JSON that is not an object', Buffer.from('42').toString('base64url')],
    [
      'a bad id',
      Buffer.from(
        JSON.stringify({ at: '2026-12-01T09:30:15.123Z', id: 'nope' }),
      ).toString('base64url'),
    ],
    [
      'a bad date',
      Buffer.from(
        JSON.stringify({ at: 'yesterday', id: '64b7f0c2a1b2c3d4e5f60718' }),
      ).toString('base64url'),
    ],
    [
      'extra fields',
      Buffer.from(
        JSON.stringify({
          at: '2026-12-01T09:30:15.123Z',
          id: '64b7f0c2a1b2c3d4e5f60718',
          personId: 'x',
        }),
      ).toString('base64url'),
    ],
  ])('rejects %s', (_label, value) => {
    expect(decodeHistoryCursor(value)).toBeNull();
  });
});
