import type { SeedTrail } from './seed-data.types.js';
import { SEED_ANCHOR, generateVisits, mulberry32 } from './visit-generator.js';

describe('mulberry32', () => {
  it('gives the same sequence for the same seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    first.forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    });
  });
});

describe('generateVisits', () => {
  const trail: SeedTrail = {
    personSlug: 'muqaddas',
    startMinute: 5,
    steps: [
      { via: 'typed', to: 'a.zz' },
      { via: 'link', to: 'b.zz' },
      { via: 'link', to: 'c.zz' },
      { via: 'back' },
      { via: 'back' },
      { via: 'forward' },
      { via: 'link', to: 'd.zz' },
      { via: 'back' },
      { via: 'forward' },
    ],
  };

  it('resolves back and forward through the stack, and a new link drops the forward pages', () => {
    const visits = generateVisits([trail]);
    expect(visits.map((visit) => visit.address)).toEqual([
      'a.zz',
      'b.zz',
      'c.zz',
      'b.zz',
      'a.zz',
      'b.zz',
      'd.zz', // c.zz was ahead of b.zz and is gone now
      'b.zz',
      'd.zz', // forward goes to d.zz, not c.zz
    ]);
  });

  it('sets the referrer only for links, to the page the link was on', () => {
    const visits = generateVisits([trail]);
    expect(visits.map((visit) => visit.referrer)).toEqual([
      null,
      'a.zz',
      'b.zz',
      null,
      null,
      null,
      'b.zz',
      null,
      null,
    ]);
  });

  it('keys each visit by person, trail and step', () => {
    const visits = generateVisits([trail, trail]);
    expect(visits[0].seedKey).toBe('muqaddas/0/0');
    expect(visits.at(-1)?.seedKey).toBe('muqaddas/1/8');
  });

  it('starts at the given minute and moves forward 20 to 120 seconds per step', () => {
    const visits = generateVisits([trail]);
    expect(visits[0].at.getTime()).toBe(SEED_ANCHOR.getTime() + 5 * 60_000);
    for (let i = 1; i < visits.length; i++) {
      const gap = visits[i].at.getTime() - visits[i - 1].at.getTime();
      expect(gap).toBeGreaterThanOrEqual(20_000);
      expect(gap).toBeLessThanOrEqual(120_000);
    }
  });

  it("never starts a person's next sitting before the previous one ends", () => {
    const early = { ...trail, startMinute: 6 };
    const visits = generateVisits([trail, early]);
    const firstEnds = visits[trail.steps.length - 1].at.getTime();
    const secondStarts = visits[trail.steps.length].at.getTime();
    expect(secondStarts).toBeGreaterThanOrEqual(firstEnds + 60_000);
  });

  it('is deterministic', () => {
    expect(generateVisits([trail])).toEqual(generateVisits([trail]));
  });

  it.each([
    ['back on the first page', [{ via: 'typed', to: 'a.zz' }, { via: 'back' }]],
    [
      'forward with nothing ahead',
      [{ via: 'typed', to: 'a.zz' }, { via: 'forward' }],
    ],
  ] as const)('refuses to go %s', (_label, steps) => {
    expect(() =>
      generateVisits([
        { personSlug: 'ali', startMinute: 0, steps: [...steps] },
      ]),
    ).toThrow(/cannot go/);
  });
});
