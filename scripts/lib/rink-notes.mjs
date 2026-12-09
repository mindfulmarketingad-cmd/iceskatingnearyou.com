/**
 * Corrections and extra copy for a single rink page.
 *
 * Keyed by Google place id so a later Outscraper import does not wipe the
 * correction. Only add a note when a public page confirms the fact. Do not
 * invent hours or prices. Say which page was checked and on what date.
 *
 * `website` replaces the imported URL everywhere the listing is rendered.
 * `title` and `description` must already satisfy the build limits
 * (title <= 60 characters, description 150 to 160).
 */

const NOTES = {
  // The Rink at Belmar, Lakewood, CO. Checked 2026-12-09:
  // https://belmarcolorado.com/the-rink-at-belmar
  // The October 2026 import still pointed at the summer roller page.
  'ChIJiQK_B9-Aa4cRn4FP5NJDLFE': {
    website: 'https://belmarcolorado.com/the-rink-at-belmar',
    title: 'Belmar Ice Skating Rink in Lakewood, CO',
    description: 'The Rink at Belmar is the Belmar ice rink in Lakewood, CO. Seasonal public skating runs November 20, 2026 through January 31, 2027. Confirm hours before you go.',
    lede: 'Seasonal ice skating in Lakewood, Colorado. Also searched as the Belmar ice rink.',
    suppressOpeningHours: true,
    hoursCaution: 'These hours are what Google listed, and they do not match the public skate schedule the operator published. Use the season section above, then confirm before you go.',
    whereFaq: 'Google lists The Rink at Belmar at 439 S Teller St, Lakewood, CO 80226. The operator\'s season page lists 7450 W Alaska Drive, Lakewood, CO 80226. Use the season page if those two addresses disagree.',
    hoursFaq: 'The operator\'s season page, checked December 9, 2026, says public skating runs November 20, 2026 through January 31, 2027. Through December 21, 2026 the posted hours are Monday to Thursday 4:00 PM to 9:00 PM, Friday 4:00 PM to 10:00 PM, Saturday 12:00 PM to 10:00 PM, and Sunday 12:00 PM to 9:00 PM. Winter break and January hours differ, and Christmas Day is closed. The Google hours on this page do not match that schedule.',
    phoneFaq: 'The Google listing and the operator\'s rink hotline both use (303) 742-1525. The season page also prints (303) 742-1520.',
    extraLinks: [
      { href: '/blog/ice-skating-near-denver-this-winter/', label: 'Ice skating near Denver this winter' },
      { href: '/near/denver/', label: 'Ice skating near Denver' },
    ],
    extraFaqs: [
      {
        q: 'Is The Rink at Belmar open for ice skating in December 2026?',
        a: 'Yes, according to the operator. The season page checked on December 9, 2026 says the rink opened November 20, 2026 and welcomes skaters through January 31, 2027. Google\'s category for the listing is also ice skating rink. The imported website URL was a summer roller page, which is not the season page.',
      },
      {
        q: 'How much does Belmar ice skating cost?',
        a: 'On December 9, 2026 the operator listed prices that include skate rental: adults $12, children 12 and under $10, admission with your own skates $8, military with ID $8, and seniors 65 and over free. Tickets were for one hour. Prices change, so check the season page before you go.',
      },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="belmar-season">
      <h2 id="belmar-season">Belmar ice skating this season</h2>
      <p>People searching for a Belmar ice rink, or for Belmar ice skating, mean this listing: The Rink at Belmar in Lakewood, Colorado.</p>
      <p>On December 9, 2026, the operator's <a href="https://belmarcolorado.com/the-rink-at-belmar" target="_blank" rel="nofollow noopener noreferrer">season page</a> said the rink opens November 20, 2026 and welcomes skaters through January 31, 2027. The Google import still linked a summer roller-rink URL. This page uses the season URL instead.</p>
      <h3>Public skate hours from the operator</h3>
      <p>Through December 21, 2026: Monday to Thursday 4:00 PM to 9:00 PM, Friday 4:00 PM to 10:00 PM, Saturday 12:00 PM to 10:00 PM, Sunday 12:00 PM to 9:00 PM.</p>
      <p>Winter break, December 21, 2026 to January 3, 2027: Monday to Thursday 12:00 PM to 9:00 PM, Friday 12:00 PM to 10:00 PM, Saturday 12:00 PM to 10:00 PM, Sunday 12:00 PM to 9:00 PM. Christmas Eve is 12:00 PM to 4:00 PM. Christmas Day is closed.</p>
      <p>January 4 to January 31, 2027: closed Monday to Thursday, Friday 4:00 PM to 10:00 PM, Saturday 12:00 PM to 10:00 PM, Sunday 12:00 PM to 7:00 PM. January 19 (MLK Jr. Day) is listed as 12:00 PM to 9:00 PM.</p>
      <p>The same page listed prices that include skate rental: adults $12, children 12 and under $10, admission only with your own skates $8, military with ID $8, and seniors 65 and over free. A ticket is for one hour. The ice closes for about 30 minutes when it is resurfaced. Confirm the live schedule before you buy a ticket.</p>
      <h3>Which address to use</h3>
      <p>Google lists 439 S Teller St, Lakewood, CO 80226, and the phone (303) 742-1525. The season page lists 7450 W Alaska Drive, Lakewood, CO 80226, and also prints (303) 742-1520. If the two addresses disagree, follow the season page.</p>
      <p>The Google hours lower on this page do not match this public skate schedule. Plan around the operator's hours above.</p>
      <p>Other ice nearby: <a href="/blog/ice-skating-near-denver-this-winter/">ice skating near Denver this winter</a>, <a href="/near/denver/">rinks within 30 miles of downtown Denver</a>, and <a href="/colorado/lakewood/">Lakewood rinks</a>.</p>
    </section>`,
  },
};

export function noteFor(listing) {
  if (!listing) return null;
  return NOTES[listing.placeId] || NOTES[listing.id] || null;
}

/** Apply website corrections before any page is rendered. */
export function applyRinkNotes(listings) {
  for (const listing of listings) {
    const note = noteFor(listing);
    if (note?.website) listing.website = note.website;
  }
}
