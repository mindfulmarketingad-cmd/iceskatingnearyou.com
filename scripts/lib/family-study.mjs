/**
 * Family-of-4 public skate outing cost by state.
 * Combines stored admission and rental strings. Does not invent a price,
 * and does not repeat the admission-only or rental-only comparisons.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FAMILY_PATH = '/family-ice-skating-cost-by-state/';
const UPDATED = 'December 23, 2026';
const UPDATED_ISO = '2026-12-23';

export { FAMILY_PATH };

const CHILD_RATE = /and under|or under|under \d|younger|toddler|infant|\d+ and under/i;
const INCLUDED = /included/i;

function dollarsIn(text) {
  return [...String(text || '').matchAll(/\$(\d+(?:,\d{3})?(?:\.\d+)?)/g)]
    .map((match) => Number(match[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n));
}

function lowestDollar(text, { skipIncluded = false } = {}) {
  const raw = String(text || '');
  if (!raw) return null;
  if (skipIncluded && INCLUDED.test(raw)) return null;
  const all = dollarsIn(raw);
  if (!all.length) return null;
  const parts = raw.split(/;|\||,(?=\s*\$)/);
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

export function familyStudyPage(ctx) {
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
    const admission = price.admission || '';
    const rental = price.rental || '';
    const admissionEach = lowestDollar(admission);
    if (admissionEach == null) {
      skipped += 1;
      continue;
    }
    const included = INCLUDED.test(rental);
    const rentalEach = included ? 0 : lowestDollar(rental, { skipIncluded: true });
    if (!included && rentalEach == null) {
      skipped += 1;
      continue;
    }
    const family = Math.round((4 * admissionEach + 4 * rentalEach) * 100) / 100;
    rows.push({
      listing,
      admission,
      rental,
      admissionEach,
      rentalEach,
      included,
      family,
      checked: price.checked || '',
      sourceUrl: price.sourceUrl || '',
    });
  }
  rows.sort((a, b) => a.family - b.family || a.listing.state.localeCompare(b.listing.state) || a.listing.name.localeCompare(b.listing.name));

  const byState = new Map();
  for (const row of rows) {
    if (!byState.has(row.listing.state)) byState.set(row.listing.state, []);
    byState.get(row.listing.state).push(row);
  }
  const stateRows = [...byState.entries()].map(([state, items]) => {
    const sorted = [...items].sort((a, b) => a.family - b.family || a.listing.name.localeCompare(b.listing.name));
    return {
      state,
      href: statePath(state),
      items: sorted,
      low: sorted[0].family,
      high: sorted[sorted.length - 1].family,
      cheapest: sorted.filter((row) => row.family === sorted[0].family),
    };
  }).sort((a, b) => a.low - b.low || a.state.localeCompare(b.state));

  const cheapest = rows[0];
  const priciest = [...rows].sort((a, b) => b.family - a.family || a.listing.name.localeCompare(b.listing.name))[0];

  const title = fitTitle('Family Ice Skating Cost by State, 2026', 'Family Ice Skating Cost by State');
  const description = fitDescription(
    [
      'Family ice skating cost by state: four stored admissions plus four skate rentals. Last updated December 23, 2026. Confirm the price with the rink.',
      `Compare a family-of-4 skate outing from stored prices. ${num(rows.length)} rinks. Last updated December 23, 2026. Not a new price check.`,
    ],
    ['Cite the date.', 'Youth rates can differ.', 'Prices change.'],
  );
  const h1 = 'What does a family skate outing cost?';
  const meta = {
    path: FAMILY_PATH,
    title,
    description,
    ogTitle: h1,
    ogDescription: description,
    h1,
    lede: `A December 23, 2026 comparison of stored admission and rental strings for ${num(rows.length)} rinks in ${stateRows.length} states. The family figure is four of the comparison admission dollars plus four rentals, or four admissions when rental is included. Last updated ${UPDATED}.`,
    layout: 'wide',
    nav: 'states',
    trail: [{ label: 'States', href: '/states/' }, { label: 'Family ice skating cost by state' }],
  };

  const rinkCell = (group) => group.map((row) => `<a href="${row.listing.url}">${esc(row.listing.name)}</a> (${esc(money(row.family))})`).join('; ');
  const tableRows = stateRows.map((row) => `    <tr>
      <th scope="row"><a href="${row.href}">${esc(row.state)}</a></th>
      <td>${num(row.items.length)}</td>
      <td>${esc(money(row.low))}</td>
      <td>${rinkCell(row.cheapest)}</td>
      <td>${esc(money(row.high))}</td>
    </tr>`).join('\n');

  const detailRows = rows.map((row) => `    <tr>
      <th scope="row"><a href="${row.listing.url}">${esc(row.listing.name)}</a></th>
      <td><a href="${statePath(row.listing.state)}">${esc(row.listing.state)}</a></td>
      <td>${esc(row.listing.city)}</td>
      <td>${esc(money(row.admissionEach))}</td>
      <td>${row.included ? 'Included' : esc(money(row.rentalEach))}</td>
      <td>${esc(money(row.family))}</td>
      <td>${esc(row.admission)}</td>
      <td>${esc(row.rental || 'Not stored')}</td>
      <td>${esc(checkedLabel(row.checked))}</td>
    </tr>`).join('\n');

  const csv = [
    'state,city,rink,admission_each,rental_each,family_of_4,admission,rental,checked,source_url,rink_path',
    ...rows.map((row) => [
      `"${row.listing.state.replace(/"/g, '""')}"`,
      `"${row.listing.city.replace(/"/g, '""')}"`,
      `"${row.listing.name.replace(/"/g, '""')}"`,
      row.admissionEach.toFixed(2),
      row.included ? 'included' : row.rentalEach.toFixed(2),
      row.family.toFixed(2),
      `"${String(row.admission).replace(/"/g, '""')}"`,
      `"${String(row.rental).replace(/"/g, '""')}"`,
      row.checked,
      `"${String(row.sourceUrl).replace(/"/g, '""')}"`,
      row.listing.url,
    ].join(',')),
  ].join('\n');

  const calcOptions = rows.map((row) => `<option value="${esc(row.listing.url)}" data-adm="${row.admissionEach}" data-rent="${row.included ? 0 : row.rentalEach}" data-included="${row.included ? '1' : '0'}">${esc(row.listing.name)}, ${esc(row.listing.city)}, ${esc(row.listing.state)}</option>`).join('\n');

  const citeHtml = `<p>Family ice skating cost by state, from stored admission and rental strings: <a href="${SITE_URL}${FAMILY_PATH}">What does a family skate outing cost?</a> Ice Skating Near You, last updated ${UPDATED}. ${rows.length} rinks in ${stateRows.length} states. The family figure is four comparison admission dollars plus four rentals, unless the rental string says included. Confirm the price with the rink.</p>`;

  const faqs = [
    {
      q: 'Which stored family outing is the cheapest in this file?',
      a: cheapest
        ? `${cheapest.listing.name} in ${cheapest.listing.city}, ${cheapest.listing.state} has the lowest family-of-4 figure, ${money(cheapest.family)}. Admission comparison figure ${money(cheapest.admissionEach)}. Rental ${cheapest.included ? 'included' : money(cheapest.rentalEach)}. Checked ${checkedLabel(cheapest.checked)}.`
        : 'No published listing had both an admission dollar and a rental figure.',
    },
    {
      q: 'How is the family-of-4 figure calculated?',
      a: 'Each skater is charged the same comparison admission dollar used on the cheapest-admission page: the lowest dollar in the admission string after a toddler "and under" piece is left out when another price exists. Rental uses the lowest dollar in the rental string, or $0 when that string says included. The family figure is four admissions plus four rentals. Youth rates, family packs, tax, and session length are not modeled. The full strings stay in the table.',
    },
    {
      q: 'Is this the same as cheapest public ice skating by state?',
      a: 'No. That page ranks admission only. Skate rental prices by state ranks rental only. This page adds the two stored figures for a four-person outing. A rink can be cheap to enter and still cost more once rental is added.',
    },
    {
      q: 'Why is my rink missing?',
      a: `This page includes only listings that are still published and have both a dollar admission and either a dollar rental or a rental string that says included. ${num(listings.length - rows.length)} other published listings are not in the table. ${skipped} stored price ${plural(skipped, 'row was', 'rows were')} skipped because one of those figures was missing. A missing rink may still sell tickets.`,
    },
    {
      q: 'Can I cite or embed this comparison?',
      a: `Yes. Name the rink, the state, the family figure, and the date on that row, and link to ${SITE_URL}${FAMILY_PATH}. The comparison was assembled ${UPDATED} from prices already on file. It is not a new visit to every operator page on that date.`,
    },
  ];

  const body = `<p>The lowest family-of-4 figure in this file is ${esc(money(cheapest.family))} at <a href="${cheapest.listing.url}">${esc(cheapest.listing.name)}</a> in ${esc(cheapest.listing.city)}, ${esc(cheapest.listing.state)}. The highest is ${esc(money(priciest.family))} at <a href="${priciest.listing.url}">${esc(priciest.listing.name)}</a> in ${esc(priciest.listing.city)}, ${esc(priciest.listing.state)}.</p>
<p>This is not a ranking of admission alone, not a ranking of rental alone, and not the <a href="/us-ice-rinks-by-state/">count of rinks by state</a>. Most listings have no stored pair of prices. A state with no row had no rink with both figures.</p>

<h2 id="calculator">Outing cost calculator</h2>
<p>Pick a rink from the stored rows, then set how many people need admission and how many need rental. The calculator uses the same comparison dollars as the table. It does not add tax, and it does not switch to a youth rate.</p>
<form class="family-calc" id="family-calc">
  <p><label for="family-rink">Rink</label><br>
  <select id="family-rink" name="rink">${calcOptions}</select></p>
  <p><label for="family-skaters">People skating</label> <input id="family-skaters" name="skaters" type="number" min="1" max="12" value="4"></p>
  <p><label for="family-rentals">People renting skates</label> <input id="family-rentals" name="rentals" type="number" min="0" max="12" value="4"></p>
  <p><button type="submit">Estimate from stored prices</button></p>
  <p id="family-calc-out" class="data-note">Choose a rink and estimate. Confirm the live price with the rink.</p>
</form>
<script>
(function () {
  var form = document.getElementById('family-calc');
  if (!form) return;
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var rink = document.getElementById('family-rink');
    var option = rink.options[rink.selectedIndex];
    var skaters = Math.max(1, Number(document.getElementById('family-skaters').value) || 1);
    var rentals = Math.max(0, Number(document.getElementById('family-rentals').value) || 0);
    var adm = Number(option.getAttribute('data-adm') || 0);
    var rent = Number(option.getAttribute('data-rent') || 0);
    var included = option.getAttribute('data-included') === '1';
    var total = skaters * adm + (included ? 0 : rentals * rent);
    var rentBit = included ? 'rental included' : (rentals + ' rental' + (rentals === 1 ? '' : 's') + ' at $' + rent.toFixed(2));
    document.getElementById('family-calc-out').textContent = option.text + ': ' + skaters + ' admission' + (skaters === 1 ? '' : 's') + ' at $' + adm.toFixed(2) + ', ' + rentBit + '. Stored estimate $' + total.toFixed(2) + '. Confirm with the rink.';
  });
})();
</script>

<h2 id="methodology">Methodology</h2>
<p>Last updated ${UPDATED}. Each row comes from <code>data/prices.json</code>, which stores an admission string, a rental string, a source URL, and the date those strings were copied. The admission figure is the lowest dollar in the admission string. When that string has more than one piece, a piece that says "and under" or "under" an age is left out. The rental figure is the lowest dollar in the rental string, using the same child-rate rule. A rental string that says included counts as $0 rental. The family-of-4 figure is four admission figures plus four rental figures.</p>
<p>The page was assembled ${UPDATED}. The checked date on each row is the date stored with that price, not a claim that every operator page was re-opened on ${UPDATED}. ${num(rows.length)} published listings had both figures. They fall in ${stateRows.length} states. Prices change. Confirm the price with the rink.</p>
<p>Related pages: <a href="/cheapest-public-ice-skating-by-state/">cheapest public ice skating by state</a>, <a href="/skate-rental-prices-by-state/">skate rental prices by state</a>, and <a href="/blog/how-much-does-ice-skating-cost/">how much ice skating costs</a>.</p>

<h2 id="by-state">Family-of-4 outing cost by state</h2>
<p>Sorted by the cheapest family figure in that state, lowest first. "Highest" means the highest of those family figures in the same state.</p>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">State</th>
      <th scope="col">Priced rinks</th>
      <th scope="col">Lowest family of 4</th>
      <th scope="col">Rink at that figure</th>
      <th scope="col">Highest family of 4</th>
    </tr>
  </thead>
  <tbody>
${tableRows}
  </tbody>
</table>
</div>
<p class="data-note">Admission and rental strings from data/prices.json. Table assembled ${UPDATED}. ${num(listings.length)} published listings were in the directory. ${num(rows.length)} had both figures.</p>

<h2 id="every-outing">Every stored family outing</h2>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">Rink</th>
      <th scope="col">State</th>
      <th scope="col">City</th>
      <th scope="col">Admission each</th>
      <th scope="col">Rental each</th>
      <th scope="col">Family of 4</th>
      <th scope="col">Admission string</th>
      <th scope="col">Rental string</th>
      <th scope="col">Checked</th>
    </tr>
  </thead>
  <tbody>
${detailRows}
  </tbody>
</table>
</div>

<h2 id="cite">Cite or embed this</h2>
<p>Suggested citation: Ice Skating Near You, "What does a family skate outing cost?," ${UPDATED}, ${esc(SITE_URL)}${FAMILY_PATH}.</p>
<p>Paste this HTML. It links back here and states the date.</p>
<pre class="cite-snippet"><code>${esc(citeHtml)}</code></pre>
<p>The family-outing table as CSV.</p>
<pre class="cite-snippet"><code>${esc(csv)}</code></pre>
<div class="prose">
${faqBlock(faqs, 'Family ice skating cost questions')}
</div>`;

  const jsonld = [
    {
      '@type': 'Dataset',
      name: 'Family ice skating cost by state, 2026',
      description: meta.description,
      url: SITE_URL + FAMILY_PATH,
      dateModified: UPDATED_ISO,
      creator: { '@type': 'Organization', name: 'Ice Skating Near You', url: SITE_URL },
      spatialCoverage: { '@type': 'Place', name: 'United States' },
    },
    faqJsonLd(faqs),
  ];
  return { meta, body, jsonld };
}
