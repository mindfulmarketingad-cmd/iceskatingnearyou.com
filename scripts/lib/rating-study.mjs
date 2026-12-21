/**
 * Highest-rated published rink in each state, using the same Bayesian
 * blend as the state directories. Not a national rink count and not an
 * admission comparison.
 */
const RATING_STUDY_PATH = '/highest-rated-ice-rinks-by-state/';
const UPDATED = 'December 21, 2026';
const UPDATED_ISO = '2026-12-21';

export { RATING_STUDY_PATH };

function scoreOf(listing, meanRating, priorReviews) {
  if (!listing.rating || !listing.reviews) return 0;
  return (listing.rating * listing.reviews + meanRating * priorReviews) / (listing.reviews + priorReviews);
}

function rinkPath(listing) {
  if (listing.url) return listing.url;
  return '';
}

export function ratingStudyPage(ctx) {
  const {
    listings, byState, stateNames, statePath,
    esc, num, plural, fitTitle, fitDescription, faqBlock, faqJsonLd,
    DATA_DATE_LABEL, SITE_URL, meanRating, priorReviews,
  } = ctx;

  const rows = [];
  for (const state of stateNames) {
    const items = (byState.get(state) || []).filter((listing) => listing.rating && listing.reviews);
    if (!items.length) continue;
    const ranked = [...items].sort((a, b) => {
      const scoreDiff = scoreOf(b, meanRating, priorReviews) - scoreOf(a, meanRating, priorReviews);
      if (scoreDiff) return scoreDiff;
      return (b.reviews || 0) - (a.reviews || 0) || a.name.localeCompare(b.name);
    });
    const top = ranked[0];
    rows.push({
      state,
      listing: top,
      score: scoreOf(top, meanRating, priorReviews),
      closed: top.status === 'CLOSED_TEMPORARILY',
      ratedCount: items.length,
      stateCount: (byState.get(state) || []).length,
    });
  }
  rows.sort((a, b) => b.score - a.score || a.state.localeCompare(b.state));

  const leader = rows[0];
  const closedLeaders = rows.filter((row) => row.closed).length;
  const title = fitTitle('Highest-Rated Ice Rinks by State, 2026', 'Highest-Rated Ice Rinks by State');
  const description = fitDescription(
    [
      'Highest-rated ice rink in each state, using the same Google-rating blend as the directory. Last updated Dec 21, 2026. Not a rink count or a price list.',
      'Highest-rated ice rink in each state from this directory, using the same Google-rating blend as the state pages. Updated Dec 21, 2026. Confirm hours.',
    ],
    ['Not a price list.', 'Cite the date.', 'Ratings change.'],
  );
  const meta = {
    path: RATING_STUDY_PATH,
    title,
    description,
    h1: 'Which ice rink ranks first in each state?',
    lede: `One rink per state, chosen with the same rating blend the state directories use. Last updated ${UPDATED}. This is not a count of rinks and not a comparison of admission prices.`,
    layout: 'wide',
    nav: 'find',
    adAfterIntro: true,
    trail: [{ label: 'Find', href: '/find/' }, { label: 'Highest-rated ice rinks by state' }],
  };

  const tableRows = rows.map((row) => {
    const href = rinkPath(row.listing);
    const name = href ? `<a href="${esc(href)}">${esc(row.listing.name)}</a>` : esc(row.listing.name);
    return `    <tr>
      <th scope="row"><a href="${statePath(row.state)}">${esc(row.state)}</a></th>
      <td>${name}</td>
      <td>${esc(row.listing.city)}</td>
      <td>${row.listing.rating.toFixed(1)}</td>
      <td>${num(row.listing.reviews)}</td>
      <td>${row.score.toFixed(2)}</td>
      <td>${row.closed ? 'Temporarily closed on Google' : 'Open on Google'}</td>
    </tr>`;
  }).join('\n');

  const csv = [
    'state,rink,city,google_rating,google_reviews,blended_score,google_status,rink_path',
    ...rows.map((row) => [
      `"${row.state.replace(/"/g, '""')}"`,
      `"${row.listing.name.replace(/"/g, '""')}"`,
      `"${row.listing.city.replace(/"/g, '""')}"`,
      row.listing.rating.toFixed(1),
      row.listing.reviews,
      row.score.toFixed(3),
      row.closed ? 'CLOSED_TEMPORARILY' : (row.listing.status || ''),
      rinkPath(row.listing),
    ].join(',')),
  ].join('\n');

  const citeHtml = `<p>Highest-rated ice rink in each state, from Ice Skating Near You: <a href="${SITE_URL}${RATING_STUDY_PATH}">Which ice rink ranks first in each state?</a> Last updated ${UPDATED}. The rank uses the same Google-rating blend as the state directories. It is not a rink count and not an admission comparison.</p>`;

  const faqs = [
    {
      q: 'Which rink ranks first in this directory?',
      a: leader
        ? `${leader.listing.name} in ${leader.listing.city}, ${leader.state} has the highest blended score in this table, ${leader.score.toFixed(2)}, from a ${leader.listing.rating.toFixed(1)} Google rating and ${leader.listing.reviews} reviews. That is the first-ranked rink in its state, not a claim that it is the best rink in the country for every skater.`
        : 'No state had a rated listing in this build.',
    },
    {
      q: 'How is the rank calculated?',
      a: `Each rink's Google rating is blended with the average rating of rated listings in this directory (${meanRating.toFixed(2)}), counted as if the rink had ${priorReviews} extra average reviews. A high rating from a handful of reviews moves toward that average. Ties go to the rink with more reviews. The same blend ranks the state directories.`,
    },
    {
      q: 'Is this a list of the most rinks, or the cheapest skating?',
      a: 'No. The state-by-state count is a separate page, and the admission comparison is a separate page. This table only names the first-ranked rated rink in each state.',
    },
    {
      q: 'Why is a temporarily closed rink still listed?',
      a: `${closedLeaders} ${plural(closedLeaders, 'state leader is', 'state leaders are')} marked temporarily closed on the October 8, 2026 Google import. Seasonal rinks often carry that flag between seasons. The row stays so the rank matches the directory, and the status column says so.`,
    },
    {
      q: 'Can I cite or embed this table?',
      a: `Yes. Name the state, the rink, the blended score, and the date ${UPDATED}, and link to ${SITE_URL}${RATING_STUDY_PATH}. Ratings change after the import date printed on this page.`,
    },
  ];

  const body = `<p>${leader ? `${esc(leader.listing.name)} in ${esc(leader.listing.city)}, ${esc(leader.state)}, has the highest blended score among the state leaders, ${leader.score.toFixed(2)}.` : 'No rated listing was available.'} ${rows.length} states have at least one rated listing. The rank is the same blend used on the state directories. It is not the <a href="/us-ice-rinks-by-state/">count of rinks by state</a> and not the <a href="/cheapest-public-ice-skating-by-state/">admission comparison</a>.</p>

<h2 id="methodology">Methodology</h2>
<p>Last updated ${UPDATED}. The listings are the published directory from the Google import dated ${esc(DATA_DATE_LABEL)}. A rink is eligible when it has both a Google rating and a review count. Unrated listings cannot lead a state. For each state, the rink with the highest blended score is the row. The blend is <code>(rating × reviews + ${meanRating.toFixed(2)} × ${priorReviews}) / (reviews + ${priorReviews})</code>. Ties go to more reviews, then to the rink name. Temporarily closed listings stay eligible, and the status column says when Google marked the listing closed. No rink pays for a row.</p>
<p>This page does not visit each rink, and it does not check hours or prices. A first-place rank is not a promise that public skating is on the ice today. The row uses the Google listing this directory already publishes. Some of those listings are parks or complexes whose Google category is ice skating rink, even when the description talks about trails or other facilities. Confirm with the rink.</p>
<p>Related pages: <a href="/states/">browse rinks by state</a>, <a href="/us-ice-rinks-by-state/">US ice rinks by state</a>, and <a href="/cheapest-public-ice-skating-by-state/">cheapest public ice skating by state</a>.</p>

<h2 id="by-state">First-ranked rink in each state</h2>
<p>Sorted by blended score, highest first. The Google rating and review count are the imported figures, not a new check on ${UPDATED}.</p>
<div class="table-scroll">
<table class="data-table">
  <thead>
    <tr>
      <th scope="col">State</th>
      <th scope="col">Rink</th>
      <th scope="col">City</th>
      <th scope="col">Google rating</th>
      <th scope="col">Reviews</th>
      <th scope="col">Blended score</th>
      <th scope="col">Google status</th>
    </tr>
  </thead>
  <tbody>
${tableRows}
  </tbody>
</table>
</div>
<p class="data-note">Ratings and review counts from the ${esc(DATA_DATE_LABEL)} import. Table assembled ${UPDATED}. ${num(listings.length)} published listings were in the directory. ${num(rows.length)} states had a rated rink.</p>

<h2 id="cite">Cite or embed this</h2>
<p>Suggested citation: Ice Skating Near You, "Which ice rink ranks first in each state?," ${UPDATED}, ${esc(SITE_URL)}${RATING_STUDY_PATH}.</p>
<p>Paste this HTML. It links back here and states the date.</p>
<pre class="cite-snippet"><code>${esc(citeHtml)}</code></pre>
<p>The same table as CSV.</p>
<pre class="cite-snippet"><code>${esc(csv)}</code></pre>
<div class="prose">
${faqBlock(faqs, 'Highest-rated rink questions')}
</div>`;

  const jsonld = [
    {
      '@type': 'Dataset',
      name: 'Highest-rated ice rink in each state, 2026',
      description: meta.description,
      url: SITE_URL + RATING_STUDY_PATH,
      dateModified: UPDATED_ISO,
      creator: { '@type': 'Organization', name: 'Ice Skating Near You', url: SITE_URL },
      temporalCoverage: DATA_DATE_LABEL,
      spatialCoverage: { '@type': 'Place', name: 'United States' },
    },
    faqJsonLd(faqs),
  ];
  return { meta, body, jsonld };
}
