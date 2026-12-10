import type { SeedTrail } from './seed-data.types.js';

/**
 * About an hour of browsing (09:00–10:00), one trail per sitting. Links are
 * only followed where the page really links; back and forward move through
 * the trail's own stack, so a new link after a back drops the forward pages,
 * just as the browser does.
 */
export const SEED_TRAILS: readonly SeedTrail[] = [
  // Muqaddas: has been nearly everywhere. A 12-step wander, then a 9-step one.
  {
    personSlug: 'muqaddas',
    startMinute: 1,
    steps: [
      { via: 'typed', to: 'saltmarsh.zz' },
      { via: 'link', to: 'lighthouse.zz' },
      { via: 'link', to: 'shortwave.zz' },
      { via: 'link', to: 'ferry.zz' },
      { via: 'link', to: 'harbour-market.zz' },
      { via: 'link', to: 'sourdough.zz' },
      { via: 'link', to: 'garden.zz' },
      { via: 'link', to: 'moths.zz' },
      { via: 'link', to: 'stargazing.zz' },
      { via: 'link', to: 'comet-watch.zz' },
      { via: 'back' },
      { via: 'link', to: 'lighthouse.zz' },
    ],
  },
  {
    personSlug: 'muqaddas',
    startMinute: 18,
    steps: [
      { via: 'typed', to: 'lighthouse.zz' },
      { via: 'link', to: 'foghorn.zz' },
      { via: 'back' },
      { via: 'link', to: 'saltmarsh.zz' },
      { via: 'back' },
      { via: 'forward' },
      { via: 'link', to: 'stargazing.zz' },
      { via: 'link', to: 'moths.zz' },
      { via: 'link', to: 'garden.zz' },
    ],
  },
  {
    personSlug: 'muqaddas',
    startMinute: 33,
    steps: [
      { via: 'search', to: 'sourdough.zz' },
      { via: 'link', to: 'harbour-market.zz' },
      { via: 'link', to: 'ferry.zz' },
      { via: 'back' },
      { via: 'back' },
      { via: 'history', to: 'saltmarsh.zz' },
      { via: 'link', to: 'lighthouse.zz' },
    ],
  },
  {
    personSlug: 'muqaddas',
    startMinute: 47,
    steps: [
      { via: 'typed', to: 'moths.zz' },
      { via: 'link', to: 'stargazing.zz' },
      { via: 'link', to: 'lighthouse.zz' },
      { via: 'link', to: 'shortwave.zz' },
      { via: 'back' },
      { via: 'link', to: 'ferry.zz' },
      { via: 'link', to: 'harbour-market.zz' },
    ],
  },

  // Waniya: keeps going back to her own sites, the lighthouse above all.
  {
    personSlug: 'waniya',
    startMinute: 4,
    steps: [
      { via: 'typed', to: 'lighthouse.zz' },
      { via: 'link', to: 'saltmarsh.zz' },
      { via: 'link', to: 'anemone.zz' },
      { via: 'back' },
      { via: 'link', to: 'stargazing.zz' },
      { via: 'link', to: 'lighthouse.zz' },
    ],
  },
  {
    personSlug: 'waniya',
    startMinute: 27,
    steps: [
      { via: 'typed', to: 'lighthouse.zz' },
      { via: 'link', to: 'shortwave.zz' },
      { via: 'link', to: 'typewriter.zz' },
      { via: 'link', to: 'ribbon-supply.zz' },
      { via: 'back' },
      { via: 'back' },
      { via: 'link', to: 'lighthouse.zz' },
    ],
  },
  {
    personSlug: 'waniya',
    startMinute: 52,
    steps: [
      { via: 'history', to: 'stargazing.zz' },
      { via: 'link', to: 'lighthouse.zz' },
      { via: 'link', to: 'foghorn.zz' },
    ],
  },

  // Ayesha: short loops between her own sites and the market.
  {
    personSlug: 'ayesha',
    startMinute: 8,
    steps: [
      { via: 'typed', to: 'harbour-market.zz' },
      { via: 'link', to: 'sourdough.zz' },
      { via: 'link', to: 'garden.zz' },
      { via: 'link', to: 'sourdough.zz' },
      { via: 'link', to: 'harbour-market.zz' },
      { via: 'link', to: 'fishmonger.zz' },
      { via: 'back' },
    ],
  },
  {
    personSlug: 'ayesha',
    startMinute: 40,
    steps: [
      { via: 'typed', to: 'garden.zz' },
      { via: 'link', to: 'compost.zz' },
      { via: 'back' },
      { via: 'link', to: 'moths.zz' },
      { via: 'back' },
      { via: 'link', to: 'sourdough.zz' },
    ],
  },

  // Ali: a long trail with back, forward and a forward history that gets cut off.
  {
    personSlug: 'ali',
    startMinute: 12,
    steps: [
      { via: 'typed', to: 'shortwave.zz' },
      { via: 'link', to: 'typewriter.zz' },
      { via: 'link', to: 'harbour-market.zz' },
      { via: 'link', to: 'ferry.zz' },
      { via: 'back' },
      { via: 'back' },
      { via: 'forward' },
      { via: 'link', to: 'sourdough.zz' },
      { via: 'back' },
      { via: 'forward' },
      { via: 'link', to: 'garden.zz' },
    ],
  },
  {
    personSlug: 'ali',
    startMinute: 44,
    steps: [
      { via: 'typed', to: 'numbers-station.zz' },
      { via: 'typed', to: 'shortwave.zz' },
      { via: 'link', to: 'numbers-station.zz' },
      { via: 'back' },
    ],
  },

  // Abdullah: arrives mostly from search results.
  {
    personSlug: 'abdullah',
    startMinute: 22,
    steps: [
      { via: 'search', to: 'moths.zz' },
      { via: 'link', to: 'lepidoptera.zz' },
      { via: 'back' },
      { via: 'link', to: 'garden.zz' },
      { via: 'search', to: 'ferry.zz' },
      { via: 'link', to: 'island-radio.zz' },
      { via: 'back' },
      { via: 'link', to: 'lighthouse.zz' },
    ],
  },
  {
    personSlug: 'abdullah',
    startMinute: 54,
    steps: [
      { via: 'typed', to: 'ferry.zz' },
      { via: 'search', to: 'saltmarsh.zz' },
      { via: 'link', to: 'stargazing.zz' },
    ],
  },
];
