/**
 * Two generated pages that use this directory's own listings:
 * a public-skate wording index, and a state-by-state rink count.
 * Neither page invents hours or prices. Tag columns are the directory's
 * text rules, and population is the Census file in data/.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const STUDY_PATH = '/us-ice-rinks-by-state/';
const PUBLIC_SKATE_PATH = '/public-ice-skating-near-me/';
const STUDY_UPDATED = 'December 14, 2026';
const STUDY_UPDATED_ISO = '2026-12-14';

export { STUDY_PATH, PUBLIC_SKATE_PATH };

function loadPopulations(root) {
  const file = JSON.parse(readFileSync(join(root, 'data/state-population-2025.json'), 'utf8'));
  return file;
}

function publicSkateMatch(listing) {
  const name = listing.name || '';
  const description = listing.description || '';
  const subtypes = listing.subtypes || '';
  const nameHit = /public skat|open skat/i.test(name);
  const descHit = /public skat|open skat/i.test(description);
  const subHit = /public skat|open skat/i.test(subtypes);
  if (!nameHit && !descHit && !subHit) return null;
  return { nameHit, descHit, subHit, description };
}

function per100k(count, population) {
  if (!population) return null;
  return (count / population) * 100000;
}

function fmtPer(value) {
  if (value == null || Number.isNaN(value)) return 'n/a';
  return value.toFixed(2);
}

/**
 * @returns {{ study: { meta, body, jsonld }, publicSkate: { meta, body, jsonld } }}
 */
export function directoryStudyPages(ctx) {
  const {
    root, listings, byState, stateNames, statePath,
    esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd,
    DATA_DATE_LABEL, SITE_URL,
  } = ctx;
  const populationFile = loadPopulations(root);
  const populations = populationFile.populations || {};
  const study = buildStudy({
    listings, byState, stateNames, statePath, populations,
    esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd,
    DATA_DATE_LABEL, SITE_URL,
  });
  const publicSkate = buildPublicSkate({
    listings, stateNames, statePath,
    esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd,
    DATA_DATE_LABEL, SITE_URL,
  });
  return { study, publicSkate };
}

