import type { SeedSite } from '../seed-data.types.js';

export const harbourMarket: SeedSite = {
  address: 'harbour-market.zz',
  authorSlug: 'ayesha',
  publishedAt: '2026-11-11T08:00:00.000Z',
  html: `<!doctype html>
<html>
  <head>
    <title>Harbour Market, Saturdays</title>
    <style>
      body { font-family: "Trebuchet MS", sans-serif; background: #fff8ee; color: #3b2a1a; max-width: 40em; margin: 2em auto; padding: 0 1em; }
      h1 { color: #b5431f; font-size: 2.4em; margin-bottom: 0.2em; }
      .stalls li { margin-bottom: 0.5em; }
      .stalls strong { color: #b5431f; }
    </style>
  </head>
  <body>
    <h1>Harbour Market</h1>
    <p>Every Saturday on the old fish quay, from eight until the stalls run out or the rain wins.</p>
    <h2>Stalls this week</h2>
    <ul class="stalls">
      <li><strong>Bread:</strong> dark, chewy loaves from <a href="sourdough.zz">the sourdough baker</a>, usually gone by ten.</li>
      <li><strong>Fish:</strong> whatever came in on the early boats. Ask the <a href="fishmonger.zz">fishmonger</a> what is good; she will tell you the truth, then sell you something else.</li>
      <li><strong>Vegetables:</strong> leeks, kale and muddy potatoes from the allotments behind the church.</li>
      <li><strong>Honey:</strong> from hives on the marsh edge, faintly salty.</li>
      <li><strong>Repairs:</strong> a table of clocks, radios and one very old typewriter, all for mending, none for sale.</li>
    </ul>
    <h2>Getting here</h2>
    <p>The market sits right on the water, so on a spring tide the lowest stalls move back a few metres and everyone shuffles along. Islanders come over on <a href="ferry.zz">the ferry</a>, which lands at seven; you can tell them by their enormous empty bags.</p>
    <h2>House rules</h2>
    <p>Bring your own bags. Dogs are welcome if they ignore the fish. Haggling is allowed only over things that are already a little bit broken. Coffee is free to stallholders and sold to everyone else at a price that has not changed in nine years.</p>
    <p>If you would like a pitch, come and find Ayesha at the bread stall before nine. We are always short of cheese, and nobody has sold flowers since the old florist retired to the island.</p>
  </body>
</html>`,
};
