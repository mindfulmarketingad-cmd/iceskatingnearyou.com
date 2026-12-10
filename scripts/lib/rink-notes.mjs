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

  // The Village Ice at The Village at Tuxedo Reserve, Tuxedo, NY. Full detail
  // (prices, hours, parking, food, things to do) is in data/enrichment.json.
  // Operator page checked 2026-12-09: https://www.villageattuxedoreserve.com/the-village-ice
  // Google lists the place as open 24 hours at 115 Quail Rd, which is not the skating schedule.
  'ChIJpaBacOrfwokR2wYUh17xxWg': {
    title: 'Tuxedo Reserve Ice Rink: Village Ice Hours & Prices',
    description: 'The Village Ice at Tuxedo Reserve in Tuxedo, NY is open daily Nov 21, 2026 to Feb 28, 2027. See hours, $15 admission, $7 rental, free parking and food nearby.',
    lede: 'The Village Ice, the seasonal outdoor rink at The Village at Tuxedo Reserve in Tuxedo, New York.',
    whereFaq: 'The operator lists The Village Ice at 5 Bridle Trail Road, Tuxedo, NY 10987, in Market Square at The Village at Tuxedo Reserve. Google lists this place at 115 Quail Rd and calls the town Tuxedo Park. Use the operator address for directions.',
    hoursFaq: 'The operator, checked December 9, 2026, lists public skating Monday to Thursday 4 PM to 9 PM, Friday 4 PM to 10 PM, Saturday 10 AM to 10 PM and Sunday 10 AM to 9 PM, from November 21, 2026 through February 28, 2027. Holiday hours may vary. Google shows this place as open 24 hours, which is not the skating schedule.',
    phoneFaq: 'No phone number is published for the rink. The operator lists tuxedo@icerinkevents.com for rink questions and private events, and support@icerinkevents.com for ticket support.',
    extraLinks: [
      { href: '/blog/holiday-ice-skating-december-2026/', label: 'Holiday ice skating near me this December' },
    ],
  },

  // Batch 2 enrichments (2026-12-09). Facts and sources live in data/enrichment.json.
  'ChIJKzrc_e9kwokRvi5JQCYqOgs': {
    title: "Grant Park Skating Rink, Hewlett NY: Hours & Prices",
    description: "Grant Park Skating Rink in Hewlett, NY: Nassau County's 2025-26 sessions, $10 or $15 adult admission, $5 rental, no parking fee listed. Call to confirm 2026-27.",
    lede: "Grant Park Skating Rink, the seasonal outdoor rink in Nassau County's Grant Park in Hewlett, New York.",
    whereFaq: "Nassau County lists Grant Park at 1625 Broadway, Hewlett, NY 11557, with the park entrance on Sheridan Avenue. Phone 516-571-7821. Google shows the cross streets as Broadway and Sheridan Ave.",
    hoursFaq: "Nassau County's flyer titled Skating Grant Park 2025-2026 lists open skating several times a day, seven days a week, for example Friday 1:15 to 3:15, 4 to 6 and 7 to 9 PM and Saturday 10:30 AM to 12:30 PM plus the same afternoon and evening sessions. The county had not posted a 2026-27 flyer as of December 9, 2026, so call 516-571-7821 first. Google's 'open 24 hours' entries describe the park, not the ice.",
    phoneFaq: "Grant Park's on-site staff answer at 516-571-7821, according to Nassau County.",
    suppressOpeningHours: true,
  },

  'ChIJmxaMKH8SgIcR6jIigVQlFAY': {
    title: "PAYSA Ice Rink, Pierre SD: Hours, Prices & Contact",
    description: "PAYSA Ice Rink in Pierre, SD: Google hours, year-round skating and programs, what we could not confirm, an email contact, plus food and sights nearby.",
    lede: "PAYSA Ice Rink, home of the Pierre Area Youth Skating Association in Pierre, South Dakota.",
    whereFaq: "PAYSA Ice Rink is at 1610 N. Lowell Ave., Pierre, SD 57501, which the Pierre Area Chamber described as behind Walmart. Email skatepierre1@gmail.com.",
    hoursFaq: "Google lists Monday to Friday 3:15 PM to 9 PM and Sunday 1 PM to 3 PM, closed Saturday. Those are building hours that may include practices, and PAYSA does not post a current public skate schedule. The last open skate time we found was Sundays 1 PM to 3 PM in January 2020. Email skatepierre1@gmail.com before you go.",
    phoneFaq: "PAYSA's website lists skatepierre1@gmail.com. The Google listing carries (605) 280-7881, which we could not confirm with the association.",
    hoursCaution: "These are the Google listing hours for the building, not a public skate schedule. The last open skate time we found was Sundays 1 PM to 3 PM in January 2020. Email skatepierre1@gmail.com to confirm.",
  },

  'ChIJUaK41Op9wokR5dJHNdGNI9g': {
    title: "De Matteis Ice Rink, Uniondale NY: Phone & Prices",
    description: "De Matteis Ice Rink at RXR Plaza in Uniondale, NY: address, phone, older price reports, nearby food and Northwell Health Ice Center's public skate times.",
    lede: "De Matteis Ice Rink, the rink at the De Matteis Pavilion at RXR Plaza in Uniondale, Long Island.",
    whereFaq: "De Matteis Ice Rink is at 102 RXR Plaza, Uniondale, NY 11556 (formerly Reckson Plaza), near Hempstead Turnpike. Phone (516) 683-0303.",
    hoursFaq: "No current schedule is published. Long Island Press reported weeknight public skating from 6 PM to 9:30 PM and weekend sessions every two hours from noon to 9:30 PM in January 2020. Call (516) 683-0303 to confirm this season's sessions.",
    phoneFaq: "The rink's phone number is (516) 683-0303, listed on Google and by the Skating Club of New York.",
  },

  'ChIJKwp9xznRyIARzjeNyhMgNjo': {
    title: "Winter's Village at Green Valley Ranch: Skating Info",
    description: "Winter's Village ice skating at Green Valley Ranch in Henderson, NV: address, phone, the 2026-27 status we could not confirm, and holiday things to do nearby.",
    lede: "Winter's Village, the holiday ice skating attraction listed at Green Valley Ranch Resort in Henderson, Nevada.",
    whereFaq: "Winter's Village is listed at Green Valley Ranch Resort, 2300 Paseo Verde Pkwy, Henderson, NV 89052. Phone (702) 617-7777.",
    hoursFaq: "No 2026-27 hours are published where we could read them, and we could not confirm that the rink is running this season. Call (702) 617-7777 before you go.",
    phoneFaq: "The listing's phone number is (702) 617-7777. Call it to ask whether Winter's Village is running this season.",
  },

  'ChIJe8AVfbrIt4kRoaVLejQKKgg': {
    title: "Silver Spring Ice Skating: 2026-27 Hours & Prices",
    description: "Silver Spring Ice Skating at Veterans Plaza is open Dec 4, 2026 to Mar 1, 2027. See hours, $13 adult admission, $5 skate rental, parking and food nearby.",
    lede: "Silver Spring Ice Skating, the covered outdoor rink at Veterans Plaza in downtown Silver Spring, Maryland, run by Tristate Ice Management.",
    whereFaq: "The rink is at Veterans Plaza, One Veterans Place, Silver Spring, MD 20910, in downtown Silver Spring. Google lists the address as 8523 Fenton St.",
    hoursFaq: "The 2026-27 season runs December 4, 2026 to March 1, 2027. Hours are Monday to Thursday noon to 10 PM, Friday noon to 11 PM, Saturday 10 AM to 11 PM and Sunday 10 AM to 10 PM. From December 19 to January 4 it is open 10 AM to 11 PM, and it closes at 9 PM on New Year's Eve.",
    phoneFaq: "No phone number is listed for the rink. Use the operator's website to reserve and ask questions.",
  },

  // Fields of Ice, Turlock, CA. Operator homepage checked 2026-12-09:
  // https://turlockfieldsofice.com/
  // The October 2026 import marks the listing CLOSED_TEMPORARILY and has no hours.
  'ChIJ_d2_cQ0GkYAReJSw4manwjs': {
    website: 'https://turlockfieldsofice.com/',
    title: 'Fields of Ice Turlock: Hours & Reviews',
    description: 'Fields of Ice in Turlock, CA is a 4.5-star outdoor seasonal rink at R.A.M. Farms (115 Google reviews). Operator sessions include skate rental. Confirm hours.',
    lede: 'Outdoor seasonal ice skating at R.A.M. Farms in Turlock, California. Also searched as Turlock on Ice.',
    suppressClosedNotice: true,
    hoursCaution: 'The October 8, 2026 Google import has no weekly hours for this rink and still marks it temporarily closed. Use the operator schedule above. Weekend sessions are listed as weather permitting.',
    whereFaq: 'Google and the operator homepage both list Fields of Ice at 716 N. Daubenberger Rd, Turlock, CA 95380, on the R.A.M. Farms property.',
    hoursFaq: 'The operator homepage, checked December 9, 2026, lists weekday sessions Monday through Thursday, 12pm to 8pm, except holiday weeks (November 23 to 27, December 21 to January 1, and January 18). Weekend and holiday session start times are 10:00 AM, 11:30 AM, 1:00 PM, 2:30 PM, 4:00 PM, 5:30 PM, 7:00 PM, and 8:30 PM, weather permitting. Posted holiday hours are Thanksgiving Day 4pm to 10pm, Christmas Eve 10am to 5:30pm, Christmas Day 2pm to 10pm, and New Year\'s Day 10am to 10pm. The homepage does not print an opening or closing date.',
    phoneFaq: 'The Google listing and the operator homepage both use (209) 668-2425.',
    extraLinks: [
      { href: '/blog/holiday-ice-skating-december-2026/', label: 'Holiday ice skating near me this December' },
      { href: '/california/turlock/r-a-m-farms-inc/', label: 'R.A.M. Farms in Turlock' },
      { href: '/states/california/', label: 'Ice skating rinks in California' },
    ],
    extraFaqs: [
      {
        q: 'Is Fields of Ice open for ice skating in December 2026?',
        a: 'The operator homepage, checked December 9, 2026, is written as the current season: it sells a 10-session bundle through December 24, 2026 and posts Christmas and New Year hours. Google\'s October 8, 2026 import still marks the listing temporarily closed and has no hours. The Modesto Bee reported on November 17, 2026 that the rink planned to open November 22, weather permitting, and run through January 18. The operator homepage does not print those dates, so confirm the day you go.',
      },
      {
        q: 'How much does Fields of Ice cost?',
        a: 'On December 9, 2026 the operator homepage listed admission that includes skate rental: $14 for ages 3 to 12 and $16 for ages 13 and older, plus a per-session pair at $16 for ages 3 to 12 and $18 for ages 13 and older. The page does not label which pair is the weekday unlimited ticket and which is a weekend session. A regular season pass is $450 and a child season pass (ages 3 to 12) is $400. A 10-session bundle is $140 through December 24, 2026. Skate checkout needs an ID, a credit card, or a $20 bill. Prices change, so check the homepage before you go.',
      },
      {
        q: 'What do Fields of Ice reviews say?',
        a: 'Google rates Fields of Ice 4.5 out of 5 from 115 reviews as of the October 8, 2026 import. The import has no review-topic tags, so this page does not quote reviewers or summarize what they liked. Use the Google reviews link for the actual comments.',
      },
      {
        q: 'Is Fields of Ice the same as R.A.M. Farms ice skating?',
        a: 'Fields of Ice is the seasonal rink at R.A.M. Farms, 716 N. Daubenberger Rd, Turlock. R.A.M. Farms is a separate Google listing at the same address, with its own hours. Those farm hours are not the skating schedule. Use the operator schedule on this page for ice.',
      },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="fields-of-ice-season">
      <h2 id="fields-of-ice-season">Fields of Ice this season</h2>
      <p>People searching for Fields of Ice, Turlock ice skating, Turlock on Ice, or R.A.M. Farms ice skating mean this listing: the outdoor seasonal rink at R.A.M. Farms in Turlock, California.</p>
      <p>On December 9, 2026 the operator's <a href="https://turlockfieldsofice.com/" target="_blank" rel="nofollow noopener noreferrer">homepage</a> listed current-season sessions, holiday hours, and a 10-session bundle on sale through December 24, 2026. The October 8, 2026 Google import still marks the rink temporarily closed and has no weekly hours. This page follows the operator homepage for the schedule and keeps the Google rating.</p>
      <h3>Sessions from the operator</h3>
      <p>Weekdays: Monday through Thursday, 12pm to 8pm. The page calls this unlimited skating on one ticket, and it excludes holiday weeks: November 23 to 27, December 21 through January 1, and January 18.</p>
      <p>Weekend and holiday session start times, weather permitting: 10:00 AM, 11:30 AM, 1:00 PM, 2:30 PM, 4:00 PM, 5:30 PM, 7:00 PM, and 8:30 PM.</p>
      <p>Posted holiday hours: Thanksgiving Day 4pm to 10pm, Christmas Eve 10am to 5:30pm, Christmas Day 2pm to 10pm, New Year's Day 10am to 10pm.</p>
      <p>The homepage does not print a season opening date or a closing date. The Modesto Bee, on November 17, 2026, reported that Fields of Ice planned to open November 22, depending on the weather, and run through January 18, at this same address. Treat that as a news report, not as a date printed on the rink's own homepage.</p>
      <h3>Prices and reviews</h3>
      <p>The same homepage says admission includes skate rental. It shows $14 for ages 3 to 12 and $16 for ages 13 and older, and a per-session pair of $16 for ages 3 to 12 and $18 for ages 13 and older. It does not label which pair applies to weekday skating and which applies to weekend sessions. A regular season pass is $450. A child season pass, ages 3 to 12, is $400. A bundle of 10 sessions is $140, and the page says that bundle is only available through December 24, 2026. Checking out skates requires an ID, a credit card, or a $20 bill.</p>
      <p>Google's rating in our import is 4.5 from 115 reviews. There are no review-topic tags in the import, so this page does not describe what reviewers said. The Google reviews link is in the visit card.</p>
      <p>R.A.M. Farms is a separate listing at the same street address. Its Google hours are the farm's hours, not this skating schedule. See <a href="/california/turlock/r-a-m-farms-inc/">R.A.M. Farms</a> if that is the listing you meant.</p>
      <p>Other December skating: <a href="/blog/holiday-ice-skating-december-2026/">holiday ice skating near me this December</a>, <a href="/california/turlock/">Turlock rinks</a>, and <a href="/states/california/">ice skating in California</a>.</p>
    </section>`,
  },

  // North River Seasonal Ice Skating Rink, Ames, IA. Full detail is in
  // data/enrichment.json. City page checked 2026-12-10:
  // https://www.cityofames.org/My-Government/Departments/Parks-and-Recreation/Parks/River-Valley-Park
  // Google has no street and no weekly hours. The city address is 725 E 13th St.
  'ChIJU2wLJwBx7ocRddjpZJdry2M': {
    website: 'https://www.cityofames.org/My-Government/Departments/Parks-and-Recreation/Parks/River-Valley-Park',
    street: '725 E 13th St',
    title: 'North River Ice Skating in Ames: Free Rink',
    description: 'Free outdoor ice skating at River Valley Park in Ames, IA. Two portable rinks, no skate rental. Park hours are 6 a.m. to 10:30 p.m. Confirm the ice is in.',
    lede: 'Free seasonal outdoor ice skating at River Valley Park in Ames, Iowa. Google lists it as the North River rink.',
    whereFaq: 'The City of Ames lists the rinks at River Valley Park, 725 E 13th St, Ames, IA 50010, on the south side of 13th Street. Google\'s listing leaves out the street and calls the place North River Seasonal Ice Skating Rink. Use 725 E 13th St.',
    hoursFaq: 'The city page, checked December 10, 2026, lists park hours of 6 a.m. to 10:30 p.m. daily and says the two winter rinks are open, weather permitting. It does not publish a public-skate session schedule or a 2026-27 opening date. Google\'s October import has no weekly hours.',
    phoneFaq: 'Ames Parks and Recreation is (515) 239-5101. The Google listing phone, (515) 239-5350, is the number the city prints for shelter and ball-diamond reservations.',
    extraLinks: [
      { href: '/blog/outdoor-ice-skating-central-iowa-december-2026/', label: 'Outdoor ice skating in central Iowa this December' },
      { href: '/iowa/ames/ames-isu-ice-arena/', label: 'Ames/ISU Ice Arena' },
      { href: '/states/iowa/', label: 'Ice skating rinks in Iowa' },
    ],
  },
};

export function noteFor(listing) {
  if (!listing) return null;
  return NOTES[listing.placeId] || NOTES[listing.id] || null;
}

/** Apply website and address corrections before any page is rendered. */
export function applyRinkNotes(listings) {
  for (const listing of listings) {
    const note = noteFor(listing);
    if (!note) continue;
    if (note.website) listing.website = note.website;
    if (note.street) {
      listing.street = note.street;
      const zip = listing.postalCode ? ` ${listing.postalCode}` : '';
      listing.fullAddress = [note.street, listing.city, `${listing.stateCode || ''}${zip}`.trim()].filter(Boolean).join(', ');
    }
  }
}