function buildStudy(ctx) {
  const {
    listings, byState, stateNames, statePath, populations,
    esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd,
    DATA_DATE_LABEL, SITE_URL,
  } = ctx;
  const rows = stateNames.map((state) => {
    const items = byState.get(state) || [];
    let outdoor = 0;
    let seasonal = 0;
    let both = 0;
    let closed = 0;
    for (const listing of items) {
      const features = new Set(listing.features || []);
      const isOutdoor = features.has('Outdoor rink');
      const isSeasonal = features.has('Seasonal rink');
      if (isOutdoor) outdoor += 1;
      if (isSeasonal) seasonal += 1;
      if (isOutdoor && isSeasonal) both += 1;
      if (listing.status === 'CLOSED_TEMPORARILY') closed += 1;
    }
    const population = populations[state] || null;
    return {
      state,
      href: statePath(state),
      n: items.length,
      outdoor,
      seasonal,
      both,
      closed,
      population,
      per: per100k(items.length, population),
      outdoorPer: per100k(outdoor, population),
    };
  }).sort((a, b) => (b.per ?? -1) - (a.per ?? -1) || b.n - a.n || a.state.localeCompare(b.state));

  const total = rows.reduce((sum, row) => sum + row.n, 0);
  const totalOutdoor = rows.reduce((sum, row) => sum + row.outdoor, 0);
  const totalSeasonal = rows.reduce((sum, row) => sum + row.seasonal, 0);
  const totalBoth = rows.reduce((sum, row) => sum + row.both, 0);
  const totalClosed = rows.reduce((sum, row) => sum + row.closed, 0);
  const totalPop = rows.reduce((sum, row) => sum + (row.population || 0), 0);
  const totalPer = per100k(total, totalPop);
  const byCount = [...rows].sort((a, b) => b.n - a.n || a.state.localeCompare(b.state));
  const byOutdoor = [...rows].sort((a, b) => b.outdoor - a.outdoor || a.state.localeCompare(b.state));
  const byOutdoorPer = [...rows].filter((row) => row.outdoor > 0).sort((a, b) => (b.outdoorPer ?? -1) - (a.outdoorPer ?? -1));
  const perLeader = rows[0];
  const countLeader = byCount[0];
  const outdoorLeader = byOutdoor[0];
  const outdoorPerLeader = byOutdoorPer[0];
  const secondPer = rows[1];

  const title = fitTitle('US Ice Rinks by State: 2026 Count', 'Ice Rinks by State, 2026 Count', 'US Ice Rinks by State');
  const description = fitDescription(
    [
      `State-by-state ice rink counts from this directory, with outdoor and seasonal tags and rinks per 100,000 people. Population is the July 1, 2025 Census estimate.`,
      `Ice rink counts for every state in this directory, plus outdoor and seasonal tags and rinks per 100,000 people, using July 1, 2025 Census population.`,
    ],
    ['Updated December 14, 2026.', 'Cite the table with the link.', 'Confirm the ice before you go.'],
  );
  const h1 = 'Which states have the most ice rinks per person?';
  const meta = {
    path: STUDY_PATH,
    title,
    description,
    ogTitle: h1,
    ogDescription: description,
    h1,
    lede: `A December 14, 2026 count of the ${num(total)} ice rinks this directory publishes. Rinks per person use the U.S. Census Bureau's July 1, 2025 state population estimates, not a 2026 population. Last updated ${STUDY_UPDATED}.`,
    layout: 'wide',
    nav: 'states',
    trail: [{ label: 'States', href: '/states/' }, { label: 'Rinks by state, 2026 count' }],
  };

  const tableRows = rows.map((row) => `    <tr>
      <th scope="row"><a href="${row.href}">${esc(row.state)}</a></th>
      <td>${num(row.n)}</td>
      <td>${num(row.outdoor)}</td>
      <td>${num(row.seasonal)}</td>
      <td>${num(row.both)}</td>
      <td>${row.population ? num(row.population) : 'n/a'}</td>
      <td>${fmtPer(row.per)}</td>
    </tr>`).join('\n');

  const csv = ['state,listings,outdoor_tag,seasonal_tag,both_tags,population_2025_07_01,rinks_per_100000',
    ...rows.map((row) => [
      `"${row.state.replace(/"/g, '""')}"`,
      row.n,
      row.outdoor,
      row.seasonal,
      row.both,
      row.population ?? '',
      row.per == null ? '' : row.per.toFixed(2),
    ].join(',')),
  ].join('\n');

  const citeHtml = `<p>Ice rink counts by state, with outdoor and seasonal listing tags and rinks per 100,000 people: <a href="${SITE_URL}${STUDY_PATH}">US Ice Rinks by State, 2026 count</a>. Ice Skating Near You, last updated ${STUDY_UPDATED}. Listings are this directory's Google import (${esc(DATA_DATE_LABEL)}). Population is the U.S. Census Bureau July 1, 2025 state estimate.</p>`;

  const faqs = [
    {
      q: 'Which state has the most ice rinks in this directory?',
      a: `${countLeader.state} has the most listings, ${num(countLeader.n)}. ${byCount[1].state} has ${num(byCount[1].n)} and ${byCount[2].state} has ${num(byCount[2].n)}. A listing is one Google place that this directory still publishes. It is not a count of ice sheets.`,
    },
    {
      q: 'Which state has the most ice rinks per person?',
      a: `${perLeader.state} has ${fmtPer(perLeader.per)} listings per 100,000 residents, from ${num(perLeader.n)} listings and a July 1, 2025 population of ${num(perLeader.population)}. ${secondPer.state} is next at ${fmtPer(secondPer.per)}. The population is not a 2026 estimate.`,
    },
    {
      q: 'Do the outdoor numbers mean the ice is outdoors?',
      a: `No. An outdoor tag means the listing text matched words such as outdoor, pond, lagoon, rooftop, ice ribbon, or skating trail. ${outdoorLeader.state} has the most outdoor tags, ${num(outdoorLeader.outdoor)}. ${outdoorPerLeader.state} has the most outdoor tags per 100,000 residents, ${fmtPer(outdoorPerLeader.outdoorPer)}. A tag is not a visit, and it does not mean the ice is open.`,
    },
    {
      q: 'What population numbers does the per-person column use?',
      a: `U.S. Census Bureau Population Division, Vintage 2025, July 1, 2025 resident population, from the NST-EST2025-ALLDATA file. Puerto Rico is in that file and is not in this directory, so it is not in the table. The file was retrieved ${STUDY_UPDATED}.`,
    },
    {
      q: 'Can I cite or embed this count?',
      a: `Yes. Quote the state, the listing count, and the per-100,000 figure, and link to ${SITE_URL}${STUDY_PATH}. The suggested sentence and a CSV of the table are on the page. Last updated ${STUDY_UPDATED}. Listing data in the count is the ${DATA_DATE_LABEL} import.`,
    },
  ];

  const body = `<p>This is a count of ice skating listings, not a ranking of the best rink and not a schedule. ${esc(perLeader.state)} has the most listings per 100,000 residents in this directory (${fmtPer(perLeader.per)}, from ${num(perLeader.n)} listings). ${esc(countLeader.state)} has the most listings (${num(countLeader.n)}). ${esc(outdoorLeader.state)} has the most outdoor tags (${num(outdoorLeader.outdoor)}). ${esc(outdoorPerLeader.state)} has the most outdoor tags per 100,000 residents (${fmtPer(outdoorPerLeader.outdoorPer)}).</p>
<p>A high per-person count often means many separate listings, including small-town rinks, not larger buildings. ${esc(perLeader.state)}'s lead is that kind of count. One business that Google lists once is one row, even when the park has two sheets of ice.</p>

<h2 id="methodology">Methodology</h2>
<p>Last updated ${STUDY_UPDATED}. The listing rows are the same ${num(total)} rinks the state pages publish, from the Google Business import dated ${esc(DATA_DATE_LABEL)}. Places the import filter rejects as not a rink are excluded. That filter is name and category rules in the site build, plus a short blocklist. ${num(totalClosed)} of the ${num(total)} listings are marked temporarily closed in that import. They stay in the count because seasonal rinks are often marked closed between seasons.</p>
<p>Outdoor and seasonal columns are this directory's text tags, not a site visit. Outdoor matches words such as outdoor, pond, lagoon, rooftop, ice ribbon, or skating trail. Seasonal matches seasonal, holiday, Christmas, or winter village, wonderland, garden, or festival. A word in the business name is enough. The same listing can carry both tags. The "both" column is that overlap. Adding outdoor and seasonal together double-counts those rows, so those two columns are not parts of the listing total. A tag can fire on a word that is not skating ice. <a href="/outdoor-ice-skating/">Outdoor ice skating near me</a> is the page that drops listings whose outdoor wording did not hold up.</p>
<p>Rinks per 100,000 people use the July 1, 2025 resident population from the U.S. Census Bureau's Vintage 2025 estimates (NST-EST2025-ALLDATA). The estimate date is July 1, 2025. It is not a 2026 population. The file was retrieved ${STUDY_UPDATED} from <a href="https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/state/totals/NST-EST2025-ALLDATA.csv" target="_blank" rel="noopener noreferrer">census.gov</a>. Puerto Rico is in the Census file and is not in this directory. The table's population total is the sum of the 50 states and the District of Columbia in that file (${num(totalPop)}).</p>

<h2 id="by-state">Ice rinks by state</h2>
<p>Sorted by listings per 100,000 residents, highest first. Open a state name for the rink list.</p>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">State</th>
      <th scope="col">Listings</th>
      <th scope="col">Outdoor tag</th>
      <th scope="col">Seasonal tag</th>
      <th scope="col">Both tags</th>
      <th scope="col">Population, July 1, 2025</th>
      <th scope="col">Listings per 100,000</th>
    </tr>
  </thead>
  <tbody>
${tableRows}
  </tbody>
  <tfoot>
    <tr>
      <th scope="row">50 states and DC</th>
      <td>${num(total)}</td>
      <td>${num(totalOutdoor)}</td>
      <td>${num(totalSeasonal)}</td>
      <td>${num(totalBoth)}</td>
      <td>${num(totalPop)}</td>
      <td>${fmtPer(totalPer)}</td>
    </tr>
  </tfoot>
</table>
</div>
<p class="data-note">${num(totalOutdoor)} listings carry an outdoor tag and ${num(totalSeasonal)} carry a seasonal tag, including ${num(totalBoth)} with both. ${num(totalClosed)} listings are marked temporarily closed and are included above. Data last updated ${esc(DATA_DATE_LABEL)} for listings. This count was last updated ${STUDY_UPDATED}.</p>

<h2 id="cite">Cite or embed this</h2>
<p>Suggested citation: Ice Skating Near You, "US Ice Rinks by State: 2026 Count," ${STUDY_UPDATED}, ${esc(SITE_URL)}${STUDY_PATH}.</p>
<p>Paste this HTML. It links back here and states the two dates.</p>
<pre class="cite-snippet"><code>${esc(citeHtml)}</code></pre>
<p>The same table as CSV. Outdoor and seasonal can overlap. The population column is the July 1, 2025 Census estimate.</p>
<pre class="cite-snippet"><code>${esc(csv)}</code></pre>
<p>Related pages: <a href="/states/">browse rinks by state</a>, <a href="/outdoor-ice-skating/">outdoor ice skating near me</a>, <a href="/find/outdoor-ice-rinks/">the outdoor tag index</a>, <a href="/find/seasonal-ice-rinks/">seasonal and holiday rinks</a>, and <a href="${PUBLIC_SKATE_PATH}">public ice skating near me</a>.</p>
<div class="prose">
${faqBlock(faqs, 'Ice rink count questions')}
</div>`;

  const jsonld = [
    {
      '@type': 'Dataset',
      name: 'US ice rinks by state, 2026 count',
      description: meta.description,
      url: SITE_URL + STUDY_PATH,
      dateModified: STUDY_UPDATED_ISO,
      creator: { '@type': 'Organization', name: 'Ice Skating Near You', url: SITE_URL },
      temporalCoverage: '2025-07-01/2026-12-14',
      spatialCoverage: { '@type': 'Place', name: 'United States' },
      isBasedOn: 'https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/state/totals/NST-EST2025-ALLDATA.csv',
    },
    faqJsonLd(faqs),
  ];
  return { meta, body, jsonld };
}

