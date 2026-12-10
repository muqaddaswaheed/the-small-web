import type { SeedSite } from '../seed-data.types.js';

export const lighthouse: SeedSite = {
  address: 'lighthouse.zz',
  authorSlug: 'waniya',
  publishedAt: '2026-11-04T18:30:00.000Z',
  html: `<!doctype html>
<html>
  <head>
    <title>Keeper's Log</title>
    <style>
      body { font-family: "Courier New", monospace; background: #10202e; color: #e8e2c8; max-width: 40em; margin: 2em auto; padding: 0 1em; }
      h1 { color: #ffd65a; letter-spacing: 0.1em; text-transform: uppercase; }
      h2 { color: #9fc3d9; font-size: 1em; border-bottom: 1px dashed #3d5a70; }
      a { color: #ffd65a; }
      footer { margin-top: 2em; color: #8a9bab; font-size: 0.9em; }
    </style>
  </head>
  <body>
    <header>
      <h1>Keeper's Log</h1>
      <p>Point light, east harbour. Kept by hand since the automatic gear failed in the spring.</p>
    </header>
    <article>
      <h2>Monday</h2>
      <p>Wind backing south-west, barometer falling. Lit the lamp at 16:42 and trimmed the wick twice before midnight. The lens wants a proper polish; salt gets into everything up here, even this logbook, whose pages have gone soft and wavy.</p>
      <h2>Tuesday</h2>
      <p>Low tide at noon, so I walked down to the marsh and back. Someone has been leaving notes about it on <a href="saltmarsh.zz">Saltmarsh at Low Tide</a>, and she is right about the jetty posts. Back up the stairs, all one hundred and twelve of them, by two.</p>
      <h2>Wednesday</h2>
      <p>The night ferry came round the point forty minutes late with every cabin lit, which is a lovely thing to watch from the gallery. Its timetable lives at <a href="ferry.zz">The Night Ferry</a>, though I would not trust it in a westerly.</p>
      <p>Spent the small hours with the radio on. A man who runs a <a href="shortwave.zz">listening post</a> in town says he can hear ships talking from three countries away. I believe him.</p>
      <h2>Thursday</h2>
      <p>Fog all day. Wrote out the fog signal procedure for the <a href="foghorn.zz">foghorn</a> page the harbour office keeps asking for, then lost it somewhere in the lamp room. Two long blasts, every minute, until it lifts.</p>
    </article>
    <footer>
      <p>Visitors welcome on Saturdays. Mind the handrail.</p>
    </footer>
  </body>
</html>`,
};
