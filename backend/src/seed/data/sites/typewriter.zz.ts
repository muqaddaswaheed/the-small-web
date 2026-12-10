import type { SeedSite } from '../seed-data.types.js';

export const typewriter: SeedSite = {
  address: 'typewriter.zz',
  authorSlug: 'ali',
  publishedAt: '2026-11-24T14:10:00.000Z',
  html: `<!doctype html>
<html>
  <head>
    <title>Clack: Typewriter Repair Notes</title>
    <style>
      body { font-family: "Courier New", monospace; background: #f7f3ea; color: #222222; max-width: 38em; margin: 2em auto; padding: 0 1em; }
      h1 { font-size: 3em; margin-bottom: 0; }
      .sub { margin-top: 0; color: #666666; }
      details { border-left: 4px solid #c0392b; padding-left: 0.8em; margin: 0.6em 0; }
      summary { cursor: pointer; font-weight: bold; }
    </style>
  </head>
  <body>
    <h1>Clack</h1>
    <p class="sub">Typewriter repair notes from a shed with a good bench and a bad roof.</p>
    <p>Most typewriters that come through the door are not broken. They are dusty, dry and sulking. A soft brush, a drop of light oil and an afternoon under the desk lamp will bring back nine out of ten.</p>
    <h2>Common complaints</h2>
    <details>
      <summary>The keys stick halfway</summary>
      <p>Old oil has turned to varnish in the segment. Flush it with spirit, work every key a hundred times, and never add new oil there.</p>
    </details>
    <details>
      <summary>The carriage will not move</summary>
      <p>Check the draw band, a thin cord that pulls the carriage along. They snap. A length of fishing line makes a fine replacement.</p>
    </details>
    <details>
      <summary>The letters are faint</summary>
      <p>The ribbon is dry. You can re-ink one with a few drops of stamp pad ink and a lot of patience, or order a new one from <a href="ribbon-supply.zz">the ribbon supplier</a>, if you can find them.</p>
    </details>
    <h2>On the bench</h2>
    <p>A green portable from the 1950s, found in a loft, with a lowercase "e" that types slightly above the line, as if it were excited. A heavy office machine that weighs as much as a small child. The battered portable from <a href="harbour-market.zz">the market's repair table</a>, which turned out only to need its feet glued back on.</p>
    <p>My best customer is the man at <a href="shortwave.zz">the listening post</a>, who types up his radio log every morning and brings the machine back every winter with crumbs in it.</p>
  </body>
</html>`,
};