function buildPublicSkate(ctx) {
  const {
    listings, stateNames, statePath,
    esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd,
    DATA_DATE_LABEL, SITE_URL,
  } = ctx;
  const matched = [];
  for (const listing of listings) {
    const hit = publicSkateMatch(listing);
    if (!hit) continue;
    matched.push({ listing, hit });
  }
  const byState = new Map();
  for (const row of matched) {
    const state = row.listing.state;
    if (!byState.has(state)) byState.set(state, []);
    byState.get(state).push(row);
  }
  const states = [...byState.keys()].sort((a, b) => byState.get(b).length - byState.get(a).length || a.localeCompare(b));
  const title = fitTitle('Public Ice Skating Near Me', 'Public Ice Skating Near Me (2026)');
  const description = fitDescription(
    [
      `Public ice skating near me: ${num(matched.length)} listings in ${states.length} states whose own text says public skate or open skate. This is not a session calendar.`,
      `Find public ice skating near you from ${num(matched.length)} listings that say public skate or open skate. Not a hours grid. Confirm the session with the rink.`,
    ],
    ['Open skate searches use this list too.', 'Confirm the session first.', `Import ${DATA_DATE_LABEL}.`],
  );
  const meta = {
    path: PUBLIC_SKATE_PATH,
    title,
    description,
    h1: 'Public Ice Skating Near Me',
    lede: `${num(matched.length)} listings in ${states.length} states mention public skate or open skate in their own Google listing text. "Open skate near me" is the same kind of search. This page does not print session times.`,
    layout: 'wide',
    nav: 'find',
    adAfterIntro: true,
    trail: [{ label: 'Find', href: '/find/' }, { label: 'Public ice skating near me' }],
  };

  const reason = (row) => {
    const { hit } = row;
    if (hit.descHit && hit.description && hit.description.length <= 180) {
      return `The ${esc(DATA_DATE_LABEL)} import description says "${esc(hit.description)}"`;
    }
    if (hit.descHit) return 'The listing description contains "public skate" or "open skate"';
    if (hit.nameHit) return 'The listing name contains those words. That is not a schedule';
    return 'The listing subtypes contain those words. That is not a schedule';
  };

  const stateTable = states.map((state) => {
    const n = byState.get(state).length;
    return `    <tr><th scope="row"><a href="${statePath(state)}">${esc(state)}</a></th><td>${num(n)}</td></tr>`;
  }).join('\n');

  const groups = states.map((state) => {
    const items = [...byState.get(state)].sort((a, b) => a.listing.city.localeCompare(b.listing.city) || a.listing.name.localeCompare(b.listing.name));
    const lis = items.map((row) => `    <li><a href="${row.listing.url}">${esc(row.listing.name)}</a>, ${esc(row.listing.city)}. ${reason(row)}.</li>`).join('\n');
    return `<h3>${esc(state)}</h3>\n<ul>\n${lis}\n</ul>`;
  }).join('\n');

  const topStates = states.slice(0, 3).map((state) => `${state} (${byState.get(state).length})`);
  const faqs = [
    {
      q: 'Where can I find public ice skating near me?',
      a: `This page lists ${matched.length} rinks in ${states.length} states whose own listing text, imported ${DATA_DATE_LABEL}, says public skate or open skate. The largest counts are ${topStates.join(', ')}. Open the rink page for the address, then confirm the session on the rink's site. This page is not a calendar.`,
    },
    {
      q: 'Is open skate the same as public ice skating?',
      a: 'On this page, yes as a search. A listing is included when its name, description, or subtypes say public skate or open skate. Rinks use both phrases for a recreational session. The words are not proof that a session is on the calendar this week.',
    },
    {
      q: 'Does this page list public skate hours?',
      a: `No. Building hours on a rink page often include hockey and lessons. ${DATA_DATE_LABEL} is the import date for the words, not a check of this week's ice. The guide Public Skating Sessions Explained describes what a session is. It is not a second copy of that guide.`,
    },
    {
      q: 'Why is a rink missing?',
      a: `Most rinks do not put the words public skate or open skate in the Google text we imported. A missing rink may still run public sessions. ${listings.length - matched.length} published listings are not on this list. Use the state directory and ask the rink.`,
    },
  ];

  const body = `<p>"Public ice skating near me" and "open skate near me" do not have a hours page on this site. This list is the listings whose own words match those searches. It was counted ${STUDY_UPDATED} from the ${esc(DATA_DATE_LABEL)} import. ${num(matched.length)} listings in ${states.length} states matched. ${num(listings.length - matched.length)} other published listings did not, which does not mean they lack a public session.</p>
<p><a href="/blog/public-skating-sessions-explained/">Public skating sessions explained</a> describes what a public session is, how it differs from freestyle, and why the building can be open when you cannot skate. This page does not repeat that guide and does not print a national hours grid. <a href="${STUDY_PATH}">US ice rinks by state</a> is the count of every listing, not only these. <a href="/cheapest-public-ice-skating-by-state/">Cheapest public ice skating by state</a> compares stored admission strings. It is not a hours list and not a second count. <a href="/highest-rated-ice-rinks-by-state/">Highest-rated ice rinks by state</a> names the first-ranked rink in each state.</p>

<h2 id="how-counted">How a rink gets on this list</h2>
<p>A listing is included when its name, description, or subtypes from the ${esc(DATA_DATE_LABEL)} Google import match "public skate" or "open skate". A feature tag is not enough, because this directory has no public-skate tag. A match is the wording, not a schedule, a price, or a promise that the session is on today. Temporarily closed listings stay in the list when the words are there.</p>

<h2>States</h2>
<div class="table-scroll">
<table class="data-table">
  <thead><tr><th scope="col">State</th><th scope="col">Listings that say public skate or open skate</th></tr></thead>
  <tbody>
${stateTable}
  </tbody>
</table>
</div>
<p>The state name opens the full directory for that state, including rinks that did not match these words.</p>

<h2>Listings</h2>
${groups}
<p class="data-note">Wording from each rink's Google listing as of ${esc(DATA_DATE_LABEL)}. Counted ${STUDY_UPDATED}. ${plural(matched.length, 'This is', 'These are')} not session times.</p>
<div class="prose">
${faqBlock(faqs, 'Public ice skating questions')}
</div>`;

  const jsonld = [
    {
      '@type': 'CollectionPage',
      name: meta.title,
      description: meta.description,
      url: SITE_URL + PUBLIC_SKATE_PATH,
      dateModified: STUDY_UPDATED_ISO,
    },
    faqJsonLd(faqs),
  ];
  return { meta, body, jsonld };
}
