import { parseAddress } from '../../common/address/address.util.js';
import { PERSON_SLUG_PATTERN } from '../../modules/people/index.js';
import { processPageHtml } from '../../modules/publish/index.js';
import { seedId } from '../seed-ids.js';
import { SEED_PEOPLE } from './people.data.js';
import { SEED_SITES } from './sites/index.js';
import { SEED_TRAILS } from './trails.data.js';
import { SEED_ANCHOR, generateVisits } from './visit-generator.js';

/** The brief's requirements for the seed, checked against the data itself. */

const pages = new Map(
  SEED_SITES.map((site) => [
    site.address,
    processPageHtml(site.html, site.address),
  ]),
);
const seededAddresses = new Set(SEED_SITES.map((site) => site.address));
const visits = generateVisits(SEED_TRAILS);

function page(address: string) {
  const found = pages.get(address);
  if (!found) throw new Error(`No seed site at ${address}`);
  return found;
}

/** Addresses whose visible text uses `word` (or its plural), sorted. */
function sitesMentioning(word: string): string[] {
  const pattern = new RegExp(`\\b${word}s?\\b`, 'i');
  return SEED_SITES.filter((site) => pattern.test(page(site.address).bodyText))
    .map((site) => site.address)
    .sort();
}

describe('seed people', () => {
  it('has a handful of people with unique, valid slugs', () => {
    expect(SEED_PEOPLE.length).toBeGreaterThanOrEqual(5);
    const slugs = SEED_PEOPLE.map((person) => person.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    slugs.forEach((slug) => expect(slug).toMatch(PERSON_SLUG_PATTERN));
  });
});

describe('seed sites', () => {
  it('has ten sites at unique, normalized addresses', () => {
    expect(SEED_SITES).toHaveLength(10);
    expect(seededAddresses.size).toBe(10);
    SEED_SITES.forEach((site) =>
      expect(parseAddress(site.address)).toBe(site.address),
    );
  });

  it('are written by known people, a couple of whom wrote several', () => {
    const slugs = new Set(SEED_PEOPLE.map((person) => person.slug));
    const sitesPerAuthor = new Map<string, number>();
    for (const site of SEED_SITES) {
      expect(slugs).toContain(site.authorSlug);
      sitesPerAuthor.set(
        site.authorSlug,
        (sitesPerAuthor.get(site.authorSlug) ?? 0) + 1,
      );
    }
    const prolific = [...sitesPerAuthor.values()].filter((count) => count > 1);
    expect(prolific.length).toBeGreaterThanOrEqual(2);
  });

  it.each(SEED_SITES.map((site) => site.address))(
    '%s is real prose of 200 to 350 words',
    (address) => {
      const words = page(address).bodyText.split(' ').length;
      expect(words).toBeGreaterThanOrEqual(200);
      expect(words).toBeLessThanOrEqual(350);
    },
  );

  it.each(SEED_SITES.map((site) => site.address))(
    '%s links to another site and to an address that never existed',
    (address) => {
      const links = page(address).outboundLinks;
      expect(links.some((link) => seededAddresses.has(link))).toBe(true);
      expect(links.some((link) => !seededAddresses.has(link))).toBe(true);
    },
  );

  it('can be wandered for nine steps without turning back', () => {
    const path = [
      'saltmarsh.zz',
      'lighthouse.zz',
      'shortwave.zz',
      'typewriter.zz',
      'harbour-market.zz',
      'sourdough.zz',
      'garden.zz',
      'moths.zz',
      'stargazing.zz',
      'lighthouse.zz',
    ];
    for (let i = 1; i < path.length; i++) {
      expect(page(path[i - 1]).outboundLinks).toContain(path[i]);
    }
  });

  it('derives titles from <title>, else the first <h1>', () => {
    expect(page('saltmarsh.zz').title).toBe('Saltmarsh at Low Tide');
    expect(page('lighthouse.zz').title).toBe("Keeper's Log");
    expect(page('stargazing.zz').title).toBe('Low Light');
    expect(page('garden.zz').title).toBe('A Garden Kept Badly');
  });

  describe('words planted so that search has to choose', () => {
    it('"barnacle" is only in the body of saltmarsh.zz, not in any title', () => {
      expect(sitesMentioning('barnacle')).toEqual(['saltmarsh.zz']);
      expect(page('saltmarsh.zz').title.toLowerCase()).not.toContain(
        'barnacle',
      );
    });

    it('"tide" is in several sites, one of them in its title', () => {
      const tide = sitesMentioning('tide');
      expect(tide.length).toBeGreaterThanOrEqual(3);
      expect(tide).toContain('saltmarsh.zz');
      expect(page('saltmarsh.zz').title).toMatch(/tide/i);
    });

    it('"lamp" is in exactly three sites', () => {
      expect(sitesMentioning('lamp')).toEqual([
        'lighthouse.zz',
        'moths.zz',
        'typewriter.zz',
      ]);
    });

    it('"starter" is only in sourdough.zz', () => {
      expect(sitesMentioning('starter')).toEqual(['sourdough.zz']);
    });

    it('the phrase "night ferry" is in ferry.zz and lighthouse.zz', () => {
      const withPhrase = SEED_SITES.filter((site) =>
        /night ferry/i.test(page(site.address).bodyText),
      ).map((site) => site.address);
      expect(withPhrase.sort()).toEqual(['ferry.zz', 'lighthouse.zz']);
    });

    it('markup words such as "script" and "div" appear in no visible text', () => {
      expect(sitesMentioning('script')).toEqual([]);
      expect(sitesMentioning('div')).toEqual([]);
    });
  });
});

describe('seed visits (an hour of browsing)', () => {
  it('has about ninety visits with unique keys', () => {
    expect(visits.length).toBeGreaterThanOrEqual(80);
    expect(visits.length).toBeLessThanOrEqual(100);
    expect(new Set(visits.map((visit) => visit.seedKey)).size).toBe(
      visits.length,
    );
  });

  it('spans about an hour, between 09:00 and 10:00', () => {
    const times = visits.map((visit) => visit.at.getTime());
    const start = SEED_ANCHOR.getTime();
    expect(Math.min(...times)).toBeGreaterThanOrEqual(start);
    expect(Math.max(...times)).toBeLessThanOrEqual(start + 60 * 60_000);
    expect(Math.max(...times) - Math.min(...times)).toBeGreaterThanOrEqual(
      50 * 60_000,
    );
  });

  it('only follows links that are really on the page', () => {
    for (const visit of visits.filter((v) => v.via === 'link')) {
      expect(visit.referrer).not.toBeNull();
      expect(page(visit.referrer ?? '').outboundLinks).toContain(visit.address);
    }
  });

  it('only jumps from history to places the person has been before', () => {
    visits.forEach((visit, i) => {
      if (visit.via !== 'history') return;
      const earlier = visits
        .slice(0, i)
        .filter((v) => v.personSlug === visit.personSlug && v.at < visit.at);
      expect(earlier.map((v) => v.address)).toContain(visit.address);
    });
  });

  it("keeps each person's visits in time order", () => {
    for (const person of SEED_PEOPLE) {
      const times = visits
        .filter((visit) => visit.personSlug === person.slug)
        .map((visit) => visit.at.getTime());
      expect(times.length).toBeGreaterThan(0);
      expect([...times].sort((a, b) => a - b)).toEqual(times);
    }
  });

  it('has one person who has been nearly everywhere', () => {
    const muqaddas = new Set(
      visits
        .filter((visit) => visit.personSlug === 'muqaddas')
        .map((visit) => visit.address)
        .filter((address) => seededAddresses.has(address)),
    );
    expect(muqaddas.size).toBeGreaterThanOrEqual(9);
  });

  it('has a long trail of at least twelve steps', () => {
    const lengths = new Map<string, number>();
    for (const visit of visits) {
      const trail = visit.seedKey.split('/').slice(0, 2).join('/');
      lengths.set(trail, (lengths.get(trail) ?? 0) + 1);
    }
    expect(Math.max(...lengths.values())).toBeGreaterThanOrEqual(12);
  });

  it('has repeat visits', () => {
    const counts = new Map<string, number>();
    for (const visit of visits) {
      const key = `${visit.personSlug} ${visit.address}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    expect(Math.max(...counts.values())).toBeGreaterThanOrEqual(3);
  });

  it('visits addresses where nothing lives, and uses every way of arriving', () => {
    expect(visits.some((visit) => !seededAddresses.has(visit.address))).toBe(
      true,
    );
    const vias = new Set(visits.map((visit) => visit.via));
    for (const via of [
      'typed',
      'link',
      'back',
      'forward',
      'search',
      'history',
    ]) {
      expect(vias).toContain(via);
    }
  });
});

describe('seedId', () => {
  it('gives the same id for the same key, and different ids for different keys', () => {
    expect(seedId('person:muqaddas').equals(seedId('person:muqaddas'))).toBe(
      true,
    );
    expect(seedId('person:muqaddas').equals(seedId('person:waniya'))).toBe(
      false,
    );
    expect(seedId('site:lighthouse.zz').toHexString()).toMatch(
      /^[0-9a-f]{24}$/,
    );
  });
});
