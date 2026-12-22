/**
 * Cheapest and priciest published skate-rental prices by state.
 * Uses the rental field in data/prices.json only. Does not invent a
 * price, and does not repeat the admission comparison or the rink count.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RENTAL_PATH = '/skate-rental-prices-by-state/';
const UPDATED = 'December 22, 2026';
const UPDATED_ISO = '2026-12-22';

export { RENTAL_PATH };

const CHILD_RATE = /and under|or under|under \d|younger|toddler|infant|\d+ and under/i;
const INCLUDED = /included/i;

function dollarsIn(text) {
  return [...String(text || '').matchAll(/\$(\d+(?:,\d{3})?(?:\.\d+)?)/g)]
    .map((match) => Number(match[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n));
}

/**
 * Lowest dollar in the rental string. When the string has more than one
 * piece, a piece that says "and under" or "under" an age is left out.
 * A string that says rental is included is not given a dollar rank, even
 * when that string also prints the admission price.
 */
function lowestDollar(rental) {
  const text = String(rental || '');
  if (!text || INCLUDED.test(text)) return null;
  const all = dollarsIn(text);
  if (!all.length) return null;
  const parts = text.split(/;|\||,(?=\s*\$)/);
  const kept = [];
  for (const part of parts) {
    const nums = dollarsIn(part);
    if (!nums.length) continue;
    if (parts.length > 1 && CHILD_RATE.test(part)) continue;
    kept.push(...nums);
  }
  const chosen = kept.length ? kept : all;
  return Math.round(Math.min(...chosen) * 100) / 100;
}

