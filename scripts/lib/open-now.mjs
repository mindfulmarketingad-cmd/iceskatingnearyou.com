/**
 * Demand-gap page for "ice skating near me open now".
 * Lists published rinks that have a stored weekly hours string.
 * Does not claim a rink is open at the moment someone loads the page,
 * and does not print a second national public-skate calendar.
 */
const OPEN_NOW_PATH = '/ice-skating-near-me-open-now/';
const UPDATED = 'December 23, 2026';
const UPDATED_ISO = '2026-12-23';

export { OPEN_NOW_PATH };

function hasHours(listing) {
  return Boolean(listing.hours && Object.values(listing.hours).some(Boolean));
}

export function openNowPage(ctx) {
  const {
    listings, stateNames, statePath, byState,
    esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd,
    DATA_DATE_LABEL, SITE_URL, groupedHours,
  } = ctx;

  const withHours = listings.filter(hasHours);
  const withoutHours = listings.length - withHours.length;
  const byStateHours = new Map();
  for (const listing of withHours) {
    if (!byStateHours.has(listing.state)) byStateHours.set(listing.state, []);
    byStateHours.get(listing.state).push(listing);
  }
  const states = stateNames.filter((state) => (byStateHours.get(state) || []).length);
  const topStates = [...states]
    .sort((a, b) => byStateHours.get(b).length - byStateHours.get(a).length || a.localeCompare(b))
    .slice(0, 3)
    .map((state) => `${state} (${byStateHours.get(state).length})`);

  const title = fitTitle('Ice Skating Near Me Open Now', 'Ice Skating Open Now: Hours Check');
  const description = fitDescription(
    [
      `Ice skating near me open now: ${num(withHours.length)} rinks with stored weekly hours. This is not a live open-now board. Confirm the session with the rink.`,
      `Find ice skating open now from ${num(withHours.length)} listings that have hours on file. Confirm weather and public skate before you drive.`,
    ],
    ['Not a live clock.', 'Hours change.', `Updated ${UPDATED}.`],
  );
  const h1 = 'Ice Skating Near Me Open Now';
  const meta = {
    path: OPEN_NOW_PATH,
    title,
    description,
    h1,
    lede: `${num(withHours.length)} published listings have a weekly hours string. "Ice skating near me open now" still needs a same-day check. This page is not a live clock and not a public-skate calendar.`,
    layout: 'wide',
    nav: 'find',
    adAfterIntro: true,
    trail: [{ label: 'Find', href: '/find/' }, { label: 'Ice skating near me open now' }],
  };

  const stateTable = states.map((state) => {
    const n = byStateHours.get(state).length;
    const total = (byState.get(state) || []).length;
    return `    <tr><th scope="row"><a href="${statePath(state)}">${esc(state)}</a></th><td>${num(n)}</td><td>${num(total)}</td></tr>`;
  }).join('\n');

  const groups = states.map((state) => {
    const items = [...byStateHours.get(state)].sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
    const lis = items.map((listing) => {
      const hours = groupedHours ? groupedHours(listing.hours).map((g) => `${g.label} ${g.value}`).join('; ') : '';
      return `    <li><a href="${listing.url}">${esc(listing.name)}</a>, ${esc(listing.city)}. Stored hours: ${esc(hours || 'listed')}.</li>`;
    }).join('\n');
    return `<h3>${esc(state)}</h3>\n<ul>\n${lis}\n</ul>`;
  }).join('\n');

  const faqs = [
    {
      q: 'Can this page tell me which ice rinks are open right now?',
      a: `No. The site is a static directory. It can show the weekly hours stored for ${withHours.length} listings, then you still have to match those hours to your clock, the rink's public-skate session, and the weather. Call the rink or check its page the day you go.`,
    },
    {
      q: 'Where can I search rinks near me that look open now?',
      a: 'Use the directory search and the open-now filter, then open the rink page. Search is a tool, not a promise that public skating is on the ice. Building hours can include hockey or lessons when you cannot skate.',
    },
    {
      q: 'Is this the same as public ice skating near me?',
      a: 'No. Public ice skating near me lists rinks whose own text says public skate or open skate, and it does not print hours. This page lists rinks that have a stored weekly hours string. A rink can appear on one list and not the other.',
    },
    {
      q: 'Why is a rink missing?',
      a: `${withoutHours} published listings have no hours in this directory. A missing rink may still be open. Use the state directory and ask the rink. Hours on this page come from the October 8, 2026 import unless a rink note replaced them.`,
    },
  ];

  const body = `<p>"Ice skating near me open now" was 87 impressions at position 8.2 in the 28 days to December 21, 2026. "Ice skating rinks near me open now" was 3 more. No dedicated URL on this site matched those searches. This page is that check. It was assembled ${UPDATED}.</p>
<p>A static directory cannot see the ice. Stored hours are a starting point. Public skate can be a shorter window than the building. Outdoor ice can close for weather even when a weekly string is on file. Christmas Eve, Christmas Day, and New Year's Eve hours quoted from operator pages stay on <a href="/blog/christmas-ice-skating-near-me-2026/">Christmas ice skating near me</a> and <a href="/blog/new-years-eve-ice-skating-2026/">New Year's Eve ice skating hours</a>. Winter-break hours stay on <a href="/blog/winter-break-ice-skating-2026/">winter break ice skating hours</a>.</p>
<p><a href="/search/">Search the directory</a> and use the open-now filter if you want a ZIP or city search. <a href="/public-ice-skating-near-me/">Public ice skating near me</a> is the wording list. <a href="/blog/public-skating-sessions-explained/">Public skating sessions explained</a> describes why a building can be open when you cannot skate. <a href="/open/late/">Rinks open late</a> and <a href="/open/weekends/">rinks open on weekends</a> use the stored hours for those windows. None of those pages is a live open-now board.</p>

<h2 id="how-listed">How a rink gets on this list</h2>
<p>A published listing is included when it has a weekly hours string after rink notes are applied. ${num(withHours.length)} listings in ${states.length} states matched. The largest counts are ${esc(topStates.join(', '))}. ${num(withoutHours)} other published listings have no hours here. The hours date is the ${esc(DATA_DATE_LABEL)} import unless a later rink note replaced the Google string. This page does not invent a session.</p>

<h2>States</h2>
<div class="table-scroll">
<table class="data-table">
  <thead><tr><th scope="col">State</th><th scope="col">Listings with stored hours</th><th scope="col">All listings</th></tr></thead>
  <tbody>
${stateTable}
  </tbody>
</table>
</div>

<h2>Listings with stored hours</h2>
<p>Open the rink page for the address, phone, and any operator hours that replaced Google. Then confirm the day you go.</p>
${groups}
<p class="data-note">Hours strings as stored for this build. Assembled ${UPDATED}. These are not a live open-now status.</p>
<div class="prose">
${faqBlock(faqs, 'Ice skating open now questions')}
</div>`;

  const jsonld = [
    {
      '@type': 'CollectionPage',
      name: meta.title,
      description: meta.description,
      url: SITE_URL + OPEN_NOW_PATH,
      dateModified: UPDATED_ISO,
    },
    faqJsonLd(faqs),
  ];
  return { meta, body, jsonld };
}
