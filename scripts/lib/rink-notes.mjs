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
    title: 'Belmar Ice Skating: $12, Nov 20-Jan 31',
    description: 'The Rink at Belmar in Lakewood, CO is open Nov 20, 2026 through Jan 31, 2027. Public skate is $12 adults, $10 kids 12 and under, rental included. Call first.',
    lede: 'Seasonal ice skating in Lakewood, Colorado. Also searched as the Belmar ice rink.',
    hoursSource: 'operator',
    hoursValidFrom: '2026-11-20',
    hoursValidThrough: '2027-01-31',
    hoursSchedule: [
      {
        from: '2026-11-20',
        through: '2026-12-20',
        hours: { monday: '4PM-9PM', tuesday: '4PM-9PM', wednesday: '4PM-9PM', thursday: '4PM-9PM', friday: '4PM-10PM', saturday: '12PM-10PM', sunday: '12PM-9PM' },
      },
      {
        from: '2026-12-21',
        through: '2027-01-03',
        hours: { monday: '12PM-9PM', tuesday: '12PM-9PM', wednesday: '12PM-9PM', thursday: '12PM-9PM', friday: '12PM-10PM', saturday: '12PM-10PM', sunday: '12PM-9PM' },
      },
      {
        from: '2027-01-04',
        through: '2027-01-31',
        hours: { monday: 'Closed', tuesday: 'Closed', wednesday: 'Closed', thursday: 'Closed', friday: '4PM-10PM', saturday: '12PM-10PM', sunday: '12PM-7PM' },
      },
    ],
    hoursCaution: 'These are the operator public skate hours checked December 9, 2026. Winter-break and January hours differ, Christmas Eve is 12PM-4PM, Christmas Day is closed, and January 19 is 12PM-9PM. Confirm before you go.',
    whereFaq: 'Google lists The Rink at Belmar at 439 S Teller St, Lakewood, CO 80226. The operator\'s season page lists 7450 W Alaska Drive, Lakewood, CO 80226. Use the season page if those two addresses disagree.',
    hoursFaq: 'The operator\'s season page, checked December 9, 2026, says public skating runs November 20, 2026 through January 31, 2027. Through December 20, 2026 the posted hours are Monday to Thursday 4:00 PM to 9:00 PM, Friday 4:00 PM to 10:00 PM, Saturday 12:00 PM to 10:00 PM, and Sunday 12:00 PM to 9:00 PM. Winter break and January hours differ, and Christmas Day is closed. This page shows those operator hours.',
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
      <p>The hours table on this page uses this operator public skate schedule, not the conflicting Google listing hours.</p>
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

  // Fields of Ice, Turlock, CA. Full detail is in data/enrichment.json.
  // Operator homepage checked 2026-12-11: https://turlockfieldsofice.com/
  // The October 2026 import marks the listing CLOSED_TEMPORARILY and has no hours.
  'ChIJ_d2_cQ0GkYAReJSw4manwjs': {
    website: 'https://turlockfieldsofice.com/',
    title: 'Fields of Ice Turlock: $14 Skate, Hours',
    description: 'Fields of Ice in Turlock, CA: weekday skating 12pm-8pm, admission from $14 with skate rental included. Weekend sessions run weather permitting. Call first.',
    lede: 'Outdoor seasonal ice skating at R.A.M. Farms in Turlock, California. Also searched as Turlock on Ice.',
    suppressClosedNotice: true,
    hoursCaution: 'The October 8, 2026 Google import has no weekly hours for this rink and still marks it temporarily closed. Use the operator schedule above. Weekend sessions are listed as weather permitting. Friday is not given its own line on the homepage.',
    whereFaq: 'Google and the operator homepage, checked December 11, 2026, both list Fields of Ice at 716 N. Daubenberger Rd, Turlock, CA 95380, on the R.A.M. Farms property.',
    hoursFaq: 'The operator homepage, checked December 11, 2026, lists Monday through Thursday, 12pm to 8pm, except holiday weeks (November 23 to 27, December 21 to January 1, and January 18). It does not give Friday its own line. Weekend and holiday session start times are 10:00 AM, 11:30 AM, 1:00 PM, 2:30 PM, 4:00 PM, 5:30 PM, 7:00 PM, and 8:30 PM, weather permitting. Posted holiday hours are Thanksgiving Day 4pm to 10pm, Christmas Eve 10am to 5:30pm, Christmas Day 2pm to 10pm, and New Year\'s Day 10am to 10pm. The homepage does not print an opening or closing date.',
    phoneFaq: 'The Google listing and the operator homepage both use (209) 668-2425.',
    extraLinks: [
      { href: '/blog/holiday-ice-skating-december-2026/', label: 'Holiday ice skating near me this December' },
      { href: '/california/turlock/r-a-m-farms-inc/', label: 'R.A.M. Farms in Turlock' },
      { href: '/california/', label: 'Ice skating rinks in California' },
    ],
  },

  // The Ice at Park Place, Leawood, KS. Operator page checked 2026-12-11:
  // https://parkplaceleawood.com/the-ice/
  // That page states the season and does not print session hours or prices.
  // The imported URL https://www.parkplaceleawood.com/theice returned 404.
  'ChIJgUgnNSDqwIcRQm6mSrKVDLc': {
    website: 'https://parkplaceleawood.com/the-ice/',
    title: 'Ice at Park Place: $12 Skate, $6 Rental',
    description: 'The Ice at Park Place in Leawood, KS: $12 admission, $6 skate rental, season Nov 20, 2026 to Feb 28, 2027. Call (913) 663-2070 to confirm today\'s hours.',
    lede: 'Outdoor ice skating at Park Place in Leawood, Kansas. Also searched as The Ice at Park Place.',
    suppressClosedNotice: true,
    suppressOpeningHours: true,
    hoursCaution: 'The October 8, 2026 Google import has no weekly hours and still marks this rink temporarily closed. The operator page checked December 11, 2026 does not print a public-skate grid. A December 1 guide listed hours that were not on that page. Call (913) 663-2070.',
    whereFaq: 'Google lists The Ice at Park Place at 11565 Ash St, Leawood, KS 66211. On December 11, 2026 the Park Place website footer printed 11549 Ash Street, Leawood, Kansas 66211 for the property. If the pin and the entrance disagree, use the operator page or call (913) 663-2070.',
    hoursFaq: 'The operator page, checked December 11, 2026, says the rink is open every day from mid-November through March 1, including all holidays. It does not print session times or prices. The same site footer lists property hours of Monday to Saturday 11 a.m. to 7 p.m. and Sunday noon to 5 p.m., and those are not labeled as skating hours. Macaroni KID\'s guide, which says it checked details on December 1, 2026, lists Monday to Thursday 4 to 9 p.m., Friday 4 to 10 p.m., Saturday 11 a.m. to 10 p.m., and Sunday 11 a.m. to 9 p.m., with holiday hours that may differ. Those times were not on the operator page we read. Call (913) 663-2070.',
    phoneFaq: 'Google lists (913) 663-2070. Macaroni KID\'s December 1, 2026 guide prints the same number. The operator page we read on December 11, 2026 did not print a phone number in the page text.',
    extraLinks: [
      { href: '/kansas/', label: 'Ice skating rinks in Kansas' },
      { href: '/kansas/leawood/', label: 'Ice skating in Leawood' },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="park-place-season">
      <h2 id="park-place-season">The Ice at Park Place this season</h2>
      <p>People searching for The Ice at Park Place, or for Park Place ice skating in Leawood, mean this listing.</p>
      <p>On December 11, 2026 the operator's <a href="https://parkplaceleawood.com/the-ice/" target="_blank" rel="nofollow noopener noreferrer">season page</a> said the rink is open every day from mid-November through March 1, including all holidays. That page does not print admission prices or a public-skate hour grid. The imported website, www.parkplaceleawood.com/theice, returned a 404 that day. This page uses the season URL instead.</p>
      <p>The same site's footer prints property hours of Monday to Saturday 11 a.m. to 7 p.m. and Sunday noon to 5 p.m. Those lines are not labeled as skating hours. Do not use them as the session schedule.</p>
      <p>Google's October 8, 2026 import marks the rink temporarily closed and has no weekly hours. This page follows the operator's season sentence and does not show that closed banner. Google's address is 11565 Ash St, Leawood, KS 66211. The Park Place footer on the December 11 check prints 11549 Ash Street for the property. If the entrance and the pin disagree, call (913) 663-2070.</p>
      <h3>What a December 1 guide listed</h3>
      <p><a href="https://overlandpark.macaronikid.com/guides/69126ca8b3ec840c2445c033/ice-skating-sledding-and-snow-tubing-in-kansas-city-2026-27-guide" target="_blank" rel="nofollow noopener noreferrer">Macaroni KID's November 29, 2026 Kansas City guide</a> says its outdoor-rink details were checked on December 1, 2026. For The Ice at Park Place it lists Monday to Thursday 4 to 9 p.m., Friday 4 to 10 p.m., Saturday 11 a.m. to 10 p.m., and Sunday 11 a.m. to 9 p.m., and says holiday hours may differ. It lists $12 per session, children 4 and under free, skate rental at $4, and a $9 after-school special on weekdays from 4 to 6 p.m. that does not apply on school breaks or holidays. It says the rink is open every day, including holidays, through March 1, weather permitting, near 117th Street and Nall Avenue, and it prints 913-663-2070.</p>
      <p>Those prices and session times were not on the operator page we read on December 11, 2026. Treat them as a published guide from December 1, then call (913) 663-2070 before you go.</p>
      <p>More rinks: <a href="/kansas/leawood/">ice skating in Leawood</a> and <a href="/kansas/">ice skating in Kansas</a>.</p>
    </section>`,
  },

  'ChIJ-zoY72DJxokR6jjSAoRbMOs': {
    extraLinks: [
      { href: '/blog/outdoor-ice-skating-new-jersey-december-2026/', label: 'Outdoor ice skating in New Jersey this December' },
    ],
  },
  'ChIJVcSgs0O2w4kRGAUweB4GUjw': {
    extraLinks: [
      { href: '/blog/outdoor-ice-skating-new-jersey-december-2026/', label: 'Outdoor ice skating in New Jersey this December' },
    ],
  },
  'ChIJRX5DfwCpw4kRA17lpo-8AN4': {
    extraLinks: [
      { href: '/blog/outdoor-ice-skating-new-jersey-december-2026/', label: 'Outdoor ice skating in New Jersey this December' },
    ],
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
      { href: '/iowa/', label: 'Ice skating rinks in Iowa' },
    ],
  },

  // The Rink at Castle, Atwater, CA. Operator pages checked 2026-12-12:
  // https://therinkatcastle.com/ and https://therinkatcastle.com/party-reservations
  // Google has no hours and no rating. The city field is "City of Atwater",
  // which made the generated title unreadable. Do not invent session hours.
  'ChIJ68dYFQBrkYARQrtc8cn45ZI': {
    title: 'Rink at Castle: Skating Through Jan 3',
    description: 'The Rink at Castle in Atwater, CA runs outdoor ice skating Nov 22, 2026 through Jan 3, 2027 at 3450 D St. Call (209) 356-4377 for that day\'s session times.',
    lede: 'Seasonal outdoor ice skating at Castle Commerce Center in Atwater, California, through January 3, 2027.',
    suppressOpeningHours: true,
    hoursCaution: 'The October 8, 2026 Google import has no weekly hours for this rink. The operator homepage checked December 12, 2026 does not post a public skate grid either. The hockey times on that page are not admission hours.',
    whereFaq: 'The operator homepage, checked December 12, 2026, lists The Rink at Castle at 3450 D St, Atwater, CA 95301, at Castle Commerce Center near Castle Airport. Google lists the same street and writes the city as City of Atwater. The page says the rink moved there from downtown Atwater.',
    hoursFaq: 'The operator homepage, checked December 12, 2026, says the rink opens November 22, 2026 through January 3, 2027. It does not print weekly public skate hours. It does print hockey: Saturday morning hockey from 6:00 a.m. to 8:00 a.m., a separate Saturday, December 12 line from 7:30 a.m. to 9:30 a.m., and Monday, December 14 shinny from 6:00 p.m. to 9:00 p.m. Those are hockey sessions. Call before you go, because the page also still invites readers to a November 28 grand opening.',
    phoneFaq: 'Google lists (209) 356-4377. The operator homepage and party page we read on December 12, 2026 did not print a phone number.',
    extraLinks: [
      { href: '/california/', label: 'Ice skating rinks in California' },
      { href: '/california/city-of-atwater/', label: 'Ice skating in Atwater' },
      { href: '/blog/holiday-ice-skating-december-2026/', label: 'Holiday ice skating near me this December' },
    ],
    extraFaqs: [
      {
        q: 'Is The Rink at Castle open in December 2026?',
        a: 'The operator homepage, checked December 12, 2026, says yes: outdoor ice skating runs November 22, 2026 through January 3, 2027 at 3450 D St. The same page does not post the daily public skate times or a ticket price.',
      },
      {
        q: 'How much does The Rink at Castle cost?',
        a: 'No public skate admission price was on the homepage or the party page on December 12, 2026. The party page says guests get discounted skate admission and tells you to use the request form for current pricing. Saturday hockey is listed at $20 to $25 per player. Monday shinny is $25 for players and $5 for spectators. Those hockey prices are not a public skate ticket.',
      },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="castle-season">
      <h2 id="castle-season">The Rink at Castle this season</h2>
      <p>People searching for Atwater ice skating, or for The Rink at Castle, mean this listing.</p>
      <p>On December 12, 2026 the operator's <a href="https://therinkatcastle.com/" target="_blank" rel="nofollow noopener noreferrer">homepage</a> said ice skating is back in Merced County and open through January 3, 2027. The same page says the rink opens November 22, 2026 through January 3, 2027 at Castle Commerce Center, 3450 D St, Atwater, CA 95301, after five years in downtown Atwater. It names Thunderbird Community Partner, a Merced County nonprofit, as the organizer. This is the sixth season. The page still says to join a grand opening on Saturday, November 28. That Saturday is past. Do not treat that line as an upcoming event.</p>
      <h3>What is not a public skate schedule</h3>
      <p>The homepage does not print weekly public skate hours or an admission price. It does print hockey. Saturday morning hockey is listed from 6:00 a.m. to 8:00 a.m. at $20 to $25 per player, and a separate line says Saturday, December 12, 7:30 a.m. to 9:30 a.m. Both Saturday times are on the page. Monday, December 14, co-ed shinny is 6:00 p.m. to 9:00 p.m., $25 for a player and $5 for a spectator. Those are hockey sessions, not a public skate ticket.</p>
      <p>The <a href="https://therinkatcastle.com/party-reservations" target="_blank" rel="nofollow noopener noreferrer">party page</a>, checked the same day, says party reservations run November 27 through January 3, 2027, with a private party room and discounted skate admission. It does not print the discount or a package price. It says to use the request form for current pricing. It also still says to check back closer to an opening date of November 20, and it spells "begin" as "bmegin."</p>
      <p>Google's October 8, 2026 import has no weekly hours and no star rating. This page does not fill those in.</p>
      <p>More rinks: <a href="/california/city-of-atwater/">ice skating in Atwater</a> and <a href="/california/">ice skating in California</a>.</p>
    </section>`,
  },

  // LA Kings Holiday Ice at The Pike Outlets. Full detail is in
  // data/enrichment.json. Checked 2026-12-12. No 2026-27 season was confirmed.
  'ChIJVWeMjjox3YARmt3NHP1fBy8': {
    website: 'https://lakingsholidayice.com/',
    title: 'LA Kings Holiday Ice, Long Beach: 2026 Status',
    description: 'LA Kings Holiday Ice in Long Beach has no confirmed 2026-27 season. The operator site timed out on Dec 12. See past prices, parking, and nearby open rinks.',
    lede: 'Seasonal holiday ice listed at The Pike Outlets in Long Beach. A 2026-27 season was not confirmed on December 12, 2026.',
    suppressOpeningHours: true,
    hoursCaution: 'The October 8, 2026 Google import has no weekly hours. No 2026-27 public skate schedule was found on December 12, 2026. Past-season dates above are labeled with the article that printed them.',
    whereFaq: 'Google lists LA Kings Holiday Ice Pike Outlets at 95 S Pine Ave, Long Beach, CA 90802. The Pike\'s contact line on its events page, checked December 12, 2026, uses the same address. A January 20, 2017 Downtown Long Beach Alliance article used 95 S. Pine Ave for the rink.',
    hoursFaq: 'No 2026-27 hours were published on a page we could read on December 12, 2026. lakingsholidayice.com did not respond. The Pike events page listed holiday events and no ice rink. The January 20, 2017 article described a season of November 18 through January 8 and did not print the year on those dates. Do not use that span as this year\'s schedule.',
    phoneFaq: 'Google lists (323) 480-0419. The operator site did not load on December 12, 2026, so this page cannot confirm the number still reaches a rink operator. Call before you go.',
    extraLinks: [
      { href: '/blog/holiday-ice-skating-southern-california-2026/', label: 'Holiday ice skating in Southern California' },
      { href: '/california/los-angeles/holiday-ice-rink/', label: 'Holiday Ice Rink at Pershing Square' },
      { href: '/california/los-angeles/la-kings-holiday-ice-at-l-a-live/', label: 'LA Kings Holiday Ice at L.A. LIVE' },
      { href: '/california/lakewood/the-rinks-lakewood-ice/', label: 'The Rinks - Lakewood ICE' },
      { href: '/california/paramount/la-kings-iceland-in-paramount/', label: 'LA Kings Iceland in Paramount' },
      { href: '/california/anaheim/the-rinks-anaheim-ice/', label: 'The Rinks - Anaheim ICE' },
    ],
  },

  'ChIJ0-72zLTHwoARvG2FFQqBXUk': {
    extraLinks: [
      { href: '/blog/holiday-ice-skating-southern-california-2026/', label: 'Holiday ice skating in Southern California' },
    ],
  },
  'ChIJKQFQybnHwoARKTxGcDzAKv4': {
    extraLinks: [
      { href: '/blog/holiday-ice-skating-southern-california-2026/', label: 'Holiday ice skating in Southern California' },
    ],
  },

  // Herbert Wells Ice Rink, College Park, MD. County page checked 2026-12-13:
  // https://www.pgparks.com/facilities/herbert-w-wells-ice-rink-building
  // Public skating hours are printed separate from office hours. Google's
  // weekly string matches the office hours, not the public skate sessions.
  'ChIJo8by9LXGt4kRtP4QbP7rgqs': {
    website: 'https://www.pgparks.com/facilities/herbert-w-wells-ice-rink-building',
    title: 'Herbert Wells Ice Rink Public Skate Hours',
    description: 'Herbert Wells Ice Rink in College Park posts October 2026 to April 2027 public skate hours, separate from office hours. Closed Christmas Day and New Year\'s Day.',
    lede: 'Herbert Wells Ice Rink in College Park, Maryland, rated 4.5 out of 5 from 175 Google reviews. The county page prints public skate hours separate from office hours.',
    suppressOpeningHours: true,
    hoursCaution: 'These Google hours match the office hours on the county page checked December 13, 2026: Monday to Friday 9:00 a.m. to 7:00 p.m., Saturday and Sunday noon to 5:00 p.m. The same page says office hours differ from public skating session hours. Use the public skate list above.',
    whereFaq: 'Prince George\'s County lists Herbert W. Wells Ice Rink at 5211 Campus Drive, College Park, MD 20740. Phone 301-277-3717. Email wellsicerink@pgparks.com. Google lists the same street and the same phone.',
    hoursFaq: 'The county page, checked December 13, 2026, lists public skating for October 2026 through April 2027: Wednesday noon to 2:00 p.m., Friday 3:00 p.m. to 5:00 p.m. and 9:30 p.m. to 11:30 p.m., Saturday 2:00 p.m. to 4:00 p.m., and Sunday 2:30 p.m. to 4:30 p.m. Monday, Tuesday, and Thursday are not on that list. Closed Thanksgiving Day, Christmas Day, New Year\'s Day, and Easter Sunday. Office hours are Monday to Friday 9:00 a.m. to 7:00 p.m. and Saturday and Sunday noon to 5:00 p.m., which is what Google shows.',
    phoneFaq: 'The county page and the Google listing both use 301-277-3717. The page also prints wellsicerink@pgparks.com.',
    extraLinks: [
      { href: '/blog/christmas-ice-skating-washington-dc-2026/', label: 'Christmas ice skating near Washington, DC' },
      { href: '/maryland/', label: 'Ice skating rinks in Maryland' },
      { href: '/maryland/college-park/', label: 'Ice skating in College Park' },
    ],
    extraFaqs: [
      {
        q: 'How much is public skating at Herbert Wells Ice Rink?',
        a: 'The county page checked December 13, 2026 lists admission with skate rental as an extra charge: resident adult (18 to 59) $7, non-resident adult $9, child 17 and under $6 or $8, senior 60 and better $6 or $8, and skate rental $4. Residents are Prince George\'s County and Montgomery County, with proof of residency and ID. A group line of 15 or more is $8 or $10 per person, and a footnote says the group rate includes skate rental. Super Saver, school groups of 20 or more, and college students with ID are listed as including skate rental. The page prints both the "rental is extra" header and the "includes skate rental" lines. This page does not pick one.',
      },
      {
        q: 'Is Herbert Wells open on Christmas Day and New Year\'s Day?',
        a: 'The county page says public skating is closed Thanksgiving Day, Christmas Day, New Year\'s Day, and Easter Sunday. It does not print a different hour for Christmas Eve. The operating season on the page is October 2026 through April 2027.',
      },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="wells-hours">
      <h2 id="wells-hours">Herbert Wells public skate hours</h2>
      <p>People searching for Herbert Wells Ice Rink public skate hours mean this listing in College Park, Maryland.</p>
      <p>On December 13, 2026 the <a href="https://www.pgparks.com/facilities/herbert-w-wells-ice-rink-building" target="_blank" rel="nofollow noopener noreferrer">Prince George's County page</a> said the rink is open air with a roof and runs October 2026 through April 2027. It says office hours differ from public skating session hours. The address on the page is 5211 Campus Drive, College Park, MD 20740. Phone 301-277-3717. Email wellsicerink@pgparks.com.</p>
      <h3>Public skating, October 2026 through April 2027</h3>
      <table class="hours-table">
        <tbody>
          <tr><th scope="row">Wednesday</th><td>12:00 p.m. to 2:00 p.m.</td></tr>
          <tr><th scope="row">Friday</th><td>3:00 p.m. to 5:00 p.m., and 9:30 p.m. to 11:30 p.m.</td></tr>
          <tr><th scope="row">Saturday</th><td>2:00 p.m. to 4:00 p.m.</td></tr>
          <tr><th scope="row">Sunday</th><td>2:30 p.m. to 4:30 p.m.</td></tr>
          <tr><th scope="row">Monday, Tuesday, Thursday</th><td>Not on the public skating list</td></tr>
          <tr><th scope="row">Closed</th><td>Thanksgiving Day, Christmas Day, New Year's Day, and Easter Sunday</td></tr>
        </tbody>
      </table>
      <p>The page also prints program and rental hours that run later than public skate, including rentals until midnight on several days. Those lines are labeled programs and rentals, not public skating. Skate rentals are available for public skating at an additional fee, with limited sizes.</p>
      <h3>Office hours, which match Google</h3>
      <p>Office hours on the same page: Monday to Friday 9:00 a.m. to 7:00 p.m., Saturday and Sunday noon to 5:00 p.m. Google's October 8, 2026 import shows 9:00 a.m. to 7:00 p.m. weekdays and noon to 5:00 p.m. weekends. That is the office schedule. It is not the public skate list above.</p>
      <h3>Admission on the county page</h3>
      <p>The admission table is headed "Ice Skating Admission (Skate Rental is an additional charge)." Resident means Prince George's County and Montgomery County. Non-resident is everywhere else. Proof of residency and identification is required.</p>
      <ul>
        <li>Adult (18 to 59): $7 resident, $9 non-resident</li>
        <li>Child (17 and under): $6 resident, $8 non-resident</li>
        <li>Senior (60 and better): $6 resident, $8 non-resident</li>
        <li>Groups of 15 or more: $8 resident, $10 non-resident, per person. A footnote says the group rate includes skate rental and that reservations must be made in advance. The table header says rental is extra. Both lines are on the page.</li>
        <li>Skate rental: $4 resident and $4 non-resident</li>
        <li>School group of 20 or more, reservation required, includes skate rental: $6 resident, $10 non-resident, per person</li>
        <li>Super Saver, includes skate rental: $6 resident, $8 non-resident</li>
        <li>Freestyle: $12 resident, $15 non-resident</li>
        <li>Pick-up hockey, 18 and over: $12 resident, $15 non-resident. Maximum 20 participants, excluding goalies</li>
        <li>College student with a valid ID, includes skate rental: $5 resident, $7 non-resident</li>
        <li>Ice rental: $325 per hour resident, $422 per hour non-resident</li>
        <li>Skate sharpening while you wait: $10 a pair. Overnight: $6 a pair</li>
      </ul>
      <p>The page also lists a parking lot, lockers, a locker room with showers, vending machines, a standard NHL-size ice surface, and a party room. It does not print a parking fee or a party package price.</p>
      <p>Prices and hours on this page were read December 13, 2026. Nearby Christmas-week notes for The Wharf, Reston, and Cameron Run are on <a href="/blog/christmas-ice-skating-washington-dc-2026/">Christmas ice skating near Washington, DC</a>.</p>
    </section>`,
  },

  // Butte Community Ice Center, Butte, MT. Full detail is in data/enrichment.json.
  // Southwest Montana, BAHA, and NBC Montana were read 2026-12-13.
  // coppercitykings.org/iceschedule did not load. No public-skate clock time
  // from a primary source, so structured opening hours are omitted.
  'ChIJBRTapFwIW1MROgUD9Sb-jjg': {
    title: 'Butte Community Ice Center: Hours & Skating',
    description: 'Butte Community Ice Center in Butte, MT offers Sunday public skating. No admission price is published. Google\'s 9-to-5 hours are the building, not the session.',
    lede: 'Butte Community Ice Center in Butte, Montana, rated 4.3 out of 5 from 114 Google reviews. Public skating is offered on Sundays. No current admission price was published.',
    suppressOpeningHours: true,
    hoursCaution: 'Google\'s October 8, 2026 import lists 9:00 a.m. to 5:00 p.m. every day. Southwest Montana\'s listing says hours vary and that public skating is offered Sundays. It does not print a clock time. Do not read 9-to-5 as the public skate session.',
    whereFaq: 'Butte Amateur Hockey Association lists Butte Community Ice Center at 1700 Wall Street, Butte, MT 59701, phone 406-498-8313. Google lists the same street and the same phone, with ZIP 59701. Southwest Montana\'s listing prints 1700 Wall Street, Butte, MT 59702. If the ZIP codes disagree, call the rink.',
    hoursFaq: 'Southwest Montana\'s listing, checked December 13, 2026, says public skating is offered Sundays and that hours vary. It does not print a Sunday clock time. It says the ice is available from October to early April. Google lists 9:00 a.m. to 5:00 p.m. daily, which is not labeled as public skate. coppercitykings.org/iceschedule did not load that day. A December 5, 2024 NBC Montana article listed free skate times for late December 2024 and January 1. Those are not 2026 hours.',
    phoneFaq: 'Butte Amateur Hockey Association and the Google listing use 406-498-8313. Southwest Montana\'s listing prints 406-782-2901 and admin@coppercitykings.org. The December 5, 2024 NBC Montana article also lists Butte-Silver Bow Parks and Recreation at 406-497-6571.',
    extraLinks: [
      { href: '/montana/', label: 'Ice skating rinks in Montana' },
      { href: '/montana/butte/', label: 'Ice skating in Butte' },
    ],
  },

  'ChIJBWoup3a3t4kR_xBrohDKmQY': {
    extraLinks: [
      { href: '/blog/christmas-ice-skating-washington-dc-2026/', label: 'Christmas ice skating near Washington, DC' },
    ],
  },
  'ChIJx3PZOB9ItokRONTsIANcoBw': {
    extraLinks: [
      { href: '/blog/christmas-ice-skating-washington-dc-2026/', label: 'Christmas ice skating near Washington, DC' },
    ],
  },
  'ChIJo1E20BKxt4kRhh1_EGBLxMs': {
    extraLinks: [
      { href: '/blog/christmas-ice-skating-washington-dc-2026/', label: 'Christmas ice skating near Washington, DC' },
    ],
  },

  // Body Zone Sports and Wellness Complex, Reading / Wyomissing, PA.
  // Public skating page and hours page checked 2026-12-14:
  // https://bodyzonesports.com/public-ice-skating/
  // https://bodyzonesports.com/hours-and-directions/
  // Google hours match the fitness schedule, not public skate.
  // Queries: "body zone ice skating", "bodyzone ice skating", "body zone public skating".
  'ChIJK7SR0Z93xokRVFXJK1ETwk4': {
    website: 'https://bodyzonesports.com/public-ice-skating/',
    title: 'Body Zone Ice Skating: Public Skating Hours',
    description: 'Body Zone ice skating in Reading, PA lists public skate at $15 with skates included. The posted 5 a.m. hours are the fitness club. Call 610-376-2100 first.',
    lede: 'Body Zone ice skating in Reading, Pennsylvania. Also searched as Body Zone public skating and Bodyzone ice skating.',
    suppressOpeningHours: true,
    hoursCaution: 'These hours match the fitness schedule on the operator hours page, checked December 14, 2026. That page says ice and indoor sports hours vary by program. They are not the public skating sessions.',
    whereFaq: 'Google lists Body Zone Sports and Wellness Complex at 3103 Paper Mill Rd, Reading, PA 19610. The operator pages, checked December 14, 2026, print 3103 Paper Mill Road, Wyomissing, PA 19610, just off Route 222 north of Reading. The street and ZIP match. The city name does not. Use the operator address if a map pin and the entrance disagree.',
    hoursFaq: 'The public skating page, checked December 14, 2026, lists December weekends (Dec 4 to 20) as Friday 7:30 to 9:00 pm, Saturday 2:15 to 3:45 pm and 7:30 to 9:00 pm, and Sunday 2:15 to 3:45 pm. Those lines do not print a year. Holiday week lines (Dec 24 to Jan 3) print start times and do not print an end time. The same site\'s hours page dates the fitness club September 8, 2026 through May 31, 2027, Monday to Thursday 5:00 AM to 10:00 PM, Friday 5:00 AM to 9:30 PM, and Saturday and Sunday 7:00 AM to 7:00 PM. Those fitness hours match Google. The hours page says ice and indoor sports hours vary by programming.',
    phoneFaq: 'Google and the operator pages use 610-376-2100. The policies page also prints info@bodyzonesports.com and fax 610-376-4131.',
    extraLinks: [
      { href: '/public-ice-skating-near-me/', label: 'Public ice skating near me' },
      { href: '/pennsylvania/', label: 'Ice skating rinks in Pennsylvania' },
      { href: '/pennsylvania/reading/', label: 'Ice skating in Reading' },
    ],
    extraFaqs: [
      {
        q: 'What are Body Zone public skating hours?',
        a: 'The public skating page, checked December 14, 2026, lists December weekends from Dec 4 to 20: Friday 7:30 to 9:00 pm, Saturday 2:15 to 3:45 pm and 7:30 to 9:00 pm, and Sunday 2:15 to 3:45 pm. Those lines do not print a year. Holiday week (Dec 24 to Jan 3) lists Dec 24 and 29 at 11:30 am; Dec 26, 28, and Jan 2 at 11:30 am, 2:00 pm, 4:30 pm, and 7:00 pm; Dec 27, 31, and Jan 3 at 11:30 am, 2:00 pm, and 4:30 pm; and Dec 30 at 11:30 am and 2:00 pm. The holiday-week lines do not print an end time. The page says sessions are 90 minutes on Rink 2 and that more sessions may be added later in December. Google\'s 5:00 a.m. hours are the fitness club.',
      },
      {
        q: 'How much is Body Zone ice skating?',
        a: 'The public skating page, checked December 14, 2026, lists $15 per skater, ages 3 and up, with skate rental included. Figure and hockey skates are available. Skaters 16 and under must be with a parent or guardian. Tickets are non-refundable. The page says to create a free Bond Sports account to register, and that old Body Zone logins will not work. The policies page says public skating is offered year round at designated times and that normal admission fees apply.',
      },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="body-zone-public">
      <h2 id="body-zone-public">Body Zone ice skating and public skating</h2>
      <p>People searching for Body Zone ice skating, Bodyzone ice skating, or Body Zone public skating mean this complex: Body Zone Sports and Wellness Complex on Paper Mill Road.</p>
      <p>On December 14, 2026 the operator's <a href="https://bodyzonesports.com/public-ice-skating/" target="_blank" rel="nofollow noopener noreferrer">public ice skating page</a> listed December weekends (Dec 4 to 20) and a holiday week (Dec 24 to Jan 3). Those date lines do not print a year. The same site's <a href="https://bodyzonesports.com/hours-and-directions/" target="_blank" rel="nofollow noopener noreferrer">hours page</a>, checked the same day, dates the fitness club September 8, 2026 through May 31, 2027.</p>
      <h3>Public skating times on the operator page</h3>
      <p>December weekends, Dec 4 to 20: Friday 7:30 to 9:00 pm. Saturday 2:15 to 3:45 pm and 7:30 to 9:00 pm. Sunday 2:15 to 3:45 pm.</p>
      <p>Holiday week, Dec 24 to Jan 3, as printed, without an end time on these lines: Dec 24 and 29, 11:30 am. Dec 26, 28, and Jan 2, 11:30 am, 2:00 pm, 4:30 pm, and 7:00 pm. Dec 27, 31, and Jan 3, 11:30 am, 2:00 pm, and 4:30 pm. Dec 30, 11:30 am and 2:00 pm.</p>
      <p>The same section says $15 per skater, ages 3 and up, skate rentals included, 90-minute sessions on Rink 2, and that more sessions may be added later in December. A details list repeats $15 per person, says figure and hockey skates are available, says sessions are open to ages 3 and older, says skaters 16 and under must be accompanied by a parent or guardian, and says tickets are non-refundable. Registration uses a free Bond Sports account. The page says old Body Zone logins will not work.</p>
      <h3>Fitness hours are not the skate</h3>
      <p>The hours page says fitness hours are Monday to Thursday 5:00 AM to 10:00 PM, Friday 5:00 AM to 9:30 PM, and Saturday and Sunday 7:00 AM to 7:00 PM, for September 8, 2026 through May 31, 2027. Fitness is closed on Thanksgiving. Physical therapy is Monday to Friday 6:30 AM to 7:00 PM. Ice and indoor sports hours vary based on programming. Google's weekly hours match the fitness lines. Do not use them as the public skating session. The policies page says public skating is offered year round at designated times, tells guests to ask Guest Services or consult bodyzonesports.com/skate, and says normal admission fees apply.</p>
      <h3>Which city name to use</h3>
      <p>Google lists 3103 Paper Mill Rd, Reading, PA 19610, phone (610) 376-2100. The operator pages print 3103 Paper Mill Road, Wyomissing, PA 19610, and the same phone. The hours page says the complex is just off Route 222, north of the city of Reading. The policies page also prints info@bodyzonesports.com and fax 610-376-4131. If the pin says Reading and the door says Wyomissing, follow the operator address.</p>
      <p>The policies page says to park in designated spaces and describes a large overflow lot at the far end of the facility. It does not print a parking price. It says cars in handicapped spaces without authorization, on the grass, in roadways, or in fire lanes can be towed. Google's October 8, 2026 import lists a free parking lot. That price is not on the policies page.</p>
      <p>More rinks: <a href="/pennsylvania/reading/">ice skating in Reading</a>, <a href="/pennsylvania/">ice skating in Pennsylvania</a>, and <a href="/public-ice-skating-near-me/">public ice skating near me</a>.</p>
    </section>`,
  },

  // Cuddy Family Lake Ice Skating, Anchorage. Full detail is in data/enrichment.json.
  // City ice list and winter status checked 2026-12-14. Street on the ice list is
  // 201 W 40th Ave. Google and alaska.org use 201 E. 40th Ave.
  'ChIJy7FITMWXyFYRNdk24gXe5hQ': {
    website: 'https://www.muni.org/departments/parks_and_recreation/winter_maintenance.php',
    street: '201 W 40th Ave',
    title: 'Cuddy Family Lake Ice Skating, Anchorage',
    description: 'Cuddy Family Lake ice skating in Anchorage is a pond and a paved oval at Midtown Park. The city status page is the live check. No daily fee or hours are posted.',
    lede: 'Cuddy Family Lake ice skating at Cuddy Family Midtown Park in Anchorage, Alaska. The park has a skating pond and a paved oval. The city status page is the live check.',
    suppressOpeningHours: true,
    whereFaq: 'The city ice rinks page lists Cuddy Family Midtown Park at 201 W 40th Ave for lake skating and lists the oval at the same address. The Winter Solstice Festival page lists the park at 201 E 40th Ave. alaska.org prints 201 E. 40th Ave, Anchorage, AK 99503. Google\'s import uses 201 E 40th Ave and ZIP 99503. This page shows 201 W 40th Ave from the ice rinks list. If the pin and the entrance disagree, use the city ice list and then the status page.',
    hoursFaq: 'No daily public hours were posted on the city pages checked December 14, 2026. The winter status page, updated December 9, 2026, said lake ice maintenance had not started and listed the skating pond at 8.5 inches, Establishing Ice (Closed). The same update said outdoor rink maintenance had not started, while the oval row said Excellent. Use that page as the live check. Do not treat either line as a permanent schedule.',
    phoneFaq: 'No phone is printed for the pond or the oval. The city ice rinks page prints 907-343-4040 and 907-249-7570 next to 2020 W 48th Ave, which is not the park, and Registration@muni.org. The Winter Solstice Festival page lists Cathy Janigo at 907-343-4492 and cathy.janigo@anchorageak.gov. The Skater Tots page lists hollyanne.petersen@anchorageak.gov and does not print a phone.',
    extraLinks: [
      { href: '/alaska/', label: 'Ice skating rinks in Alaska' },
      { href: '/alaska/anchorage/', label: 'Ice skating in Anchorage' },
      { href: '/us-ice-rinks-by-state/', label: 'US ice rinks by state, 2026 count' },
    ],
  },

  // New Year's Eve guide, 2026-12-15. Facts stay on the blog page.
  'ChIJi0BlVx1T5okRJRttpvnaV1Q': {
    extraLinks: [
      { href: '/blog/new-years-eve-ice-skating-2026/', label: "New Year's Eve ice skating hours for 2026" },
    ],
  },
  'ChIJl8iUI2IDyIkREe4AnnYLwyQ': {
    extraLinks: [
      { href: '/blog/new-years-eve-ice-skating-2026/', label: "New Year's Eve ice skating hours for 2026" },
    ],
  },
  'ChIJs5oJNHyJwokROlfcr53cFu8': {
    extraLinks: [
      { href: '/blog/new-years-eve-ice-skating-2026/', label: "New Year's Eve ice skating hours for 2026" },
    ],
  },
  'ChIJ7W9nsCQK3okRRlYgJGZ_qTw': {
    extraLinks: [
      { href: '/blog/new-years-eve-ice-skating-2026/', label: "New Year's Eve ice skating hours for 2026" },
    ],
  },

  // Bobby Hull Community Ice Rink, Cicero, IL. Full detail is in data/enrichment.json.
  // Town News November 2026 and the FY2026 budget were read December 15, 2026.
  // facebook.com/bobbyhullcommunityicerink did not load that day.
  'ChIJfQqKhsIzDogRdWwznWFC8-g': {
    website: 'https://www.facebook.com/bobbyhullcommunityicerink',
    title: 'Bobby Hull Community Ice Rink, Cicero: Hours & Prices',
    description: 'Bobby Hull Community Ice Rink in Cicero, IL. The town advertised a Nov. 29, 2026 opening event. Do312 lists $1 resident skate. Confirm this week\'s hours first.',
    lede: 'Bobby Hull Community Ice Rink is the Town of Cicero rink in Cicero Community Park. The November 2026 town news advertised a November 29 opening event. It does not print a daily public-skate grid.',
    suppressOpeningHours: true,
    hoursCaution: 'Google\'s October 8, 2026 import lists 10:00 a.m. to 8:30 p.m. every day. Do312 lists 9:00 a.m. to 9:00 p.m. with no date. Neither string is a confirmed 2026-27 public-skate session.',
    whereFaq: 'Google lists 3400 S 53rd Ave, Cicero, IL 60804. The November 2026 Cicero Town News places the November 29 opening event at Cicero Community Park, 34th St. and Laramie Ave. The May 2025 town news tells volunteers to meet at the Bobby Hull Ice Rink parking lot, 5410 West 34th Street. The November 2026 contact page lists that same street address as the Public Safety Building and Senior Services. Use 34th and Laramie if the pin and the park entrance disagree.',
    hoursFaq: 'No daily 2026-27 public-skate grid was on the town pages read December 15, 2026. The November 2026 Town News advertises November 29, 2026, 4:00 p.m. to 7:00 p.m., as Christmas in the Park and the opening of the Bobby Hull Ice Rink. That clock time is the event, not a weekly session. Google lists 10:00 a.m. to 8:30 p.m. daily. Do312 lists 9:00 a.m. to 9:00 p.m. with no date. The rink Facebook page did not load. Call (708) 477-6875 before you go.',
    phoneFaq: 'Google\'s October 8, 2026 import and the Do312 and Nova directory pages print (708) 477-6875. The Town of Cicero pages read on December 15, 2026 did not print a rink phone. The November 2026 Town News prints (708) 652-8084 for the Cicero Public Library, which is not the rink.',
    extraLinks: [
      { href: '/illinois/', label: 'Ice skating rinks in Illinois' },
      { href: '/illinois/cicero/', label: 'Ice skating in Cicero' },
    ],
  },

  // Ice Palace Hawaii, Honolulu. Prices from data/prices.json, checked 2026-12-12
  // against http://icepalacehawaii.com/. Hours are the October Google import.
  'ChIJnXgdbz9vAHwRQ0Xit_zXmH8': {
    title: 'Ice Palace Hawaii: $19 Skate, Hours',
    description: 'Ice Palace Hawaii in Honolulu: $19 general admission with skate rental included. Weekday hours start at 10AM. Call (808) 487-9921 to confirm today\'s skate.',
    extraLinks: [
      { href: '/hawaii/', label: 'Ice skating rinks in Hawaii' },
      { href: '/hawaii/honolulu/', label: 'Ice skating in Honolulu' },
    ],
  },

  // Riverside Ice Arena at Doty Park, Belvidere, IL. Park District page
  // checked 2026-12-21: https://www.belviderepark.org/parks-facilities/riverside-ice-arena/
  // Google's weekly string is the building window, not the public skate grid.
  'ChIJ70Mv1Nu1CIgRfrgbimqs5Jo': {
    website: 'https://www.belviderepark.org/parks-facilities/riverside-ice-arena/',
    title: 'Belvidere Ice Skating: $6, Public Skate Hours',
    description: 'Riverside Ice Arena in Belvidere, IL: public skate $6 adults, $4 ages 4-17, rental $6. Park District hours differ from Google. Confirm before you go. Ask first.',
    lede: 'Riverside Ice Arena at Doty Park is the Belvidere Park District rink. The Park District page prints public skate hours that differ from the Google weekly string.',
    hours: {
      monday: '4-7PM',
      tuesday: '6:30-9PM',
      wednesday: '4-7PM',
      thursday: '6:30-9PM',
      friday: '4-9PM',
      saturday: '12-5PM',
      sunday: '12:15-7PM',
    },
    hoursSource: 'operator',
    suppressOpeningHours: true,
    hoursCaution: 'These are the Park District public skate hours checked December 21, 2026. Sunday figure skate is 10 a.m. to noon, before public skate. Open shoot is a separate hockey session and requires a helmet. Google\'s October 8, 2026 import lists Monday to Friday 4-9PM, Saturday 12-5PM, and Sunday 12-7PM, which is not the public skate grid. Times can change for weather, events, and rentals.',
    whereFaq: 'The Belvidere Park District lists Riverside Ice Arena at 365 W. Locust Street, Belvidere, IL 61008, in Doty Park. Google lists the same street. The Park District phone is (815) 547-5711. Recreation Supervisor Carlos Villarreal is listed at (815) 547-5711 x201.',
    hoursFaq: 'The Park District page, checked December 21, 2026, lists public skate Monday and Wednesday 4-7 PM, Tuesday and Thursday 6:30-9 PM, Friday 4-9 PM, Saturday 12-5 PM, and Sunday 12:15-7 PM. Sunday figure skate is 10 AM-12 PM. The page says times are subject to change due to weather, special events, and rentals. Google\'s October hours are a wider building window and are not this public skate grid.',
    phoneFaq: 'Google and the Belvidere Park District both use (815) 547-5711. The rink page also lists Carlos Villarreal at extension 201 and cvillarreal@belviderepark.org.',
    extraLinks: [
      { href: '/illinois/', label: 'Ice skating rinks in Illinois' },
      { href: '/find/seasonal-ice-rinks/illinois/', label: 'Holiday ice skating near me in Illinois' },
      { href: '/blog/christmas-ice-skating-near-me-2026/', label: 'Christmas ice skating near me' },
    ],
    extraFaqs: [
      {
        q: 'How much does public skating cost at Riverside Ice Arena?',
        a: 'The Park District page, checked December 21, 2026, lists open skate at $6 for adults 18 and over, $4 for children 4 to 17, and free for ages 3 and under. Skate rental is $6. A Bobby skate-aid rental is $4 with ID. Open shoot is $7, and hockey helmets must be worn.',
      },
      {
        q: 'Is Riverside Ice Arena indoor or outdoor?',
        a: 'Google\'s October 8, 2026 import tags the listing as an indoor rink. The Park District page describes an NHL-size rink in Doty Park along the Kishwaukee River, with a warming house. This page does not change the Google tag. Confirm the ice is open, because the Park District says weather can change the schedule.',
      },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="belvidere-season">
      <h2 id="belvidere-season">Belvidere ice skating this season</h2>
      <p>People searching for a Belvidere ice rink mean this listing: Riverside Ice Arena at Doty Park.</p>
      <p>On December 21, 2026, the <a href="https://www.belviderepark.org/parks-facilities/riverside-ice-arena/" target="_blank" rel="nofollow noopener noreferrer">Belvidere Park District rink page</a> listed open skate at $6 for adults 18 and over, $4 for children 4 to 17, and free for ages 3 and under. Skate rental is $6. Bobby skate-aid rental is $4 with ID. Open shoot is $7, and hockey helmets must be worn on the ice for open shoot.</p>
      <h3>Public skate hours from the Park District</h3>
      <p>Monday and Wednesday 4:00 p.m. to 7:00 p.m. Tuesday and Thursday 6:30 p.m. to 9:00 p.m. Friday 4:00 p.m. to 9:00 p.m. Saturday noon to 5:00 p.m. Sunday 12:15 p.m. to 7:00 p.m. Sunday figure skate is 10:00 a.m. to noon. The page says times are subject to change due to weather, special events, and rentals.</p>
      <p>Open shoot is separate from public skate. Youth 12 and under: Tuesday and Thursday 4:00 p.m. to 6:15 p.m. Adult 13 and older: Monday and Wednesday 7:15 p.m. to 9:00 p.m., and Saturday 5:15 p.m. to 7:00 p.m.</p>
      <p>The Fall 2026 Go Guide lists opening day as November 20. Ice rentals run November through March, depending on the weather. Season passes are listed on the rink page, with resident and non-resident prices, with and without skate rental.</p>
      <p>Google's October 8, 2026 import tags the rink indoor and lists a wider weekly window. The hours table on this page uses the Park District public skate times. The Google tag is left as imported.</p>
      <p>More rinks: <a href="/illinois/">ice skating in Illinois</a>. Christmas Day hours quoted from other rinks are on <a href="/blog/christmas-ice-skating-near-me-2026/">Christmas ice skating near me</a>. This Park District page did not print a Christmas Day line on December 21, 2026.</p>
    </section>`,
  },

  // Ice Rink @ North Plaza, Arlington, TX. Full detail is in data/enrichment.json.
  // City, market, and Globe Life Field pages checked 2026-12-21.
  'ChIJ3xa5OtmHToYRjLI0_ZDDDKM': {
    website: 'https://txchristkindlmarket.com/',
    title: 'Arlington North Plaza Ice Rink: 2026 Dates',
    description: 'Ice Rink at North Plaza, Arlington TX: Christkindl Market ice through Dec 23, 2026. Market admission is free. Skating price was not posted. Confirm first. Call.',
    lede: 'Seasonal ice at North Plaza outside Globe Life Field, listed as Ice Rink @ North Plaza. The 2026 Texas Christkindl Market dates end December 23.',
    suppressOpeningHours: true,
    hoursCaution: 'Google\'s October 8, 2026 import lists Monday to Friday 4-9PM, Saturday 11AM-10PM, and Sunday 12-7PM. Those hours match a November 22, 2019 Star-Telegram report, not a 2026 rink grid. The 2026 market pages print market hours of 11 a.m. to 8 p.m. and do not print a separate 2026 skating clock. Confirm with the market before you go.',
    whereFaq: 'Google lists Ice Rink @ North Plaza at 1650 E Randol Mill Rd, Arlington, TX 76011. The Texas Christkindl Market and Globe Life Field use the same street for North Plaza outside Globe Life Field. The market site also prints that address.',
    hoursFaq: 'The City of Arlington, Globe Life Field, and txchristkindlmarket.com, checked December 21, 2026, list the 2026 market on November 20-22 and November 27-December 23, daily 11 a.m. to 8 p.m. Those pages do not print a separate 2026 ice-rink clock. Google\'s weekly hours match a 2019 news report and are not used here as the 2026 skating schedule.',
    phoneFaq: 'Google lists (435) 216-2375. That Utah area code was not printed on the City of Arlington, Globe Life Field, or Texas Christkindl Market pages read December 21, 2026. The market site prints info@txchristkindlmarket.com. Call or email the market before you rely on the Google number.',
    extraLinks: [
      { href: '/texas/', label: 'Ice skating rinks in Texas' },
      { href: '/texas/arlington/', label: 'Ice skating in Arlington' },
      { href: '/texas/arlington/ice-at-the-parks/', label: 'ICE at The Parks' },
      { href: '/blog/christmas-ice-skating-near-me-2026/', label: 'Christmas ice skating near me' },
    ],
  },

  // Downtown Cuyahoga Falls Ice Skating Rink. October import has no hours and
  // no sourced price. Do not invent either.
  'ChIJ95SjddAnMYgRLPnl2QxDgbQ': {
    title: 'Cuyahoga Falls Downtown Ice Skating Rink',
    description: 'Downtown Cuyahoga Falls Ice Skating Rink at 2085 Front St, Cuyahoga Falls, OH. Rated 4.3 from 116 Google reviews. Call (330) 971-8100 before you visit.',
    extraLinks: [
      { href: '/ohio/', label: 'Ice skating rinks in Ohio' },
      { href: '/ohio/cuyahoga-falls/', label: 'Ice skating in Cuyahoga Falls' },
    ],
  },

  // Manhattan Ice Rink, Manhattan, KS. City page checked 2026-12-22:
  // https://www.manhattanks.gov/3638/Ice-Rink
  // The old mhkprd.com URL returned 404. Google's Friday window is wider
  // than the city public-skate grid. Stored prices.json still had $3.50
  // from an undated copy; the city page now lists $4.
  'ChIJa0ZWe7DTvYcRRrvcxnkS1Qc': {
    website: 'https://www.manhattanks.gov/3638/Ice-Rink',
    title: 'Manhattan Ice Skating: $4, City Park Hours',
    description: 'Manhattan Ice Rink in Kansas: $4 skate and $4 rental. City hours Wednesday-Friday 4-7, Saturday-Sunday 1-7. Closed Christmas Eve and Christmas Day. Confirm.',
    lede: 'Outdoor ice skating at Wefald Pavilion in City Park, Manhattan, Kansas. The city page prints public skate hours that differ from Google on Friday.',
    hours: {
      monday: 'Closed',
      tuesday: 'Closed',
      wednesday: '4-7PM',
      thursday: '4-7PM',
      friday: '4-7PM',
      saturday: '1-7PM',
      sunday: '1-7PM',
    },
    hoursSource: 'operator',
    suppressOpeningHours: true,
    hoursCaution: 'These are the City of Manhattan public skate hours checked December 22, 2026. During USD 383 holiday breaks the rink is open 1 p.m. to 7 p.m. Thanksgiving Day, Christmas Eve, and Christmas Day are closed. New Year\'s Eve and New Year\'s Day are 1 p.m. to 5 p.m. Google\'s October 8, 2026 import lists Friday 1-7PM, which is not the city Friday grid.',
    whereFaq: 'The City of Manhattan lists the rink at the Wefald Pavilion in City Park, 314 Central Park Road, downtown Manhattan. Google lists 314 Central Park Rd, Manhattan, KS 66502. The city parks office phone on the rink page header is (785) 587-2757. Questions about the rink: 785-587-2747 or mhkprd@cityofmhk.com.',
    hoursFaq: 'The city rink page, checked December 22, 2026, lists Monday and Tuesday closed, Wednesday to Friday 4 p.m. to 7 p.m., and Saturday and Sunday 1 p.m. to 7 p.m. USD 383 holiday breaks are 1 p.m. to 7 p.m. Christmas Eve and Christmas Day are closed. New Year\'s Eve and New Year\'s Day are 1 p.m. to 5 p.m. The season on that page is October 30 through February 6.',
    phoneFaq: 'Google lists (785) 587-2754, which the city page uses for rink reservations. The rink page header lists (785) 587-2757. Questions about the rink are 785-587-2747. Use the city page if those numbers disagree.',
    extraLinks: [
      { href: '/kansas/', label: 'Ice skating rinks in Kansas' },
      { href: '/kansas/manhattan/', label: 'Ice skating in Manhattan' },
      { href: '/blog/winter-break-ice-skating-2026/', label: 'Winter break ice skating hours for 2026' },
      { href: '/blog/christmas-ice-skating-near-me-2026/', label: 'Christmas ice skating near me' },
    ],
    extraFaqs: [
      {
        q: 'How much does Manhattan Ice Rink cost?',
        a: 'The City of Manhattan rink page, checked December 22, 2026, lists $4 for an adult or child, $4 skate rental, a $30 punch pass for 10 punches, an $85 season pass per person, and $2 hot chocolate. An older stored copy of a previous parks URL listed $3.50. This page uses the city figures from December 22.',
      },
      {
        q: 'Is Manhattan Ice Rink open on Christmas Day?',
        a: 'No. The city page, checked December 22, 2026, says Christmas Eve and Christmas Day are closed. Thanksgiving Day is also closed. New Year\'s Eve and New Year\'s Day are 1 p.m. to 5 p.m.',
      },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="manhattan-season">
      <h2 id="manhattan-season">Manhattan ice skating this season</h2>
      <p>People searching for Manhattan ice rink reviews, or for ice skating in Manhattan, Kansas, mean this listing: the City Park rink at Wefald Pavilion.</p>
      <p>On December 22, 2026, the <a href="https://www.manhattanks.gov/3638/Ice-Rink" target="_blank" rel="nofollow noopener noreferrer">City of Manhattan ice rink page</a> listed the 2026/2027 season as opening October 30 and last day February 6. Admission is $4 for an adult or child. Skate rental is $4. A 10-punch pass is $30. A season pass is $85 per person. Hot chocolate is $2.</p>
      <h3>Public skate hours from the city</h3>
      <p>Monday and Tuesday closed. Wednesday to Friday 4:00 p.m. to 7:00 p.m. Saturday and Sunday 1:00 p.m. to 7:00 p.m. During USD 383 holiday breaks: 1:00 p.m. to 7:00 p.m. Thanksgiving Day closed. Christmas Eve and Christmas Day closed. New Year's Eve and New Year's Day 1:00 p.m. to 5:00 p.m.</p>
      <p>Google's October 8, 2026 import lists Friday 1-7PM. The city Friday hours are 4-7PM. The hours table on this page uses the city grid. Structured opening hours are omitted so the Google Friday window is not repeated in JSON-LD.</p>
      <p>Skate sizes on the city page: children's 6 to 13 (hockey and figure), men's 1 to 13 (hockey), women's 4 to 12 (figure). Lessons are listed for ages 4 and over, including adults. The page does not print a lesson price. Private rink rental is $275 for 1 to 75 people, $425 for 76 to 150, and $500 for 151 or more, per 1.5 hour block, with skate rentals included.</p>
      <p>The previous parks URL, mhkprd.com/194/Ice-Rink, returned a 404 on December 22, 2026. This page uses the city URL instead.</p>
      <p>More rinks: <a href="/kansas/">ice skating in Kansas</a>. Holiday-break hours quoted from other rinks are on <a href="/blog/winter-break-ice-skating-2026/">winter break ice skating hours for 2026</a>.</p>
    </section>`,
  },

  // Arrabelle Ice Rink (Alderhof Ice Rink at Vail Square), Vail, CO.
  // Full detail is in data/enrichment.json. Operator and tourism pages
  // checked 2026-12-22. Exact daily clock hours and 2026-27 prices are
  // not published, so structured hours are omitted.
  'ChIJbz0bw2BwaocRnj4ZNHpTnIM': {
    website: 'https://www.vail.com/travel-guide/ice-skating-in-vail.aspx',
    title: 'Arrabelle Ice Skating in Vail: Confirm Hours',
    description: 'Arrabelle Ice Rink at Vail Square, also called Alderhof, is at 675 Lionshead Pl. 2026-27 prices and daily hours are not posted online. Confirm with the rink.',
    lede: 'Seasonal outdoor ice skating at Vail Square in Lionshead, listed as Arrabelle Ice Rink and also known as Alderhof Ice Rink. Daily clock hours and 2026-27 prices were not posted on December 22, 2026.',
    suppressOpeningHours: true,
    hoursCaution: 'Google\'s October 8, 2026 import lists Sunday to Friday 12-9PM and Saturday 12-8PM. Vail Resorts and Discover Vail, checked December 22, 2026, do not print exact daily clock times or Christmas and New Year\'s holiday-day hours. Confirm with The Arrabelle or the rink booth before you go.',
    whereFaq: 'Google lists Arrabelle Ice Rink at 675 Lionshead Pl, Vail, CO 81657. Discover Vail and Vail.com place Alderhof Ice Rink at Vail Square in Lionshead Village, 675 Lionshead Place, steps from the Eagle Bahn Gondola.',
    hoursFaq: 'Vail.com and Discover Vail, checked December 22, 2026, describe a seasonal outdoor rink that typically opens around Thanksgiving and runs through the end of ski season, open daily in the afternoons and evenings, weather permitting. They do not print exact daily opening or closing clock times. Google\'s weekly string is not used here as the 2026-27 public skate schedule.',
    phoneFaq: 'Google\'s October import has no phone on this listing. Discover Vail lists the Lionshead Welcome Center at 970-477-3523. Call that desk or ask at the rink booth for today\'s hours and prices.',
    extraLinks: [
      { href: '/colorado/', label: 'Ice skating rinks in Colorado' },
      { href: '/colorado/vail/', label: 'Ice skating in Vail' },
      { href: '/blog/ice-skating-near-denver-this-winter/', label: 'Ice skating near Denver this winter' },
    ],
  },

  // Washington Park ice rink / Schweickert Arena, Peru, IL.
  // City page checked 2026-12-23:
  // https://peru.il.us/community/parks-recreation-special-events/things-to-do/schweickert-arena-and-ice-rink-at-washington-park
  // Google's October import has no street, phone, website, hours, or rating.
  'ChIJ36V-YABhCYgR7NYuuZt7FME': {
    website: 'https://peru.il.us/community/parks-recreation-special-events/things-to-do/schweickert-arena-and-ice-rink-at-washington-park',
    street: '1901 4th Street',
    phone: '+1 815-223-0061',
    title: 'Washington Park Ice Skating in Peru, IL',
    description: 'Washington Park ice skating in Peru, IL is at 1901 4th St. City hours: weekdays 3-8 p.m., weekends noon-8 p.m. Skate rental $7 adults, $5 ages 12 and under.',
    lede: 'Outdoor ice skating at Schweickert Arena on the east side of Washington Park, Peru, Illinois. The October Google import listed no street, hours, phone, or website.',
    hours: {
      monday: '3-8PM',
      tuesday: '3-8PM',
      wednesday: '3-8PM',
      thursday: '3-8PM',
      friday: '3-8PM',
      saturday: '12-8PM',
      sunday: '12-8PM',
    },
    hoursSource: 'operator',
    suppressOpeningHours: true,
    hoursCaution: 'These are the City of Peru hours checked December 23, 2026. Times are subject to change. In December the rink is closed to the public Tuesdays 5-7 p.m. and Saturdays 10 a.m.-noon for the Little Blackhawks program. Follow City of Peru Parks and Recreation on Facebook for weather closures.',
    whereFaq: 'The City of Peru lists Schweickert Arena and Ice Rink at 1901 4th Street, Peru, IL 61354, on the east side of Washington Park. Google\'s October 8, 2026 import listed Peru, IL 61354 with no street.',
    hoursFaq: 'The city page, checked December 23, 2026, lists weekdays 3 p.m. to 8 p.m. and Saturday and Sunday noon to 8 p.m. Times are subject to change. In December the rink is closed to the public Tuesdays 5-7 p.m. and Saturdays 10 a.m. to noon for Little Blackhawks. The hours table uses the city grid. Structured opening hours are omitted because December closures and weather changes are not a simple weekly string.',
    phoneFaq: 'The City of Peru page lists 815-223-0061. Google\'s October import had no phone on this listing.',
    extraLinks: [
      { href: '/illinois/', label: 'Ice skating rinks in Illinois' },
      { href: '/illinois/peru/', label: 'Ice skating in Peru' },
      { href: '/ice-skating-near-me-open-now/', label: 'Ice skating near me open now' },
    ],
    extraFaqs: [
      {
        q: 'How much is skate rental at Washington Park in Peru?',
        a: 'The City of Peru page, checked December 23, 2026, lists skate rental at $7 for adults and $5 for ages 12 and under. A waiver is required. The city has partnered with The Locker Room for rentals, drinks, and snacks. The page does not print an admission price.',
      },
      {
        q: 'Is Washington Park ice rink the same as Schweickert Arena?',
        a: 'Yes. The city page titles the facility Schweickert Arena and Ice Rink at Washington Park. The rink is on the east side of Washington Park and measures 200 feet by 80 feet. Searches for Washington Park ice rink in Peru mean this listing.',
      },
    ],
    extraHtml: `<section class="rink-season" aria-labelledby="peru-season">
      <h2 id="peru-season">Washington Park ice skating this season</h2>
      <p>People searching for a Washington Park ice rink in Peru, Illinois, mean this listing. The city calls the building Schweickert Arena and Ice Rink.</p>
      <p>On December 23, 2026, the <a href="https://peru.il.us/community/parks-recreation-special-events/things-to-do/schweickert-arena-and-ice-rink-at-washington-park" target="_blank" rel="nofollow noopener noreferrer">City of Peru rink page</a> listed hours of weekdays 3:00 p.m. to 8:00 p.m. and Saturday and Sunday noon to 8:00 p.m. Times are subject to change. In December the rink is closed to the public Tuesdays 5:00 to 7:00 p.m. and Saturdays 10:00 a.m. to noon for the Little Blackhawks Winter Youth Hockey Program. The city asks skaters to follow City of Peru Parks and Recreation on Facebook for updates.</p>
      <p>Skate rental on that page is $7 for adults and $5 for ages 12 and under. A waiver is required. Parents or legal guardians must sign for skaters 18 and under. There is no deposit, but ID or shoes must be left at the counter. The city says it has again partnered with The Locker Room for rental skates, drinks, and snacks. The page does not print an admission price, so this page does not invent one.</p>
      <p>Schweickert Arena is a 2,600-square-foot building with restrooms, lockers, concessions, a skate rental area, and a warming fireplace. The rink is 200 feet by 80 feet and was constructed in November 2020. The address on the city page is 1901 4th Street, Peru, IL 61354. The phone is 815-223-0061.</p>
      <p>WLPO, published December 1, 2026, reported that the rink opened that Monday afternoon and that Parks and Recreation Director Adam Thorson asked skaters to watch the department Facebook page if warm weather closed the ice. That report is news, not a season-end date. The city page does not print a 2026-27 closing day.</p>
      <p>Google's October 8, 2026 import listed this rink with no street, hours, phone, website, or rating. This page uses the city page instead. Structured opening hours are omitted so a weather-dependent outdoor grid is not treated as a fixed year-round schedule.</p>
      <p>More rinks: <a href="/illinois/">ice skating in Illinois</a> and <a href="/illinois/peru/">ice skating in Peru</a>. How to check whether a rink's stored hours cover a visit is on <a href="/ice-skating-near-me-open-now/">ice skating near me open now</a>.</p>
    </section>`,
  },

  // Chad Erickson Memorial Ice Rink, La Crosse, WI. Full detail is in
  // data/enrichment.json. Rotary Lights pages checked 2026-12-23.
  // Daily 2026-27 staffed rink hours are not published, so structured
  // hours are omitted.
  'ChIJa1X8qa5V-YcRXNG_r7xXWdE': {
    website: 'https://rotarylights.org/',
    title: 'Chad Erickson Ice Skating, La Crosse WI',
    description: 'Chad Erickson Memorial Ice Rink in La Crosse is free outdoor skating at Riverside Park. Rotary Lights runs Nov 27-Dec 31, 2026. Call 608-784-9993 first.',
    lede: 'Seasonal outdoor ice skating at the north end of Riverside Park in downtown La Crosse, Wisconsin. Also called the Rotary Lights Chad Erickson Memorial Ice Rink. Daily staffed hours depend on the weather.',
    suppressOpeningHours: true,
    hoursCaution: 'Google\'s October 8, 2026 import lists 5-8PM every day. Rotary Lights, checked December 23, 2026, does not publish a fixed 2026-27 daily clock table for the rink itself. Park hours during Rotary Lights are nightly from 5:00 p.m. Call 608-784-9993 or check Rotary Lights Facebook before you go.',
    whereFaq: 'Google lists Chad Erickson Memorial Ice Rink at 100 State St, La Crosse, WI 54601. Rotary Lights uses 410 Veterans Memorial Dr for the park display. The rink is at the north end of Riverside Park downtown, not at Chad Erickson Memorial Park on La Crosse\'s south side.',
    hoursFaq: 'Rotary Lights 2026 runs November 27 through December 31, 2026. Park hours are nightly starting at 5:00 p.m., and gates close after the last car in line at 10:00 p.m. Christmas Eve and Christmas Day are 5:00 p.m. to 9:00 p.m. New Year\'s Eve is 5:00 p.m. to 11:00 p.m. A fixed 2026-27 daily rink schedule was not published. Call 608-784-9993 before you go.',
    phoneFaq: 'Google and the Rotary Lights status line both use (608) 784-9993.',
    extraLinks: [
      { href: '/wisconsin/', label: 'Ice skating rinks in Wisconsin' },
      { href: '/wisconsin/la-crosse/', label: 'Ice skating in La Crosse' },
      { href: '/blog/christmas-ice-skating-near-me-2026/', label: 'Christmas ice skating near me' },
      { href: '/blog/new-years-eve-ice-skating-2026/', label: "New Year's Eve ice skating hours for 2026" },
    ],
  },

  // Block 59, Naperville, IL. Snippet only: title and description.
  // Live page checked 2026-12-27: hours, address and phone are listed; no admission price is stored.
  'ChIJ4eFhUzT4DogRkhyg1RNKjPE': {
    title: 'Block 59 Ice Skating in Naperville, IL: Rink Hours & Info',
    description: 'Block 59 ice skating in Naperville, IL: ice rink hours, address, phone and directions. Confirm session times before you go, plus nearby rinks. Call first.',
  },

  // Steinberg Skating Rink, St. Louis, MO. Snippet only: title and description.
  // Live page checked 2026-12-27: 4.4 from 1,068 Google reviews. Hours are not listed.
  'ChIJXUkxgSO12IcRStVTPbn2YYI': {
    title: 'Steinberg Skating Rink Reviews & Hours | St. Louis, MO',
    description: 'Steinberg Skating Rink reviews: Rated 4.4 from 1,068 Google reviews. Address and directions in St. Louis, MO. Hours are not listed; check before you skate.',
  },
};

export function noteFor(listing) {
  if (!listing) return null;
  return NOTES[listing.placeId] || NOTES[listing.id] || null;
}

/** Apply website and address corrections before any page is rendered. */
export function applyRinkNotes(listings, { today = new Date().toISOString().slice(0, 10) } = {}) {
  for (const listing of listings) {
    const note = noteFor(listing);
    if (!note) continue;
    if (note.website) listing.website = note.website;
    if (note.phone) listing.phone = note.phone;
    if (note.street) {
      listing.street = note.street;
      const zip = listing.postalCode ? ` ${listing.postalCode}` : '';
      listing.fullAddress = [note.street, listing.city, `${listing.stateCode || ''}${zip}`.trim()].filter(Boolean).join(', ');
    }
    const scheduled = (note.hoursSchedule || []).find((row) => today >= row.from && today <= row.through);
    if (scheduled?.hours) {
      listing.hours = scheduled.hours;
      listing.hoursSource = note.hoursSource || 'operator';
      listing.hoursValidFrom = scheduled.from;
      listing.hoursValidThrough = scheduled.through;
    } else if (note.hours) {
      listing.hours = note.hours;
      listing.hoursSource = note.hoursSource || 'operator';
    }
  }
}
