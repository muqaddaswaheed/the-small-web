import type { SeedSite } from '../seed-data.types.js';

export const ferry: SeedSite = {
  address: 'ferry.zz',
  authorSlug: 'abdullah',
  publishedAt: '2026-11-09T07:45:00.000Z',
  html: `<!doctype html>
<html>
  <head>
    <title>The Night Ferry</title>
    <style>
      body { font-family: Verdana, sans-serif; background: #eef4f8; color: #1d2d3a; max-width: 40em; margin: 2em auto; padding: 0 1em; }
      h1 { background: #1d3d5c; color: #ffffff; padding: 0.5em; border-radius: 4px; }
      table { border-collapse: collapse; margin: 1em 0; }
      th, td { border: 1px solid #a9c1d3; padding: 0.3em 0.8em; }
      th { background: #d6e5f0; }
      .lede { font-size: 1.1em; }
      .small { font-size: 0.85em; color: #4f6475; }
    </style>
  </head>
  <body>
    <h1>The Night Ferry</h1>
    <p class="lede">Leaves the east quay in the evening, reaches the island a little after midnight, and comes back on the morning tide.</p>
    <h2>Timetable</h2>
    <table>
      <thead><tr><th>Day</th><th>Departs</th><th>Arrives</th></tr></thead>
      <tbody>
        <tr><td>Monday to Thursday</td><td>21:30</td><td>00:10</td></tr>
        <tr><td>Friday</td><td>22:15</td><td>00:55</td></tr>
        <tr><td>Saturday</td><td>20:45</td><td>23:20</td></tr>
        <tr><td>Sunday</td><td colspan="2">No sailing</td></tr>
      </tbody>
    </table>
    <p>Times move with the tide and the weather. If the wind is strong from the west, the captain waits in the lee of the point until it eases, and the whole boat waits with her.</p>
    <h2>On board</h2>
    <p>There are twelve cabins, a lounge with soft chairs that have seen better decades, and a counter that sells tea, soup and a cheese pie that people cross the water for. Bring a book. The engine has a low, steady note that puts most passengers to sleep before the coast slides out of sight.</p>
    <p>Coming the other way, the first crossing lands in time for the Saturday market: follow the smell of bread up to <a href="harbour-market.zz">the harbour market</a>. Watch for the <a href="lighthouse.zz">keeper</a> on the gallery as you round the point. She waves at every night ferry, and we wave back.</p>
    <p>Islanders keep their own news on <a href="island-radio.zz">Island Radio</a>. Ask at the counter for the password; it changes every winter.</p>
    <p class="small">Tickets from the kiosk by the quay. Bicycles travel free.</p>
  </body>
</html>`,
};
