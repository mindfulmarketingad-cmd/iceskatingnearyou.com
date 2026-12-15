/**
 * Cheapest and priciest published public-skate admission by state.
 * Uses data/prices.json only. Does not invent a price and does not
 * repeat the national rink-count page.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ADMISSION_PATH = '/cheapest-public-ice-skating-by-state/';
const UPDATED = 'December 15, 2026';
const UPDATED_ISO = '2026-12-15';

export { ADMISSION_PATH };

const CHILD_RATE = /and under|or under|under \d|younger|toddler|infant|\d+ and under/i;

function dollarsIn(text) {
  return [...String(text || '').matchAll(/\$(\d+(?:,\d{3})?(?:\.\d+)?)/g)]
    .map((match) => Number(match[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n));
}

/**
 * Lowest dollar in the admission string. When the string has more than one
 * piece, a piece that says "and under" or "under" an age is left out, so a
 * toddler rate does not set the rank. Youth rates that do not use those
 * words can still be the figure. The full string stays in the table.
 */
function lowestDollar(admission) {
  const text = String(admission || '');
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

export function admissionStudyPage(ctx) {
  const {
    root, listings, statePath, esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd, SITE_URL,
  } = ctx;
  const prices = JSON.parse(readFileSync(join(root, 'data/prices.json'), 'utf8'));
  const byId = new Map(listings.map((listing) => [listing.placeId || listing.id, listing]));
  const rows = [];
  let skipped = 0;
  for (const [placeId, price] of Object.entries(prices)) {
    if (placeId.startsWith('_')) continue;
    const listing = byId.get(placeId);
    if (!listing) continue;
    const amount = lowestDollar(price.admission);
    if (amount == null) {
      skipped += 1;
      continue;
    }
    rows.push({
      listing,
      amount,
      admission: price.admission,
      rental: price.rental || '',
      checked: price.checked || '',
      sourceUrl: price.sourceUrl || '',
    });
  }
  rows.sort((a, b) => a.amount - b.amount || a.listing.state.localeCompare(b.listing.state) || a.listing.name.localeCompare(b.listing.name));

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
  const sameRink = cheapest.listing.placeId === priciest.listing.placeId;

  const title = fitTitle('Cheapest Public Ice Skating by State, 2026', 'Cheapest Ice Skating by State, 2026', 'Cheapest Public Skating by State');
  const description = fitDescription(
    [
      `Cheapest and priciest public skate admission by state, using the lowest dollar in each stored admission string. ${num(rows.length)} sourced prices. Not every rink.`,
      `Public skate admission compared by state from ${num(rows.length)} sourced prices on file. The rank uses the lowest dollar printed, not a new survey.`,
    ],
    ['Assembled December 15, 2026.', 'Confirm the price with the rink.', 'See the full admission string.'],
  );
  const h1 = 'Where is public ice skating cheapest?';
  const meta = {
    path: ADMISSION_PATH,
    title,
    description,
    ogTitle: h1,
    ogDescription: description,
    h1,
    lede: `A December 15, 2026 comparison of public-skate admission strings already stored for ${num(rows.length)} rinks in ${stateRows.length} states. The rank uses the lowest dollar amount printed in each admission field. Last updated ${UPDATED}.`,
    layout: 'wide',
    nav: 'states',
    trail: [{ label: 'States', href: '/states/' }, { label: 'Cheapest public skating by state' }],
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
      <td>${esc(row.admission)}</td>
      <td>${row.rental ? esc(row.rental) : 'Not in this field'}</td>
      <td>${esc(checkedLabel(row.checked))}</td>
      <td>${row.sourceUrl ? `<a href="${esc(row.sourceUrl)}" target="_blank" rel="nofollow noopener noreferrer">Source</a>` : 'No URL stored'}</td>
    </tr>`).join('\n');

  const csv = [
    'state,city,rink,lowest_dollar,admission,rental,checked,source_url,rink_path',
    ...rows.map((row) => [
      `"${row.listing.state.replace(/"/g, '""')}"`,
      `"${row.listing.city.replace(/"/g, '""')}"`,
      `"${row.listing.name.replace(/"/g, '""')}"`,
      row.amount.toFixed(2),
      `"${String(row.admission).replace(/"/g, '""')}"`,
      `"${String(row.rental).replace(/"/g, '""')}"`,
      row.checked,
      `"${String(row.sourceUrl).replace(/"/g, '""')}"`,
      row.listing.url,
    ].join(',')),
  ].join('\n');

  const citeHtml = `<p>Cheapest and priciest public skate admission by state, from stored admission strings: <a href="${SITE_URL}${ADMISSION_PATH}">Where is public ice skating cheapest?</a> Ice Skating Near You, last updated ${UPDATED}. ${rows.length} sourced prices in ${stateRows.length} states. A piece that says "and under" is left out when the string has another price. A resident or weekday rate can still be the figure. Confirm the price with the rink.</p>`;

  const faqs = [
    {
      q: 'Which state has the cheapest public ice skating in this file?',
      a: `${cheapest.listing.state} has the lowest printed dollar, ${money(cheapest.amount)}, at ${cheapest.listing.name} in ${cheapest.listing.city}. The admission field says "${cheapest.admission}". That figure was stored ${checkedLabel(cheapest.checked)}. Pieces that say "and under" are left out when the string has another price. A resident, weekday, or youth rate that does not use those words can still be the figure.`,
    },
    {
      q: 'Which published admission is the highest in this comparison?',
      a: `${priciest.listing.name} in ${priciest.listing.city}, ${priciest.listing.state} has the highest of those lowest-dollar figures, ${money(priciest.amount)}. The admission field says "${priciest.admission}". Checked ${checkedLabel(priciest.checked)}. ${sameRink ? 'It is the same rink as the low end, which means only one price was on file.' : 'Another rink can charge more in a session this file does not store.'}`,
    },
    {
      q: 'Does a low number mean the whole visit is that cheap?',
      a: 'No. The rank ignores skate rental unless the admission field itself says rental is included. A separate rental field is shown in the detail table and is not added into the rank. A piece that says "and under" or "under" an age is left out when the string has another price, so a toddler rate does not set the rank. "Free" is not treated as $0 unless the field prints a zero dollar amount. A youth price that does not use those words can still be the comparison figure. One state can have a single priced rink, so its cheapest and priciest columns match.',
    },
    {
      q: 'Why is my rink missing?',
      a: `This page includes only listings that are still published and have an admission string with a dollar amount in the price file. ${num(listings.length - rows.length)} other published listings are not in the table. ${skipped} stored price ${plural(skipped, 'row was', 'rows were')} skipped because the admission field had no dollar amount. A missing rink may still sell tickets.`,
    },
    {
      q: 'Can I cite or embed this comparison?',
      a: `Yes. Name the rink, the state, the lowest dollar, and the date on that row, and link to ${SITE_URL}${ADMISSION_PATH}. The comparison was assembled ${UPDATED} from prices already on file. It is not a new visit to every operator page on that date.`,
    },
  ];

  const body = `<p>The lowest dollar in this file is ${esc(money(cheapest.amount))} at <a href="${cheapest.listing.url}">${esc(cheapest.listing.name)}</a> in ${esc(cheapest.listing.city)}, ${esc(cheapest.listing.state)}. The admission string is "${esc(cheapest.admission)}". The highest of those lowest-dollar figures is ${esc(money(priciest.amount))} at <a href="${priciest.listing.url}">${esc(priciest.listing.name)}</a> in ${esc(priciest.listing.city)}, ${esc(priciest.listing.state)}: "${esc(priciest.admission)}".</p>
<p>This is not a ranking of the best rink, and it is not the <a href="/us-ice-rinks-by-state/">count of rinks by state</a>. Most listings have no stored admission. A state with no row had no priced listing in the file.</p>

<h2 id="methodology">Methodology</h2>
<p>Last updated ${UPDATED}. Each row comes from <code>data/prices.json</code>, which stores an admission string, a source URL, and the date that string was copied. The comparison number starts as the lowest dollar amount in the admission string. When that string has more than one piece, a piece that says "and under" or "under" an age is left out, so a toddler rate does not set the rank. "$10 ages 6 and up, $1 ages 5 and under" ranks as $10. "$16 adult, $8 weekday" still ranks as $8, because the weekday piece does not say "under." A youth rate that does not use those words can still be the figure. A word such as "free" does not become $0 unless the field prints a zero dollar amount. Skate rental is ranked only when it sits in the admission string. The rental column is separate and is not added to the admission figure.</p>
<p>The page was assembled ${UPDATED}. The checked date on each row is the date stored with that price, not a claim that every operator page was re-opened on ${UPDATED}. ${num(rows.length)} published listings had a dollar amount. They fall in ${stateRows.length} states. Prices change, and a session this file does not store can cost more or less. Confirm the price with the rink.</p>
<p>Related pages: <a href="/blog/how-much-does-ice-skating-cost/">how much ice skating costs</a>, which quotes individual operator pages in its own guide, and <a href="/public-ice-skating-near-me/">public ice skating near me</a>, which is a wording list and not a price list.</p>

<h2 id="by-state">Cheapest and priciest by state</h2>
<p>Sorted by the cheapest printed dollar in that state, lowest first. "Priciest" means the highest of those lowest-dollar figures in the same state, not the most expensive session the rink has ever sold.</p>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">State</th>
      <th scope="col">Priced rinks</th>
      <th scope="col">Cheapest printed</th>
      <th scope="col">Rink</th>
      <th scope="col">Priciest printed</th>
      <th scope="col">Rink</th>
    </tr>
  </thead>
  <tbody>
${tableRows}
  </tbody>
</table>
</div>

<h2 id="every-price">Every stored admission</h2>
<p>Sorted by the comparison dollar, lowest first. Read the admission string before you treat the dollar as the adult price.</p>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">Rink</th>
      <th scope="col">State</th>
      <th scope="col">City</th>
      <th scope="col">Lowest dollar</th>
      <th scope="col">Admission string</th>
      <th scope="col">Rental string</th>
      <th scope="col">Price checked</th>
      <th scope="col">Source</th>
    </tr>
  </thead>
  <tbody>
${detailRows}
  </tbody>
</table>
</div>

<h2 id="cite">Cite or embed this</h2>
<p>Shareable title: Where is public ice skating cheapest? Suggested citation: Ice Skating Near You, "Cheapest Public Ice Skating by State, 2026," ${UPDATED}, ${esc(SITE_URL)}${ADMISSION_PATH}.</p>
<p>Paste this HTML. It links back here and states what the dollar means.</p>
<pre class="cite-snippet"><code>${esc(citeHtml)}</code></pre>
<p>The same rows as CSV. <code>lowest_dollar</code> is the comparison figure. <code>admission</code> is the full stored string.</p>
<pre class="cite-snippet"><code>${esc(csv)}</code></pre>
<div class="prose">
${faqBlock(faqs, 'Public skate price questions')}
</div>`;

  const jsonld = [
    {
      '@type': 'Dataset',
      name: 'Cheapest public ice skating admission by state, 2026',
      description: meta.description,
      url: SITE_URL + ADMISSION_PATH,
      dateModified: UPDATED_ISO,
      creator: { '@type': 'Organization', name: 'Ice Skating Near You', url: SITE_URL },
      spatialCoverage: { '@type': 'Place', name: 'United States' },
    },
    faqJsonLd(faqs),
  ];
  return { meta, body, jsonld };
}