function money(n) {
  if (n == null) return '';
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

function checkedLabel(iso) {
  if (!iso) return 'date not stored';
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function rentalStudyPage(ctx) {
  const {
    root, listings, statePath, esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd, SITE_URL,
  } = ctx;
  const prices = JSON.parse(readFileSync(join(root, 'data/prices.json'), 'utf8'));
  const byId = new Map(listings.map((listing) => [listing.placeId || listing.id, listing]));
  const rows = [];
  const included = [];
  let skipped = 0;
  for (const [placeId, price] of Object.entries(prices)) {
    if (placeId.startsWith('_')) continue;
    const listing = byId.get(placeId);
    if (!listing) continue;
    const rental = price.rental || '';
    if (INCLUDED.test(rental)) {
      included.push({ listing, rental, admission: price.admission || '', checked: price.checked || '', sourceUrl: price.sourceUrl || '' });
      continue;
    }
    const amount = lowestDollar(rental);
    if (amount == null) {
      skipped += 1;
      continue;
    }
    rows.push({
      listing,
      amount,
      rental,
      admission: price.admission || '',
      checked: price.checked || '',
      sourceUrl: price.sourceUrl || '',
    });
  }
  rows.sort((a, b) => a.amount - b.amount || a.listing.state.localeCompare(b.listing.state) || a.listing.name.localeCompare(b.listing.name));
  included.sort((a, b) => a.listing.state.localeCompare(b.listing.state) || a.listing.name.localeCompare(b.listing.name));

  const byState = new Map();
  for (const row of rows) {
    if (!byState.has(row.listing.state)) byState.set(row.listing.state, []);
    byState.get(row.listing.state).push(row);
  }
  const stateRows = [...byState.entries()].map(([state, items]) => {
    const sorted = [...items].sort((a, b) => a.amount - b.amount || a.listing.name.localeCompare(b.listing.name));
    const low = sorted[0].amount;
    const high = sorted[sorted.length - 1].amount;
    return {
      state,
      href: statePath(state),
      items: sorted,
      low,
      high,
      cheapest: sorted.filter((row) => row.amount === low),
      priciest: sorted.filter((row) => row.amount === high),
    };
  }).sort((a, b) => a.low - b.low || b.high - a.high || a.state.localeCompare(b.state));

  const cheapest = rows[0];
  const priciest = [...rows].sort((a, b) => b.amount - a.amount || a.listing.name.localeCompare(b.listing.name))[0];
  const twoDollar = rows.filter((row) => row.amount === 2);

  const title = fitTitle('Skate Rental Prices by State, 2026', 'Skate Rental Prices by State', 'Ice Skate Rental by State');
  const description = fitDescription(
    [
      'Skate rental prices by state from stored rental strings. Lowest printed dollar in each state. Last updated December 22, 2026. Not an admission ranking.',
      `Compare stored skate rental prices by state. ${num(rows.length)} sourced rental figures. Last updated December 22, 2026. Confirm with the rink.`,
    ],
    ['Cite the date.', 'Not every rink.', 'Prices change.'],
  );
  const h1 = 'Where does skate rental cost the least?';
  const meta = {
    path: RENTAL_PATH,
    title,
    description,
    ogTitle: h1,
    ogDescription: description,
    h1,
    lede: `A December 22, 2026 comparison of skate-rental strings already stored for ${num(rows.length)} rinks in ${stateRows.length} states. The rank uses the lowest dollar amount printed in each rental field. Last updated ${UPDATED}. This is not the admission comparison.`,
    layout: 'wide',
    nav: 'states',
    trail: [{ label: 'States', href: '/states/' }, { label: 'Skate rental prices by state' }],
  };

  const rinkCell = (group) => group.map((row) => `<a href="${row.listing.url}">${esc(row.listing.name)}</a> (${esc(money(row.amount))})`).join('; ');
  const tableRows = stateRows.map((row) => `    <tr>
      <th scope="row"><a href="${row.href}">${esc(row.state)}</a></th>
      <td>${num(row.items.length)}</td>
      <td>${esc(money(row.low))}</td>
      <td>${rinkCell(row.cheapest)}</td>
      <td>${esc(money(row.high))}</td>
      <td>${row.low === row.high ? 'Same rink' : rinkCell(row.priciest)}</td>
    </tr>`).join('\n');

  const detailRows = rows.map((row) => `    <tr>
      <th scope="row"><a href="${row.listing.url}">${esc(row.listing.name)}</a></th>
      <td><a href="${statePath(row.listing.state)}">${esc(row.listing.state)}</a></td>
      <td>${esc(row.listing.city)}</td>
      <td>${esc(money(row.amount))}</td>
      <td>${esc(row.rental)}</td>
      <td>${row.admission ? esc(row.admission) : 'Not in this field'}</td>
      <td>${esc(checkedLabel(row.checked))}</td>
      <td>${row.sourceUrl ? `<a href="${esc(row.sourceUrl)}" target="_blank" rel="nofollow noopener noreferrer">Source</a>` : 'No URL stored'}</td>
    </tr>`).join('\n');

  const includedRows = included.map((row) => `    <tr>
      <th scope="row"><a href="${row.listing.url}">${esc(row.listing.name)}</a></th>
      <td><a href="${statePath(row.listing.state)}">${esc(row.listing.state)}</a></td>
      <td>${esc(row.listing.city)}</td>
      <td>${esc(row.rental)}</td>
      <td>${row.admission ? esc(row.admission) : 'Not in this field'}</td>
      <td>${esc(checkedLabel(row.checked))}</td>
    </tr>`).join('\n');

  const csv = [
    'state,city,rink,lowest_rental_dollar,rental,admission,checked,source_url,rink_path',
    ...rows.map((row) => [
      `"${row.listing.state.replace(/"/g, '""')}"`,
      `"${row.listing.city.replace(/"/g, '""')}"`,
      `"${row.listing.name.replace(/"/g, '""')}"`,
      row.amount.toFixed(2),
      `"${String(row.rental).replace(/"/g, '""')}"`,
      `"${String(row.admission).replace(/"/g, '""')}"`,
      row.checked,
      `"${String(row.sourceUrl).replace(/"/g, '""')}"`,
      row.listing.url,
    ].join(',')),
  ].join('\n');

  const citeHtml = `<p>Skate rental prices by state, from stored rental strings: <a href="${SITE_URL}${RENTAL_PATH}">Where does skate rental cost the least?</a> Ice Skating Near You, last updated ${UPDATED}. ${rows.length} rinks with a dollar rental in ${stateRows.length} states. A rental string that says included is listed separately and is not given a dollar rank. Confirm the price with the rink.</p>`;

  const faqs = [
    {
      q: 'Which stored skate rental is the cheapest in this file?',
      a: cheapest
        ? `${twoDollar.length} rinks share the lowest printed rental dollar, ${money(cheapest.amount)}. One of them is ${cheapest.listing.name} in ${cheapest.listing.city}, ${cheapest.listing.state}. The rental field says "${cheapest.rental}". That figure was stored ${checkedLabel(cheapest.checked)}. A weekday or night rate can be the figure when the string prints more than one price.`
        : 'No published listing had a dollar amount in the rental field.',
    },
    {
      q: 'Which published skate rental is the highest in this comparison?',
      a: priciest
        ? `${priciest.listing.name} in ${priciest.listing.city}, ${priciest.listing.state} has the highest of those lowest-dollar rental figures, ${money(priciest.amount)}. The rental field says "${priciest.rental}". Checked ${checkedLabel(priciest.checked)}. Another rink can charge more for a rental this file does not store.`
        : 'No rental dollar was available to rank.',
    },
    {
      q: 'Does a low rental mean the whole visit is that cheap?',
      a: 'No. This rank uses only the rental field. Admission is a separate column and is not added in. The admission comparison is a different page. A rink whose rental string says included is not ranked as $0. It is listed in the included table.',
    },
    {
      q: 'Why is my rink missing?',
      a: `This page includes only listings that are still published and have a rental string with a dollar amount, or a rental string that says included. ${num(listings.length - rows.length - included.length)} other published listings are not in either table. ${skipped} stored price ${plural(skipped, 'row was', 'rows were')} skipped because the rental field had no dollar amount and did not say included. A missing rink may still rent skates.`,
    },
    {
      q: 'Can I cite or embed this comparison?',
      a: `Yes. Name the rink, the state, the lowest rental dollar, and the date on that row, and link to ${SITE_URL}${RENTAL_PATH}. The comparison was assembled ${UPDATED} from prices already on file. It is not a new visit to every operator page on that date.`,
    },
  ];

  const twoDollarNames = twoDollar.map((row) => `${row.listing.name} in ${row.listing.city}, ${row.listing.state}`).join('; ');

  const body = `<p>The lowest rental dollar in this file is ${esc(money(cheapest.amount))}. ${twoDollar.length} ${plural(twoDollar.length, 'rink prints', 'rinks print')} that figure: ${esc(twoDollarNames)}. The highest of those lowest-dollar rental figures is ${esc(money(priciest.amount))} at <a href="${priciest.listing.url}">${esc(priciest.listing.name)}</a> in ${esc(priciest.listing.city)}, ${esc(priciest.listing.state)}: "${esc(priciest.rental)}".</p>
<p>This is not a ranking of admission, and it is not the <a href="/us-ice-rinks-by-state/">count of rinks by state</a>. Most listings have no stored rental. A state with no row had no dollar rental in the file. ${included.length} stored rental ${plural(included.length, 'string says', 'strings say')} the rental is included, and those rows sit in a separate table.</p>

<h2 id="methodology">Methodology</h2>
<p>Last updated ${UPDATED}. Each row comes from <code>data/prices.json</code>, which stores a rental string, a source URL, and the date that string was copied. The comparison number starts as the lowest dollar amount in the rental string. When that string has more than one piece, a piece that says "and under" or "under" an age is left out. "$4 weekend/holiday; $2 weekday and night" ranks as $2, because the weekday piece is a rental price, not a toddler rate. A string that says rental is included is not given a dollar rank, even when that string also prints an admission price. The admission column is shown and is not added to the rental figure.</p>
<p>The page was assembled ${UPDATED}. The checked date on each row is the date stored with that price, not a claim that every operator page was re-opened on ${UPDATED}. ${num(rows.length)} published listings had a dollar rental. They fall in ${stateRows.length} states. ${num(included.length)} listings say the rental is included. Prices change. Confirm the price with the rink.</p>
<p>Related pages: <a href="/cheapest-public-ice-skating-by-state/">cheapest public ice skating by state</a>, which ranks admission, <a href="/blog/how-much-does-ice-skating-cost/">how much ice skating costs</a>, and <a href="/highest-rated-ice-rinks-by-state/">highest-rated ice rinks by state</a>.</p>

<h2 id="by-state">Cheapest and priciest skate rental by state</h2>
<p>Sorted by the cheapest printed rental dollar in that state, lowest first. "Priciest" means the highest of those lowest-dollar rental figures in the same state, not the most expensive rental the rink has ever sold.</p>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">State</th>
      <th scope="col">Priced rentals</th>
      <th scope="col">Lowest rental</th>
      <th scope="col">Rink at that rental</th>
      <th scope="col">Highest of those lows</th>
      <th scope="col">Rink at that rental</th>
    </tr>
  </thead>
  <tbody>
${tableRows}
  </tbody>
</table>
</div>
<p class="data-note">Rental strings from data/prices.json. Table assembled ${UPDATED}. ${num(listings.length)} published listings were in the directory. ${num(rows.length)} had a dollar rental.</p>

<h2 id="included">Rental included in the stored price</h2>
<p>These rental strings say the skates are included. They are not ranked as $0, and they are not mixed into the dollar table.</p>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">Rink</th>
      <th scope="col">State</th>
      <th scope="col">City</th>
      <th scope="col">Rental string</th>
      <th scope="col">Admission string</th>
      <th scope="col">Checked</th>
    </tr>
  </thead>
  <tbody>
${includedRows}
  </tbody>
</table>
</div>

<h2 id="every-rental">Every stored dollar rental</h2>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">Rink</th>
      <th scope="col">State</th>
      <th scope="col">City</th>
      <th scope="col">Lowest rental dollar</th>
      <th scope="col">Full rental string</th>
      <th scope="col">Admission string</th>
      <th scope="col">Checked</th>
      <th scope="col">Source</th>
    </tr>
  </thead>
  <tbody>
${detailRows}
  </tbody>
</table>
</div>

<h2 id="cite">Cite or embed this</h2>
<p>Suggested citation: Ice Skating Near You, "Where does skate rental cost the least?," ${UPDATED}, ${esc(SITE_URL)}${RENTAL_PATH}.</p>
<p>Paste this HTML. It links back here and states the date.</p>
<pre class="cite-snippet"><code>${esc(citeHtml)}</code></pre>
<p>The dollar-rental table as CSV.</p>
<pre class="cite-snippet"><code>${esc(csv)}</code></pre>
<div class="prose">
${faqBlock(faqs, 'Skate rental price questions')}
</div>`;

  const jsonld = [
    {
      '@type': 'Dataset',
      name: 'Skate rental prices by state, 2026',
      description: meta.description,
      url: SITE_URL + RENTAL_PATH,
      dateModified: UPDATED_ISO,
      creator: { '@type': 'Organization', name: 'Ice Skating Near You', url: SITE_URL },
      spatialCoverage: { '@type': 'Place', name: 'United States' },
    },
    faqJsonLd(faqs),
  ];
  return { meta, body, jsonld };
}
