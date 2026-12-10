import type { SeedSite } from '../seed-data.types.js';
import { ferry } from './ferry.zz.js';
import { garden } from './garden.zz.js';
import { harbourMarket } from './harbour-market.zz.js';
import { lighthouse } from './lighthouse.zz.js';
import { moths } from './moths.zz.js';
import { saltmarsh } from './saltmarsh.zz.js';
import { shortwave } from './shortwave.zz.js';
import { sourdough } from './sourdough.zz.js';
import { stargazing } from './stargazing.zz.js';
import { typewriter } from './typewriter.zz.js';

/** The ten seeded sites. Each links to others and to at least one address that never existed. */
export const SEED_SITES: readonly SeedSite[] = [
  saltmarsh,
  lighthouse,
  stargazing,
  ferry,
  harbourMarket,
  sourdough,
  garden,
  moths,
  shortwave,
  typewriter,
];
