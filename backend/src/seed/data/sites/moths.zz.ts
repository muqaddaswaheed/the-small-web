import type { SeedSite } from '../seed-data.types.js';

export const moths: SeedSite = {
  address: 'moths.zz',
  authorSlug: 'abdullah',
  publishedAt: '2026-11-18T22:40:00.000Z',
  html: `<!doctype html>
<html>
  <head>
    <title>The Moth Register</title>
    <style>
      body { font-family: Georgia, serif; background: #1e1a16; color: #e9dfc9; max-width: 38em; margin: 2em auto; padding: 0 1em; }
      h1 { color: #f0c36b; }
      dt { font-weight: bold; color: #f0c36b; margin-top: 0.8em; }
      dd { margin-left: 1.2em; }
      a { color: #f0c36b; }
    </style>
  </head>
  <body>
    <h1>The Moth Register</h1>
    <p>A record of every moth that visits one garden wall, kept since the spring. I pin a white sheet to the wall, set a lamp in front of it, sit on an upturned crate with a notebook, and wait.</p>
    <h2>Entries</h2>
    <dl>
      <dt>Elephant hawk-moth</dt>
      <dd>Pink and olive, the size of a thumb. Arrives late, leaves early, ignores everyone.</dd>
      <dt>Large yellow underwing</dt>
      <dd>Plain brown until it flies, then a flash of orange like a struck match. Dozens every night in August.</dd>
      <dt>Angle shades</dt>
      <dd>Looks exactly like a crumpled dead leaf, which is the point.</dd>
      <dt>Buff-tip</dt>
      <dd>Disguised as a snapped birch twig. I have picked one up by mistake.</dd>
      <dt>Garden tiger</dt>
      <dd>Spotted, striped and loud about it. Rare now: two sightings all summer.</dd>
    </dl>
    <h2>How to help</h2>
    <p>Leave a corner of your garden wild. Plant something pale that smells at dusk. Switch off the outside lamp once you have had your look, so they can get on with their night.</p>
    <p>Most of the moths come from <a href="garden.zz">the garden next door</a>, which is kept badly on purpose, the owner says. On clear nights I take the register to the sea wall and sit with <a href="stargazing.zz">the stargazers</a>, who are surprisingly happy to share their dark with a man and a sheet.</p>
    <p>The full list, with Latin names and wing measurements, will live on <a href="lepidoptera.zz">a separate page</a> once I have finished arguing with myself about the spelling.</p>
  </body>
</html>`,
};
