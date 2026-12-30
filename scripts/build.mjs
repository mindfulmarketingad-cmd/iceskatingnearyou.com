/**
 * Static site generator for iceskatingnearyou.com.
 *
 *   node scripts/build.mjs
 *
 * Reads data/listings.json (written by scripts/import-outscraper.mjs) and the
 * page sources in src/pages/**.html (each opens with a JSON <!--meta --> front
 * matter block), wraps everything in src/templates/base.html and writes every
 * page to dist/. Nothing is rendered at request time.
 *
 * URL map (all generated from the data except the hand-written pages):
 *   /                                   homepage (src/pages/index.html)
 *   /states/                            state hub (src/pages/states.html)
 *   /<state>/                           state page: featured image, H1, SEO description, filters, ranked listicle, related, FAQ
 *   /<state>/<city>/                    city listicle
 *   /<state>/<city>/<rink>/             one page per listing
 *   /states/<state>/                    301 to /<state>/ (vercel.json)
 *   /find/  /find/<type>/  /find/<type>/<state>/   feature pages (filter chips)
 *   /map/   /map/<state>/               Leaflet maps
 *   /search/                            client-side search
 *   /learn-to-ice-skate-guide/         first-timer ebook product page
 *   /blog/  /blog/<post>/               informational guides only
 *   /<state>/<city>/<topic>/           city topic pages (indoor, outdoor, hockey, lessons, figure)
 *   /open/late/  /open/weekends/        hours hubs, national and per state
 *   /near/  /near/<metro>/              rinks within 30 miles of a major downtown
 *   /near/<metro>/christmas-ice-skating/
 *   /near/<metro>/outdoor-ice-rinks/   wording-checked outdoor and holiday hubs
 *   /outdoor-ice-skating/              national outdoor and holiday guide
 *
 * Old "/blog/best-*-in-<state>/" list posts are not generated. They 301 to
 * the state page from vercel.json so they stop competing with /states/ and /find/.
 */
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { resolve, dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugify, STATES, STATE_NEIGHBORS, DAYS, distanceMiles, nonVenueReason } from './lib/listings.mjs';
import { METRO_RADIUS_MILES } from './lib/metros.mjs';
import { buildTopicPages } from './lib/topics.mjs';
import { featuredImageForBlogPost, featuredImageForState, imageForListing, isOwnHostedPhoto, loadLifestylePhotos } from './lib/lifestyle.mjs';
import { collectPlaceFacts, findStateSummaryHtml, placeFaqItems, placeSummaryHtml, rinkPlanningHtml } from './lib/place-facts.mjs';
import { viatorBookSection, viatorPlaceFromText } from './lib/viator.mjs';
import { ebookBuySection, EBOOK_AUTHOR, EBOOK_COVER_HEIGHT, EBOOK_COVER_SRC, EBOOK_COVER_WIDTH, EBOOK_DOWNLOAD_PATH, EBOOK_DOWNLOAD_SLUG, EBOOK_OG_IMAGE, EBOOK_PAGE_DESCRIPTION, EBOOK_PAGE_PATH, EBOOK_PAGE_TITLE, EBOOK_PAYMENT_URL, EBOOK_PDF_HREF, EBOOK_PDF_NAME, EBOOK_PREVIEWS, EBOOK_PRICE_LABEL, EBOOK_SOURCE_PDF, EBOOK_TITLE } from './lib/ebook.mjs';
import { applyRinkNotes, noteFor } from './lib/rink-notes.mjs';
import { directoryStudyPages, PUBLIC_SKATE_PATH, STUDY_PATH } from './lib/directory-study.mjs';
import { admissionStudyPage, ADMISSION_PATH } from './lib/admission-study.mjs';
import { ratingStudyPage, RATING_STUDY_PATH as RATING_PATH } from './lib/rating-study.mjs';
import { rentalStudyPage, RENTAL_PATH } from './lib/rental-study.mjs';
import { familyStudyPage, FAMILY_PATH } from './lib/family-study.mjs';
import { openNowPage, OPEN_NOW_PATH } from './lib/open-now.mjs';
import { enrichmentFor, renderEnrichment } from './lib/rink-enrichment.mjs';
import { directionsDataAttrs, directionsTargets, telHref } from './lib/directions.mjs';
import { listingMinimapHtml, listingStayHtml } from './lib/listing-map.mjs';
import { applyBadges, applySocials, SOCIAL_LABELS, BADGE_RULES, fiveStarShare } from './lib/badges.mjs';
import { verifiedPricingCard, verifiedCheckoutUrl, VERIFIED_PAGE_PATH, VERIFIED_THANKS_PATH, VERIFIED_PRICE_LABEL, VERIFIED_PAYMENT_URL } from './lib/verified.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');
const DATA_FILE = process.env.LISTINGS_FILE ? resolve(process.env.LISTINGS_FILE) : join(ROOT, 'data/listings.json');

// www is the primary host. The apex 301s to www, so every absolute URL
// (canonical, og:url, JSON-LD, sitemap, robots) must use this host.
const SITE_URL = 'https://www.iceskatingnearyou.com';
const SITE_NAME = 'Ice Skating Near You';
const CONTACT_EMAIL = 'hello@iceskatingnearyou.com';
const SOCIAL = {
  instagram: 'https://www.instagram.com/iceskatingnearyou/',
  twitter: 'https://twitter.com/iceskatingnear',
  facebook: 'https://www.facebook.com/iceskatingnearyou',
};
const ASSET_VERSION = String(Date.now()).slice(-7);
const NOW = new Date();
const BUILD_DATE = NOW.toISOString().slice(0, 10);
const YEAR = NOW.getUTCFullYear();

/* AdSense. The loader script goes on every page (base template). Manual
   responsive display units, created under Ads > By ad unit in AdSense:
     square     2166815448
     vertical   5763666715
     horizontal 8358040461
   Each unit sits in a container with a reserved min-height (see .ad-slot in
   style.css) so a late fill never pushes content down, and carries a small
   "Advertisement" label. At most 4 manual units per page. */
const AD_CLIENT = 'ca-pub-9332749804326149';
const AD_SLOTS = {
  square: '2166815448',
  vertical: '5763666715',
  horizontal: '8358040461',
};

/* Fixed-size units (user asked Dec 19, page RPM test): 350x350 in content,
   728x250 in the header on desktop and tablet, 350x350 in the header on
   phones (728 is wider than any phone). Each placement has its own unit so
   AdSense reports show which one earns:
     ISNY Header 728x250         2418725172
     ISNY Header Mobile 350x350  1419312155
     ISNY In-content 350x350     9685474128
   The unit is picked in the browser by screen width (pickAdScript below),
   with the same 768px breakpoint the CSS uses to reserve the space. A phone
   narrower than 350px gets the responsive square instead, so nothing spills
   off screen. */
const AD_FIXED = {
  header: '2418725172',
  headerMobile: '1419312155',
  content350: '9685474128',
};
const AD_BREAKPOINT = 768;
const AD_PICKER_SCRIPT = `<script>window.isnyAd=function(){var s=document.currentScript,b=s&&s.parentNode;if(!b)return;var k=b.getAttribute('data-ad'),w=window.innerWidth||document.documentElement.clientWidth,wide=window.matchMedia('(min-width: ${AD_BREAKPOINT}px)').matches,slot,z;if((k==='header'||k==='hero')&&wide){slot='${AD_FIXED.header}';z=[728,250];}else if(k==='hero'){slot='${AD_SLOTS.horizontal}';z=[320,100];}else if(w>=350){slot=k==='header'?'${AD_FIXED.headerMobile}':'${AD_FIXED.content350}';z=[350,350];}else{slot='${AD_SLOTS.square}';}var i=document.createElement('ins');i.className='adsbygoogle';i.setAttribute('data-ad-client','${AD_CLIENT}');i.setAttribute('data-ad-slot',slot);if(z){i.style.cssText='display:inline-block;width:'+z[0]+'px;height:'+z[1]+'px';b.setAttribute('data-ad-size',z[0]+'x'+z[1]);}else{i.style.display='block';i.setAttribute('data-ad-format','auto');i.setAttribute('data-full-width-responsive','true');b.setAttribute('data-ad-size','auto');}b.insertBefore(i,s);(window.adsbygoogle=window.adsbygoogle||[]).push({});};</script>`;

/* Listing photos from Google are signed lh3.googleusercontent.com URLs.
   They expire, and hotlinking them is not a licensed photo source. The
   build never emits those URLs. Cards and rink pages use hosted Pexels
   photographs (data/lifestyle-photos.json). The SVG illustrations remain
   only as an onerror fallback if a hosted file is missing. */
const FALLBACK_IMAGES = [1, 2, 3, 4].map((n) => `/assets/img/fallbacks/rink-${n}.svg`);
const lifestylePhotos = loadLifestylePhotos(ROOT);
const RICH_ENTRY_LIMIT = 24;

/* ------------------------------------------------------------------ inputs */

const data = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
const blocklist = existsSync(join(ROOT, 'data/blocklist.json'))
  ? JSON.parse(readFileSync(join(ROOT, 'data/blocklist.json'), 'utf8'))
  : { ids: [], names: [] };
const droppedNonVenues = [];
const listings = (data.listings || []).filter((l) => {
  if (!l || !l.name || !l.state || !l.city || !Number.isFinite(l.lat) || !Number.isFinite(l.lng)) return false;
  const reason = nonVenueReason(l, blocklist);
  if (reason) {
    droppedNonVenues.push(`${l.name} (${l.city}, ${l.stateCode}): ${reason}`);
    return false;
  }
  // Never publish a Google or other remote photo URL. A path we already
  // host under /assets/ is kept and used instead of the stock pool.
  if (isOwnHostedPhoto(l.photo)) l.ownPhoto = l.photo;
  l.photo = null;
  return true;
});
const importedAt = data.importedAt ? new Date(data.importedAt) : null;
const DATA_DATE = importedAt ? importedAt.toISOString().slice(0, 10) : null;
const DATA_DATE_LABEL = importedAt
  ? importedAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  : null;

const categories = JSON.parse(readFileSync(join(SRC, 'data/categories.json'), 'utf8'));
/* Featured partners: rinks listed by place_id or slug in data/featured.json
   ({ "rinks": [{ "id": "...", "until": "YYYY-MM-DD" }] }). They lead the
   "Featured rinks" block on every page and carry a "Featured partner"
   badge. They do NOT change the ranked lists. */
const featuredFile = join(ROOT, 'data/featured.json');
const featuredConfig = existsSync(featuredFile) ? JSON.parse(readFileSync(featuredFile, 'utf8')) : { rinks: [] };
const faqs = JSON.parse(readFileSync(join(SRC, 'data/faqs.json'), 'utf8'));
const template = readFileSync(join(SRC, 'templates/base.html'), 'utf8');
const hasData = listings.length > 0;
applyRinkNotes(listings);
/* Google Business website buttons sometimes stored the query string as
   %3F and %26, so the href path was the encoded query and the link 404ed.
   Body Zone's import was bodyzonesports.com/%3Futm_source%3Dgmb...
   Decode once when an encoded ? or & is present. Leave already-valid URLs. */
function repairEncodedWebsite(value) {
  const raw = String(value || '').trim();
  if (!raw || !/%(?:3[FfDd]|26)/.test(raw)) return raw;
  try {
    const decoded = decodeURIComponent(raw);
    const url = new URL(decoded);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return raw;
    return decoded;
  } catch {
    return raw;
  }
}
for (const listing of listings) {
  if (listing.website) listing.website = repairEncodedWebsite(listing.website);
}
/* Badges (Open now, People's Favorite, Most Liked, Best for Kids, Best for
   Beginners) and social links. Rules live in scripts/lib/badges.mjs. Open now
   is skipped where a note or enrichment says the Google hours are not the
   real schedule. */
applyBadges(listings, {
  canShowOpen: (l) => l.hoursSource === 'operator' || (!noteFor(l)?.hoursCaution && !enrichmentFor(l)?.hours?.summary),
});
const socialCount = applySocials(listings, ROOT);
/* Verified listings: rinks whose owner paid for the $59 Verified option,
   listed by slug or place_id in data/verified.json
   ({ "rinks": [{ "id": "...", "until": "YYYY-MM-DD" }] }). They get a
   "Verified" badge first in their badge row. Ranking is unchanged. */
const verifiedFile = join(ROOT, 'data/verified.json');
const verifiedConfig = existsSync(verifiedFile) ? JSON.parse(readFileSync(verifiedFile, 'utf8')) : { rinks: [] };
const verifiedIds = new Set(
  (verifiedConfig.rinks || [])
    .filter((r) => r && r.id && (!r.until || r.until >= BUILD_DATE))
    .map((r) => String(r.id))
);
for (const l of listings) {
  if (verifiedIds.has(l.slug) || verifiedIds.has(l.placeId) || verifiedIds.has(l.id)) {
    l.verified = true;
    l.badges = [{ key: 'verified', label: 'Verified', why: 'The owner or manager of this rink verified the listing with IceSkatingNearYou.com.' }, ...(l.badges || [])];
  }
}

/* --------------------------------------------------------------- utilities */

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (s) => esc(s).replace(/'/g, '&#39;');
const num = (n) => Number(n).toLocaleString('en-US');
const plural = (n, one, many) => (n === 1 ? one : many);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const stripTags = (html) => html.replace(/<[^>]+>/g, '');

function joinNatural(words) {
  if (words.length <= 1) return words[0] || '';
  if (words.length === 2) return `${words[0]} and ${words[1]}`;
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

function seededHash(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return hash;
}

for (const l of listings) l.image = imageForListing(l, seededHash, l.ownPhoto || null);

function writePage(urlPath, html) {
  const rel = urlPath === '/' ? 'index.html' : urlPath.endsWith('.html') ? urlPath.slice(1) : join(urlPath.replace(/^\/|\/$/g, ''), 'index.html');
  const out = join(DIST, rel);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}

/** Picks the first title candidate that fits in 60 characters. */
function fitTitle(...candidates) {
  return candidates.find((t) => t.length <= 60) || candidates[candidates.length - 1].slice(0, 60);
}

/**
 * City location pages lead with the target keyword. The brand suffix is kept
 * only when the full title still fits in 60 characters. Empty city or state
 * values are dropped rather than rendered as "undefined".
 */
function cityLocationHeading(cityName, stateCode) {
  const city = String(cityName ?? '').trim();
  const code = String(stateCode ?? '').trim();
  if (city && code) return `Ice Skating Rinks Near Me in ${city}, ${code}`;
  if (city) return `Ice Skating Rinks Near Me in ${city}`;
  if (code) return `Ice Skating Rinks Near Me in ${code}`;
  return 'Ice Skating Rinks Near Me';
}

function cityLocationTitle(cityName, stateCode) {
  const heading = cityLocationHeading(cityName, stateCode);
  return fitTitle(`${heading} | IceSkatingNearYou`, heading);
}

/**
 * Meta descriptions must land between 150 and 160 characters. Takes a lead
 * sentence plus optional clauses and tries every in-order combination,
 * returning the first that fits (preferring more clauses). The check script
 * fails the build output if a page still ends up outside the range.
 */
function fitDescription(leads, optional = []) {
  const leadList = Array.isArray(leads) ? leads : [leads];
  // Short closers that can always fill a gap of a few characters.
  const opts = [...optional, ...SHORT_FILLERS].filter((v, i, a) => a.indexOf(v) === i).slice(0, 11);
  for (const lead of leadList) {
    const fits = [];
    for (let mask = 0; mask < 1 << opts.length; mask++) {
      let s = lead;
      let count = 0;
      for (let i = 0; i < opts.length; i++) if (mask & (1 << i)) { s += ` ${opts[i]}`; count++; }
      if (s.length >= 150 && s.length <= 160) fits.push({ s, count });
    }
    // Prefer the page-specific clauses (earlier in the list) and fewer fillers.
    if (fits.length) return fits.sort((a, b) => a.count - b.count || b.s.length - a.s.length)[0].s;
  }
  // Last resort: the shortest lead, cut at a sentence or word boundary.
  const shortest = [...leadList].sort((a, b) => a.length - b.length)[0];
  if (shortest.length <= 160) return shortest;
  const cut = shortest.slice(0, 159);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,:;]$/, '') + '.';
}
const SHORT_FILLERS = ['Free to use.', 'Plan ahead.', 'Updated often.', 'Check before you go.', 'Go skate.'];

/* ------------------------------------------------------------------ paths */

const stateSlug = (stateName) => slugify(stateName);
const statePath = (stateName) => `/${stateSlug(stateName)}/`;
const cityPath = (stateName, cityName) => `/${stateSlug(stateName)}/${slugify(cityName)}/`;
const findPath = (cat) => `/find/${cat.slug}/`;
const findStatePath = (cat, stateName) => `/find/${cat.slug}/${stateSlug(stateName)}/`;
const mapStatePath = (stateName) => `/map/${stateSlug(stateName)}/`;
const postPath = (slug) => `/blog/${slug}/`;
function directionsAnchor(l, className) {
  const targets = directionsTargets(l);
  if (!targets) return '';
  return `<a class="${className}" href="${attr(targets.google)}" ${directionsDataAttrs(l, attr)} target="_blank" rel="nofollow noopener noreferrer" aria-label="${attr(`Get directions to ${l.name}`)}">Get directions</a>`;
}

function callAnchor(l, className) {
  const href = telHref(l.phone);
  if (!href) return '';
  return `<a class="${className}" href="${attr(href)}" aria-label="${attr(`Call ${l.name}`)}">Call Now</a>`;
}

/** Get directions, then Call Now when the rink has a dialable number. */
function listingActions(l, variant) {
  const directions = directionsAnchor(l, variant === 'side' ? 'btn btn-primary btn-block' : 'btn btn-outline btn-sm');
  const call = callAnchor(l, variant === 'side' ? 'btn btn-outline btn-block' : 'btn btn-outline btn-sm');
  if (variant === 'side') return [directions, call].filter(Boolean).join('\n      ');
  if (!directions && !call) return '';
  const cls = variant === 'card' ? 'card-actions' : 'entry-actions';
  return `<div class="${cls}">${directions}${call}</div>`;
}

function addressDirectionsLink(l, addressText) {
  const targets = directionsTargets(l);
  if (!targets) return esc(addressText);
  return `<a href="${attr(targets.google)}" ${directionsDataAttrs(l, attr)} target="_blank" rel="nofollow noopener noreferrer">${esc(addressText)}</a>`;
}

/* Listing URLs: /<state>/<city>/<rink-name>/, de-duplicated per city. */
{
  const used = new Map();
  for (const l of listings) {
    const bucket = `${stateSlug(l.state)}/${slugify(l.city)}`;
    if (!used.has(bucket)) used.set(bucket, new Set());
    const taken = used.get(bucket);
    const base = slugify(l.name) || 'ice-rink';
    let slug = base;
    let n = 2;
    while (taken.has(slug)) slug = `${base}-${n++}`;
    taken.add(slug);
    l.url = `/${bucket}/${slug}/`;
    l.anchor = `rink-${slugify(l.slug || slug)}`;
  }
}

/* ---------------------------------------------------------------- ranking */

/* Rating weighted by review volume (a Bayesian average): every rink's Google
   rating is blended with the national average as if it had PRIOR_REVIEWS
   extra average reviews. A 5.0 from 7 reviews lands near the average; a 4.5
   from 1,400 reviews stays close to 4.5. Unrated listings go last. The method
   is stated on every state page (rankingMethodHtml), so keep the two in step. */
const rated = listings.filter((l) => l.rating && l.reviews);
const MEAN_RATING = rated.length ? rated.reduce((s, l) => s + l.rating, 0) / rated.length : 4.3;
const PRIOR_REVIEWS = 100;
for (const l of listings) {
  l.score = l.rating && l.reviews ? (l.rating * l.reviews + MEAN_RATING * PRIOR_REVIEWS) / (l.reviews + PRIOR_REVIEWS) : 0;
}
const rank = (items) =>
  [...items].sort((a, b) => b.score - a.score || (b.reviews || 0) - (a.reviews || 0) || a.name.localeCompare(b.name));

/* -------------------------------------------------------- data aggregates */

const byState = new Map();
const byCity = new Map(); // "state|city" -> listings
for (const l of listings) {
  if (!byState.has(l.state)) byState.set(l.state, []);
  byState.get(l.state).push(l);
  const key = `${l.state}|${l.city}`;
  if (!byCity.has(key)) byCity.set(key, []);
  byCity.get(key).push(l);
}
for (const [k, v] of byState) byState.set(k, rank(v));
for (const [k, v] of byCity) byCity.set(k, rank(v));
const stateNames = [...byState.keys()].sort();
const codeOf = (stateName) => Object.keys(STATES).find((c) => STATES[c] === stateName);

const citiesInState = (stateName) =>
  [...byCity.entries()]
    .filter(([k]) => k.startsWith(`${stateName}|`))
    .map(([k, items]) => ({ city: k.slice(stateName.length + 1), items }))
    .sort((a, b) => b.items.length - a.items.length || a.city.localeCompare(b.city));

const centroid = (items) => ({
  lat: items.reduce((s, l) => s + l.lat, 0) / items.length,
  lng: items.reduce((s, l) => s + l.lng, 0) / items.length,
});

/** Other cities in the same state, nearest first. */
function nearbyCities(stateName, cityName, count) {
  const here = centroid(byCity.get(`${stateName}|${cityName}`));
  return citiesInState(stateName)
    .filter((c) => c.city !== cityName)
    .map((c) => ({ ...c, miles: distanceMiles(here.lat, here.lng, ...Object.values(centroid(c.items))) }))
    .sort((a, b) => a.miles - b.miles)
    .slice(0, count);
}

/** Nearest listings to a point, any state, excluding a set of slugs. */
function nearestListings(lat, lng, count, exclude = new Set(), maxMiles = 60) {
  return listings
    .filter((o) => !exclude.has(o.slug))
    .map((o) => ({ l: o, miles: distanceMiles(lat, lng, o.lat, o.lng) }))
    .filter((x) => x.miles <= maxMiles)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, count);
}

const hasFeature = (l, cat) => (l.features || []).includes(cat.feature);
const catByFeature = new Map(categories.map((c) => [c.feature, c]));
const featureCount = (items, cat) => items.filter((l) => hasFeature(l, cat)).length;

/* A /find/<type>/<state>/ page exists only where at least one listing has
   that tag, so every chip that links to one resolves. */
const findStatePages = new Set();
for (const cat of categories) for (const s of stateNames) if (featureCount(byState.get(s), cat)) findStatePages.add(`${cat.slug}|${s}`);
const findPageFor = (cat, stateName) =>
  stateName && findStatePages.has(`${cat.slug}|${stateName}`) ? findStatePath(cat, stateName) : featureCount(listings, cat) ? findPath(cat) : null;

/* ------------------------------------------------------------------ hours */

const DAY_SHORT = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun' };
const isClosed = (v) => /^closed$/i.test(String(v || '').trim());

/** Groups consecutive days with identical hours: [{ label: 'Mon-Fri', value }]. */
function groupedHours(hours) {
  if (!hours) return [];
  const rows = DAYS.map((d) => ({ day: d, value: hours[d] || 'Not listed' }));
  const groups = [];
  for (const r of rows) {
    const last = groups[groups.length - 1];
    if (last && last.value === r.value) last.end = r.day;
    else groups.push({ start: r.day, end: r.day, value: r.value });
  }
  return groups.map((g) => ({
    label: g.start === g.end ? DAY_SHORT[g.start] : `${DAY_SHORT[g.start]}-${DAY_SHORT[g.end]}`,
    value: g.value,
  }));
}

const openDays = (l) => (l.hours ? DAYS.filter((d) => l.hours[d] && !isClosed(l.hours[d])) : []);

/** "6:30AM" style -> "06:30" (24h). Returns null when it cannot parse safely. */
function parseClock(text, fallbackMeridiem) {
  const m = String(text).trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] || 0);
  const mer = (m[3] || fallbackMeridiem || '').toUpperCase();
  if (!mer || h > 12 || min > 59) return null;
  if (mer === 'AM' && h === 12) h = 0;
  if (mer === 'PM' && h !== 12) h += 12;
  return { h, min, text: `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}` };
}

/** schema.org OpeningHoursSpecification, or null if any day is ambiguous. */
function openingHoursSpec(hours) {
  if (!hours) return null;
  const specs = [];
  for (const day of DAYS) {
    const v = hours[day];
    if (!v) return null;
    if (isClosed(v)) continue;
    if (/open 24 hours/i.test(v)) { specs.push({ day, opens: '00:00', closes: '23:59' }); continue; }
    for (const win of v.split(/\s*\/\s*|,\s*/)) {
      const [a, b] = win.split(/\s*-\s*/);
      if (!a || !b) return null;
      const end = parseClock(b);
      if (!end) return null;
      const endMer = /pm/i.test(b) ? 'PM' : 'AM';
      let start = parseClock(a, endMer);
      if (start && !/(am|pm)/i.test(a) && start.h * 60 + start.min > end.h * 60 + end.min && end.h !== 0) start = parseClock(a, 'AM');
      if (!start) return null;
      specs.push({ day, opens: start.text, closes: end.text });
    }
  }
  return specs.map((s) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: `https://schema.org/${cap(s.day)}`,
    opens: s.opens,
    closes: s.closes,
  }));
}

/** True when a single hours window closes at 9:00 PM or later, or runs past midnight. */
function windowClosesLate(win) {
  if (/open 24 hours/i.test(win)) return true;
  const parts = String(win).split(/\s*-\s*/);
  if (parts.length < 2) return false;
  const endRaw = parts[parts.length - 1];
  const end = parseClock(endRaw);
  if (!end) return false;
  if (end.h >= 21) return true;
  // "6PM-12AM" parses as midnight. "8PM-1AM" is open past midnight.
  if (/am/i.test(endRaw) && /pm/i.test(parts[0])) return true;
  return false;
}

/** Listed hours close at 9:00 PM or later, or stay open past midnight, on any day. */
function closesLate(l) {
  if (!l.hours) return false;
  return DAYS.some((day) => {
    const value = l.hours[day];
    if (!value || isClosed(value)) return false;
    return String(value).split(/\s*\/\s*|,\s*/).some(windowClosesLate);
  });
}

/** Both Saturday and Sunday publish hours that are not marked closed. */
function openOnWeekend(l) {
  if (!l.hours) return false;
  return ['saturday', 'sunday'].every((day) => l.hours[day] && !isClosed(l.hours[day]));
}

/* ----------------------------------------------------------------- images */

const fallbackFor = (l) => FALLBACK_IMAGES[seededHash(l.slug || l.name) % FALLBACK_IMAGES.length];
const IMAGE_SIZES = { thumb: [320, 200], card: [480, 300], hero: [960, 540] };

function listingImage(l, { size = 'card', className = '', eager = false } = {}) {
  const [w, h] = IMAGE_SIZES[size];
  const img = l.image;
  const src = size === 'hero' ? img.hero : img.card;
  const srcset = size === 'hero'
    ? ` srcset="${attr(img.card)} 640w, ${attr(img.hero)} 1200w" sizes="(max-width: 800px) 100vw, 720px"`
    : '';
  // The SVG is only swapped in if the hosted file fails to load.
  const fallback = fallbackFor(l);
  return `<img class="${className}" src="${attr(src)}"${srcset} alt="${attr(img.alt)}" width="${w}" height="${h}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async" onerror="this.onerror=null;this.src='${fallback}'">`;
}

function photoCaption(l) {
  const img = l.image;
  if (!img || img.own) return '';
  const credit = img.author
    ? `Photo by <a href="${attr(img.sourceUrl)}" rel="noopener noreferrer">${esc(img.author)}</a>`
    : 'Photo';
  return `<figcaption>${credit} on <a href="https://www.pexels.com/" rel="noopener noreferrer">Pexels</a>. A stock photo of ice skating, not a photograph of ${esc(l.name)}.</figcaption>`;
}

/* -------------------------------------------------------------------- ads */

/** Reusable manual AdSense display unit.
 *  format: 'square' | 'vertical' | 'horizontal' (all responsive display).
 *  position: optional label used for placement styling, e.g. 'top', 'in-list',
 *  'bottom', 'article-top', 'article-mid', 'article-end', 'home'. */
function renderAdSlot(format = 'square', position = '') {
  // 's350' (in-content 350x350) and 'header' (728x250 / 350x350 on phones)
  // are fixed-size units chosen in the browser by window.isnyAd.
  if (format === 's350' || format === 'header') {
    return `<div class="ad-slot ad-slot-${format}${position ? ` ad-pos-${position}` : ''}" data-ad="${format}">
  <span class="ad-label" aria-hidden="true">Advertisement</span>
  <script>isnyAd()</script>
</div>`;
  }
  const slot = AD_SLOTS[format];
  if (!slot) return '';
  return `<div class="ad-slot ad-slot-${format}${position ? ` ad-pos-${position}` : ''}">
  <span class="ad-label" aria-hidden="true">Advertisement</span>
  <ins class="adsbygoogle" style="display:block" data-ad-client="${AD_CLIENT}" data-ad-slot="${attr(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins>
  <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
</div>`;
}

/* Blog posts: a square after the first paragraph, one at the block boundary
   closest to the middle of the article, and one at the end of the article
   (before the FAQ). Ads only go between top-level blocks, never inside a
   list, table or paragraph. */
function injectArticleAds(bodyHtml) {
  const blocks = [];
  let depth = 0;
  const tagRe = /<(\/?)(div|section|aside|ul|ol|table|figure|blockquote)\b[^>]*>/g;
  // Collect end offsets of top-level blocks (depth 0) only.
  const events = [];
  for (const m of bodyHtml.matchAll(tagRe)) events.push({ i: m.index, end: m.index + m[0].length, close: m[1] === '/' });
  for (const m of bodyHtml.matchAll(/<\/(p|h2|h3|h4|pre)>/g)) events.push({ i: m.index, end: m.index + m[0].length, close: true, leaf: true });
  events.sort((x, y) => x.i - y.i);
  for (const e of events) {
    if (e.leaf) {
      if (depth === 0) blocks.push(e.end);
      continue;
    }
    if (e.close) {
      depth = Math.max(0, depth - 1);
      if (depth === 0) blocks.push(e.end);
    } else depth++;
  }
  blocks.sort((x, y) => x - y);
  if (!blocks.length) return bodyHtml;

  const textLen = (from, to) => stripTags(bodyHtml.slice(from, to)).replace(/\s+/g, ' ').trim().length;
  const total = textLen(0, bodyHtml.length);
  // The header unit already sits above the article, so the first in-article
  // ad waits until after the third block (paragraph 3 or so).
  const first = blocks[Math.min(2, blocks.length - 1)];
  let mid = -1;
  let best = Infinity;
  for (const b of blocks.slice(1, -1)) {
    const d = Math.abs(textLen(0, b) - total / 2);
    if (d < best) { best = d; mid = b; }
  }
  // Keep the middle ad away from the first-paragraph ad on short posts.
  if (mid !== -1 && (textLen(first, mid) < 1200 || mid === first)) mid = -1;

  let out = bodyHtml + '\n' + renderAdSlot('s350', 'article-end');
  if (mid !== -1) out = out.slice(0, mid) + '\n' + renderAdSlot('s350', 'article-mid') + '\n' + out.slice(mid);
  out = out.slice(0, first) + '\n' + renderAdSlot('s350', 'article-top') + '\n' + out.slice(first);
  return out;
}

/* Bottom-of-content square for listing pages: directly before the FAQ when
   the page has one, otherwise at the end of the page content (before the
   featured-rinks block and footer). */
const FAQ_OPEN = '<section class="faq"';
function withBottomAd(body) {
  const ad = renderAdSlot('s350', 'bottom');
  const at = body.indexOf(FAQ_OPEN);
  if (at === -1) return `${body}\n${ad}`;
  let start = at;
  const wrapOpen = '<div class="prose">';
  const before = body.slice(0, at);
  if (before.trimEnd().endsWith(wrapOpen)) start = before.lastIndexOf(wrapOpen);
  return `${body.slice(0, start)}${ad}\n${body.slice(start)}`;
}

/* ---------------------------------------------------- listing summaries */

const stars = (r) => `<span class="stars" style="--rating:${Number(r).toFixed(1)}" aria-hidden="true"></span>`;

function ratingHtml(l) {
  if (!l.rating) return '<span class="missing">No Google rating yet</span>';
  return `${stars(l.rating)} <strong>${l.rating.toFixed(1)}</strong> out of 5`;
}

const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

/** Kind of venue in plain words, from the listing's own category/tags. */
function venueNoun(l) {
  const f = l.features || [];
  if (f.includes('Outdoor rink')) return 'outdoor ice rink';
  if (f.includes('Seasonal rink')) return 'seasonal ice rink';
  if (f.includes('Indoor rink')) return 'indoor ice rink';
  if (l.category && /curling/i.test(l.category)) return 'curling venue';
  if (l.category && /arena|stadium/i.test(l.category)) return 'arena';
  return 'ice rink';
}

/** Where a listing sits among the rated rinks of a set, for honest context. */
function standing(l, peers) {
  const ratedPeers = peers.filter((p) => p.rating);
  if (!l.rating || ratedPeers.length < 4) return '';
  const lower = ratedPeers.filter((p) => p.rating < l.rating).length;
  const pct = Math.round((lower / ratedPeers.length) * 100);
  const byReviews = [...ratedPeers].sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
  const reviewRank = byReviews.indexOf(l) + 1;
  const where = `we list in ${esc(l.state)}`;
  if (reviewRank === 1) return `the most-reviewed rink ${where}`;
  if (reviewRank <= 3) return `one of the three most-reviewed rinks ${where}`;
  if (pct >= 75) return `rated higher than ${pct}% of the rinks ${where}`;
  return '';
}

/**
 * The write-up for one listing. Every sentence restates a field we actually
 * hold; anything missing is said to be missing rather than guessed.
 */
function summaryHtml(l, peers) {
  const noun = venueNoun(l);
  const where = l.street ? `at ${esc(l.street)} in ${esc(l.city)}` : `in ${esc(l.city)}, ${esc(l.stateCode)}`;
  const lead = `${esc(l.name)} is ${article(noun)} ${noun} ${where}${l.category && !/ice skating rink/i.test(l.category) ? `, listed on Google as ${article(l.category)} ${esc(l.category.toLowerCase())}` : ''}.`;

  let ratingS;
  if (l.rating && l.reviews) {
    const st = peers ? standing(l, peers) : '';
    ratingS = ` Google reviewers give it ${l.rating.toFixed(1)} out of 5 across ${num(l.reviews)} ${plural(l.reviews, 'review', 'reviews')}${st ? `, ${st}` : ''}.`;
    if (l.reviews < 10) ratingS += ' That is a small sample, so weigh it lightly.';
  } else {
    ratingS = ' It has no Google rating on file yet.';
  }

  const NON_PROGRAM = ['Indoor rink', 'Outdoor rink', 'Seasonal rink', 'Wheelchair accessible', 'Good for kids'];
  const extras = (l.features || []).filter((f) => !NON_PROGRAM.includes(f));
  const featureS = extras.length
    ? ` Its listing mentions ${joinNatural(extras.map((f) => esc(f.toLowerCase())))}.`
    : ' Its listing does not mention programs such as hockey, lessons or skate rental, so ask the rink what runs during public sessions.';
  const googleTags = [
    (l.features || []).includes('Wheelchair accessible') ? 'a wheelchair accessible entrance' : null,
    (l.features || []).includes('Good for kids') ? 'being good for kids' : null,
  ].filter(Boolean);
  const accessS = googleTags.length ? ` Google lists it for ${joinNatural(googleTags)}.` : '';

  const tagsS = (l.reviewTags || []).length
    ? ` Topics reviewers bring up most often: ${joinNatural(l.reviewTags.slice(0, 4).map((t) => esc(t.toLowerCase())))}.`
    : '';

  const note = noteFor(l);
  const days = openDays(l);
  let hoursS;
  if (!l.hours && note?.hoursFaq) hoursS = ' Public skate hours from the operator are in the sections above. The Google import does not list a weekly schedule.';
  else if (!l.hours) hoursS = ' No opening hours are listed, so check the rink\'s schedule before you go.';
  else if (days.length === 7) hoursS = ' It lists opening hours on all seven days.';
  else if (days.length === 0) hoursS = ' Its listing currently shows it closed every day, which often means it is between seasons.';
  else {
    const closed = DAYS.filter((d) => !days.includes(d) && l.hours[d] && isClosed(l.hours[d])).map((d) => cap(d));
    hoursS = ` It lists hours on ${days.length} ${plural(days.length, 'day', 'days')} a week${closed.length ? ` and shows ${joinNatural(closed)} as closed` : ''}.`;
  }
  const statusS = l.status === 'CLOSED_TEMPORARILY' && !note?.suppressClosedNotice
    ? ' Google currently marks it as temporarily closed, which is common for seasonal rinks outside their season.'
    : '';

  const desc = l.description ? `<p>In its own words: "${esc(l.description)}"</p>` : '';
  return `<p>${lead}${ratingS}${featureS}${accessS}</p>${desc}<p>${tagsS.trim() ? `${tagsS.trim()} ` : ''}${hoursS.trim()}${statusS}</p>`;
}

/* ---------------------------------------------------------- components */

function chipsHtml(l, stateName) {
  const chips = (l.features || [])
    .map((f) => catByFeature.get(f))
    .filter(Boolean)
    .map((cat) => {
      const href = findPageFor(cat, stateName);
      return href ? `<a class="chip" href="${href}">${esc(cat.chip)}</a>` : '';
    })
    .join('');
  return chips ? `<div class="chip-row">${chips}</div>` : '';
}

function contactFacts(l) {
  const address = l.fullAddress || [l.street, `${l.city}, ${l.stateCode}`, l.postalCode].filter(Boolean).join(', ');
  const tel = telHref(l.phone);
  const phone = tel ? `<a href="${attr(tel)}">${esc(l.phone)}</a>` : (l.phone ? esc(l.phone) : '<span class="missing">Not listed</span>');
  return `<div><dt>Address</dt><dd>${l.street || l.fullAddress ? esc(address) : `<span class="missing">Street address not listed</span> (${esc(l.city)}, ${esc(l.stateCode)})`}</dd></div>
      <div><dt>Phone</dt><dd>${phone}</dd></div>
      <div><dt>Website</dt><dd>${l.website ? `<a href="${attr(l.website)}" target="_blank" rel="nofollow noopener noreferrer">${esc(prettyDomain(l.website))}</a>` : '<span class="missing">Not listed</span>'}</dd></div>`;
}

function prettyDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'Visit website';
  }
}

/* Openers cycle so a long ranked list does not read as one template
   repeated. Index 0 is only ever used for #1. */
const BLURB_OPENERS = [
  (name, place) => `${name}${place} takes the top spot`,
  (name, place) => `${name}${place} is next up`,
  (name, place) => `${name}${place} rounds out this stretch of the list`,
  (name, place) => `${name}${place} is another strong option`,
  (name, place) => `${name}${place} is also worth a look`,
];

/** One or two data-grounded sentences for a ranked entry. */
function blurbFor(l, position, stateName) {
  const place = stateName ? ` in ${esc(l.city)}` : ` in ${esc(l.city)}, ${esc(l.stateCode)}`;
  const opener = (position === 1 ? BLURB_OPENERS[0] : BLURB_OPENERS[1 + ((position - 2) % (BLURB_OPENERS.length - 1))])(esc(l.name), place);
  const rating = l.rating && l.reviews
    ? `, rated ${l.rating.toFixed(1)} out of 5 from ${num(l.reviews)} ${plural(l.reviews, 'review', 'reviews')}.`
    : '. It has no Google rating yet.';
  const programs = (l.features || []).filter((f) => !['Indoor rink', 'Outdoor rink', 'Seasonal rink', 'Wheelchair accessible', 'Good for kids'].includes(f));
  const features = programs.length ? ` Its listing mentions ${joinNatural(programs.slice(0, 3).map((f) => esc(f.toLowerCase())))}.` : '';
  return `${opener}${rating}${features}`;
}

/** "Perfect for" line, built only from tags on the listing. */
function perfectFor(l) {
  const f = l.features || [];
  const parts = [
    f.includes('Outdoor rink') || f.includes('Seasonal rink') ? 'a classic outdoor skate' : null,
    f.includes('Hockey') ? 'hockey' : null,
    f.includes('Figure skating') ? 'figure skaters' : null,
    f.includes('Skating lessons') ? 'learning to skate' : null,
    f.includes('Good for kids') ? 'families with kids' : null,
    f.includes('Birthday parties') ? 'birthday parties' : null,
    f.includes('Curling') ? 'trying curling' : null,
  ].filter(Boolean);
  if (parts.length) return `Perfect for ${joinNatural(parts.slice(0, 3))}.`;
  if (l.rating >= 4.7 && l.reviews >= 100) return 'Perfect for a reliably great skate, based on reviews.';
  return '';
}

function hoursLine(l) {
  const groups = groupedHours(l.hours);
  if (!groups.length) return '<span class="missing">Hours not listed. Confirm directly before you go.</span>';
  return `<b>Hours:</b> ${groups.map((g) => `${g.label} ${esc(g.value)}`).join(' <span aria-hidden="true">&middot;</span> ')}`;
}

/** Badge row. Open now starts hidden and site.js shows it when the rink's
 *  listed hours, read in the rink's own time zone, say it is open. */
function badgesHtml(l, { why = false } = {}) {
  const open = l.openHours
    ? `<span class="rink-badge badge-open" data-open-hours="${attr(JSON.stringify(l.openHours))}" data-tz="${attr(l.timeZone)}" title="Based on the hours on its Google listing" hidden>Open now</span>`
    : '';
  const rest = (l.badges || [])
    .map((b) => `<span class="rink-badge badge-${b.key}" title="${attr(b.why)}">${esc(b.label)}</span>`)
    .join('');
  if (!open && !rest) return '';
  const list = `<p class="rink-badges">${open}${rest}</p>`;
  if (!why || !(l.badges || []).length) return list;
  return `${list}
    <ul class="badge-why">${l.badges.map((b) => `<li><b>${esc(b.label)}:</b> ${esc(b.why)}</li>`).join('')}</ul>`;
}

/** Links to the rink's own social accounts, when its website links them. */
function socialLinksHtml(l, className = 'rink-socials') {
  if (!l.socials) return '';
  const links = Object.keys(SOCIAL_LABELS)
    .filter((k) => l.socials[k])
    .map((k) => `<a class="social-link social-${k}" href="${attr(l.socials[k])}" target="_blank" rel="nofollow noopener noreferrer" aria-label="${attr(`${l.name} on ${SOCIAL_LABELS[k]}`)}">${SOCIAL_LABELS[k]}</a>`);
  return links.length ? `<p class="${className}">${links.join('')}</p>` : '';
}

/** One numbered entry in a listicle: rating, review count, address, phone,
 *  website, hours, a short summary and clickable type chips. */
function renderEntry(l, position, { stateName, headingTag = 'h3', peers = null, detail = false, whyFor = null } = {}) {
  const why = whyFor ? whyFor(l, position) : '';
  const address = l.street ? [l.street, `${l.city}, ${l.stateCode}`, l.postalCode].filter(Boolean).join(', ') : null;
  const tel = telHref(l.phone);
  const sep = ' <span aria-hidden="true">&middot;</span> ';
  const fit = perfectFor(l);
  const tier = position === 1 ? ' entry-top1' : position === 2 ? ' entry-top2' : '';
  const tierLabel = position === 1 ? '<p class="entry-tier">Top pick</p>' : position === 2 ? '<p class="entry-tier">Runner-up</p>' : '';
  return `<li class="entry${tier}" id="${attr(l.anchor)}" data-lat="${l.lat}" data-lng="${l.lng}" data-rank="${position}" data-name="${attr(l.name.toLowerCase())}" data-city="${attr(l.city.toLowerCase())}" data-types="${attr((l.features || []).map((f) => catByFeature.get(f)?.slug).filter(Boolean).join(' '))}" data-rating="${l.rating || 0}" data-reviews="${l.reviews || 0}">
  <span class="entry-rank" aria-hidden="true">${position}</span>
  <a class="entry-thumb" href="${l.url}" tabindex="-1" aria-hidden="true">${listingImage(l, { size: 'thumb' })}</a>
  <div class="entry-body">
    ${tierLabel}<${headingTag} class="entry-title"><a href="${l.url}">${esc(l.name)}</a></${headingTag}>
    ${badgesHtml(l)}
    <p class="entry-line">${l.rating ? `${stars(l.rating)} <b>${l.rating.toFixed(1)}</b>` : '<span class="missing">No rating yet</span>'}${l.reviews ? ` ${l.reviewsUrl ? `<a href="${attr(l.reviewsUrl)}" target="_blank" rel="nofollow noopener noreferrer">${num(l.reviews)} ${plural(l.reviews, 'review', 'reviews')}</a>` : `${num(l.reviews)} ${plural(l.reviews, 'review', 'reviews')}`}` : ''}${sep}<a href="${cityPath(l.state, l.city)}">${esc(l.city)}</a>, <a href="${statePath(l.state)}">${esc(l.stateCode)}</a><span class="entry-distance" hidden></span></p>
    <p class="entry-line">${address ? addressDirectionsLink(l, address) : '<span class="missing">Street address not listed</span>'}</p>
    ${listingActions(l, 'entry')}
    <p class="entry-line">${[
      tel ? `<a href="${attr(tel)}">${esc(l.phone)}</a>` : (l.phone ? esc(l.phone) : '<span class="missing">Phone not listed</span>'),
      l.website ? `<a href="${attr(l.website)}" target="_blank" rel="nofollow noopener noreferrer">Visit website</a>` : '<span class="missing">Website not listed</span>',
      l.mapsUrl && l.photosCount ? `<a href="${attr(l.mapsUrl)}" target="_blank" rel="nofollow noopener noreferrer">Photos (${num(l.photosCount)})</a>` : '',
    ].filter(Boolean).join(sep)}</p>
    ${socialLinksHtml(l)}
    <p class="entry-hours">${hoursLine(l)}</p>
    ${l.status === 'CLOSED_TEMPORARILY' ? '<p class="status-flag">Temporarily closed on Google</p>' : ''}
    ${pricesLine(l)}
    ${why ? `<p class="entry-why"><b>Why it's #${position}:</b> ${why}</p>` : `${fit ? `<p class="entry-fit">${fit}</p>` : ''}
    <p class="entry-blurb">${blurbFor(l, position, stateName)}</p>`}
    ${detail ? `<div class="entry-detail">${summaryHtml(l, peers)}</div>` : ''}
    ${chipsHtml(l, stateName)}
  </div>
</li>`;
}

/** Compact row: name, place, and rating, with the same filter data attributes. */
function renderCompactEntry(l, position) {
  return `<li class="entry entry-compact" id="${attr(l.anchor)}" data-lat="${l.lat}" data-lng="${l.lng}" data-rank="${position}" data-name="${attr(l.name.toLowerCase())}" data-city="${attr(l.city.toLowerCase())}" data-types="${attr((l.features || []).map((f) => catByFeature.get(f)?.slug).filter(Boolean).join(' '))}" data-rating="${l.rating || 0}" data-reviews="${l.reviews || 0}">
  <span class="entry-rank" aria-hidden="true">${position}</span>
  <div class="entry-body">
    <h3 class="entry-title"><a href="${l.url}">${esc(l.name)}</a></h3>
    ${badgesHtml(l)}
    <p class="entry-line">${l.rating ? `${stars(l.rating)} <b>${l.rating.toFixed(1)}</b>` : '<span class="missing">No rating yet</span>'}${l.reviews ? ` <span class="entry-reviews">${num(l.reviews)} ${plural(l.reviews, 'review', 'reviews')}</span>` : ''} <span aria-hidden="true">&middot;</span> <a href="${cityPath(l.state, l.city)}">${esc(l.city)}</a>, ${esc(l.stateCode)}<span class="entry-distance" hidden></span></p>
    <p class="entry-oneline">${compactLine(l)}</p>
    <p class="entry-hours">${hoursLine(l)}</p>
    ${listingActions(l, 'entry')}
  </div>
</li>`;
}

/** One plain sentence for a compact row, from the listing's own fields. */
function compactLine(l) {
  const noun = venueNoun(l);
  const programs = (l.features || []).filter((f) => !['Indoor rink', 'Outdoor rink', 'Seasonal rink', 'Wheelchair accessible'].includes(f));
  const tags = (l.reviewTags || []).slice(0, 2).map((t) => esc(t.toLowerCase()));
  let line = `${cap(article(noun))} ${noun} in ${esc(l.city)}`;
  if (programs.length) line += ` whose listing mentions ${joinNatural(programs.slice(0, 3).map((f) => esc(f.toLowerCase())))}`;
  line += '.';
  if (tags.length) line += ` Reviewers often mention ${joinNatural(tags)}.`;
  else if (l.reviews && l.reviews < 10) line += ` Only ${num(l.reviews)} Google ${plural(l.reviews, 'review', 'reviews')} so far.`;
  return line;
}

/* ---------------------------------------------------------------- prices */

/* Prices come only from data/prices.json: each entry quotes the rink's own
   page, with the URL and the date it was checked. A rink with no entry shows
   "Check with rink". Nothing is estimated. */
const PRICES = (() => {
  const file = join(ROOT, 'data/prices.json');
  if (!existsSync(file)) return {};
  const all = JSON.parse(readFileSync(file, 'utf8'));
  delete all._readme;
  return all;
})();

function priceFor(l) {
  const p = PRICES[l.placeId] || PRICES[l.id];
  return p && (p.admission || p.rental || p.lessons) && p.sourceUrl && p.checked ? p : null;
}

const prettyDate = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

function pricesLine(l) {
  const p = priceFor(l);
  if (!p) return '';
  const bits = [
    p.admission ? `<b>Admission:</b> ${esc(p.admission)}` : '',
    p.rental ? `<b>Skate rental:</b> ${esc(p.rental)}` : '',
    p.lessons ? `<b>Lessons:</b> ${esc(p.lessons)}` : '',
  ].filter(Boolean);
  return `<p class="entry-prices">${bits.join(' <span aria-hidden="true">&middot;</span> ')} <span class="price-src">(<a href="${attr(p.sourceUrl)}" target="_blank" rel="nofollow noopener noreferrer">rink's site</a>, checked ${prettyDate(p.checked)})</span></p>`;
}

/* -------------------------------------------- state listicle: why, compare */

const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0] || 'th'}`;

/** Indoor / outdoor from the listing's own tags only. */
function settingFromTags(l) {
  const f = l.features || [];
  const indoor = f.includes('Indoor rink');
  const outdoor = f.includes('Outdoor rink') || f.includes('Seasonal rink');
  if (indoor && outdoor) return 'Indoor and outdoor';
  if (indoor) return 'Indoor';
  if (outdoor) return f.includes('Outdoor rink') ? 'Outdoor' : 'Outdoor (seasonal)';
  return null;
}

/**
 * A data-backed reason for each of the top 5 places in a state's ranked list:
 * its rating and review count, where its review count sits in the state, the
 * share of 5-star reviews, and why it sits below the rink above it.
 */
function makeWhyFor(ranked, stateName, limit = 5) {
  const byReviews = [...ranked].filter((l) => l.reviews).sort((a, b) => b.reviews - a.reviews);
  return (l, position) => {
    if (position > limit || !l.rating || !l.reviews) return '';
    const reviewRank = byReviews.indexOf(l) + 1;
    const share = fiveStarShare(l);
    const reviewsS = `${num(l.reviews)} Google ${plural(l.reviews, 'review', 'reviews')}`;
    const volume = reviewRank === 1 ? `, the most reviews of any rink we list in ${esc(stateName)}` : reviewRank <= 5 ? `, the ${ordinal(reviewRank)}-most-reviewed rink in ${esc(stateName)}` : '';
    let s;
    if (position === 1) {
      s = `It has the best review-weighted score in ${esc(stateName)}: ${l.rating.toFixed(1)} stars from ${reviewsS}${volume}.`;
    } else {
      const above = ranked[position - 2];
      let gap;
      if (above.rating > l.rating) gap = `${esc(above.name)} at #${position - 1} is rated higher (${above.rating.toFixed(1)})`;
      else if (above.rating === l.rating) gap = `${esc(above.name)} at #${position - 1} has the same rating from ${above.reviews > l.reviews ? `more reviews (${num(above.reviews)})` : `a similar number of reviews (${num(above.reviews)})`}`;
      else gap = `${esc(above.name)} at #${position - 1} is rated a little lower (${above.rating.toFixed(1)}) but from far more reviews (${num(above.reviews)}), which counts for more`;
      s = `${l.rating.toFixed(1)} stars from ${reviewsS}${volume}. ${gap}.`;
    }
    if (share >= 0.7 && l.reviews >= 20) s += ` ${Math.round(share * 100)}% of its reviews are 5 stars.`;
    const setting = settingFromTags(l);
    const days = openDays(l).length;
    const extra = [setting ? `${setting.toLowerCase().replace(' (seasonal)', ', seasonal')} ice` : null, days === 7 ? 'hours listed all seven days' : null].filter(Boolean);
    if (extra.length) s += ` ${cap(joinNatural(extra))}.`;
    const tags = (l.reviewTags || []).slice(0, 2).map((t) => esc(t.toLowerCase()));
    if (tags.length) s += ` Reviewers bring up ${joinNatural(tags)} most.`;
    else {
      const programs = (l.features || []).filter((f) => ['Hockey', 'Figure skating', 'Skating lessons', 'Skate rentals', 'Birthday parties', 'Curling'].includes(f));
      if (programs.length) s += ` Its listing mentions ${joinNatural(programs.slice(0, 3).map((f) => esc(f.toLowerCase())))}.`;
    }
    return s;
  };
}

function compareTable(top, stateName) {
  if (top.length < 2) return '';
  const rental = (l) => {
    const p = priceFor(l);
    if (p?.rental) return esc(p.rental);
    return (l.features || []).includes('Skate rentals') ? 'Yes (per its listing)' : '<span class="missing">Not listed</span>';
  };
  const admission = (l) => {
    const p = priceFor(l);
    return p?.admission ? esc(p.admission) : '<span class="missing">Check with rink</span>';
  };
  const anyPrice = top.some((l) => priceFor(l));
  const checked = top.map((l) => priceFor(l)?.checked).filter(Boolean).sort().pop();
  return `<section class="compare-block" aria-labelledby="compare-h">
  <h2 id="compare-h">Top ${top.length} ice rinks in ${esc(stateName)} compared</h2>
  <div class="table-scroll"><table class="compare-table">
    <thead><tr><th scope="col">Rink</th><th scope="col">Rating</th><th scope="col">Admission</th><th scope="col">Skate rental</th><th scope="col">Setting</th></tr></thead>
    <tbody>
${top.map((l, i) => `      <tr><th scope="row"><span class="ct-rank">${i + 1}</span> <a href="#${attr(l.anchor)}">${esc(l.name)}</a><span class="ct-city">${esc(l.city)}</span></th><td>${l.rating ? `<b>${l.rating.toFixed(1)}</b> <span class="ct-sub">${num(l.reviews || 0)} reviews</span>` : '<span class="missing">No rating</span>'}</td><td>${admission(l)}</td><td>${rental(l)}</td><td>${settingFromTags(l) || '<span class="missing">Not listed</span>'}</td></tr>`).join('\n')}
    </tbody>
  </table></div>
  <p class="data-note">Ratings from Google as of ${DATA_DATE_LABEL}.${anyPrice ? ` Prices quote each rink's own website, checked ${prettyDate(checked)}.` : ''} "Check with rink" means we could not find a published price. Setting comes from the rink's Google listing tags.</p>
</section>`;
}

/** Why a listing sits outside the ranked list, or null if it belongs in it. */
function inactiveReason(l) {
  if (l.status === 'CLOSED_TEMPORARILY' && !noteFor(l)?.suppressClosedNotice) return 'Marked temporarily closed on Google';
  const days = l.hours ? DAYS.filter((d) => l.hours[d]) : [];
  if (days.length === 7 && days.every((d) => isClosed(l.hours[d]))) return 'Google lists it closed every day';
  return null;
}

function inactiveSection(items, stateName) {
  if (!items.length) return '';
  return `<section class="hub-block" aria-labelledby="closed-rinks">
  <h2 id="closed-rinks">Closed or between seasons</h2>
  <p>These ${items.length} ${plural(items.length, 'rink was', 'rinks were')} closed on Google when we last pulled listing data (${DATA_DATE_LABEL}), so ${plural(items.length, 'it is', 'they are')} left out of the ranking. Seasonal and outdoor rinks often reopen in winter, so call before you go.</p>
  <ul class="closed-list">
${items.map((l) => `    <li><a href="${l.url}">${esc(l.name)}</a> <span>${esc(l.city)}${l.rating ? ` &middot; ${l.rating.toFixed(1)} from ${num(l.reviews || 0)} reviews` : ''} &middot; ${esc(inactiveReason(l))}</span></li>`).join('\n')}
  </ul>
</section>`;
}

const BADGE_RULE_LINES = [
  ['badge-verified', 'Verified', 'The rink\'s owner or manager verified the listing with us. It is a paid option and does not change where a rink ranks.'],
  ['badge-open', 'Open now', 'The rink\'s Google hours, read in its own time zone, say it is open at this moment. It is checked in your browser and only shown when every day\'s hours are readable.'],
  ['badge-favorite', BADGE_RULES.favorite.label, `Among the most-reviewed rinks in the state (top ${Math.round(BADGE_RULES.favorite.share * 100)}%, at most ${BADGE_RULES.favorite.maxPerState}), rated ${BADGE_RULES.favorite.minRating}+ from ${BADGE_RULES.favorite.minReviews}+ Google reviews.`],
  ['badge-liked', BADGE_RULES.liked.label, `At least ${Math.round(BADGE_RULES.liked.minFiveStarShare * 100)}% of its Google reviews are 5 stars, from ${BADGE_RULES.liked.minReviews}+ reviews.`],
  ['badge-kids', BADGE_RULES.kids.label, `Its Google listing shows a kids or family signal (good for kids, kids' birthday parties, family friendly) and it is rated ${BADGE_RULES.kids.minRating}+ from ${BADGE_RULES.kids.minReviews}+ reviews.`],
  ['badge-beginners', BADGE_RULES.beginners.label, `Its listing shows skating lessons, skate rentals or a learn-to-skate signal and it is rated ${BADGE_RULES.beginners.minRating}+ from ${BADGE_RULES.beginners.minReviews}+ reviews.`],
];

function rankingMethodHtml(stateName) {
  return `<section class="hub-block rank-method" id="how-we-rank" aria-labelledby="how-we-rank-h">
  <h2 id="how-we-rank-h">How we rank ${esc(stateName)} ice rinks</h2>
  <p>Each rink's Google rating is blended with the average rating of every rink we list nationwide (${MEAN_RATING.toFixed(2)}), counted as if the rink had ${PRIOR_REVIEWS} extra average reviews. A 5.0 from 7 reviews lands near the average, while a 4.5 from 1,400 reviews stays close to 4.5, so the order rewards ratings that many people agree on. Ties go to the rink with more reviews. Rinks closed on Google are listed separately, and no rink pays for its place.</p>
  <h3>What the badges mean</h3>
  <ul class="badge-rules">
${BADGE_RULE_LINES.map(([cls, label, rule]) => `    <li><span class="rink-badge ${cls}">${esc(label)}</span> ${esc(rule)}</li>`).join('\n')}
  </ul>
</section>`;
}

/** Ranked list with in-list horizontal ads after the 5th and 10th entries
 *  (at most 2 in the list, and never after the last entry).
 *  Long lists keep full cards (and images) for the top slice only. The rest
 *  are compact links so a state page does not ship hundreds of images. */
function entryList(items, opts) {
  const richLimit = opts.richLimit ?? (items.length > 30 ? RICH_ENTRY_LIMIT : items.length);
  const parts = [];
  items.forEach((l, i) => {
    parts.push(i < richLimit ? renderEntry(l, i + 1, opts) : renderCompactEntry(l, i + 1));
    const n = i + 1;
    if (n < items.length && (n === 5 || n === 10)) {
      const ad = renderAdSlot('s350', 'in-list');
      if (ad) parts.push(`<li class="entry-ad">${ad}</li>`);
    }
  });
  const note = items.length > richLimit
    ? `<p class="data-note">The first ${richLimit} rinks have full cards. The other ${items.length - richLimit} show a shorter summary with hours so this page stays fast. Every rink has its own page.</p>`
    : '';
  const list = `<ol class="entries" data-sortable>\n${parts.join('\n')}\n</ol>`;
  if (opts.listNoteAfter) return `${list}${note}`;
  if (opts.omitListNote) return list;
  return `${note}${list}`;
}

function renderCard(l, { miles = null, badge = '' } = {}) {
  return `<article class="card rink-card${badge ? ' is-partner' : ''}">
  <a class="card-media" href="${l.url}" tabindex="-1" aria-hidden="true">${listingImage(l, { size: 'card' })}</a>
  ${badge ? `<span class="card-badge">${esc(badge)}</span>` : ''}
  <div class="card-body">
    <h3><a href="${l.url}">${esc(l.name)}</a></h3>
    <p class="card-place">${esc(l.city)}, ${esc(l.stateCode)}${miles != null ? ` <span class="card-miles">${miles < 1 ? 'under 1' : Math.round(miles)} mi away</span>` : ''}</p>
    <p class="card-rating">${l.rating ? `${stars(l.rating)} ${l.rating.toFixed(1)}${l.reviews ? ` <span>(${num(l.reviews)})</span>` : ''}` : '<span class="missing">No rating yet</span>'}</p>
    ${badgesHtml(l)}
    ${listingActions(l, 'card')}
  </div>
</article>`;
}

/* --- featured rinks: a block on every page ---------------------------------
   Partners from data/featured.json come first (in the page's state when the
   page has one). The rest of the four slots are filled from the
   highest-ranked rinks, in the page's state or nationwide, rotated by page
   path so different pages feature different rinks. */
const FEATURED_COUNT = 4;
const partnerIds = new Set(
  (featuredConfig.rinks || [])
    .filter((r) => r && r.id && (!r.until || r.until >= BUILD_DATE))
    .map((r) => String(r.id))
);
const partners = rank(listings.filter((l) => partnerIds.has(l.id) || partnerIds.has(l.placeId) || partnerIds.has(l.slug)));
const isPartner = (l) => partners.includes(l);
const nationalPool = rank(listings.filter((l) => (l.reviews || 0) >= 100 && l.status !== 'CLOSED_TEMPORARILY')).slice(0, 60);

function featuredFor({ state = null, exclude = null, seed = '' } = {}) {
  const ok = (l) => l.slug !== exclude;
  const picked = partners.filter((l) => ok(l) && (!state || l.state === state)).slice(0, FEATURED_COUNT);
  const pool = (state
    ? rank((byState.get(state) || []).filter((l) => l.status !== 'CLOSED_TEMPORARILY')).slice(0, 12)
    : nationalPool
  ).filter((l) => ok(l) && !picked.includes(l));
  if (pool.length) {
    const start = seededHash(seed) % pool.length;
    for (let i = 0; picked.length < FEATURED_COUNT && i < pool.length; i++) picked.push(pool[(start + i) % pool.length]);
  }
  // States with only a rink or two top up from the national picks.
  if (picked.length < FEATURED_COUNT) {
    const extra = nationalPool.filter((l) => ok(l) && !picked.includes(l));
    const start = seededHash(`${seed}|n`) % Math.max(1, extra.length);
    for (let i = 0; picked.length < FEATURED_COUNT && i < extra.length; i++) picked.push(extra[(start + i) % extra.length]);
  }
  return picked;
}

function featuredBlock(opts = {}) {
  if (!hasData) return '';
  const items = featuredFor(opts);
  if (!items.length) return '';
  const anyPartner = items.some(isPartner);
  const inState = opts.state && items.every((l) => l.state === opts.state) ? opts.state : null;
  return `<section class="featured-block" aria-labelledby="featured-h">
  <div class="wrap">
    <p class="eyebrow">Featured</p>
    <h2 id="featured-h">Featured ice rinks${inState ? ` in ${esc(inState)}` : ''}</h2>
    <p class="section-sub">${anyPartner ? 'Featured partners are marked. Other picks are' : 'Picked from'} the highest-rated rinks we list${inState ? ` in ${esc(inState)}` : opts.state ? ` in ${esc(opts.state)} and nationwide` : ' nationwide'}.</p>
    <div class="card-grid featured-grid">
${items.map((l) => renderCard(l, { badge: isPartner(l) ? 'Featured partner' : '' })).join('\n')}
    </div>
  </div>
</section>`;
}

function stateFilterChips(items, stateName, current = null) {
  const present = categories.map((c) => ({ c, n: featureCount(items, c) })).filter((x) => x.n);
  if (!present.length) return '';
  return `<nav class="filter-chips" aria-label="Filter by type">
  <span class="filter-label">Filter:</span>
  <a class="chip${current ? '' : ' is-active'}" href="${statePath(stateName)}"${current ? '' : ' aria-current="page"'}>All rinks <span>${items.length}</span></a>
${present.map(({ c, n }) => `  <a class="chip${current === c.slug ? ' is-active' : ''}" href="${findStatePath(c, stateName)}"${current === c.slug ? ' aria-current="page"' : ''}>${esc(c.chip)} <span>${n}</span></a>`).join('\n')}
</nav>`;
}

function cityLinkGrid(stateName) {
  return `<ul class="link-grid">
${citiesInState(stateName).map(({ city, items }) => `  <li><a href="${cityPath(stateName, city)}">${esc(city)}</a> <span>${items.length}</span></li>`).join('\n')}
</ul>`;
}

function faqBlock(items, heading = 'Frequently asked questions') {
  if (!items.length) return '';
  return `<section class="faq" id="faq-h"${heading ? '' : ' aria-label="Frequently asked questions"'}>
  ${heading ? `<h2>${esc(heading)}</h2>` : ''}
${items.map((f) => `  <details class="faq-item"><summary>${esc(f.q)}</summary><div><p>${esc(f.a)}</p></div></details>`).join('\n')}
</section>`;
}

const faqJsonLd = (items) =>
  items.length
    ? {
        '@type': 'FAQPage',
        mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      }
    : null;

function itemListJsonLd(items, limit = 50) {
  return {
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    itemListElement: items.slice(0, limit).map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE_URL + l.url, name: l.name })),
  };
}

/** A scoped Leaflet map; data is inlined so the map needs no fetch. */
function mapEmbed(items, { height = 'tall', lazy = false } = {}) {
  const pts = items.map((l) => ({ n: l.name, u: l.url, c: `${l.city}, ${l.stateCode}`, a: l.lat, o: l.lng, r: l.rating, k: l.slug }));
  return `<div class="map-shell map-${height}"><div id="rink-map" class="rink-map"${lazy ? ' data-lazy' : ''} role="region" aria-label="Map of ice rinks"></div></div>
<script type="application/json" id="map-data">${JSON.stringify(pts).replace(/</g, '\\u003c')}</script>`;
}
/** Search, city/type filters, sort (including distance) and the List/Map
 *  toggle that sit above every ranked list. All client-side over the
 *  server-rendered entries, so the full list is always in the HTML. */
function listTools(items, stateName, { showCity = true, viewToggle = true } = {}) {
  const cities = [...new Set(items.map((l) => l.city))].sort();
  const cats = categories.map((c) => ({ c, n: featureCount(items, c) })).filter((x) => x.n);
  const label = `${items.length} ${plural(items.length, 'rink', 'rinks')}`;
  return `<div class="lt-top">
  <p class="lt-page-count">${label} on this page</p>
  ${viewToggle ? `<div class="view-toggle" role="group" aria-label="View">
    <button type="button" class="is-active" data-view-btn="list" aria-pressed="true">List</button>
    <button type="button" data-view-btn="map" aria-pressed="false">Map</button>
  </div>` : '<a class="lt-map-link" href="#state-map">See the map</a>'}
</div>
<form class="list-tools" data-list-tools role="search" onsubmit="return false">
  <label class="visually-hidden" for="lt-q">Search by rink name or city</label>
  <input class="lt-q" id="lt-q" type="search" placeholder="Search by name or city..." autocomplete="off" data-q>
  <div class="lt-controls">
    ${showCity && cities.length > 1 ? `<label class="lt-control"><span>City</span><select data-city-filter><option value="">All cities</option>${cities.map((c) => `<option value="${attr(c.toLowerCase())}">${esc(c)}</option>`).join('')}</select></label>` : ''}
    ${cats.length ? `<label class="lt-control"><span>Type</span><select data-type-filter><option value="">All</option>${cats.map(({ c, n }) => `<option value="${c.slug}">${esc(c.name)} (${n})</option>`).join('')}</select></label>` : ''}
    <label class="lt-control"><span>Sort</span><select data-sort><option value="rank">Top rated</option><option value="reviews">Most reviewed</option><option value="name">Name A-Z</option><option value="distance">Nearest to me</option></select></label>
    <button class="lt-btn" type="button" data-reset>Reset</button>
    <button class="lt-btn" type="button" data-show-distance>Show distance from me</button>
  </div>
  <p class="lt-count" data-count role="status">${label}</p>
</form>`;
}

/** Tools + ranked list + lazy map, for city and type pages. */
function listSection(items, opts) {
  return `${listTools(items, opts.stateName, opts)}
<div class="list-view" data-view="list">
  ${entryList(items, opts)}
  <p class="empty-state" data-empty hidden><strong>No rinks match.</strong> Try a different search or <button type="button" class="btn-link" data-reset>reset the filters</button>.</p>
</div>
<div class="map-view" data-view="map" hidden>${mapEmbed(items, { lazy: true })}</div>`;
}

const listToolScripts = () => `<script src="/assets/js/list-tools.js?v=${ASSET_VERSION}" defer></script>`;

const mapScripts = () =>
  `<link rel="stylesheet" href="/assets/vendor/leaflet/leaflet.css?v=${ASSET_VERSION}">\n<script src="/assets/vendor/leaflet/leaflet.js?v=${ASSET_VERSION}" defer></script>\n<script src="/assets/js/map.js?v=${ASSET_VERSION}" defer></script>`;

/* ------------------------------------------------------------ page shell */

function breadcrumbs(trail) {
  if (!trail || !trail.length) return '';
  const items = [{ label: 'Home', href: '/' }, ...trail];
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items
    .map((i, idx) => (idx === items.length - 1 || !i.href ? `<li aria-current="page">${esc(i.label)}</li>` : `<li><a href="${i.href}">${esc(i.label)}</a></li>`))
    .join('')}</ol></nav>`;
}

function breadcrumbJsonLd(trail, currentPath) {
  const items = [{ label: 'Home', href: '/' }, ...(trail || [])];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((i, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: i.label,
      item: SITE_URL + (idx === items.length - 1 ? currentPath : i.href),
    })),
  };
}

/* Paragraphs are capped at roughly 3-4 rendered lines (about 300 characters
   at 18px in the reading column) by splitting long ones at sentence
   boundaries. Only bare <p> is touched, never mid-sentence and never inside
   an open inline tag. Ported from the reference site's generator. */
const PARA_TARGET_CHARS = 300;
const PARA_MIN_TAIL_CHARS = 90;
const PARA_ABBREVIATIONS = new Set(['etc', 'vs', 'al', 'approx', 'est', 'no', 'ft', 'mi', 'lb', 'oz', 'min', 'max', 'inc', 'ltd', 'co', 'jr', 'sr', 'mr', 'mrs', 'ms', 'dr', 'st', 'mt', 'ave', 'rd', 'blvd']);

function sentenceBreaks(inner) {
  const breaks = [];
  let depth = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === '<') {
      const close = inner.indexOf('>', i);
      if (close === -1) break;
      const tag = inner.slice(i, close + 1);
      if (!/^<[^>]*\/>$/.test(tag) && !/^<(br|img|hr|wbr)\b/i.test(tag)) depth += tag[1] === '/' ? -1 : 1;
      i = close;
      continue;
    }
    if (depth !== 0 || (ch !== '.' && ch !== '!' && ch !== '?')) continue;
    if (!/^[.!?]["'\u201d\u2019)]?\s+[A-Z\u201c"'(]/.test(inner.slice(i))) continue;
    if (ch === '.') {
      const before = inner.slice(0, i);
      if (!/[a-z0-9)\]"'\u201d\u2019]$/.test(before)) continue;
      const word = (before.match(/([A-Za-z]+)$/) || [])[1];
      if (word && PARA_ABBREVIATIONS.has(word.toLowerCase())) continue;
    }
    const after = inner.slice(i + 1).match(/^["'\u201d\u2019)]?\s+/);
    breaks.push(i + 1 + (after ? after[0].length : 0));
  }
  return breaks;
}

function splitLongParagraphs(html) {
  return html.replace(/<p>([\s\S]*?)<\/p>/g, (whole, inner) => {
    if (stripTags(inner).trim().length <= PARA_TARGET_CHARS) return whole;
    const breaks = sentenceBreaks(inner);
    if (!breaks.length) return whole;
    const sentences = [];
    let prev = 0;
    for (const at of breaks) { sentences.push(inner.slice(prev, at)); prev = at; }
    sentences.push(inner.slice(prev));
    const chunks = [];
    let current = '';
    for (const s of sentences) {
      if (current && stripTags(current + s).trim().length > PARA_TARGET_CHARS) { chunks.push(current); current = s; } else current += s;
    }
    if (current) chunks.push(current);
    if (chunks.length < 2) return whole;
    if (stripTags(chunks[chunks.length - 1]).trim().length < PARA_MIN_TAIL_CHARS) chunks[chunks.length - 2] += chunks.pop();
    return chunks.map((c) => `<p>${c.trim()}</p>`).join('\n');
  });
}

function featuredFigure(image, extraClass = '') {
  if (!image) return '';
  const credit = image.author
    ? `Photo by <a href="${attr(image.sourceUrl)}" rel="noopener noreferrer">${esc(image.author)}</a>`
    : 'Photo';
  const note = image.note || 'A stock photo of outdoor ice skating, not a photograph of a specific rink.';
  return `<figure class="hub-hero-img${extraClass ? ` ${extraClass}` : ''}">
      <img src="${attr(image.hero)}" alt="${attr(image.alt)}" width="${image.width}" height="${image.height}" fetchpriority="high" decoding="async">
      <figcaption>${credit} on <a href="https://www.pexels.com/" rel="noopener noreferrer">Pexels</a>. ${esc(note)}</figcaption>
    </figure>`;
}

function layoutContent(meta, body) {
  const layout = meta.layout || 'prose';
  body = splitLongParagraphs(body);
  if (layout === 'raw') return body;
  if (meta.hero) {
    // Search-first pages (state pages): breadcrumbs, then the search hero in place of the H1 block.
    return `<div class="page-head page-head-search">
  <div class="wrap">
    ${breadcrumbs(meta.trail)}
  </div>
  ${meta.hero}
</div>
<div class="ad-band"><div class="wrap">
${renderAdSlot('s350', 'top')}
</div></div>
<div class="section">
  <div class="wrap">
${body}
  </div>
</div>`;
  }
  const figure = featuredFigure(meta.featuredImage, meta.statePage ? 'state-featured' : '');
  const heading = meta.statePage
    ? `${figure}
    <h1>${esc(meta.h1 || meta.title)}</h1>
    ${meta.lede ? `<p class="lede">${meta.lede}</p>` : ''}`
    : figure
    ? `<div class="hub-hero-inner">
      <div>
        <h1>${esc(meta.h1 || meta.title)}</h1>
        ${meta.lede ? `<p class="lede">${meta.lede}</p>` : ''}
      </div>
      ${figure}
    </div>`
    : `<h1>${esc(meta.h1 || meta.title)}</h1>
    ${meta.lede ? `<p class="lede">${meta.lede}</p>` : ''}`;
  const headWrap = layout === 'wide' || figure ? 'wrap' : 'wrap-narrow';
  const head = `<div class="page-head${meta.statePage ? ' page-head-state' : ''}">
  <div class="${headWrap}">
    ${breadcrumbs(meta.trail)}
    ${heading}
  </div>
</div>`;
  // Listing pages: a square directly under the page intro (H1 + lede), above
  // the filter chips, list tools and first listings.
  // Header unit right under the page intro on every page that carries ads
  // (listing pages, rink pages, guides, blog posts): 728x250 on desktop and
  // tablet, 350x350 on phones.
  const wantsHeaderAd = meta.adAfterIntro || meta.headerAd || body.includes('class="ad-slot');
  const introAd = wantsHeaderAd && !meta.noHeaderAd
    ? `<div class="ad-band ad-band-header"><div class="${headWrap}">
${renderAdSlot('header', 'header')}
</div></div>
`
    : '';
  return `${head}
${introAd}<div class="section">
  <div class="${layout === 'wide' ? 'wrap' : 'wrap-narrow prose'}">
${body}
  </div>
</div>`;
}

const NAV_KEYS = ['home', 'blog', 'states', 'find', 'about', 'search'];

function render(meta, body, opts = {}) {
  const graph = [
    ...(opts.jsonld || [{ '@type': 'WebPage', name: meta.title, description: meta.description, url: SITE_URL + meta.path }]),
    ...(meta.trail && meta.trail.length ? [breadcrumbJsonLd(meta.trail, meta.path)] : []),
  ].filter(Boolean);
  const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');

  const replacements = {
    '{{TITLE}}': esc(meta.title),
    '{{DESCRIPTION}}': attr(meta.description),
    '{{OG_TITLE}}': esc(meta.ogTitle || meta.title),
    '{{OG_DESCRIPTION}}': attr(meta.ogDescription || meta.description),
    '{{OG_IMAGE}}': meta.ogImage || `${SITE_URL}/assets/img/og-image.jpg`,
    '{{OG_IMAGE_ALT}}': attr(meta.ogImageAlt || meta.ogTitle || meta.title),
    '{{OG_IMAGE_WIDTH}}': String(meta.ogImageWidth || 1200),
    '{{OG_IMAGE_HEIGHT}}': String(meta.ogImageHeight || 630),
    '{{CANONICAL}}': SITE_URL + meta.path,
    '{{ROBOTS}}': meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1',
    '{{SITE_URL}}': SITE_URL,
    '{{OG_TYPE}}': meta.ogType || 'website',
    '{{BODY_CLASS}}': meta.bodyClass || 'page',
    '{{AD_CLIENT}}': AD_CLIENT,
    '{{AD_PICKER}}': AD_PICKER_SCRIPT,
    '{{HEAD_EXTRA}}': opts.headExtra || '',
    '{{SCRIPTS}}': opts.scripts || '',
    '{{JSONLD}}': jsonld,
    '{{YEAR}}': String(YEAR),
    '{{ASSET_VERSION}}': ASSET_VERSION,
    '{{SOCIAL_INSTAGRAM}}': SOCIAL.instagram,
    '{{SOCIAL_TWITTER}}': SOCIAL.twitter,
    '{{SOCIAL_FACEBOOK}}': SOCIAL.facebook,
  };
  for (const key of NAV_KEYS) replacements[`{{NAV_${key.toUpperCase()}}}`] = meta.nav === key ? ' aria-current="page"' : '';

  let html = template;
  for (const [token, value] of Object.entries(replacements)) html = html.split(token).join(value);
  const featured = meta.noFeatured ? '' : featuredBlock({ state: meta.featuredState || null, exclude: meta.featuredExclude || null, seed: meta.path });
  html = html.replace('{{FEATURED}}', () => featured);
  // Content goes in last so a token-like string inside page text is never expanded.
  return html.replace('{{CONTENT}}', () => layoutContent(meta, body));
}

/* ------------------------------------------------------------- page files */

function readPageFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.html'))
    .map((e) => {
      const raw = readFileSync(join(dir, e.name), 'utf8');
      const match = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
      if (!match) throw new Error(`Missing <!--meta --> block in ${join(dir, e.name)}`);
      return { file: basename(e.name, '.html'), meta: JSON.parse(match[1]), body: raw.slice(match[0].length) };
    });
}

/* =================================================================== BUILD */

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

const sitemap = [];
const addToSitemap = (path, priority, lastmod = BUILD_DATE) => sitemap.push({ path, priority, lastmod });
const pageIndex = []; // { path, title, group } for the HTML sitemap


/* Viator "Book a visit" CTA. Keep this block separate from other CTAs
   (ebook, featured rinks, ads) so concurrent edits can merge cleanly. */
function bookVisitSection({ city = '', state = '', text = '' } = {}) {
  let placeLabel = '';
  let searchText = 'ice skating';
  if (city && state) {
    placeLabel = `${city}, ${state}`;
    searchText = `ice skating ${city} ${state}`;
  } else if (state) {
    placeLabel = state;
    searchText = `ice skating ${state}`;
  } else if (text) {
    const found = viatorPlaceFromText(text, stateNames);
    placeLabel = found.placeLabel;
    searchText = found.searchText;
  }
  return viatorBookSection({ placeLabel, searchText, esc });
}

/* --- blog ---------------------------------------------------------------- */

const posts = readPageFiles(join(SRC, 'pages/blog'))
  .map((p) => ({ ...p, path: postPath(p.meta.slug) }))
  .sort((a, b) => (b.meta.date || '').localeCompare(a.meta.date || '') || a.meta.title.localeCompare(b.meta.title));
const postBySlug = new Map(posts.map((p) => [p.meta.slug, p]));
// Hand-written informational guides. Generated list posts are added to
// `posts` further down; places that should only show guides use this.
const guidePosts = posts.slice();

/* Guides surfaced on hub pages. Informational only, so they support the
   hubs without competing with them for "ice skating near me". */
const HUB_GUIDES = ['how-to-ice-skate-for-beginners', 'what-to-wear-ice-skating', 'public-skating-sessions-explained', 'ice-skating-with-kids']
  .map((s) => postBySlug.get(s))
  .filter(Boolean);

function guideLinks(list = HUB_GUIDES) {
  if (!list.length) return '';
  return `<ul class="guide-list">
${list.map((p) => `  <li><a href="${p.path}">${esc(p.meta.h1 || p.meta.title)}</a><span>${esc(p.meta.excerpt || '')}</span></li>`).join('\n')}
</ul>`;
}

const dateLabelFor = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/* A post can set "image" to a lifestyle catalog id. Otherwise it gets a
   stable public-skate photo from that catalog, hosted on this site. */
const blogPhoto = (p) => featuredImageForBlogPost({ slug: p.meta.slug, image: p.meta.image });

function autoToc(bodyHtml) {
  const heads = [];
  const withIds = bodyHtml.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, inner) => {
    const id = slugify(stripTags(inner));
    heads.push({ id, text: stripTags(inner) });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  const toc = heads.length >= 3
    ? `<nav class="toc" aria-label="On this page"><p class="toc-title">On this page</p><ol>${heads.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ol></nav>`
    : '';
  return { toc, html: withIds };
}

for (const post of guidePosts) {
  const { meta } = post;
  const path = post.path;
  const faqItems = meta.faq || [];
  const { toc, html } = autoToc(post.body);
  const related = guidePosts.filter((p) => p !== post).sort((a, b) => seededHash(meta.slug + a.meta.slug) - seededHash(meta.slug + b.meta.slug)).slice(0, 3);
  const photo = blogPhoto(post);
  const pageMeta = {
    ...meta,
    path,
    layout: 'prose',
    nav: 'blog',
    ogType: 'article',
    lede: meta.excerpt ? esc(meta.excerpt) : '',
    ogImage: `${SITE_URL}${photo.hero}`,
    ogImageAlt: photo.alt,
    ogImageWidth: photo.width,
    ogImageHeight: photo.height,
    featuredImage: photo,
    trail: [{ label: 'Blog', href: '/blog/' }, { label: meta.h1 || meta.title }],
  };
  const dateLabel = new Date(`${meta.date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const body = `<p class="byline">By the <a href="/about/">${SITE_NAME} Editorial Team</a> <span aria-hidden="true">&middot;</span> <time datetime="${meta.date}">${dateLabel}</time> <span aria-hidden="true">&middot;</span> ${esc(meta.readingTime || '')}</p>
${toc}
${injectArticleAds(html)}
${faqBlock(faqItems)}
${bookVisitSection({ text: `${meta.title} ${meta.h1 || ''} ${meta.excerpt || ''} ${stripTags(post.body)}` })}
${ebookBuySection({ esc })}
${related.length ? `<aside class="related"><h2>Keep reading</h2>${guideLinks(related)}</aside>` : ''}`;
  const jsonld = [
    {
      '@type': 'BlogPosting',
      headline: meta.h1 || meta.title,
      description: meta.description,
      datePublished: meta.date,
      dateModified: meta.updated || meta.date,
      mainEntityOfPage: SITE_URL + path,
      image: `${SITE_URL}${photo.hero}`,
      author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
      publisher: { '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: `${SITE_URL}/assets/img/icon-512.png` } },
    },
    faqJsonLd(faqItems),
  ];
  writePage(path, render(pageMeta, body, { jsonld }));
  addToSitemap(path, '0.6', meta.updated || meta.date);
  pageIndex.push({ path, title: meta.h1 || meta.title, group: 'Guides' });
}

/* Generated "best rinks in [state]" posts used to be built here. They
   targeted the same queries as the state pages and /find/ pages, so they
   are no longer published. vercel.json 301s each old URL to its state page. */

posts.sort((a, b) => (b.meta.date || '').localeCompare(a.meta.date || '') || a.meta.title.localeCompare(b.meta.title));


function blogCards(list) {
  if (!list.length) return '<p>Guides are on the way.</p>';
  return `<div class="post-grid">
${list.map((p) => {
    const photo = blogPhoto(p);
    return `  <article class="card post-card">
    <a class="card-media" href="${p.path}" tabindex="-1" aria-hidden="true"><img src="${attr(photo.card)}" alt="${attr(photo.alt)}" width="640" height="400" loading="lazy" decoding="async"></a>
    <div class="card-body">
      <p class="eyebrow">Guide <span aria-hidden="true">&middot;</span> ${esc(p.meta.readingTime || '')}</p>
      <h3><a href="${p.path}">${esc(p.meta.h1 || p.meta.title)}</a></h3>
      <p>${esc(p.meta.excerpt || '')}</p>
    </div>
  </article>`;
  }).join('\n')}
</div>`;
}

/* Blog hub: one row per guide, newest first, paginated. */
const BLOG_PAGE_SIZE = 24;
const blogPagePath = (n) => (n === 1 ? '/blog/' : `/blog/page/${n}/`);

function blogRows(list) {
  if (!list.length) return '<p>Guides are on the way.</p>';
  return `<ol class="post-rows">
${list.map((p) => `  <li class="post-row">
    <h2><a href="${p.path}">${esc(p.meta.h1 || p.meta.title)}</a></h2>
    <p class="post-row-meta">By the <a href="/about/">${SITE_NAME} Editorial Team</a> <span aria-hidden="true">&middot;</span> <time datetime="${p.meta.date}">${dateLabelFor(p.meta.date)}</time> <span aria-hidden="true">&middot;</span> ${esc(p.meta.readingTime || '')}</p>
    <p class="post-row-excerpt">${esc(p.meta.excerpt || '')}</p>
    <a class="pill-link" href="${p.path}" aria-label="Read the guide: ${attr(p.meta.h1 || p.meta.title)}">Read the guide</a>
  </li>`).join('\n')}
</ol>`;
}

function blogPager(n, pages) {
  if (pages < 2) return '';
  return `<nav class="pager" aria-label="Blog pages">
  ${n > 1 ? `<a class="btn btn-outline btn-sm" href="${blogPagePath(n - 1)}" rel="prev">Newer</a>` : '<span></span>'}
  <span class="pager-label">Page ${n} of ${pages}</span>
  ${n < pages ? `<a class="btn btn-outline btn-sm" href="${blogPagePath(n + 1)}" rel="next">Older</a>` : '<span></span>'}
</nav>`;
}

/** Outline tiles for all 50 states and DC; states without listings yet are
 *  shown but not linked. */
function stateTiles() {
  return `<ul class="state-tiles">
${Object.values(STATES).sort().map((s) => {
    const n = byState.has(s) ? byState.get(s).length : 0;
    const inner = `<img src="/assets/img/states/${stateSlug(s)}.svg" alt="Outline map of ${esc(s)}" width="64" height="64" loading="lazy"><b>${esc(s)}</b><span>${n ? `${n} ${plural(n, 'rink', 'rinks')}` : 'Coming soon'}</span>`;
    return `  <li>${n ? `<a class="state-tile" href="${statePath(s)}">${inner}</a>` : `<div class="state-tile is-empty">${inner}</div>`}</li>`;
  }).join('\n')}
</ul>`;
}

/* --- state hubs: the money pages ---------------------------------------- */

function stateFaq(stateName, items) {
  const out = [];
  const cities = citiesInState(stateName);
  out.push({
    q: `How many ice rinks are in ${stateName}?`,
    a: `We list ${items.length} ice ${plural(items.length, 'rink', 'rinks')} in ${stateName} across ${cities.length} ${plural(cities.length, 'city', 'cities')}.${cities.length > 1 ? ` ${cities[0].city} has the most, with ${cities[0].items.length}.` : ''} Rinks that have closed permanently are left out.`,
  });
  const top = items[0];
  if (top && top.rating) {
    out.push({
      q: `What is the best ice skating rink in ${stateName}?`,
      a: `${top.name} in ${top.city} ranks first on our list, with a ${top.rating.toFixed(1)} Google rating from ${num(top.reviews || 0)} ${plural(top.reviews || 0, 'review', 'reviews')}. Rankings weigh rating by review volume, so the order reflects how consistently a rink is rated, not one perfect score.`,
    });
  }
  const withHours = items.filter((l) => l.hours);
  if (withHours.length) {
    const sunday = withHours.filter((l) => l.hours.sunday && !isClosed(l.hours.sunday));
    out.push({
      q: `Which ${stateName} ice rinks are open on Sundays?`,
      a: sunday.length
        ? items.length === 1
          ? `${sunday[0].name} lists Sunday hours. Public skate sessions inside those hours vary, so check the rink's session schedule.`
          : `${sunday.length} of the ${items.length} rinks list Sunday hours, including ${joinNatural(sunday.slice(0, 3).map((l) => l.name))}. Public skate sessions inside those hours vary, so check each rink's session schedule.`
        : `None of the rinks we list in ${stateName} show Sunday hours on their Google listing right now. Hours change with the season, so check with the rink directly.`,
    });
  }
  for (const [slug, q] of [['outdoor-ice-rinks', `Are there outdoor ice rinks in ${stateName}?`], ['ice-skating-lessons', `Where can I take ice skating lessons in ${stateName}?`]]) {
    const cat = categories.find((c) => c.slug === slug);
    const matches = items.filter((l) => hasFeature(l, cat));
    out.push({
      q,
      a: matches.length
        ? `${matches.length} ${plural(matches.length, cat.singular, cat.plural)} in ${stateName} ${plural(matches.length, 'says', 'say')} so in ${plural(matches.length, 'its', 'their')} own listing, including ${joinNatural(matches.slice(0, 3).map((l) => `${l.name} in ${l.city}`))}.`
        : `None of the ${items.length} rinks we list in ${stateName} mention this in their own listing text. That does not rule it out, so ask the rinks nearest you directly.`,
    });
  }
  out.push({
    q: 'Are the hours on this page up to date?',
    a: `They come from each rink's public Google listing as of ${DATA_DATE_LABEL}. Rinks share ice between public skating, hockey, lessons and events, so session times change week to week. Confirm with the rink before you go.`,
  });
  return out;
}

const STATE_FILLERS = [`Updated ${YEAR}.`, 'Free to use.', 'Check hours before you go.', 'Plan your next skate.', 'Find public skate times.', 'Indoor and outdoor rinks.', 'Updated for the season.'];

const topics = buildTopicPages({
  listings, byState, byCity, stateNames, rank, distanceMiles,
  statePath, cityPath, stateSlug,
  findStateHref: (slug, stateName) => {
    const cat = categories.find((c) => c.slug === slug);
    return cat ? findPageFor(cat, stateName) : null;
  },
  codeOf, esc, num, plural, joinNatural, fitTitle, fitDescription,
  listSection, faqBlock, faqJsonLd, itemListJsonLd, writePage, render,
  addToSitemap, pageIndex,
  closesLate, openOnWeekend, isClosed, priceFor, collectPlaceFacts, placeSummaryHtml, placeFaqItems,
  DATA_DATE, DATA_DATE_LABEL, YEAR, SITE_URL,
  listToolScripts,
  withBottomAd,
});

/* Internal linking hubs. Each block stays short so a page does not turn
   into a sitemap. Every href is a page this build writes. */
const HUB_LINK_CAP = 12;

function uniqueLinks(links, cap = HUB_LINK_CAP) {
  const out = [];
  const seen = new Set();
  for (const link of links) {
    if (!link || !link.href || seen.has(link.href)) continue;
    seen.add(link.href);
    out.push(link);
    if (out.length >= cap) break;
  }
  return out;
}

function plainLinkList(links) {
  return `<ul class="plain-links">\n${links.map((l) => `  <li><a href="${l.href}">${esc(l.label)}</a></li>`).join('\n')}\n</ul>`;
}

function plainLinkSection(id, heading, links, cap = HUB_LINK_CAP) {
  const items = uniqueLinks(links, cap);
  if (!items.length) return '';
  return `<section class="hub-block" aria-labelledby="${id}">
  <h2 id="${id}">${esc(heading)}</h2>
  ${plainLinkList(items)}
</section>`;
}

function metroLinksFor(hubs) {
  const links = [];
  for (const hub of hubs) {
    links.push({ href: hub.path, label: `Ice skating near ${hub.name}` });
    if (hub.outdoorPath) links.push({ href: hub.outdoorPath, label: `Outdoor ice rinks near ${hub.name}` });
    if (hub.christmasPath) links.push({ href: hub.christmasPath, label: `Christmas ice skating near ${hub.name}` });
  }
  return links;
}

function homeHubLinks() {
  const stateLinks = [...stateNames]
    .sort((a, b) => byState.get(b).length - byState.get(a).length || a.localeCompare(b))
    .slice(0, HUB_LINK_CAP)
    .map((s) => ({ href: statePath(s), label: `Ice skating rinks in ${s}` }));
  const metroLinks = uniqueLinks(metroLinksFor(topics.metroHubs || []), HUB_LINK_CAP - 1);
  const guide = topics.outdoorGuidePath;
  if (guide && !metroLinks.some((l) => l.href === guide)) {
    metroLinks.push({ href: guide, label: 'Outdoor ice skating near me' });
  }
  metroLinks.push({ href: '/blog/ice-skating-near-denver-this-winter/', label: 'Ice skating near Denver this winter' });
  metroLinks.push({ href: '/blog/holiday-ice-skating-december-2026/', label: 'Holiday ice skating near me this December' });
  metroLinks.push({ href: '/blog/outdoor-ice-skating-central-iowa-december-2026/', label: 'Outdoor ice skating in central Iowa' });
  metroLinks.push({ href: '/blog/outdoor-ice-skating-new-jersey-december-2026/', label: 'Outdoor ice skating in New Jersey this December' });
  metroLinks.push({ href: '/blog/holiday-ice-skating-southern-california-2026/', label: 'Holiday ice skating in Southern California' });
  metroLinks.push({ href: '/blog/christmas-ice-skating-washington-dc-2026/', label: 'Christmas ice skating near Washington, DC' });
  metroLinks.push({ href: '/blog/new-years-eve-ice-skating-2026/', label: "New Year's Eve ice skating hours for 2026" });
  metroLinks.push({ href: CHRISTMAS_DAY_PATH, label: 'Christmas ice skating near me, 2026 hours' });
  metroLinks.push({ href: PUBLIC_SKATE_PATH, label: 'Public ice skating near me' });
  metroLinks.push({ href: STUDY_PATH, label: 'US ice rinks by state, 2026 count' });
  metroLinks.push({ href: ADMISSION_PATH, label: 'Cheapest public ice skating by state' });
  metroLinks.push({ href: RATING_STUDY_PATH, label: 'Highest-rated ice rinks by state' });
  metroLinks.push({ href: RENTAL_STUDY_PATH, label: 'Skate rental prices by state' });
  metroLinks.push({ href: FAMILY_PATH, label: 'Family ice skating cost by state' });
  metroLinks.push({ href: OPEN_NOW_PATH, label: 'Ice skating near me open now' });
  metroLinks.push({ href: WINTER_BREAK_PATH, label: 'Winter break ice skating hours for 2026' });
  if (!stateLinks.length && !metroLinks.length) return '';
  return `<section class="section section-tint directory-hubs" aria-labelledby="directory-hubs-heading">
  <div class="wrap">
    <p class="eyebrow">Directory hubs</p>
    <h2 id="directory-hubs-heading">State and metro skating hubs</h2>
    <p>State directories list every rink in one state. Metro pages list rinks within ${METRO_RADIUS_MILES} miles of downtown. Christmas and outdoor pages are linked only where the listings support them.</p>
    <div class="two-col">
      ${stateLinks.length ? `<div>
        <h3>State directories</h3>
        ${plainLinkList(stateLinks)}
        <p class="section-sub"><a href="/states/">All state directories</a></p>
      </div>` : '<div></div>'}
      ${metroLinks.length ? `<div>
        <h3>Metro, Christmas, and outdoor hubs</h3>
        ${plainLinkList(metroLinks)}
      </div>` : ''}
    </div>
  </div>
</section>`;
}

/**
 * State hubs rank for "ice skating near me" and "ice rinks near me" around
 * positions 8 to 11 with a CTR under 1%. The title already leads with the
 * head term. The snippet was "N ice rinks, led by {one rink}" and never named
 * a city. Name the cities with the most listings, then fall back.
 */
function stateHubDescription(stateName, items) {
  const cities = citiesInState(stateName).map((c) => c.city);
  const n = items.length;
  const top = items[0];
  const leads = [];
  for (const k of [3, 2, 1]) {
    if (cities.length < k) continue;
    const where = joinNatural(cities.slice(0, k));
    leads.push(
      `Ice skating rinks near you in ${stateName}, including ${where}. ${n} ${plural(n, 'rink', 'rinks')} with hours, phone numbers and addresses. Confirm public skate times.`,
      `Find ice rinks near you in ${stateName}: ${where}. ${n} ${plural(n, 'listing', 'listings')} with hours, phones and addresses. Check session times first.`,
    );
  }
  leads.push(
    `${n} ice rinks in ${stateName}, led by ${top.name} in ${top.city}. Hours, phone numbers and addresses for every rink we list.`,
    `${top.name} leads ${n} ice ${plural(n, 'rink', 'rinks')} in ${stateName}. Hours, phone numbers and addresses are listed for each one.`,
    `Find ice skating near you: ${n} ${plural(n, 'rink', 'rinks')} in ${stateName} ranked by real Google reviews, with hours, phone numbers and addresses.`,
  );
  return fitDescription(leads, STATE_FILLERS);
}

const HOLIDAY_GUIDE_PATH = '/blog/holiday-ice-skating-december-2026/';
const IOWA_GUIDE_PATH = '/blog/outdoor-ice-skating-central-iowa-december-2026/';
const NJ_GUIDE_PATH = '/blog/outdoor-ice-skating-new-jersey-december-2026/';
const SOCAL_GUIDE_PATH = '/blog/holiday-ice-skating-southern-california-2026/';
const DC_XMAS_PATH = '/blog/christmas-ice-skating-washington-dc-2026/';
const NYE_GUIDE_PATH = '/blog/new-years-eve-ice-skating-2026/';
const CHRISTMAS_DAY_PATH = '/blog/christmas-ice-skating-near-me-2026/';
const WINTER_BREAK_PATH = '/blog/winter-break-ice-skating-2026/';
const RATING_STUDY_PATH = RATING_PATH;
const RENTAL_STUDY_PATH = RENTAL_PATH;
const FAMILY_STUDY_PATH = FAMILY_PATH;
const OPEN_NOW_STUDY_PATH = OPEN_NOW_PATH;

function holidayGuideBlurb(stateName) {
  const href = HOLIDAY_GUIDE_PATH;
  const text = {
    California: `December skaters in California can start with <a href="${href}">holiday ice skating near me this December</a>. It quotes the Fields of Ice operator page and cited dates for new outdoor rinks in Selma, Thousand Oaks, and West Hollywood. Christmas week hours for Pershing Square and L.A. LIVE are on <a href="${SOCAL_GUIDE_PATH}">holiday ice skating in Southern California</a>, checked December 12, 2026. The Long Beach rink is still unconfirmed there. Holiday-break hours for Pershing Square, re-read December 22, 2026, are on <a href="${WINTER_BREAK_PATH}">winter break ice skating hours</a>.`,
    'New York': `For the Albany holiday season, see <a href="${href}">holiday ice skating near me this December</a>. It quotes the Empire State Plaza season page. December 31 hours for Empire State Plaza and Great Neck, re-read December 15, 2026, are on <a href="${NYE_GUIDE_PATH}">New Year's Eve ice skating hours</a>. Great Neck's holiday-break sessions from December 23 through January 3, re-read December 22, 2026, are on <a href="${WINTER_BREAK_PATH}">winter break ice skating hours</a>.`,
    Virginia: `Martinsville's temporary outdoor rink is not in the October import. <a href="${href}">Holiday ice skating near me this December</a> quotes the city's Uptown Nights on Ice page for dates, hours, and ticket prices. Reston and Cameron Run are on <a href="${DC_XMAS_PATH}">Christmas ice skating near Washington, DC</a>, checked December 13, 2026. Cameron Run's 2026 page does not mention ice.`,
    'District of Columbia': `The Wharf's operator page, checked December 13, 2026, says the rink opens December 16, 2026 and does not print weekly hours or a price. See <a href="${DC_XMAS_PATH}">Christmas ice skating near Washington, DC</a>.`,
    Maryland: `Herbert Wells Ice Rink in College Park publishes public skate hours separate from office hours, including Christmas Day and New Year's Day closures. The county page was checked December 13, 2026. See <a href="/maryland/college-park/herbert-wells-ice-rink/">Herbert Wells</a> and <a href="${DC_XMAS_PATH}">Christmas ice skating near Washington, DC</a>. Inner Harbor's December 31 hours, checked December 15, 2026, are on <a href="${NYE_GUIDE_PATH}">New Year's Eve ice skating hours</a>.`,
    Texas: `Bee Cave on Ice is not in the October import. <a href="${NYE_GUIDE_PATH}">New Year's Eve ice skating hours</a> quotes the city page checked December 15, 2026, including the two December 31 lines that overlap. The North Plaza rink in Arlington is the Texas Christkindl Market ice, and the 2026 market dates end December 23. See <a href="/texas/arlington/ice-rink-north-plaza/">Ice Rink at North Plaza</a>.`,
    Connecticut: `Winterfest Hartford's December 31 session is on <a href="${NYE_GUIDE_PATH}">New Year's Eve ice skating hours</a>, quoted from the operator page checked December 15, 2026.`,
    Pennsylvania: `The Brandywine Museum rink in Chadds Ford is not in the October import. <a href="${href}">Holiday ice skating near me this December</a> quotes the museum's November 16, 2026 announcement, which sets opening day as December 18, 2026. <a href="/pennsylvania/reading/body-zone-sports-and-wellness-complex/">Body Zone in Reading</a> publishes public skating times that are not the fitness hours. That page was checked December 14, 2026.`,
    Iowa: `December outdoor skating in Ames, Des Moines, and Johnston is on <a href="${IOWA_GUIDE_PATH}">outdoor ice skating in central Iowa</a>. It quotes city pages checked December 10, 2026, plus KCCI's December 2, 2026 list of free Iowa Wild community rinks.`,
    Kansas: `Manhattan Ice Rink's city page, checked December 22, 2026, lists USD 383 holiday-break hours of 1 p.m. to 7 p.m. See <a href="/kansas/manhattan/manhattan-ice-rink/">Manhattan Ice Rink</a> and <a href="${WINTER_BREAK_PATH}">winter break ice skating hours</a>.`,
    Illinois: `Millennium Park lists December 18, 2026 through January 10, 2027 as winter break, with the rink open daily 11 a.m. to 10:30 p.m. See <a href="${WINTER_BREAK_PATH}">winter break ice skating hours</a>, checked December 22, 2026.`,
    Colorado: `The Rink at Belmar lists winter-break hours from December 21, 2026 through January 3, 2027. See <a href="${WINTER_BREAK_PATH}">winter break ice skating hours</a>. Arrabelle Ice Rink in Vail is on <a href="/colorado/vail/arrabelle-ice-rink/">its rink page</a>. Daily clock hours for that rink were not posted on December 22, 2026.`,
    'New Jersey': `December outdoor hours for Cooper River, Roosevelt Park in Edison, and Littell's Pond are on <a href="${NJ_GUIDE_PATH}">outdoor ice skating in New Jersey</a>. It quotes county and township pages checked December 11, 2026.`,
  }[stateName];
  return text ? `<p>${text}</p>` : '';
}

/**
 * Missouri's state hub is the landing page for "ice skating near me" (148
 * impressions, position 9.7 in the window ending 2026-12-09) and the target
 * of the old /blog/best-ice-skating-rinks-in-missouri/ redirect (183
 * impressions, position 16.7). "Ice skating in Missouri" was instead sitting
 * on the indoor find page at position 87.9. Name the cities and the outdoor
 * tags using this directory's own listings. No hours or prices are invented.
 */
function missouriIceSection(items) {
  const byName = (name) => items.find((l) => l.name === name);
  const link = (l) => (l ? `<a href="${l.url}">${esc(l.name)}</a>` : '');
  const rated = (l) => (l?.rating ? `${l.rating.toFixed(1)} from ${num(l.reviews || 0)} Google ${plural(l.reviews || 0, 'review', 'reviews')}` : 'no Google rating on file');
  const steinberg = byName('Steinberg Skating Rink');
  const crown = byName('Crown Center Ice Terrace');
  const centene = byName('Centene Community Ice Center');
  const bright = byName('Brightspeed Ice Park');
  const bode = byName('Bode Ice Arena St. Joseph, MO');
  const queeny = byName('Queeny Park Rink');
  const kinderhook = byName('Old Kinderhook Resort, Golf Club');
  const kinderhookIce = byName('The Ice at Old Kinderhook');
  const cities = new Set(items.map((l) => l.city)).size;
  const top = items[0];
  const outdoorNamed = [crown, steinberg, kinderhook].filter(Boolean);
  return `<section class="hub-block prose" aria-labelledby="missouri-ice">
  <h2 id="missouri-ice">Ice skating in Missouri</h2>
  <p>Ice skating in Missouri is split between St. Louis, Kansas City, and smaller cities. This page lists ${items.length} rinks in ${cities} cities. An older address, /blog/best-ice-skating-rinks-in-missouri/, still appears in Google for some of those searches and redirects here.</p>
  <p>${top ? `The ranked list leads with ${link(top)} in ${esc(top.city)}, ${rated(top)}. Rankings weigh the Google rating by how many reviews it has. A high score is not a public-skate schedule.` : ''}</p>
  <p>${steinberg ? `${link(steinberg)} in St. Louis is tagged both indoor and outdoor on its own listing, ${rated(steinberg)}.` : ''} ${crown ? `${link(crown)} in Kansas City is tagged outdoor, ${rated(crown)}.` : ''} ${centene ? `${link(centene)} in Maryland Heights is tagged indoor, ${rated(centene)}.` : ''} ${bright ? `${link(bright)} in Springfield is tagged indoor and hockey, ${rated(bright)}.` : ''} ${bode ? `${link(bode)} in St. Joseph is tagged indoor, ${rated(bode)}.` : ''} ${queeny ? `${link(queeny)} in Manchester is ${rated(queeny)}.` : ''}</p>
  ${outdoorNamed.length ? `<p>Listings that carry an outdoor or seasonal tag are ${outdoorNamed.map((l) => `${link(l)} in ${esc(l.city)} (${esc((l.features || []).filter((f) => f === 'Outdoor rink' || f === 'Seasonal rink' || f === 'Indoor rink').join(' and ') || 'tagged')})`).join(', ')}. ${kinderhookIce ? `${link(kinderhookIce)} is a separate Camdenton listing and is not tagged seasonal.` : ''} A tag is the wording on the Google listing, not a check that the ice is open this week.</p>` : ''}
  <p>Public skate hours are not collected on this state page. Open a rink for the hours in the October 8, 2026 Google import, then confirm the session, because hockey and lessons share the ice. City pages: <a href="/missouri/st-louis/">St. Louis</a>, <a href="/missouri/kansas-city/">Kansas City</a>, <a href="/missouri/springfield/">Springfield</a>.</p>
</section>`;
}

/* Short feature codes for the search page and homepage search (see src/assets/js/gsearch.js). */
const FEATURE_CODES = {
  'Indoor rink': 'indoor', 'Outdoor rink': 'outdoor', 'Seasonal rink': 'seasonal', Hockey: 'hockey', 'Figure skating': 'figure',
  'Skating lessons': 'lessons', Curling: 'curling', 'Skate rentals': 'rentals', 'Birthday parties': 'parties',
  'Wheelchair accessible': 'accessible', 'Good for kids': 'kids',
};
function featureCodes(l) {
  return (l.features || []).map((f) => FEATURE_CODES[f]).filter(Boolean).join(' ');
}

/* Homepage near-you carousel, server-rendered with the top-rated open rinks nationwide;
   gsearch.js swaps in the closest rinks once it knows the visitor's area. */
function nearCard(l) {
  return `<li><a class="nc-card" href="${l.url}"${l.openHours ? ` data-open-hours="${attr(JSON.stringify(l.openHours))}" data-tz="${attr(l.timeZone)}"` : ''}>
  <span class="nc-thumb"><img src="${attr(l.image.card)}" alt="${attr(l.image.alt || l.name)}" width="64" height="64" loading="lazy" decoding="async"></span>
  <span class="nc-body"><span class="nc-name">${esc(l.name)}</span><span class="nc-loc">${esc(l.city)}, ${esc(l.stateCode)}</span>
  <span class="nc-meta">${l.rating ? `<span class="nc-rate"><span class="nc-star" aria-hidden="true">&#9733;</span><b>${l.rating.toFixed(1)}</b> <em>(${num(l.reviews || 0)})</em></span>` : ''}<span class="nc-open" hidden></span></span></span>
</a></li>`;
}

/* Search-first hero (homepage and state pages): Google-style box, buttons, chips and
   the near-you carousel. gsearch.js wires it up; data-state scopes it to one state. */
const SEARCH_ICON = '<svg class="gh-ico" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4.2-4.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const LOCATE_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3.2M12 18.3v3.2M2.5 12h3.2M18.3 12h3.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/* Banner units right above and below the hero search box (user asked Dec 17).
   Fixed sizes per screen width, set in style.css (.gh-ad ins), so the box
   never moves when an ad fills: 728x90 on desktop, 320x100 on phones.
   Same responsive horizontal unit as the in-list ads. */
function heroAd(position) {
  // Above the box: the header unit, 728x250 on desktop and tablet. Phones keep
  // the 320x100 banner there so the search box stays on the first screen.
  if (position === 'above') {
    return `<div class="gh-ad gh-ad-above" data-ad="hero">
        <span class="ad-label" aria-hidden="true">Advertisement</span>
        <script>isnyAd()</script>
      </div>`;
  }
  return `<div class="gh-ad gh-ad-${position}">
        <span class="ad-label" aria-hidden="true">Advertisement</span>
        <ins class="adsbygoogle" style="display:inline-block" data-ad-client="${AD_CLIENT}" data-ad-slot="${attr(AD_SLOTS.horizontal)}"></ins>
        <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
      </div>`;
}

function searchHero({ h1, sub = '', placeholder, chips, cards, carouselTitle, note, state = null }) {
  const scope = state ? ` data-state="${attr(state.code)}" data-state-name="${attr(state.name)}"` : '';
  return `<div class="gh"${scope}>
  <div class="gh-inner">
    <form class="gh-form" action="/search/" method="get" role="search" data-gsearch>
      <h1 class="gh-title">${esc(h1)}</h1>
      ${sub ? `<p class="gh-sub">${sub}</p>` : ''}
      ${heroAd('above')}
      <div class="gh-box">
        ${SEARCH_ICON}
        <label class="visually-hidden" for="gh-q">${esc(h1)}</label>
        <input id="gh-q" name="q" type="search" placeholder="${attr(placeholder)}" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="gh-sug" enterkeyhint="search">
        <button class="gh-clear" type="button" aria-label="Clear search" data-clear hidden>&times;</button>
        <button class="gh-locate" type="button" aria-label="Ice rinks near me" title="Ice rinks near me" data-locate>${LOCATE_ICON}</button>
      </div>
      <ul class="gsug" id="gh-sug" role="listbox" aria-label="Search suggestions" hidden></ul>
    </form>
    ${heroAd('below')}
    <div class="gh-btns">
      <button class="gh-btn" type="button" data-gsubmit>Search Rinks</button>
      <button class="gh-btn" type="button" data-lucky>I'm Feeling Lucky</button>
    </div>
    <div class="gh-chips">
${chips.map((c) => `      <a class="gh-chip" href="/search/?q=${encodeURIComponent(c).replace(/%20/g, '+')}">${esc(c.charAt(0).toUpperCase() + c.slice(1))}</a>`).join('\n')}
    </div>
  </div>
  <section class="nc" data-nc aria-labelledby="nc-title">
    <div class="nc-head">
      <h2 id="nc-title" data-nc-title>${esc(carouselTitle)}</h2>
      <div class="nc-nav">
        <button class="nc-arrow" type="button" aria-label="Scroll left" data-nc-prev disabled>&lsaquo;</button>
        <button class="nc-arrow" type="button" aria-label="Scroll right" data-nc-next>&rsaquo;</button>
      </div>
    </div>
    <ul class="nc-track" data-nc-track>
${cards.map(nearCard).join('\n')}
    </ul>
    <p class="nc-note" data-nc-note>${note}</p>
  </section>
</div>`;
}

for (const stateName of stateNames) {
  const allItems = byState.get(stateName);
  const activeItems = allItems.filter((l) => !inactiveReason(l));
  // Ranked list: rinks open on Google. Closed ones get a short section at the bottom.
  const items = activeItems.length ? activeItems : allItems;
  const closedItems = activeItems.length ? allItems.filter((l) => inactiveReason(l)) : [];
  const n = items.length;
  const code = codeOf(stateName);
  const path = statePath(stateName);
  const cities = citiesInState(stateName);
  const openCities = new Set(items.map((l) => l.city)).size;
  const ratedItems = items.filter((l) => l.rating);
  const avg = ratedItems.length ? ratedItems.reduce((s, l) => s + l.rating, 0) / ratedItems.length : null;
  const withHours = items.filter((l) => l.hours).length;
  const rinkWord = plural(n, 'Rink', 'Rinks');
  const top = items[0];
  const description = stateHubDescription(stateName, items);

  const featured = featuredImageForState(stateName);
  const meta = {
    path,
    title: fitTitle(
      n >= 3 ? `Ice Skating Near Me: ${n} Best Rinks in ${stateName} (${YEAR})` : `Ice Skating Near Me: ${n} ${rinkWord} in ${stateName} (${YEAR})`,
      `Ice Skating Near Me: ${n} ${rinkWord} in ${stateName}`,
      `Ice Skating Near Me in ${stateName}`,
      `Ice Skating Near Me: ${code} Rinks`
    ),
    description,
    ogTitle: `${n} ice skating rinks in ${stateName}`,
    ogDescription: description,
    ogImage: `${SITE_URL}${featured.hero}`,
    ogImageAlt: featured.alt,
    ogImageWidth: featured.width,
    ogImageHeight: featured.height,
    h1: `Find Ice Rinks Near Me in ${stateName}`,
    lede: `Every open ice rink we list in ${esc(stateName)}, ranked by rating and review volume across ${openCities} ${plural(openCities, 'city', 'cities')}.${closedItems.length ? ` ${closedItems.length} closed ${plural(closedItems.length, 'rink is', 'rinks are')} listed separately at the bottom.` : ''} Filter by city or type. Always confirm session times before you drive out, since public skating shares the ice with hockey, lessons and events.`,
    layout: 'wide',
    nav: 'states',
    statePage: true,
    featuredImage: featured,
    bodyClass: 'page page-state',
    featuredState: stateName,
    trail: [{ label: 'States', href: '/states/' }, { label: stateName }],
  };

  const neighbors = (STATE_NEIGHBORS[code] || []).map((c) => STATES[c]).filter((s) => byState.has(s));
  const faqItems = stateFaq(stateName, items);
  if (stateName === 'Missouri') {
    faqItems.push({
      q: 'Where can I go ice skating in Missouri?',
      a: `This page lists ${items.length} rinks. Steinberg Skating Rink in St. Louis is tagged both indoor and outdoor, and Crown Center Ice Terrace in Kansas City is tagged outdoor. Centene Community Ice Center in Maryland Heights, Brightspeed Ice Park in Springfield, and Bode Ice Arena in St. Joseph are indoor listings with large review counts. An older "best ice skating rinks in Missouri" address redirects here. Confirm public skate times with the rink.`,
    });
  }
  const sundayCount = items.filter((l) => l.hours && l.hours.sunday && !isClosed(l.hours.sunday)).length;
  const countOf = (slug) => featureCount(items, categories.find((c) => c.slug === slug));
  const outdoorish = items.filter((l) => (l.features || []).some((f) => f === 'Outdoor rink' || f === 'Seasonal rink')).length;
  const stateFacts = collectPlaceFacts(items, { priceFor, isClosed });
  faqItems.push(...placeFaqItems(stateFacts, stateName));
  if (items.length === 1) {
    const only = items[0];
    faqItems.push({
      q: `Where can I go ice skating in ${stateName}?`,
      a: `${only.name} in ${only.city} is the only open rink we list in ${stateName}.${only.rating ? ` It is rated ${only.rating.toFixed(1)} from ${num(only.reviews || 0)} Google reviews.` : ''} Confirm public skate times with the rink before you go.`,
    });
  }

  const stateLinks = topics.linksByState.get(stateName) || [];
  const isOutdoorGuide = (href) => href === '/outdoor-ice-skating/';
  const stateMetros = (topics.metroHubs || []).filter((hub) => hub.state === stateName);
  const stateMetroLinks = uniqueLinks(metroLinksFor(stateMetros));
  const stateMetroHrefs = new Set(stateMetroLinks.map((l) => l.href));
  const stateFindLinks = uniqueLinks(
    categories
      .filter((cat) => findStatePages.has(`${cat.slug}|${stateName}`))
      .map((cat) => ({ href: findStatePath(cat, stateName), label: `${cat.name} in ${stateName}` })),
    50
  );
  const stateHubs = stateLinks.filter((l) => (l.href.startsWith('/open/') || l.href.startsWith('/near/') || isOutdoorGuide(l.href)) && !stateMetroHrefs.has(l.href));
  const stateCityTopics = stateLinks
    .filter((l) => !l.href.startsWith('/open/') && !l.href.startsWith('/near/') && !isOutdoorGuide(l.href))
    .sort((a, b) => Number(b.href.includes('/outdoor-ice-rinks/')) - Number(a.href.includes('/outdoor-ice-rinks/')));
  const stateGuides = uniqueLinks([
    { href: mapStatePath(stateName), label: `Map of ice rinks in ${stateName}` },
    ...stateHubs,
    ...stateCityTopics,
    ...guidePosts.filter((p) => `${p.meta.title} ${p.meta.h1 || ''} ${p.body || ''}`.includes(stateName) || (p.body || '').includes(statePath(stateName))).map((p) => ({ href: p.path, label: p.meta.h1 || p.meta.title })),
    ...guidePosts.slice(0, 4).map((p) => ({ href: p.path, label: p.meta.h1 || p.meta.title })),
  ], 80);
  const stateRinkLinks = allItems.map((l) => ({ href: l.url, label: `${l.name} in ${l.city}` }));

  const richLimit = items.length > 30 ? RICH_ENTRY_LIMIT : items.length;
  const listNote = items.length > richLimit
    ? `<p class="data-note">The first ${richLimit} rinks have full cards. The other ${items.length - richLimit} show a shorter summary with hours so this page stays fast. Every rink has its own page.</p>`
    : '';
  const body = `<section class="state-intro prose" aria-labelledby="state-overview">
  <h2 id="state-overview">Ice skating in ${esc(stateName)} at a glance</h2>
  ${placeSummaryHtml(stateFacts, { placeLabel: stateName, esc })}
  <figure class="state-video">
    <video controls preload="metadata" poster="/assets/img/hero-poster.jpg" width="1200" height="675">
      <source src="/assets/video/hero.mp4" type="video/mp4">
    </video>
    <figcaption>Public ice skating clip used on this directory. It is not a video of a rink in ${esc(stateName)}.</figcaption>
  </figure>
  <h2 class="state-list-h2" id="ranked">${n >= 3 ? `The ${n} best ice ${plural(n, 'rink', 'rinks')} in ${esc(stateName)}` : n === 1 ? `The ice rink in ${esc(stateName)}` : `Ice rinks in ${esc(stateName)}`}</h2>
  <p class="rank-note">Ranked by Google rating weighted by how many people left reviews. <a href="#how-we-rank">How we rank and what the badges mean</a>.</p>
  ${compareTable(items.slice(0, 5), stateName)}
  ${listNote}
</section>
${listTools(items, stateName, { viewToggle: false })}
<section class="hub-block state-listicle" aria-labelledby="ranked">
  <div class="list-view" data-view="list">
    ${entryList(items, { stateName, whyFor: makeWhyFor(items, stateName), omitListNote: true })}
    <p class="empty-state" data-empty hidden><strong>No rinks match.</strong> Try a different search or <button type="button" class="btn-link" data-reset>reset the filters</button>.</p>
  </div>
  <section class="hub-block" aria-labelledby="state-map">
    <h2 id="state-map">Map of ice rinks in ${esc(stateName)}</h2>
    ${mapEmbed(items, { height: 'medium' })}
  </section>
  ${rankingMethodHtml(stateName)}
  ${inactiveSection(closedItems, stateName)}
</section>
<section class="hub-block" aria-labelledby="related-content">
  <h2 id="related-content">Related ice skating pages in ${esc(stateName)}</h2>
  <section class="hub-block" aria-labelledby="by-city">
    <h2 id="by-city">Ice rinks by city in ${esc(stateName)}</h2>
    <p>Every city page in ${esc(stateName)} links back here.</p>
    <ul class="state-list city-list">
${cities.map(({ city, items: ci }) => `    <li><a href="${cityPath(stateName, city)}"><span>${esc(city)}</span><span class="state-list-n">${ci.length}</span></a></li>`).join('\n')}
    </ul>
  </section>
  <section class="hub-block" aria-labelledby="all-rinks">
    <h2 id="all-rinks">Every rink page in ${esc(stateName)}</h2>
    <ul class="plain-links">
${stateRinkLinks.map((p) => `      <li><a href="${p.href}">${esc(p.label)}</a></li>`).join('\n')}
    </ul>
  </section>
  ${plainLinkSection('metro-hubs', `Metro hubs in ${stateName}`, stateMetroLinks, 50)}
  ${plainLinkSection('rink-types', `Rink types in ${stateName}`, stateFindLinks, 50)}
  ${stateGuides.length ? `<section class="hub-block" aria-labelledby="guides">
    <h2 id="guides">More ways to find ice in ${esc(stateName)}</h2>
    <ul class="plain-links">
${stateGuides.map((p) => `    <li><a href="${p.href}">${esc(p.label)}</a></li>`).join('\n')}
    </ul>
  </section>` : ''}
  ${stateName === 'Missouri' ? missouriIceSection(items) : ''}
  <section class="hub-block prose" aria-labelledby="planning">
    <h2 id="planning">Planning an ice skating trip in ${esc(stateName)}</h2>
    <p>Most rinks split their ice between public skating, hockey, figure skating and lessons, so a rink can be open all day with only a few hours of public skate. Of the ${n} open ${plural(n, 'rink', 'rinks')} we list in ${esc(stateName)}, ${withHours} publish opening hours on Google and ${sundayCount} list Sunday hours. Use those as a starting point, then check the rink's own session calendar.</p>
    ${stateName === 'Colorado' ? '<p>December skaters around Denver should start with <a href="/blog/ice-skating-near-denver-this-winter/">ice skating near Denver this winter</a>. It uses The Rink at Belmar\'s published season dates and links the other rinks within 30 miles of downtown.</p>' : ''}
    ${holidayGuideBlurb(stateName)}
    <p>${outdoorish ? `${outdoorish} ${esc(stateName)} ${plural(outdoorish, 'listing describes itself', 'listings describe themselves')} as outdoor or seasonal. Outdoor ice depends on the weather, so check for closures on mild or rainy days.` : `None of the rinks we list in ${esc(stateName)} describe themselves as outdoor or seasonal, so plan on indoor ice. Indoor rinks stay cold, so bring layers even in summer.`} ${countOf('skate-rentals') ? `${countOf('skate-rentals')} ${plural(countOf('skate-rentals'), 'rink mentions', 'rinks mention')} skate rental in ${plural(countOf('skate-rentals'), 'its', 'their')} listing.` : 'Most public rinks rent skates, but call ahead if you need a particular size.'}</p>
    <p>Bring gloves, wear warm layers you can move in, and arrive a little early on weekends, when public sessions fill fastest. New to the ice? Read <a href="/blog/how-to-ice-skate-for-beginners/">how to ice skate for the first time</a> before you go.</p>
  </section>
  ${neighbors.length ? `<section class="hub-block" aria-labelledby="nearby-states">
    <h2 id="nearby-states">Ice skating in nearby states</h2>
    <ul class="state-list">
${neighbors.map((st) => `    <li><a href="${statePath(st)}"><span>${esc(st)}</span><span class="state-list-n">${byState.get(st).length}</span></a></li>`).join('\n')}
    </ul>
  </section>` : ''}
  ${bookVisitSection({ state: stateName })}
  ${ebookBuySection({ esc })}
</section>
<div class="prose">
  ${faqBlock(faqItems, `${stateName} ice skating FAQs`)}
  <p class="data-note">Listing data from public Google business profiles, last updated ${DATA_DATE_LABEL}. Spotted something wrong? <a href="/contact/">Tell us</a> and we will fix it.</p>
</div>`;

  const jsonld = [
    { '@type': 'CollectionPage', name: meta.title, description: meta.description, url: SITE_URL + path, dateModified: DATA_DATE },
    itemListJsonLd(items, items.length),
    faqJsonLd(faqItems),
  ];
  writePage(path, render(meta, withBottomAd(body), { jsonld, scripts: `${listToolScripts()}\n${mapScripts()}` }));
  addToSitemap(path, '0.9', DATA_DATE);
  pageIndex.push({ path, title: `Ice skating in ${stateName}`, group: 'States' });

}

/* --- city pages ----------------------------------------------------------- */

for (const [key, items] of byCity) {
  const [stateName, cityName] = key.split('|');
  const code = codeOf(stateName);
  const n = items.length;
  const path = cityPath(stateName, cityName);
  const near = nearbyCities(stateName, cityName, 10);
  const here = centroid(items);
  const nearbyOther = nearestListings(here.lat, here.lng, 6, new Set(items.map((l) => l.slug)), 40);

  const top = items[0];
  const nearName = near[0]?.city;
  const description = fitDescription(
    [
      nearName
        ? `${top.name} leads ${n} ice ${plural(n, 'rink', 'rinks')} in ${cityName}, ${code}. ${nearName} is the closest other town with a rink.`
        : `${top.name} leads ${n} ice ${plural(n, 'rink', 'rinks')} in ${cityName}, ${code}. Hours and directions are listed for each rink.`,
      `${n} ice ${plural(n, 'rink', 'rinks')} in ${cityName}, ${code}, led by ${top.name}. Hours, addresses and directions are on this page.`,
      `Browse ${n} ice ${plural(n, 'rink', 'rinks')} in ${cityName}, ${code}. Hours, addresses and directions are listed for each rink.`,
    ],
    [`Updated ${YEAR}.`, 'Free to use.', 'Plan your skate.', 'See the state list too.']
  );
  const cityHeading = cityLocationHeading(cityName, code);
  const cityTitle = cityLocationTitle(cityName, code);
  const meta = {
    path,
    title: cityTitle,
    description,
    ogTitle: cityTitle,
    ogDescription: description,
    ogImageAlt: `Ice skating in ${cityName}, ${stateName}`,
    h1: cityHeading,
    lede: n > 1
      ? `The ${n} ice rinks we list in ${esc(cityName)}, ranked by Google rating weighted by review volume, with hours, contact details and directions.`
      : `The ice rink we list in ${esc(cityName)}, with hours, contact details and directions, plus the closest rinks in nearby towns.`,
    noindex: n < 2,
    layout: 'wide',
    adAfterIntro: true,
    nav: 'states',
    featuredState: stateName,
    trail: [{ label: 'States', href: '/states/' }, { label: stateName, href: statePath(stateName) }, { label: cityName }],
  };

  const cityFaq = [];
  if (items[0].rating && n > 1) {
    cityFaq.push({ q: `What is the best ice rink in ${cityName}?`, a: `${items[0].name} ranks first here, with a ${items[0].rating.toFixed(1)} Google rating from ${num(items[0].reviews || 0)} ${plural(items[0].reviews || 0, 'review', 'reviews')}.` });
  }
  cityFaq.push({
    q: `How many ice rinks are in ${cityName}, ${code}?`,
    a: `We list ${n} ${plural(n, 'rink', 'rinks')} with a ${cityName} address.${nearbyOther.length ? ` The nearest one outside the city is ${nearbyOther[0].l.name} in ${nearbyOther[0].l.city}, about ${Math.max(1, Math.round(nearbyOther[0].miles))} miles away.` : ''}`,
  });
  cityFaq.push({ q: 'Are these hours current?', a: `They come from each rink's Google listing as of ${DATA_DATE_LABEL}. Public session times change often, so check with the rink before you go.` });
  const cityFacts = collectPlaceFacts(items, { priceFor, isClosed });
  cityFaq.push(...placeFaqItems(cityFacts, `${cityName}, ${code}`));

  const cityTopics = topics.linksByCity.get(`${stateName}|${cityName}`) || [];
  const body = `${stateFilterChips(byState.get(stateName), stateName)}
${cityTopics.length ? `<nav class="chip-row" aria-label="More ${attr(cityName)} pages">${cityTopics.map((l) => `<a class="chip" href="${l.href}">${esc(l.label)}</a>`).join('')}</nav>` : ''}
<section class="place-summary prose" aria-labelledby="city-overview">
  <h2 id="city-overview">Ice skating in ${esc(cityName)}, ${esc(code)} at a glance</h2>
  ${placeSummaryHtml(cityFacts, { placeLabel: `${cityName}, ${code}`, esc })}
</section>
${listSection(items, { peers: byState.get(stateName), stateName, headingTag: 'h2', showCity: false })}
${stateName === 'Colorado' && cityName === 'Lakewood' ? '<p>For the holiday season, read <a href="/blog/ice-skating-near-denver-this-winter/">ice skating near Denver this winter</a>. It includes The Rink at Belmar\'s operator-published dates, hours, and prices.</p>' : ''}
${stateName === 'Iowa' && (cityName === 'Ames' || cityName === 'Des Moines') ? `<p>For December outdoor skating, read <a href="${IOWA_GUIDE_PATH}">outdoor ice skating in central Iowa</a>. It quotes city pages checked December 10, 2026, including River Valley Park in Ames and Brenton Skating Plaza in Des Moines.</p>` : ''}
${stateName === 'New Jersey' && (cityName === 'Cherry Hill Township' || cityName === 'Edison' || cityName === 'Livingston') ? `<p>For December outdoor skating, read <a href="${NJ_GUIDE_PATH}">outdoor ice skating in New Jersey</a>. It quotes Camden County, Middlesex County, and Livingston pages checked December 11, 2026.</p>` : ''}
${stateName === 'California' && cityName === 'City of Atwater' ? `<p>The Rink at Castle's operator page, checked December 12, 2026, says outdoor skating runs November 22, 2026 through January 3, 2027 and does not post a weekly public skate grid. See <a href="/california/city-of-atwater/the-rink-at-castle/">The Rink at Castle</a>.</p>` : ''}
${stateName === 'California' && (cityName === 'Los Angeles' || cityName === 'Long Beach') ? `<p>Christmas week hours for Pershing Square and L.A. LIVE, and the unconfirmed Long Beach rink, are on <a href="${SOCAL_GUIDE_PATH}">holiday ice skating in Southern California</a>. Operator pages were checked December 12, 2026.</p>` : ''}
${stateName === 'District of Columbia' && cityName === 'Washington' ? `<p>The Wharf operator page, checked December 13, 2026, says the rink opens December 16, 2026 and does not print weekly hours or a price. See <a href="${DC_XMAS_PATH}">Christmas ice skating near Washington, DC</a>.</p>` : ''}
${stateName === 'Virginia' && (cityName === 'Reston' || cityName === 'Alexandria') ? `<p>Reston's daily hours, and the note that Cameron Run's 2026 Bright Nights page does not mention ice, are on <a href="${DC_XMAS_PATH}">Christmas ice skating near Washington, DC</a>. Operator pages were checked December 13, 2026.</p>` : ''}
${stateName === 'Maryland' && cityName === 'College Park' ? `<p>Public skate hours for Herbert Wells, separate from office hours, were read from the county page on December 13, 2026. Christmas week context for The Wharf and Reston is on <a href="${DC_XMAS_PATH}">Christmas ice skating near Washington, DC</a>.</p>` : ''}
<p class="crumb-links"><a href="${statePath(stateName)}">All ${byState.get(stateName).length} rinks in ${esc(stateName)}</a> <span aria-hidden="true">&middot;</span> <a href="${mapStatePath(stateName)}">Map of ${esc(stateName)} rinks</a></p>
${bookVisitSection({ city: cityName, state: stateName })}
${ebookBuySection({ esc })}
${nearbyOther.length ? `<h2>More rinks within driving distance</h2>
<div class="card-grid">
${nearbyOther.map((x) => renderCard(x.l, { miles: x.miles })).join('\n')}
</div>` : ''}
${near.length ? `<h2>Ice skating in nearby cities</h2>
<ul class="link-grid">
${near.map((c) => `  <li><a href="${cityPath(stateName, c.city)}">${esc(c.city)}</a> <span>${c.items.length}</span></li>`).join('\n')}
</ul>` : ''}
<div class="prose">
  ${faqBlock(cityFaq)}
  <p class="data-note">Listing data from public Google business profiles, last updated ${DATA_DATE_LABEL}. <a href="/contact/">Report a correction</a>.</p>
</div>`;

  const jsonld = [
    { '@type': 'CollectionPage', name: meta.title, description: meta.description, url: SITE_URL + path, dateModified: DATA_DATE },
    itemListJsonLd(items),
    faqJsonLd(cityFaq),
  ];
  writePage(path, render(meta, withBottomAd(body), { jsonld, scripts: listToolScripts() }));
  // One-rink city pages duplicate that rink's listing. Keep them for people
  // following a link, but keep them out of the index and the sitemap.
  if (n >= 2) addToSitemap(path, '0.7', DATA_DATE);
}

/* --- listing pages -------------------------------------------------------- */

const nameCityCounts = new Map();
for (const l of listings) {
  const k = `${l.name.toLowerCase()}|${l.city}|${l.state}`;
  nameCityCounts.set(k, (nameCityCounts.get(k) || 0) + 1);
}

/* Indoor / outdoor only when the listing text itself says so. "Outdoor pool"
   or "outdoor seating" does not count, and a bare "pond" in a subtype does
   not count. Structural words such as "ice arena" count as indoor. */
const SETTING_GAP = 'seasonal|public|artificial|holiday|winter|covered|ice|and|or|indoor|outdoor';
const OUTDOOR_ICE = new RegExp(String.raw`\b(?:outdoor|open air)(?:\s+(?:${SETTING_GAP})){0,3}\s+(?:ice|skating|skate|rink|arena)s?\b|\bice\s*(?:ribbon|trail)\b|\bskating\s*(?:ribbon|trail|pond)\b|\b(?:ice|hockey|skating)\s+pond\b`, 'i');
const INDOOR_ICE = new RegExp(String.raw`\bindoor(?:\s+(?:${SETTING_GAP})){0,3}\s+(?:ice|skating|skate|rink|arena)s?\b|\bice\s*(?:arena|plex|center|centre|house|complex|palace|gardens?|forum|den)\b|\b(?:iceplex|icehouse|fieldhouse|coliseum|colosseum)\b`, 'i');

function normSettingText(value) {
  return String(value || '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/gi, ' ').replace(/\s+/g, ' ').trim();
}

function iceSettingLabel(l) {
  const text = [l.name, l.category, l.subtypes, l.description].map(normSettingText).filter(Boolean).join(' | ');
  if (!text) return null;
  const outdoor = OUTDOOR_ICE.test(text);
  const indoorPhrase = INDOOR_ICE.test(text);
  const normalizedName = normSettingText(l.name);
  const arenaInName = /\barena\b/i.test(normalizedName);
  const arenaCategory = /\barena\b/i.test(normSettingText(l.category)) || /(^|\s)arena(\s|$)/i.test(normSettingText(l.subtypes));
  const indoor = indoorPhrase || arenaInName || arenaCategory;
  if (!outdoor && !indoor) return null;
  if (outdoor && indoor) {
    const explicitIndoor = /\bindoor\b/i.test(text) && indoorPhrase;
    return explicitIndoor ? 'Indoor and outdoor' : 'Outdoor';
  }
  return outdoor ? 'Outdoor' : 'Indoor';
}

/** Google subtypes other than the primary category, in listing order. */
function listedAs(l) {
  if (!l.subtypes) return [];
  const category = String(l.category || '').trim().toLowerCase();
  const seen = new Set();
  const out = [];
  for (const part of String(l.subtypes).split(',')) {
    const name = part.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (key === category || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/** http(s) website from the listing, or null. Never guessed. */
function officialWebsite(value) {
  const raw = String(value || '').trim();
  if (!/^https?:\/\//i.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return raw;
  } catch {
    return null;
  }
}

/** Known hours only. Days the listing leaves blank are omitted, not labeled. */
function hoursSummary(l) {
  const groups = groupedHours(l.hours).filter((g) => g.value && g.value !== 'Not listed');
  if (!groups.length) return '';
  return groups.map((g) => `${g.label} ${g.value}`).join('; ');
}

/* Google's 1-4 price level, or a literal "$" to "$$$$" / inexpensive-style
   level stored on the listing. Prose and missing fields are not a price. */
const PRICE_LEVEL_RANGE = { 1: '$', 2: '$$', 3: '$$$', 4: '$$$$' };
const PRICE_LEVEL_WORDS = { inexpensive: '$', moderate: '$$', expensive: '$$$', 'very expensive': '$$$$' };

function priceInfo(l) {
  const raw = l.priceRange ?? l.priceLevel ?? l.price_level;
  if (raw == null || raw === '') return null;
  if (typeof raw === 'number' && PRICE_LEVEL_RANGE[raw]) {
    return { label: PRICE_LEVEL_RANGE[raw], range: PRICE_LEVEL_RANGE[raw] };
  }
  const text = String(raw).trim();
  if (/^\${1,4}$/.test(text)) return { label: text, range: text };
  const mapped = PRICE_LEVEL_WORDS[text.toLowerCase()];
  if (mapped) return { label: text, range: mapped };
  if (/^[1-4]$/.test(text)) {
    const range = PRICE_LEVEL_RANGE[Number(text)];
    return { label: range, range };
  }
  return null;
}

/** Google "about" attributes marked true, except payment methods. */
function amenityNames(l) {
  if (!l.about || typeof l.about !== 'object') return [];
  const seen = new Set();
  const names = [];
  for (const [group, values] of Object.entries(l.about)) {
    if (/^payments?$/i.test(group) || !Array.isArray(values)) continue;
    for (const value of values) {
      const name = String(value || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      names.push(name);
    }
  }
  return names;
}

function rinkDetailsHtml(l) {
  const website = officialWebsite(l.website);
  const phone = String(l.phone || '').trim();
  const hours = enrichmentFor(l)?.hours?.summary || hoursSummary(l);
  const price = priceInfo(l);
  const amenities = amenityNames(l);
  const subtypes = listedAs(l);
  const setting = iceSettingLabel(l);
  const rows = [];
  if (setting) rows.push(['Setting', esc(setting)]);
  if ((l.features || []).includes('Seasonal rink')) rows.push(['Season', 'Seasonal']);
  if (l.category) rows.push(['Type', esc(l.category)]);
  if (subtypes.length) rows.push(['Listed as', esc(subtypes.join(', '))]);
  const tel = telHref(phone);
  if (phone) rows.push(['Phone', tel ? `<a href="${attr(tel)}">${esc(phone)}</a>` : esc(phone)]);
  if (website) rows.push(['Website', `<a href="${attr(website)}" target="_blank" rel="nofollow noopener noreferrer">${esc(prettyDomain(website))}</a>`]);
  if (hours) rows.push(['Hours', esc(hours)]);
  if (price) rows.push(['Price', esc(price.label)]);
  if (amenities.length) rows.push(['Amenities', esc(amenities.join(', '))]);
  if (!rows.length && !DATA_DATE_LABEL) return '';
  const facts = rows.length
    ? `<dl class="fact-list">\n${rows.map(([dt, dd]) => `        <div><dt>${dt}</dt><dd>${dd}</dd></div>`).join('\n')}\n      </dl>`
    : '';
  const note = DATA_DATE_LABEL ? `<p class="data-note">Data last updated ${esc(DATA_DATE_LABEL)}.</p>` : '';
  return `<section class="rink-details" aria-labelledby="rink-details-heading">
      <h2 id="rink-details-heading">Rink details</h2>
      ${facts}
      ${note}
    </section>`;
}

function ratingBars(l) {
  const r = l.reviewsPerScore;
  if (!r) return '';
  const total = [1, 2, 3, 4, 5].reduce((s, k) => s + (r[k] || 0), 0);
  if (!total) return '';
  return `<div class="rating-bars" aria-label="Google rating breakdown">
${[5, 4, 3, 2, 1].map((k) => `  <div class="bar-row"><span>${k} star</span><span class="bar"><span style="width:${((r[k] || 0) / total * 100).toFixed(1)}%"></span></span><span>${num(r[k] || 0)}</span></div>`).join('\n')}
</div>`;
}

/* Two guides per rink. The pool follows the rink's own feature tags, and the
   pair is rotated by slug so the same rink always links the same posts. */
const RINK_GUIDE_POOLS = [
  { test: (features) => features.has('Hockey'), slugs: ['figure-skates-vs-hockey-skates', 'how-to-stop-on-ice-skates', 'how-often-to-sharpen-ice-skates'] },
  { test: (features) => features.has('Figure skating'), slugs: ['how-should-ice-skates-fit', 'figure-skates-vs-hockey-skates', 'how-to-ice-skate-for-beginners'] },
  { test: (features) => features.has('Skating lessons'), slugs: ['how-to-ice-skate-for-beginners', 'how-much-does-ice-skating-cost', 'how-should-ice-skates-fit'] },
  { test: (features) => features.has('Outdoor rink') || features.has('Seasonal rink'), slugs: ['what-to-wear-ice-skating', 'is-pond-ice-safe-to-skate-on', 'how-much-does-ice-skating-cost'] },
  { test: (features) => features.has('Good for kids'), slugs: ['ice-skating-with-kids', 'what-to-wear-ice-skating', 'how-to-ice-skate-for-beginners'] },
  { test: (features) => features.has('Indoor rink'), slugs: ['how-indoor-ice-rinks-work', 'what-to-wear-ice-skating', 'public-skating-sessions-explained'] },
];
const GENERAL_GUIDE_SLUGS = ['how-to-ice-skate-for-beginners', 'what-to-wear-ice-skating', 'how-much-does-ice-skating-cost', 'public-skating-sessions-explained'];

function guidesForRink(l) {
  const features = new Set(l.features || []);
  const pool = RINK_GUIDE_POOLS.find((rule) => rule.test(features));
  const posts = (pool ? pool.slugs : GENERAL_GUIDE_SLUGS).map((slug) => postBySlug.get(slug)).filter(Boolean);
  if (posts.length <= 2) return posts;
  const start = seededHash(`related-guides|${l.slug || l.id || l.url}`) % posts.length;
  return [0, 1].map((step) => posts[(start + step) % posts.length]);
}

function nearestMetroHub(l) {
  const hubs = topics.metroHubs || [];
  let best = null;
  for (const hub of hubs) {
    const miles = distanceMiles(hub.lat, hub.lng, l.lat, l.lng);
    if (miles > METRO_RADIUS_MILES) continue;
    if (!best || miles < best.miles || (miles === best.miles && hub.slug < best.hub.slug)) best = { hub, miles };
  }
  if (best) return best.hub;
  const city = String(l.city || '').toLowerCase();
  return hubs.find((hub) => hub.state === l.state && hub.name.toLowerCase() === city) || null;
}

/** "Compare nearby rinks": a short list right under a rink's hours. */
function compareNearbyHtml(l, items, statePeers) {
  if (!items.length) return '';
  const rows = items.map((x) => {
    const o = x.l;
    const dist = x.miles < 1 ? 'under 1 mi' : `${Math.round(x.miles)} mi`;
    const rating = o.rating ? ` <span aria-hidden="true">&middot;</span> ${o.rating.toFixed(1)} stars (${num(o.reviews || 0)})` : '';
    const hrs = o.hours && Object.values(o.hours).some(Boolean) ? ' <span aria-hidden="true">&middot;</span> hours listed' : '';
    return `      <li><a href="${o.url}">${esc(o.name)}</a> <span class="cmp-meta">${esc(o.city)}, ${esc(o.stateCode)} <span aria-hidden="true">&middot;</span> ${dist}${rating}${hrs}</span></li>`;
  }).join('\n');
  return `<section class="compare-nearby" aria-labelledby="compare-nearby-h">
    <h2 id="compare-nearby-h">Compare nearby rinks</h2>
    <p>The ${items.length === 1 ? 'closest rink' : `${items.length} closest rinks`} to ${esc(l.name)} that Google lists as open for business:</p>
    <ol class="compare-list">
${rows}
    </ol>
    <p class="compare-more"><a href="${statePath(l.state)}">Compare all ${statePeers} rinks in ${esc(l.state)}</a></p>
  </section>`;
}

/** Names that already say ice or skating do not need those words forced into the title. */
function saysIceSkating(name) {
  return /\b(ice|skating|skates?)\b/i.test(name || '');
}

/** Rink names that more than one listing shares; their titles add the city so every title stays unique. */
const sharedNames = (() => {
  const counts = new Map();
  for (const o of listings) counts.set(o.name.toLowerCase(), (counts.get(o.name.toLowerCase()) || 0) + 1);
  return new Set([...counts].filter(([, n]) => n > 1).map(([k]) => k));
})();

/**
 * Rink titles lead with practical visitor details when the dataset has them:
 * a sourced admission price, hours, or both. Weak suffixes such as
 * ": Reviews" and ": Public Skate" are not used. Custom notes can still set
 * a title. Names shared by several rinks add the city so titles stay unique.
 */
function rinkPageTitle(l, where) {
  const note = noteFor(l);
  if (note?.title) return note.title;
  const sameCity = nameCityCounts.get(`${l.name.toLowerCase()}|${l.city}|${l.state}`) > 1 && l.street;
  const label = sameCity ? `${l.name}, ${l.street}` : sharedNames.has(l.name.toLowerCase()) ? `${l.name}, ${l.city}` : l.name;
  const labelShort = sameCity ? `${l.name}, ${l.street}` : sharedNames.has(l.name.toLowerCase()) ? `${l.name}, ${l.stateCode}` : l.name;
  const hasHours = Boolean(l.hours && Object.values(l.hours).some(Boolean));
  const price = priceFor(l);
  const admission = price?.admission ? String(price.admission).match(/\$\d+(?:\.\d{2})?/) : null;
  const priceBit = admission ? admission[0] : '';
  const candidates = [];
  for (const name of [label, labelShort, l.name]) {
    if (priceBit && hasHours) candidates.push(`${name}: ${priceBit} Skate, Hours`);
    if (priceBit) candidates.push(`${name}: ${priceBit} Admission`);
    if (hasHours) candidates.push(`${name}: Hours in ${l.city}`);
    candidates.push(`${name} in ${l.city}, ${l.stateCode}`, `${name}, ${l.stateCode}`, name);
  }
  candidates.push(`${l.name}, ${where}`, `${l.name}, ${l.stateCode}`, l.name);
  return fitTitle(...candidates);
}

function rinkPageDescription(l, where, reviewLead, reviewLeadShort, iceLead) {
  const note = noteFor(l);
  if (note?.description) return note.description;
  const price = priceFor(l);
  const hoursBit = l.hours ? 'hours' : '';
  const priceBit = price?.admission ? `${price.admission} admission` : '';
  const practical = [priceBit, hoursBit].filter(Boolean).join(', ');
  return fitDescription(
    [
      practical ? `${l.name} in ${l.city}, ${l.stateCode}: ${practical}. Address, phone and directions. Confirm session times before you go.` : null,
      reviewLead,
      reviewLeadShort,
      iceLead,
      `${l.name} in ${where}: ${l.hours ? 'opening hours, ' : ''}${l.rating ? `${l.rating.toFixed(1)}-star rating from ${num(l.reviews || 0)} Google ${plural(l.reviews || 0, 'review', 'reviews')}` : 'Google listing'}, address, phone and directions.`,
      `${l.name}, ${where}: ${l.hours ? 'hours, ' : ''}${l.rating ? `${l.rating.toFixed(1)}-star Google rating` : 'Google listing'}, address, phone and directions.`,
      `${l.name}, ${l.stateCode}: ${l.hours ? 'hours, ' : ''}rating, address and directions.`,
      `${l.name}: hours, rating and directions.`,
    ].filter(Boolean),
    ['Plus nearby ice rinks.', 'Check before you skate.', `Updated ${YEAR}.`]
  );
}

function nearbyRelatedLinks(l) {
  const links = [];
  const metro = nearestMetroHub(l);
  if (metro) links.push({ href: metro.path, label: `Ice skating near ${metro.name}` });
  links.push({ href: statePath(l.state), label: `Ice skating rinks in ${l.state}` });
  links.push({ href: cityPath(l.state, l.city), label: `Ice skating in ${l.city}, ${l.stateCode}` });
  for (const post of guidesForRink(l)) links.push({ href: post.path, label: post.meta.h1 || post.meta.title });
  const note = noteFor(l);
  if (note?.extraLinks) links.unshift(...note.extraLinks);
  return uniqueLinks(links);
}

for (const l of listings) {
  const path = l.url;
  const place = `${l.city}, ${l.stateCode}`;
  const dupe = nameCityCounts.get(`${l.name.toLowerCase()}|${l.city}|${l.state}`) > 1;
  const where = dupe && l.street ? `${l.street}, ${place}` : place;
  const peers = byState.get(l.state);
  const cityItems = byCity.get(`${l.state}|${l.city}`);
  // Compare block: the 3 closest rinks Google lists as operating, so a visitor
  // who landed on one rink has a next page to open (rink landings averaged
  // 1.05 pages per session in the 28 days to Dec 18, the site 1.32).
  const compareNearby = nearestListings(l.lat, l.lng, 40, new Set([l.slug]), 60)
    .filter((x) => x.l.status === 'OPERATIONAL')
    .slice(0, 3);
  const compareSlugs = new Set(compareNearby.map((x) => x.l.slug));
  const nearby = nearestListings(l.lat, l.lng, 9, new Set([l.slug]), 60)
    .filter((x) => !compareSlugs.has(x.l.slug))
    .slice(0, 6);
  const note = noteFor(l);
  const enr = renderEnrichment(l);
  const iceLead = saysIceSkating(l.name)
    ? null
    : `${l.name} is an ice skating rink in ${l.city}, ${l.stateCode}. ${l.rating ? `${l.rating.toFixed(1)} stars from ${num(l.reviews || 0)} Google reviews` : 'See the Google listing'}, with the address, phone and directions.`;
  // S4: review queries such as "bayville winter wonderland reviews" (87
  // impressions, position 11.2, 0 clicks in the window ending 2026-12-10)
  // were getting a lede with no score. The rating sat lower in the body.
  // Put it in the default lede and at the front of the default description.
  // Custom notes keep their own lede and description. Do not add "public
  // skate hours" from the Google weekly string.
  const reviewLead = l.rating
    ? `Rated ${l.rating.toFixed(1)} from ${num(l.reviews || 0)} Google reviews. ${l.name} in ${l.city}, ${l.stateCode}: ice skating hours, address and directions.`
    : null;
  const reviewLeadShort = l.rating
    ? `${l.name}: ${l.rating.toFixed(1)} stars from ${num(l.reviews || 0)} Google reviews. Ice skating in ${l.stateCode}.`
    : null;
  const defaultLede = l.rating
    ? `${cap(venueNoun(l))} in ${place}, rated ${l.rating.toFixed(1)} out of 5 from ${num(l.reviews || 0)} Google ${plural(l.reviews || 0, 'review', 'reviews')}.`
    : `${cap(venueNoun(l))} in ${place}`;

  const meta = {
    path,
    title: rinkPageTitle(l, where),
    description: rinkPageDescription(l, where, reviewLead, reviewLeadShort, iceLead),
    h1: l.name,
    lede: note?.lede ? esc(note.lede) : esc(defaultLede),
    layout: 'wide',
    nav: 'states',
    ogType: 'place',
    featuredState: l.state,
    featuredExclude: l.slug,
    trail: [
      { label: 'States', href: '/states/' },
      { label: l.state, href: statePath(l.state) },
      { label: l.city, href: cityPath(l.state, l.city) },
      { label: l.name },
    ],
  };

  const address = l.fullAddress || [l.street, place, l.postalCode].filter(Boolean).join(', ');
  const hoursTable = l.hours
    ? `<table class="hours-table"><tbody>${DAYS.map((d) => `<tr><th scope="row">${cap(d)}</th><td>${l.hours[d] ? esc(l.hours[d]) : '<span class="missing">Not listed</span>'}</td></tr>`).join('')}</tbody></table>`
    : '<p class="missing">Opening hours are not listed for this rink. Call or check its website before you go.</p>';
  const attrs = l.about ? Object.entries(l.about).filter(([g]) => !/^payments?$/i.test(g)) : [];
  const payments = l.about ? Object.entries(l.about).filter(([g]) => /^payments?$/i.test(g)).flatMap(([, v]) => v) : [];

  const faqItems = [
    { q: `Where is ${l.name}?`, a: note?.whereFaq || (l.street || l.fullAddress ? `${l.name} is at ${address}.` : `${l.name} is in ${place}. Its street address is not listed in our data, so use the directions link or the map to find it.`) },
    {
      q: `What are ${l.name}'s hours?`,
      a: note?.hoursFaq || (l.hours
        ? `Its Google listing shows: ${groupedHours(l.hours).map((g) => `${g.label} ${g.value}`).join('; ')}. Public skate sessions run within those hours and change often, so check the rink's schedule.`
        : `Hours are not listed for ${l.name}. Call the rink or check its website before you go.`),
    },
    { q: `What is ${l.name}'s phone number?`, a: note?.phoneFaq || (l.phone ? `The listed phone number is ${l.phone}.` : `No phone number is listed for ${l.name}.`) },
    {
      q: `How is ${l.name} rated?`,
      a: l.rating ? `${l.rating.toFixed(1)} out of 5 on Google, from ${num(l.reviews || 0)} ${plural(l.reviews || 0, 'review', 'reviews')} as of ${DATA_DATE_LABEL}.` : `${l.name} has no Google rating on file yet.`,
    },
    ...(note?.extraFaqs || []),
    ...(enr?.faqs || []),
  ];
  const rinkPrice = priceFor(l);
  if (rinkPrice?.admission) {
    faqItems.push({
      q: `How much does it cost to skate at ${l.name}?`,
      a: `The rink's own website, checked ${prettyDate(rinkPrice.checked)}, lists admission ${rinkPrice.admission}${rinkPrice.rental ? ` and skate rental ${rinkPrice.rental}` : ''}. Confirm the current price before you go.`,
    });
  } else {
    faqItems.push({
      q: `How much does it cost to skate at ${l.name}?`,
      a: `No admission price is stored for ${l.name}. This page does not estimate prices. Call the rink or check its website.`,
    });
  }
  if ((l.features || []).includes('Skating lessons')) {
    faqItems.push({
      q: `Does ${l.name} offer skating lessons?`,
      a: `Its Google listing mentions skating lessons. Ask the rink for the current class schedule and age groups.`,
    });
  }
  if ((l.features || []).includes('Indoor rink') || (l.features || []).includes('Outdoor rink') || (l.features || []).includes('Seasonal rink')) {
    const tags = ['Indoor rink', 'Outdoor rink', 'Seasonal rink'].filter((f) => (l.features || []).includes(f));
    faqItems.push({
      q: `Is ${l.name} indoor or outdoor?`,
      a: `The Google listing tags it as ${joinNatural(tags.map((f) => f.toLowerCase()))}. Confirm the ice is open on the day you plan to skate.`,
    });
  }

  const body = `<div class="detail-grid">
  <div class="detail-main">
    <figure class="detail-hero">
      ${listingImage(l, { size: 'hero', className: 'detail-hero-img', eager: true })}
      ${photoCaption(l)}
    </figure>
    ${l.status === 'CLOSED_TEMPORARILY' && !note?.suppressClosedNotice ? `<div class="notice"><p><strong>Temporarily closed.</strong> Google currently marks ${esc(l.name)} as temporarily closed. Seasonal rinks often show this between seasons. Check with the rink before you go.</p></div>` : ''}
    <p class="entry-rating">${ratingHtml(l)}${l.reviews ? ` <span class="entry-reviews">${num(l.reviews)} Google ${plural(l.reviews, 'review', 'reviews')}</span>` : ''}</p>
    ${badgesHtml(l, { why: true })}
    ${socialLinksHtml(l)}
    ${chipsHtml(l, l.state)}
    ${rinkDetailsHtml(l)}
    ${listingMinimapHtml(l, { esc, attr })}
    ${note?.extraHtml || ''}
    ${enr?.html || ''}
    <h2>About ${esc(l.name)}</h2>
    <div class="prose">${summaryHtml(l, peers)}</div>
    <div class="prose">${rinkPlanningHtml(l, { cityCount: cityItems.length, stateCount: peers.length, nearby: nearestListings(l.lat, l.lng, 1, new Set([l.slug]), 80), price: priceFor(l) ? { ...priceFor(l), checked: prettyDate(priceFor(l).checked) } : null, esc, hoursSummary: enrichmentFor(l)?.hours?.summary || hoursSummary(l) })}</div>
    ${renderAdSlot('s350', 'mid')}
    ${enr?.hoursSummary ? '' : `<h2>Hours of operation</h2>
    ${hoursTable}
    <p class="data-note">${l.hoursSource === 'operator' ? 'Hours above are the operator public skate schedule. Public skate sessions, hockey and lessons share the ice, so confirm session times with the rink.' : `Hours from the rink's Google listing as of ${DATA_DATE_LABEL}. Public skate sessions, hockey and lessons share the ice, so confirm session times with the rink.`}</p>
    ${note?.hoursCaution ? `<p class="data-note">${esc(note.hoursCaution)}</p>` : ''}`}
    ${compareNearbyHtml(l, compareNearby, peers.length)}
    ${l.rating && l.reviewsPerScore ? `<h2>Rating breakdown</h2>\n    ${ratingBars(l)}` : ''}
    ${(l.reviewTags || []).length ? `<h2>What reviewers mention</h2>
    <p>Google groups reviews of ${esc(l.name)} by topic. These are the topics, not quotes:</p>
    <div class="chip-row">${l.reviewTags.map((t) => `<span class="chip chip-static">${esc(t)}</span>`).join('')}</div>` : ''}
    ${attrs.length || payments.length ? `<h2>From the Google listing</h2>
    <ul class="attr-list">
${attrs.map(([g, v]) => `      <li><b>${esc(g)}:</b> ${esc(v.join(', '))}</li>`).join('\n')}
${payments.length ? `      <li><b>Payments:</b> ${esc(payments.join(', '))}</li>` : ''}
    </ul>` : ''}
    <div class="prose">${faqBlock(faqItems)}</div>
    ${listingStayHtml(l, { esc, attr })}
    ${nearby.length ? `<h2>Other ice rinks near ${esc(l.name)}</h2>
    <div class="card-grid">
${nearby.map((x) => renderCard(x.l, { miles: x.miles })).join('\n')}
    </div>
    ${renderAdSlot('s350', 'end')}` : ''}
    <section aria-labelledby="nearby-related">
      <h2 id="nearby-related">Nearby and related</h2>
      ${plainLinkList(nearbyRelatedLinks(l))}
    </section>
    <p class="crumb-links">${cityItems.length > 1 ? `<a href="${cityPath(l.state, l.city)}">All ${cityItems.length} rinks in ${esc(l.city)}</a> <span aria-hidden="true">&middot;</span> ` : `<a href="${cityPath(l.state, l.city)}">Ice skating in ${esc(l.city)}</a> <span aria-hidden="true">&middot;</span> `}<a href="${statePath(l.state)}">All ${peers.length} rinks in ${esc(l.state)}</a> <span aria-hidden="true">&middot;</span> <a href="${mapStatePath(l.state)}?focus=${attr(l.slug)}">See it on the map</a></p>
  </div>
  <aside class="detail-side">
    <div class="card side-card">
      <h2 class="side-title">Visit ${esc(l.name)}</h2>
      <dl class="fact-list">
        ${contactFacts(l)}
        <div><dt>City</dt><dd><a href="${cityPath(l.state, l.city)}">${esc(l.city)}</a>, <a href="${statePath(l.state)}">${esc(l.state)}</a></dd></div>
        ${l.reviewsUrl ? `<div><dt>Reviews</dt><dd><a href="${attr(l.reviewsUrl)}" target="_blank" rel="nofollow noopener noreferrer">Read on Google</a></dd></div>` : ''}
      </dl>
      ${listingActions(l, 'side')}
    </div>
    <p class="side-note">Listing details come from public business data and can go out of date. <a href="/contact/">Report a correction</a>.</p>
    ${l.verified ? '' : `<p class="side-note verified-claim">Own or manage this rink? <a href="${VERIFIED_PAGE_PATH}?rink=${attr(l.slug)}">Get verified</a></p>`}
  </aside>
</div>`;

  const hoursSpec = openingHoursSpec(l.hours);
  const website = officialWebsite(l.website);
  const price = priceInfo(l);
  const amenities = amenityNames(l);
  const pageUrl = SITE_URL + path;
  const jsonld = [
    {
      '@type': 'IceSkatingRink',
      '@id': `${pageUrl}#rink`,
      name: l.name,
      // The page on this site stays the entity id and mainEntityOfPage.
      // When the listing has its own site, that site is url and sameAs.
      mainEntityOfPage: pageUrl,
      url: website || pageUrl,
      address: {
        '@type': 'PostalAddress',
        ...(l.street ? { streetAddress: l.street } : {}),
        addressLocality: l.city,
        addressRegion: l.stateCode,
        ...(l.postalCode ? { postalCode: l.postalCode } : {}),
        addressCountry: 'US',
      },
      geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng },
      ...(l.phone ? { telephone: l.phone } : {}),
      ...(website ? { sameAs: [website] } : {}),
      ...(l.mapsUrl ? { hasMap: l.mapsUrl } : {}),
      ...(enr?.openingHoursSpec?.length
        ? { openingHoursSpecification: enr.openingHoursSpec }
        : hoursSpec && hoursSpec.length && !note?.suppressOpeningHours
          ? { openingHoursSpecification: hoursSpec.map((spec) => ({
              ...spec,
              ...(l.hoursValidFrom ? { validFrom: l.hoursValidFrom } : {}),
              ...(l.hoursValidThrough ? { validThrough: l.hoursValidThrough } : {}),
            })) }
          : {}),
      ...(price ? { priceRange: price.range } : {}),
      ...(amenities.length ? {
        amenityFeature: amenities.map((name) => ({
          '@type': 'LocationFeatureSpecification',
          name,
          value: true,
        })),
      } : {}),
    },
    faqJsonLd(faqItems),
  ];
  writePage(path, render(meta, withBottomAd(body), { jsonld }));
  addToSitemap(path, '0.6', DATA_DATE);
}

/* --- /find/ feature pages ------------------------------------------------- */

/**
 * "Outdoor ice skating near me" (437 impressions, position 9.7) and "indoor
 * ice skating near me" (144 impressions, position 7.3) land on these find
 * pages. The titles said "Ice Rinks" and never "ice skating".
 */
function findQueryLabel(cat) {
  if (cat.slug === 'outdoor-ice-rinks') return 'Outdoor Ice Skating';
  if (cat.slug === 'indoor-ice-rinks') return 'Indoor Ice Skating';
  // "ice skating classes near me" was 1,153 impressions, 0 clicks, position
  // 7.9, almost all of it on these pages while the title said "Lessons".
  if (cat.slug === 'ice-skating-lessons') return 'Ice Skating Classes';
  // "holiday ice skating near me" and "christmas ice skating near me" were
  // landing on these seasonal tag pages while the title said "Seasonal Ice
  // Rinks". The tag is still the seasonal Google wording, not a holiday calendar.
  if (cat.slug === 'seasonal-ice-rinks') return 'Holiday Ice Skating';
  return null;
}

const CLASSES_NOTE = '<p>People searching for ice skating classes near them usually mean a learn-to-skate or group class. A rink is listed only when its own Google listing mentions lessons, classes, or a skating school.</p>';

/**
 * S11: "ice skating classes near me" still lands on these state pages at
 * positions 7 to 9 with 0 clicks (Maryland 395 impressions at 7.1, Michigan
 * 402 at 8.6, in the window ending 2026-12-12). S8 put "Ice Skating Classes"
 * in the title. The description still named no city. Name the cities the
 * way state hubs do. Ties stay alphabetical. This is not a class schedule.
 */
function lessonCityRows(items) {
  const counts = new Map();
  for (const listing of items) counts.set(listing.city, (counts.get(listing.city) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function lessonCityDescription(stateName, items) {
  const rows = lessonCityRows(items);
  const k = items.length;
  const leads = [];
  for (const n of [3, 2, 1]) {
    if (rows.length < n) continue;
    const where = joinNatural(rows.slice(0, n).map(([city]) => city));
    leads.push(
      `Ice skating classes near you in ${stateName}: ${where}. ${k} listings whose Google text mentions lessons or a skating school.`,
      `Find ice skating classes near you in ${stateName}, including ${where}. ${k} rinks tagged from their own listings.`,
    );
  }
  leads.push(`Ice skating classes near you in ${stateName}. ${k} listings mention lessons or a skating school in the Google text.`);
  return fitDescription(leads, ['Confirm the class is open.', 'Not a class schedule.', 'Check before you go.', `Updated ${YEAR}.`]);
}

function lessonCityParagraph(stateName, items) {
  const rows = lessonCityRows(items);
  if (!rows.length) return '';
  const shown = rows.slice(0, 3);
  const where = joinNatural(shown.map(([city, n]) => `${city} (${n})`));
  const tied = shown.every(([, n]) => n === shown[0][1]);
  const lead = tied
    ? `The first cities on this list, alphabetical where the counts tie, are ${where}.`
    : `${shown[0][0]} has the most of these listings (${shown[0][1]}). Also named here: ${joinNatural(shown.slice(1).map(([city, n]) => `${city} (${n})`)) || 'no other city'}.`;
  return `<p>In ${esc(stateName)}, ${items.length} ${plural(items.length, 'listing mentions', 'listings mention')} lessons, classes, or a skating school. They are in ${rows.length} ${plural(rows.length, 'city', 'cities')}. ${esc(lead)} That count is not a class schedule.</p>`;
}

/**
 * S13: "indoor ice skating" was 259 impressions at position 9.5 with 1 click
 * in the 28 days to 2026-12-21, and "indoor ice skating near me" was 221 at
 * 8.2. S7 already put "Indoor Ice Skating" in the title. State indoor
 * descriptions still named no city. Name the cities with the most indoor
 * tags, the same way S11 named lesson cities. The tag is still the Google
 * wording, not a public-skate calendar.
 */
function indoorCityDescription(stateName, items) {
  const rows = lessonCityRows(items);
  const k = items.length;
  const leads = [];
  for (const n of [3, 2, 1]) {
    if (rows.length < n) continue;
    const where = joinNatural(rows.slice(0, n).map(([city]) => city));
    leads.push(
      `Indoor ice skating near you in ${stateName}: ${where}. ${k} listings tagged indoor from their own Google text.`,
      `Find indoor ice skating near you in ${stateName}, including ${where}. ${k} rinks with hours, phones and addresses.`,
    );
  }
  leads.push(`Indoor ice skating near you in ${stateName}. ${k} listings are tagged indoor from their own Google text.`);
  return fitDescription(leads, ['Confirm public skate is on.', 'Not a session calendar.', 'Check before you go.', `Updated ${YEAR}.`]);
}

function indoorCityParagraph(stateName, items) {
  const rows = lessonCityRows(items);
  if (!rows.length) return '';
  const shown = rows.slice(0, 3);
  const where = joinNatural(shown.map(([city, n]) => `${city} (${n})`));
  const tied = shown.every(([, n]) => n === shown[0][1]);
  const lead = tied
    ? `The first cities on this list, alphabetical where the counts tie, are ${where}.`
    : `${shown[0][0]} has the most of these listings (${shown[0][1]}). Also named here: ${joinNatural(shown.slice(1).map(([city, n]) => `${city} (${n})`)) || 'no other city'}.`;
  return `<p>In ${esc(stateName)}, ${items.length} ${plural(items.length, 'listing is', 'listings are')} tagged indoor. They are in ${rows.length} ${plural(rows.length, 'city', 'cities')}. ${esc(lead)} A rink can be open for hockey or lessons when public skating is not on the ice.</p>`;
}

/**
 * S14: "outdoor ice skating near me" was 511 impressions at position 8.7 with
 * 3 clicks in the 28 days to 2026-12-21. Illinois outdoor was 523 impressions
 * at position 30.0. S7 already put "Outdoor Ice Skating" in the title. State
 * outdoor descriptions still named no city. Name the cities with the most
 * outdoor tags, the same way S13 named indoor cities. The tag is still the
 * Google wording, not a weather-checked ice list.
 */
function outdoorCityDescription(stateName, items) {
  const rows = lessonCityRows(items);
  const k = items.length;
  const leads = [];
  for (const n of [3, 2, 1]) {
    if (rows.length < n) continue;
    const where = joinNatural(rows.slice(0, n).map(([city]) => city));
    leads.push(
      `Outdoor ice skating near you in ${stateName}: ${where}. ${k} listings tagged outdoor from their own Google text.`,
      `Find outdoor ice skating near you in ${stateName}, including ${where}. ${k} rinks with hours, phones and addresses.`,
    );
  }
  leads.push(`Outdoor ice skating near you in ${stateName}. ${k} listings are tagged outdoor from their own Google text.`);
  return fitDescription(leads, ['Confirm the ice is open.', 'Weather can close outdoor ice.', 'Check before you go.', `Updated ${YEAR}.`]);
}

function outdoorCityParagraph(stateName, items) {
  const rows = lessonCityRows(items);
  if (!rows.length) return '';
  const shown = rows.slice(0, 3);
  const where = joinNatural(shown.map(([city, n]) => `${city} (${n})`));
  const tied = shown.every(([, n]) => n === shown[0][1]);
  const lead = tied
    ? `The first cities on this list, alphabetical where the counts tie, are ${where}.`
    : `${shown[0][0]} has the most of these listings (${shown[0][1]}). Also named here: ${joinNatural(shown.slice(1).map(([city, n]) => `${city} (${n})`)) || 'no other city'}.`;
  return `<p>In ${esc(stateName)}, ${items.length} ${plural(items.length, 'listing is', 'listings are')} tagged outdoor. They are in ${rows.length} ${plural(rows.length, 'city', 'cities')}. ${esc(lead)} Outdoor ice depends on the weather, so a tagged rink can be closed on a mild day.</p>`;
}

/**
 * Dec 19, 2026: "ice skating classes near me" is 501 impressions at position
 * 9.0 with 0 clicks on the Michigan lessons page (Nov 19 to Dec 16), and 200
 * at 7.2 on Maryland. Michigan lists only 4 lesson-tagged rinks out of 116.
 * A searcher who lands here wants a class nearby, so name the open indoor
 * rinks that do not mention classes in their listing as places to ask, and
 * say plainly that they are not confirmed class providers.
 */
function lessonAskSection(stateName, tagged) {
  const taggedIds = new Set(tagged.map((l) => l.url));
  const ask = rank((byState.get(stateName) || []).filter((l) =>
    !taggedIds.has(l.url) && !inactiveReason(l) && (l.features || []).includes('Indoor rink')));
  if (!ask.length) return '';
  // The import has a few doubles such as "Buhr Park" and "Buhr Park Ice Arena"
  // in the same city. Keep the first (higher ranked) one.
  const norm = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const shown = [];
  for (const l of ask) {
    if (shown.length >= 12) break;
    if (shown.some((x) => x.city === l.city && (norm(x.name).startsWith(norm(l.name)) || norm(l.name).startsWith(norm(x.name))))) continue;
    shown.push(l);
  }
  return `<h2>Other indoor rinks in ${esc(stateName)} to ask about classes</h2>
<p>These ${shown.length} indoor ${plural(shown.length, 'rink', 'rinks')} ${shown.length === 1 ? 'is' : 'are'} the highest rated in ${esc(stateName)} that we have not tagged for lessons, because ${shown.length === 1 ? 'its' : 'their'} own Google ${plural(shown.length, 'listing does', 'listings do')} not mention classes or a skating school. That does not mean ${shown.length === 1 ? 'it has' : 'they have'} none. Call or check the rink's site and ask about learn-to-skate or group classes for your age group before you sign up.</p>
<ul class="link-grid">
${shown.map((l) => `  <li><a href="${l.url}">${esc(l.name)}</a> <span>${esc(l.city)}${l.rating ? ` &middot; ${l.rating.toFixed(1)}` : ''}</span></li>`).join('\n')}
</ul>
${ask.length > shown.length ? `<p>See <a href="${findStatePath(categories.find((c) => c.slug === 'indoor-ice-rinks'), stateName)}">every indoor rink in ${esc(stateName)}</a>, ranked by Google reviews.</p>` : ''}`;
}

const findCounts = categories.map((c) => ({ c, n: featureCount(listings, c) }));

for (const { c: cat, n } of findCounts) {
  if (!n) continue;
  const items = rank(listings.filter((l) => hasFeature(l, cat)));
  const states = stateNames.map((s) => ({ s, n: featureCount(byState.get(s), cat) })).filter((x) => x.n);
  const path = findPath(cat);
  const top = items.slice(0, 25);
  const queryLabel = findQueryLabel(cat);
  const meta = {
    path,
    title: queryLabel
      ? fitTitle(`${queryLabel} Near Me: ${n} Ranked (${YEAR})`, `${queryLabel} Near Me: ${n} Ranked`, `${queryLabel} Near Me`)
      : fitTitle(`${cat.name} Near Me: ${n} Ranked (${YEAR})`, `${cat.name} Near Me: ${n} Ranked`, `${cat.name} Near Me`),
    description: queryLabel
      ? fitDescription(
        [
          `${queryLabel} near you: ${num(n)} ${cat.plural} across ${states.length} states, ranked by Google reviews, with hours, phones and directions.`,
          `${queryLabel} near you. ${num(n)} listings across ${states.length} states, with hours, phone numbers and directions.`,
          `Find ${queryLabel.toLowerCase()} near you. ${num(n)} listings, with hours and directions.`,
        ],
        [`Updated ${YEAR}.`, 'Confirm the ice is open.', 'Free to use.', 'Check before you go.']
      )
      : fitDescription(
        `Find ${cat.plural} near you: ${num(n)} across ${states.length} ${plural(states.length, 'state', 'states')}, ranked by Google reviews, with hours, phone numbers and directions.`,
        [`Updated ${YEAR}.`, 'Free to use.', 'Check hours before you go.', 'Browse by state.', 'Plan your next skate.']
      ),
    h1: queryLabel ? `${queryLabel} Near Me` : `${cat.name} Near Me`,
    lede: `${num(n)} ${cat.plural} across ${states.length} ${plural(states.length, 'state', 'states')}, ranked by Google reviews. ${esc(cat.intro)}`,
    layout: 'wide',
    adAfterIntro: true,
    nav: 'find',
    trail: [{ label: 'Find', href: '/find/' }, { label: cat.name }],
  };
  const findFacts = collectPlaceFacts(items, { priceFor, isClosed });
  const findFaq = [
    { q: `How many ${cat.plural} do you list?`, a: `We list ${n} ${cat.plural} across ${states.length} states. A rink appears only when its own listing mentions this.` },
    ...placeFaqItems(findFacts, `the United States`),
  ];
  const outdoorHubBlock = cat.slug === 'outdoor-ice-rinks' && topics.outdoorHubs?.length
    ? `<h2>Outdoor and holiday hubs</h2>
<p>These pages keep a rink only when its own name or description supports outdoor ice or a holiday rink. The <a href="/outdoor-ice-skating/">outdoor ice skating near me guide</a> explains which cities were skipped because the listings were too thin, and it tells you to confirm hours and prices with the rink. December 2026 openings that are not in the October import are on <a href="${HOLIDAY_GUIDE_PATH}">holiday ice skating near me this December</a>.</p>
<ul class="link-grid">
${topics.outdoorHubs.map((hub) => `  <li><a href="${hub.path}">${esc(hub.name)}</a> <span>${hub.items.length}</span></li>`).join('\n')}
${topics.outdoorReport.added.filter((item) => item.kind === 'city').map((item) => `  <li><a href="${item.path}">${esc(item.name)}</a> <span>${item.count}</span></li>`).join('\n')}
</ul>`
    : '';
  const body = `${cat.slug === 'ice-skating-lessons' ? CLASSES_NOTE : ''}${cat.slug === 'indoor-ice-rinks' ? `<p><a href="${PUBLIC_SKATE_PATH}">Public ice skating near me</a> lists rinks whose own text says public skate or open skate. It is not a session calendar. <a href="/blog/public-skating-sessions-explained/">Public skating sessions explained</a> describes what a session is.</p>` : ''}<section class="place-summary prose" aria-labelledby="find-overview">
  <h2 id="find-overview">${esc(cat.name)} nationwide at a glance</h2>
  ${placeSummaryHtml(findFacts, { placeLabel: `the United States`, esc })}
</section>
<h2>${esc(cat.name)} by state</h2>
<ul class="link-grid">
${states.map(({ s, n: k }) => `  <li><a href="${findStatePath(cat, s)}">${esc(s)}</a> <span>${k}</span></li>`).join('\n')}
</ul>
${outdoorHubBlock}
${cat.slug === 'seasonal-ice-rinks' ? `<p>December 2026 pop-up rinks that are not in the October import are listed on <a href="${HOLIDAY_GUIDE_PATH}">holiday ice skating near me this December</a>. Christmas Eve and Christmas Day hours quoted from operator pages on December 21, 2026 are on <a href="${CHRISTMAS_DAY_PATH}">Christmas ice skating near me</a>. This tag list is not that holiday calendar.</p>` : ''}
<h2>Top ${top.length} nationwide</h2>
${entryList(top, { peers: items })}
<p class="data-note">${esc(cap(cat.plural))} are tagged from each rink's own Google listing, so the list is incomplete by design: a rink that offers this without saying so in its listing will not appear. Data last updated ${DATA_DATE_LABEL}.</p>
<div class="prose">${faqBlock(findFaq, `${cat.name} FAQs`)}</div>`;
  writePage(path, render(meta, withBottomAd(body), { jsonld: [{ '@type': 'CollectionPage', name: meta.title, description: meta.description, url: SITE_URL + path }, itemListJsonLd(top), faqJsonLd(findFaq)] }));
  addToSitemap(path, '0.6', DATA_DATE);
  pageIndex.push({ path, title: cat.name, group: 'Find by type' });

  for (const { s: stateName, n: k } of states) {
    const sItems = rank(byState.get(stateName).filter((l) => hasFeature(l, cat)));
    const code = codeOf(stateName);
    const sPath = findStatePath(cat, stateName);
    const sMeta = {
      path: sPath,
      title: queryLabel
        ? fitTitle(`${queryLabel} Near Me in ${stateName} (${YEAR})`, `${queryLabel} Near Me in ${stateName}`, `${queryLabel} in ${stateName}`, `${queryLabel} in ${code}`)
        : fitTitle(`${cat.name} Near Me in ${stateName} (${YEAR})`, `${cat.name} Near Me in ${stateName}`, `${cat.name} in ${stateName}`, `${cat.name} in ${code}`),
      description: cat.slug === 'ice-skating-lessons'
        ? lessonCityDescription(stateName, sItems)
        : cat.slug === 'indoor-ice-rinks'
        ? indoorCityDescription(stateName, sItems)
        : cat.slug === 'outdoor-ice-rinks'
        ? outdoorCityDescription(stateName, sItems)
        : queryLabel
        ? fitDescription(
          [
            `${queryLabel} near you in ${stateName}: ${k} ${plural(k, cat.singular, cat.plural)}, ranked by Google reviews, with hours, phones and addresses.`,
            `${queryLabel} near you in ${stateName}. ${k} listings with hours, phone numbers and addresses.`,
            `${k} ${queryLabel.toLowerCase()} listings in ${stateName}, with hours, phones and addresses.`,
          ],
          ['Confirm the ice is open.', 'Check before you go.', `Updated ${YEAR}.`, 'Free to use.']
        )
        : fitDescription(
          `${k} ${plural(k, cat.singular, cat.plural)} in ${stateName}, ranked by Google reviews, with hours, phone numbers, addresses and directions.`,
          [`Updated ${YEAR}.`, 'Free to use.', 'Check hours before you go.', 'Plan your next skate.', 'See every rink in the state too.', 'Find one near you.']
        ),
      h1: queryLabel ? `${queryLabel} Near Me in ${stateName}` : `${cat.name} in ${stateName}: ${k} Ranked`,
      lede: `${k} ${plural(k, cat.singular, cat.plural)} in ${stateName}, ranked by Google reviews. Tags come from each rink's own listing, so a rink that offers this without saying so will not appear.`,
      layout: 'wide',
      adAfterIntro: true,
      nav: 'find',
      featuredState: stateName,
      trail: [{ label: 'Find', href: '/find/' }, { label: cat.name, href: findPath(cat) }, { label: stateName, href: statePath(stateName) }, { label: `${cat.name} in ${stateName}` }],
    };
    const hubsHere = cat.slug === 'outdoor-ice-rinks'
      ? (topics.outdoorHubs || []).filter((hub) => hub.states.includes(stateName))
      : [];
    const cityHubsHere = cat.slug === 'outdoor-ice-rinks'
      ? (topics.outdoorReport?.added || []).filter((item) => item.kind === 'city' && item.path.includes(`/${stateSlug(stateName)}/`))
      : [];
    const outdoorHere = [...hubsHere.map((hub) => ({ href: hub.path, label: `Outdoor rinks near ${hub.name}` })), ...cityHubsHere.map((item) => ({ href: item.path, label: item.name }))];
    // S5: "/outdoor-ice-skating/" still had no Search Console rows through
    // Dec 11, 2026, while state tag pages did (Illinois 562 impressions at
    // position 38.3, Ohio 401 at 31.0, North Carolina 352 at 23.3). The guide
    // link used to render only when the state already had an outdoor hub.
    const sFacts = collectPlaceFacts(sItems, { priceFor, isClosed });
    const sFaq = [
      { q: `How many ${cat.plural} are in ${stateName}?`, a: `We list ${k} ${plural(k, cat.singular, cat.plural)} in ${stateName}. A rink is included only when its own Google listing mentions this.` },
      ...placeFaqItems(sFacts, stateName),
    ];
    const sBody = `${stateFilterChips(byState.get(stateName), stateName, cat.slug)}
<section class="place-summary prose" aria-labelledby="find-state-overview">
  <h2 id="find-state-overview">${esc(cat.name)} in ${esc(stateName)} at a glance</h2>
  ${findStateSummaryHtml(sFacts, { stateName, cat, esc })}
</section>
${cat.slug === 'outdoor-ice-rinks' ? `<p>This list is the Google outdoor tag for ${esc(stateName)}. The tag can mark a pool or a playground, not only outdoor ice. <a href="/outdoor-ice-skating/">Outdoor ice skating near me</a> is the national guide. It keeps a rink only when the rink's own name or description says the ice is outdoors, or the name is a holiday rink. It is not a second national directory.</p>
<nav class="chip-row" aria-label="Outdoor hubs">${outdoorHere.map((l) => `<a class="chip" href="${l.href}">${esc(l.label)}</a>`).join('')}<a class="chip" href="/outdoor-ice-skating/">Outdoor ice skating near me</a></nav>` : ''}
${cat.slug === 'outdoor-ice-rinks' || cat.slug === 'seasonal-ice-rinks' ? `<p>Pop-up rinks that opened after the October import are not in this list. See <a href="${HOLIDAY_GUIDE_PATH}">holiday ice skating near me this December</a> for the ones with a cited 2026 date.</p>` : ''}
${cat.slug === 'outdoor-ice-rinks' && stateName === 'Iowa' ? `<p>Central Iowa's December outdoor rinks, including free community ice and Brenton Skating Plaza's city-page prices, are on <a href="${IOWA_GUIDE_PATH}">outdoor ice skating in central Iowa</a>.</p>` : ''}
${cat.slug === 'outdoor-ice-rinks' && stateName === 'New Jersey' ? `<p>Cooper River, Roosevelt Park, and Littell's Pond have December 2026 details on <a href="${NJ_GUIDE_PATH}">outdoor ice skating in New Jersey</a>, quoted from county and township pages checked December 11, 2026.</p>` : ''}
${cat.slug === 'seasonal-ice-rinks' && stateName === 'California' ? `<p>Christmas week hours for Pershing Square and L.A. LIVE are on <a href="${SOCAL_GUIDE_PATH}">holiday ice skating in Southern California</a>, quoted from operator pages checked December 12, 2026. The Long Beach listing is still unconfirmed there.</p>` : ''}
${cat.slug === 'seasonal-ice-rinks' ? `<p>Christmas Day hours quoted on December 21, 2026 are on <a href="${CHRISTMAS_DAY_PATH}">Christmas ice skating near me</a>. This state list is the seasonal tag, not a Christmas schedule.</p>` : ''}
${cat.slug === 'ice-skating-lessons' ? `${CLASSES_NOTE}${lessonCityParagraph(stateName, sItems)}` : ''}
${cat.slug === 'indoor-ice-rinks' ? `${indoorCityParagraph(stateName, sItems)}<p>A rink on this list can be open for hockey or lessons when public skating is not on the ice. <a href="${PUBLIC_SKATE_PATH}">Public ice skating near me</a> keeps only listings whose own text says public skate or open skate. It does not print session hours.</p>` : ''}
${cat.slug === 'outdoor-ice-rinks' ? outdoorCityParagraph(stateName, sItems) : ''}
${listSection(sItems, { peers: byState.get(stateName), stateName, headingTag: 'h2' })}
${cat.slug === 'ice-skating-lessons' ? lessonAskSection(stateName, sItems) : ''}
<p class="crumb-links"><a href="${findPath(cat)}">${esc(cat.name)} in other states</a></p>
<p class="data-note">Tagged from each rink's own Google listing, so this list may be incomplete. See <a href="${statePath(stateName)}">all ${byState.get(stateName).length} rinks in ${esc(stateName)}</a> for the full picture. Data last updated ${DATA_DATE_LABEL}.</p>
<div class="prose">${faqBlock(sFaq, `${cat.name} in ${stateName} FAQs`)}</div>`;
    writePage(sPath, render(sMeta, withBottomAd(sBody), {
      jsonld: [{ '@type': 'CollectionPage', name: sMeta.title, description: sMeta.description, url: SITE_URL + sPath }, itemListJsonLd(sItems), faqJsonLd(sFaq)],
      scripts: listToolScripts(),
    }));
    addToSitemap(sPath, '0.5', DATA_DATE);
  }
}

/* --- /map/<state>/ -------------------------------------------------------- */

for (const stateName of stateNames) {
  const items = byState.get(stateName);
  const path = mapStatePath(stateName);
  const meta = {
    path,
    title: fitTitle(`Map of Ice Rinks in ${stateName} (${YEAR})`, `Map of Ice Rinks in ${stateName}`, `${stateName} Ice Rink Map`),
    description: fitDescription(
      `Interactive map of all ${items.length} ice ${plural(items.length, 'rink', 'rinks')} we list in ${stateName}. Tap a pin for the rating, then open the rink page for hours and directions.`,
      ['Free to use.', `Updated ${YEAR}.`, 'Zoom in to explore.', 'Updated regularly.']
    ),
    h1: `Map of Ice Rinks in ${stateName}`,
    lede: `${items.length} ${plural(items.length, 'rink', 'rinks')}. Tap a pin to see the rink, or go back to the <a href="${statePath(stateName)}">ranked list for ${esc(stateName)}</a>.`,
    layout: 'wide',
    nav: 'states',
    featuredState: stateName,
    trail: [{ label: 'Map', href: '/map/' }, { label: stateName, href: statePath(stateName) }, { label: `Map of ${stateName}` }],
  };
  const mapFacts = collectPlaceFacts(items, { priceFor, isClosed });
  const body = `${mapEmbed(items)}
<section class="place-summary prose" aria-labelledby="map-overview">
  <h2 id="map-overview">Ice rinks in ${esc(stateName)} on this map</h2>
  ${placeSummaryHtml(mapFacts, { placeLabel: stateName, esc })}
</section>
<h2>Rinks on this map</h2>
<ol class="map-list">
${items.map((l) => `  <li><a href="${l.url}">${esc(l.name)}</a> <span>${esc(l.city)}${l.rating ? ` &middot; ${l.rating.toFixed(1)}` : ''}</span></li>`).join('\n')}
</ol>`;
  writePage(path, render(meta, body, { scripts: mapScripts() }));
  addToSitemap(path, '0.4', DATA_DATE);
}

/* Public-skate wording index and the state-by-state count. Both are built
   from the listings this file already filtered, so the numbers match the
   state pages. Census population is data/state-population-2025.json. */
{
  const pages = directoryStudyPages({
    root: ROOT,
    listings,
    byState,
    stateNames,
    statePath,
    esc,
    num,
    plural,
    fitTitle,
    fitDescription,
    faqBlock,
    faqJsonLd,
    DATA_DATE_LABEL,
    SITE_URL,
  });
  for (const page of [pages.publicSkate, pages.study]) {
    writePage(page.meta.path, render(page.meta, withBottomAd(page.body), { jsonld: page.jsonld.filter(Boolean) }));
    addToSitemap(page.meta.path, '0.7', '2026-12-14');
    pageIndex.push({ path: page.meta.path, title: page.meta.h1, group: 'Topics' });
  }
  const admission = admissionStudyPage({
    root: ROOT,
    listings,
    statePath,
    esc,
    num,
    plural,
    fitTitle,
    fitDescription,
    faqBlock,
    faqJsonLd,
    SITE_URL,
  });
  writePage(admission.meta.path, render(admission.meta, withBottomAd(admission.body), { jsonld: admission.jsonld.filter(Boolean) }));
  addToSitemap(admission.meta.path, '0.7', '2026-12-15');
  pageIndex.push({ path: admission.meta.path, title: admission.meta.h1, group: 'Topics' });
  const ratings = ratingStudyPage({
    listings,
    byState,
    stateNames,
    statePath,
    esc,
    num,
    plural,
    fitTitle,
    fitDescription,
    faqBlock,
    faqJsonLd,
    DATA_DATE_LABEL,
    SITE_URL,
    meanRating: MEAN_RATING,
    priorReviews: PRIOR_REVIEWS,
  });
  writePage(ratings.meta.path, render(ratings.meta, withBottomAd(ratings.body), { jsonld: ratings.jsonld.filter(Boolean) }));
  addToSitemap(ratings.meta.path, '0.7', '2026-12-21');
  pageIndex.push({ path: ratings.meta.path, title: ratings.meta.h1, group: 'Topics' });
  const rentals = rentalStudyPage({
    root: ROOT,
    listings,
    statePath,
    esc,
    num,
    plural,
    fitTitle,
    fitDescription,
    faqBlock,
    faqJsonLd,
    SITE_URL,
  });
  writePage(rentals.meta.path, render(rentals.meta, withBottomAd(rentals.body), { jsonld: rentals.jsonld.filter(Boolean) }));
  addToSitemap(rentals.meta.path, '0.7', '2026-12-22');
  pageIndex.push({ path: rentals.meta.path, title: rentals.meta.h1, group: 'Topics' });
  const family = familyStudyPage({
    root: ROOT,
    listings,
    statePath,
    esc,
    num,
    plural,
    fitTitle,
    fitDescription,
    faqBlock,
    faqJsonLd,
    SITE_URL,
  });
  writePage(family.meta.path, render(family.meta, withBottomAd(family.body), { jsonld: family.jsonld.filter(Boolean) }));
  addToSitemap(family.meta.path, '0.7', '2026-12-23');
  pageIndex.push({ path: family.meta.path, title: family.meta.h1, group: 'Topics' });
  const openNow = openNowPage({
    listings,
    stateNames,
    statePath,
    byState,
    esc,
    num,
    plural,
    fitTitle,
    fitDescription,
    faqBlock,
    faqJsonLd,
    DATA_DATE_LABEL,
    SITE_URL,
    groupedHours,
  });
  writePage(openNow.meta.path, render(openNow.meta, withBottomAd(openNow.body), { jsonld: openNow.jsonld.filter(Boolean) }));
  addToSitemap(openNow.meta.path, '0.7', '2026-12-23');
  pageIndex.push({ path: openNow.meta.path, title: openNow.meta.h1, group: 'Topics' });
}

/* --- static pages (src/pages/*.html) with tokens -------------------------- */

const topRated = rank(listings.filter((l) => (l.reviews || 0) >= 20)).slice(0, 12);

const nearTop = rank(listings.filter((l) => (l.reviews || 0) >= 100 && l.status !== 'CLOSED_TEMPORARILY')).slice(0, 14);

/** Category card image: one of the site's own skating photos, never a hotlinked listing photo. */
function findImage(cat) {
  const src = `/assets/img/photos/cover-${(seededHash(cat.slug) % 6) + 1}.jpg`;
  return `<img src="${attr(src)}" alt="${attr(cat.name)}" width="480" height="300" loading="lazy" decoding="async">`;
}

const tokens = {
  '{{CONTACT_EMAIL}}': CONTACT_EMAIL,
  '{{BUILD_DATE}}': BUILD_DATE,
  '{{YEAR}}': String(YEAR),
  '{{STAT_LISTINGS}}': num(listings.length),
  '{{STAT_STATES}}': num(stateNames.length),
  '{{STAT_CITIES}}': num(byCity.size),
  '{{BLOG_CARDS}}': blogCards(posts),
  '{{BLOG_CARDS_3}}': blogCards(guidePosts.slice(0, 3)),
  '{{BLOG_CARDS_6}}': blogCards(guidePosts.slice(3, 9).length >= 3 ? guidePosts.slice(3, 9) : guidePosts.slice(0, 6)),
  '{{STATE_TILES}}': stateTiles(),
  '{{STATE_LIST}}': stateNames.length
    ? `<ul class="state-list">\n${stateNames.map((st) => `  <li><a href="${statePath(st)}"><span>${esc(st)}</span><span class="state-list-n">${byState.get(st).length}</span></a></li>`).join('\n')}\n</ul>`
    : '<div class="notice"><p><strong>The rink directory is being compiled.</strong> State pages appear here as soon as listings are published.</p></div>',
  '{{STATS_TRACKING}}': hasData
    ? `Currently tracking <strong>${num(listings.length)}</strong> ice rinks across <strong>${num(stateNames.filter((st) => st !== 'District of Columbia').length)}</strong> states${byState.has('District of Columbia') ? ' plus DC' : ''} and <strong>${num(byCity.size)}</strong> cities.`
    : '',
  '{{STAT_GUIDES}}': num(guidePosts.length),
  '{{STATS_LINE}}': hasData
    ? `${num(listings.length)} ice rinks in ${num(stateNames.length)} ${plural(stateNames.length, 'state', 'states')}, across ${num(byCity.size)} ${plural(byCity.size, 'city', 'cities')}.`
    : 'State pages go live as soon as the first listings are published.',
  '{{EXPLORE_HEADING}}': hasData ? `Visit ${num(listings.length)} ice rinks in ${num(stateNames.length)} ${plural(stateNames.length, 'state', 'states')}` : 'Every public ice rink, state by state',
  '{{POPULAR_LINKS}}': hasData
    ? [...stateNames].sort((a, b) => byState.get(b).length - byState.get(a).length).slice(0, 5).map((s) => `<a href="${statePath(s)}">${esc(s)}</a>`).join(' <span aria-hidden="true">&middot;</span> ')
    : posts.slice(0, 3).map((p) => `<a href="${p.path}">${esc(p.meta.h1 || p.meta.title)}</a>`).join(' <span aria-hidden="true">&middot;</span> '),
  '{{HAS_DATA_ATTR}}': hasData ? 'true' : 'false',
  '{{FAQ}}': faqBlock(faqs, null),
  '{{AD_HOME}}': renderAdSlot('s350', 'home'),
  '{{AD_SEARCH}}': renderAdSlot('horizontal', 'search'),
  '{{HOME_HERO}}': searchHero({
    h1: 'Find Ice Skating Near Me',
    placeholder: 'Enter your ZIP or city',
    chips: ['public ice skating near me', 'outdoor ice skating near me', 'indoor ice rinks near me', 'ice skating lessons near me', 'hockey rinks near me', 'ice rinks open now near me'],
    cards: nearTop,
    carouselTitle: 'Top-rated ice rinks',
    note: 'The best-reviewed rinks nationwide. <button type="button" class="link-btn" data-nc-precise>Show rinks near me</button>',
  }),
  '{{TOP_RATED}}': topRated.length
    ? `<div class="card-row" data-near-list>\n${topRated.map((l) => renderCard(l)).join('\n')}\n</div>`
    : '<div class="card-row" data-near-list></div>',
  '{{TOPIC_HOME}}': topics.homeHtml || '<p>Metro hubs appear here once listings are published.</p>',
  '{{EBOOK_CTA}}': `<section class="section"><div class="wrap">${ebookBuySection({ esc })}</div></section>`,
  '{{HUB_LINKS}}': homeHubLinks(),
  '{{FIND_CHIPS}}': findCounts.some((x) => x.n)
    ? `<div class="chip-row chip-row-lg">${findCounts.filter((x) => x.n).map(({ c, n }) => `<a class="chip" href="${findPath(c)}">${esc(c.name)} <span>${n}</span></a>`).join('')}</div>`
    : '<p>Type filters appear once listings are published.</p>',
  '{{FIND_LIST}}': findCounts.some((x) => x.n)
    ? `<ul class="find-list">\n${findCounts.filter((x) => x.n).map(({ c, n }) => `  <li class="find-card">
    <a class="find-media" href="${findPath(c)}" tabindex="-1" aria-hidden="true">${findImage(c)}</a>
    <div class="find-body">
      <a class="find-title" href="${findPath(c)}"><b>${esc(c.name)}</b> <span>${n} ${plural(n, 'rink', 'rinks')}</span></a>
      <p>${esc(c.intro)}</p>
    </div>
  </li>`).join('\n')}\n</ul>`
    : '<div class="notice"><p>Type filters appear here once listings are published.</p></div>',
  '{{MAP_STATE_LINKS}}': stateNames.length
    ? `<ul class="link-grid">\n${stateNames.map((s) => `  <li><a href="${mapStatePath(s)}">${esc(s)}</a> <span>${byState.get(s).length}</span></li>`).join('\n')}\n</ul>`
    : '<p>State maps appear here once listings are published.</p>',
  '{{DATA_STATUS}}': hasData
    ? `<p class="data-note">Data last updated ${DATA_DATE_LABEL}.</p>`
    : '<div class="notice"><p><strong>The rink directory is being compiled.</strong> Listings are published as soon as they have been checked. Until then, our <a href="/blog/">skating guides</a> are ready to read.</p></div>',
};
const expandTokens = (html) => Object.entries(tokens).reduce((h, [k, v]) => h.split(k).join(v), html);

const staticPages = readPageFiles(join(SRC, 'pages'));
for (const page of staticPages) {
  const meta = { ...page.meta };
  // Hubs that are empty until the first import stay out of the index.
  if (meta.requiresData && !hasData) meta.noindex = true;
  let scripts = '';
  if (meta.path === '/404.html') meta.noindex = true;
  if (meta.scripts) scripts = meta.scripts.map((s) => (s === 'map' ? mapScripts() : `<script src="/assets/js/${s}.js?v=${ASSET_VERSION}" defer></script>`)).join('\n');
  let extra = [];
  if (meta.path === '/') extra = [{ '@type': 'WebSite', name: SITE_NAME, url: SITE_URL, potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/search/?q={search_term_string}`, 'query-input': 'required name=search_term_string' } }, { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/assets/img/icon-512.png`, sameAs: Object.values(SOCIAL) }, faqJsonLd(faqs)];
  if (page.file === 'states' && hasData) extra = [{ '@type': 'ItemList', numberOfItems: stateNames.length, itemListElement: stateNames.map((st, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE_URL + statePath(st), name: `Ice rinks in ${st}` })) }];
  const jsonld = [{ '@type': 'WebPage', name: meta.title, description: meta.description, url: SITE_URL + meta.path }, ...extra];
  if (page.file === 'blog') {
    // The blog hub paginates: page 1 at /blog/, then /blog/page/<n>/.
    const pages = Math.max(1, Math.ceil(posts.length / BLOG_PAGE_SIZE));
    for (let n = 1; n <= pages; n++) {
      const pMeta = n === 1 ? meta : {
        ...meta,
        path: blogPagePath(n),
        title: `${meta.title.replace(/:.*$/, '')}, Page ${n}`,
        description: fitDescription(`More practical ice skating guides, page ${n} of ${pages}: technique, gear, skate fit, sharpening, rink sessions and ice safety for beginners and families.`, ['Updated regularly.', 'Free to read.']),
        trail: [{ label: 'Blog', href: '/blog/' }, { label: `Page ${n}` }],
      };
      const pBody = expandTokens(page.body)
        .replace('{{BLOG_LIST}}', blogRows(posts.slice((n - 1) * BLOG_PAGE_SIZE, n * BLOG_PAGE_SIZE)))
        .replace('{{BLOG_PAGER}}', blogPager(n, pages));
      const pLd = [{ '@type': 'CollectionPage', name: pMeta.title, description: pMeta.description, url: SITE_URL + pMeta.path }];
      const headExtra = [n > 1 ? `<link rel="prev" href="${SITE_URL}${blogPagePath(n - 1)}">` : '', n < pages ? `<link rel="next" href="${SITE_URL}${blogPagePath(n + 1)}">` : ''].filter(Boolean).join('\n');
      writePage(pMeta.path, render(pMeta, pBody, { jsonld: pLd, headExtra }));
      addToSitemap(pMeta.path, n === 1 ? '0.7' : '0.4');
    }
    pageIndex.push({ path: meta.path, title: meta.h1, group: 'Site' });
    continue;
  }
  let body = expandTokens(page.body).replace('{{BREADCRUMBS}}', breadcrumbs(meta.trail));
  // The national map fetches the compact data file instead of inlining
  // thousands of points into the HTML.
  if (page.file === 'map') body = body.replace('{{MAP_EMBED}}', `<div class="map-shell map-xl"><div id="rink-map" class="rink-map" data-src="/data/rinks.json" role="region" aria-label="Map of ice rinks"></div></div>`);
  writePage(meta.path, render(meta, body, { jsonld, scripts }));
  if (!meta.noindex && page.file !== '404') {
    addToSitemap(meta.path, meta.path === '/' ? '1.0' : meta.priority || '0.5');
    pageIndex.push({ path: meta.path, title: meta.h1 || meta.title, group: 'Site' });
  }
}


/* --- ebook product page -------------------------------------------------- */

{
  const path = EBOOK_PAGE_PATH;
  const description = EBOOK_PAGE_DESCRIPTION;
  const meta = {
    path,
    title: EBOOK_PAGE_TITLE,
    description,
    ogTitle: EBOOK_PAGE_TITLE,
    ogDescription: description,
    ogImage: `${SITE_URL}${EBOOK_OG_IMAGE}`,
    ogImageAlt: `Cover of ${EBOOK_TITLE}, a learn to ice skate guide by ${EBOOK_AUTHOR}`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    h1: 'Learn to Ice Skate Guide for Beginners',
    lede: 'A 12-page ice skating for beginners PDF you can take to the rink. Written by Liora F. for first-timers, parents, and anyone who wants a calm first session.',
    layout: 'wide',
    nav: '',
    trail: [{ label: 'Learn to Ice Skate Guide' }],
  };

  const toc = [
    'What to wear and bring',
    'How rental skates should fit',
    'Your first 10 steps on the ice',
    'How to fall and get up safely',
    'Teaching kids and using skating aids',
    'Public skating etiquette',
    'A printable packing checklist',
    'A "My First Skate" certificate for kids',
  ];

  const faqs = [
    {
      q: 'What is in this learn to ice skate guide?',
      a: 'The 12-page PDF walks you from the parking lot to your first glide. It covers what to wear, how rental skates should fit, the first 10 steps on the ice, how to fall and get up, teaching kids, public-session etiquette, a printable packing list, and a first-skate certificate.',
    },
    {
      q: 'Is this ice skating for beginners PDF good for kids and parents?',
      a: 'Yes. It is written for first-timers and families. Parents get practical advice on clothing, rental fit, skating aids, and how to keep a first session short and encouraging. Kids get a printable "My First Skate" certificate.',
    },
    {
      q: 'How do I get the how to ice skate ebook after I pay?',
      a: 'You pay securely through Stripe. When checkout is finished, you are taken to a private download page for the PDF, and Stripe emails a receipt to the address you use at checkout.',
    },
    {
      q: 'How long is the guide, and what format is it?',
      a: 'It is a 12-page PDF. You can read it on your phone or computer and print the checklist and certificate if you want paper copies at the rink.',
    },
    {
      q: 'Who is the author?',
      a: 'The guide is by Liora F. and is published by IceSkatingNearYou.com, the independent directory of public ice rinks across the United States.',
    },
    {
      q: 'Do I need my own skates?',
      a: 'No. Most public rinks rent skates, and the guide explains how a rental should fit and how to lace it before you step on the ice.',
    },
  ];

  const previews = EBOOK_PREVIEWS.map((img) => `    <figure>
      <img src="${img.src}" alt="${attr(img.alt)}" width="${img.width}" height="${img.height}" loading="lazy" decoding="async">
      <figcaption>${esc(img.caption)}</figcaption>
    </figure>`).join('\n');

  const body = `<div class="ebook-buy">
  <img src="${EBOOK_COVER_SRC}" alt="Cover of ${attr(EBOOK_TITLE)}" width="${EBOOK_COVER_WIDTH}" height="${EBOOK_COVER_HEIGHT}" decoding="async">
  <div>
    <p class="eyebrow">Digital download</p>
    <h2>${esc(EBOOK_TITLE)}</h2>
    <p class="ebook-cta-byline">By ${esc(EBOOK_AUTHOR)} <span aria-hidden="true">&middot;</span> 12-page PDF <span aria-hidden="true">&middot;</span> <span class="ebook-buy-price">${esc(EBOOK_PRICE_LABEL)}</span></p>
    <p>Pay once, download instantly, and bring the guide with you. After checkout you land on a private page with the PDF, and you get a receipt by email.</p>
    <p><a class="btn btn-primary" href="${attr(EBOOK_PAYMENT_URL)}" rel="noopener noreferrer">Buy the guide</a></p>
  </div>
</div>

<div class="prose">
  <h2>A practical first-timer guide, not a coaching manual</h2>
  <p>Most people do not need a figure-skating syllabus for their first public session. They need to know what to wear, whether the rental skates are too loose, how to stand up without panic, and how to enjoy a short first loop around the ice. This learn to ice skate guide is a 12-page ebook written for that first visit.</p>
  <p>You can read it the night before, then keep the ice skating for beginners PDF on your phone in the lobby. The how to ice skate ebook also includes a packing checklist and a certificate kids can fill in after they skate.</p>

  <h2>What's inside</h2>
  <p>The guide is short on purpose, so you can finish it before you leave the house:</p>
  <ol class="ebook-toc">
${toc.map((item) => `    <li>${esc(item)}</li>`).join('\n')}
  </ol>

  <h2>Look inside the PDF</h2>
  <p>These preview pages show the cover, the contents, and the first-steps section. The full ebook also includes falling and getting up, teaching kids, etiquette, the checklist, and the certificate.</p>
</div>
<div class="ebook-previews">
${previews}
</div>

<div class="prose">
  <h2>Who it's for</h2>
  <p><strong>First-timers.</strong> If you have never been on ice, or it has been years, the guide covers clothing, rental fit, a simple stance, and the first 10 steps, including a snowplow stop. It also tells you what to skip on visit one, so you are not trying to skate backward before you can glide.</p>
  <p><strong>Parents and families.</strong> If you are taking children, you will find advice on layers, breaks, skating aids, and how to keep the first session short and kind. The certificate at the back is a small souvenir of that first skate.</p>

  <h2>About the author</h2>
  <p>${esc(EBOOK_TITLE)} is written by ${esc(EBOOK_AUTHOR)} and published by IceSkatingNearYou.com. The site is an independent directory of public ice rinks across the United States, with hours, ratings, and directions for rinks in every state.</p>

  <h2>Related skating guides</h2>
  <p>The ebook is the printable companion to our free beginner articles. Start with these if you want more detail on one topic:</p>
  <ul>
    <li><a href="/blog/how-to-ice-skate-for-beginners/">How to ice skate for the first time</a></li>
    <li><a href="/blog/what-to-wear-ice-skating/">What to wear ice skating</a></li>
    <li><a href="/blog/how-should-ice-skates-fit/">How ice skates should fit</a></li>
    <li><a href="/blog/ice-skating-with-kids/">Ice skating with kids</a></li>
    <li><a href="/blog/how-to-stop-on-ice-skates/">How to stop on ice skates</a></li>
    <li><a href="/blog/public-skating-sessions-explained/">Public skating sessions explained</a></li>
  </ul>
  <p>Ready to pick a rink? <a href="/search/">Search ice rinks near you</a>, or <a href="/states/">browse the directory by state</a>.</p>

  ${faqBlock(faqs)}
</div>`;

  const bookId = SITE_URL + path;
  const jsonld = [
    {
      '@type': 'WebPage',
      name: meta.title,
      description: meta.description,
      url: bookId,
    },
    {
      '@type': ['Book', 'Product'],
      '@id': `${bookId}#product`,
      name: EBOOK_TITLE,
      description: meta.description,
      image: `${SITE_URL}${EBOOK_PREVIEWS[0].src}`,
      url: bookId,
      author: { '@type': 'Person', 'name': EBOOK_AUTHOR },
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/assets/img/icon-512.png` },
      brand: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
      bookFormat: 'https://schema.org/EBook',
      inLanguage: 'en',
      numberOfPages: 12,
      offers: {
        '@type': 'Offer',
        url: bookId,
        priceCurrency: 'USD',
        price: '9.99',
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
      },
    },
    faqJsonLd(faqs),
  ];
  writePage(path, render(meta, body, { jsonld }));
  addToSitemap(path, '0.8');
  pageIndex.push({ path, title: meta.h1, group: 'Guides' });
}

/* --- Verified listing page for rink owners ($59 / 1 year) ------------------ */

{
  const path = VERIFIED_PAGE_PATH;
  const description = 'Get your ice rink verified on IceSkatingNearYou.com for US$59 a year. Claim your listing or add a new rink, get a Verified badge and keep its details current.';
  const meta = {
    path,
    title: 'Get Your Ice Rink Verified | Ice Skating Near You',
    description,
    h1: 'Get your rink verified',
    lede: 'For rink owners and managers. Claim your listing, or add a rink we do not list yet, and keep its details up to date.',
    layout: 'wide',
    nav: '',
    trail: [{ label: 'Get verified' }],
  };
  const faqs = [
    {
      q: 'What happens after I pay?',
      a: `Stripe emails you a receipt. We get your rink name, listing page and email from checkout, then email you to collect your logo, photos and any details you want changed. Your listing gets the Verified badge once we have confirmed you represent the rink.`,
    },
    {
      q: 'Is this a subscription?',
      a: `No. It is a one-time payment of ${VERIFIED_PRICE_LABEL} that covers one year. Nothing renews by itself. We will check with you before the year is up.`,
    },
    {
      q: 'Does Verified change where my rink ranks?',
      a: 'No. Our ranked lists use Google ratings and review counts, and nobody can pay to move up them. Verified adds a badge and lets you keep your listing accurate.',
    },
    {
      q: 'My rink is not listed. Can I still get verified?',
      a: 'Yes. Choose Add a business and give us the rink name at checkout. We add the listing and mark it Verified.',
    },
    {
      q: 'Who can buy a Verified listing?',
      a: `The owner, manager or staff of the rink or business. If we cannot confirm that you represent it, we refund you. Questions first? Email ${CONTACT_EMAIL}.`,
    },
  ];
  const body = `<div class="verified-page">
  <div class="verified-intro">
    <h2>What you get</h2>
    <p>Skaters use IceSkatingNearYou.com to find public sessions, hours and directions. A Verified listing tells them the details came from the rink itself.</p>
    <p>Use <b>Claim a listing</b> if your rink already has a page here. Use <b>Add a business</b> if it does not. Checkout asks for the rink name, your listing page and an email we can reach you at.</p>
    <p class="verified-note">One-time payment through Stripe. Covers one year and does not renew by itself.</p>
  </div>
  ${verifiedPricingCard({ esc, attr })}
</div>
<div class="wrap-narrow prose">
  ${faqBlock(faqs)}
</div>
<script>
(function () {
  var m = /[?&]rink=([a-z0-9-]{1,200})(?:&|$)/.exec(location.search);
  if (!m) return;
  var links = document.querySelectorAll('.verified-card a[href^="https://buy.stripe.com/"]');
  for (var i = 0; i < links.length; i++) {
    var u = links[i].getAttribute('href').split('?')[0];
    links[i].setAttribute('href', u + '?client_reference_id=' + m[1]);
  }
})();
</script>`;
  const jsonld = [
    { '@type': 'WebPage', name: meta.title, description: meta.description, url: SITE_URL + path },
    faqJsonLd(faqs),
  ];
  writePage(path, render(meta, body, { jsonld }));
  addToSitemap(path, '0.5');
  pageIndex.push({ path, title: meta.h1, group: 'About' });

  const thanksMeta = {
    path: VERIFIED_THANKS_PATH,
    title: 'Thanks for Getting Verified | Ice Skating Near You',
    description: 'Thanks for your payment. We will email you at the address you used at checkout to collect your logo, photos and listing details for your verified rink.',
    h1: 'Thank you, your payment went through',
    lede: 'Stripe has emailed you a receipt.',
    layout: 'prose',
    nav: '',
    noindex: true,
    trail: [{ label: 'Get verified', href: path }, { label: 'Thank you' }],
  };
  const thanksBody = `<p>We will email you at the address you used at checkout to collect your logo, photos and any details you want changed. Your listing gets the Verified badge once we have confirmed you represent the rink.</p>
<p>Questions in the meantime? Email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
<p><a class="btn btn-outline" href="/">Back to the directory</a></p>`;
  writePage(VERIFIED_THANKS_PATH, render(thanksMeta, thanksBody));
}

/* --- photo credits (generated from the hosted Pexels catalog) ------------ */

{
  const meta = {
    path: '/photo-credits/',
    title: 'Photo Credits | Ice Skating Near You',
    description: fitDescription(
      'Photographer credits for the Pexels photos on rink cards, rink pages, and outdoor guides. These scenes are not pictures of a specific rink.',
      ['Hosted on this site.', 'See the Pexels License.', 'Free to view.']
    ),
    h1: 'Photo credits',
    lede: 'The photographs on rink cards, rink pages, outdoor guides, and blog posts are free-licensed ice skating scenes we host ourselves. They are not photographs of a specific rink.',
    layout: 'prose',
    nav: '',
    trail: [{ label: 'Photo credits' }],
  };
  const byAuthor = new Map();
  for (const photo of lifestylePhotos) {
    const name = photo.author || 'Photographer';
    if (!byAuthor.has(name)) byAuthor.set(name, []);
    byAuthor.get(name).push(photo);
  }
  const groups = [...byAuthor.entries()].sort((a, b) => a[0].localeCompare(b[0], 'en'));
  const body = `<p>Listing photos, the heroes on outdoor guides, and the heroes on blog posts come from <a href="https://www.pexels.com/" rel="noopener noreferrer">Pexels</a> and are stored on this site as WebP files. The <a href="https://www.pexels.com/license/" rel="noopener noreferrer">Pexels License</a> does not require credit. We name the photographer anyway. Nothing in this list is an official photo of a rink in the directory.</p>
${groups.map(([author, items]) => `<h2>${esc(author)}</h2>
<ul>
${items.map((p) => `  <li><a href="${attr(p.sourceUrl)}" rel="noopener noreferrer">${esc(p.alt)}</a></li>`).join('\n')}
</ul>`).join('\n')}`;
  writePage(meta.path, render(meta, body));
  addToSitemap(meta.path, '0.2');
  pageIndex.push({ path: meta.path, title: 'Photo credits', group: 'Site' });
}

/* --- HTML sitemap (written after everything it lists) --------------------- */

{
  const meta = {
    path: '/sitemap/',
    title: 'Sitemap: Every Page on Ice Skating Near You',
    description: fitDescription('Every page on Ice Skating Near You in one place: state ice rink directories, rink types, maps, skating guides, and the about, contact and legal pages.', ['Updated with every build.', 'Start anywhere.']),
    h1: 'Sitemap',
    layout: 'wide',
    nav: '',
    trail: [{ label: 'Sitemap' }],
  };
  const groups = ['Site', 'States', 'Topics', 'Find by type', 'Guides', 'Lists'];
  const cityGroups = stateNames.map((s) => `<h3><a href="${statePath(s)}">${esc(s)}</a></h3>\n${cityLinkGrid(s)}`).join('\n');
  const body = groups
    .map((g) => {
      const items = pageIndex.filter((p) => p.group === g).sort((a, b) => a.title.localeCompare(b.title));
      return items.length ? `<h2>${esc(g)}</h2>\n<ul class="link-grid">\n${items.map((p) => `  <li><a href="${p.path}">${esc(p.title)}</a></li>`).join('\n')}\n</ul>` : '';
    })
    .join('\n') + (cityGroups ? `\n<h2>Cities</h2>\n${cityGroups}` : '') + '\n<p>For search engines: <a href="/sitemap.xml">sitemap.xml</a>.</p>';
  writePage(meta.path, render(meta, body));
  addToSitemap(meta.path, '0.3');
}

/* --- assets and root files ------------------------------------------------ */

cpSync(join(SRC, 'assets'), join(DIST, 'assets'), { recursive: true });
cpSync(join(SRC, 'assets/img/favicon.ico'), join(DIST, 'favicon.ico'));
mkdirSync(join(DIST, 'data'), { recursive: true });

// Compact listing data for the homepage "near me" finder and the national map.
writeFileSync(
  join(DIST, 'data/rinks.json'),
  JSON.stringify(listings.map((l) => ({
    n: l.name, u: l.url, c: `${l.city}, ${l.stateCode}`, a: l.lat, o: l.lng, r: l.rating, v: l.reviews, k: l.slug,
    i: l.image.card, f: l.image.card, t: l.image.alt, tel: telHref(l.phone) || undefined,
    // Search fields: feature codes, Bayesian score, ZIP, temporarily closed, open windows and time zone.
    g: featureCodes(l) || undefined, s: Math.round((l.score || 0) * 1000) / 1000, zp: l.postalCode || undefined,
    x: l.status === 'CLOSED_TEMPORARILY' ? 1 : undefined, h: l.openHours || undefined, z: l.openHours ? l.timeZone : undefined,
  })))
);
writeFileSync(
  join(DIST, 'data/search-index.json'),
  JSON.stringify([
    ...listings.map((l) => ({ t: 'Rink', n: l.name, p: `${l.city}, ${l.stateCode}`, u: l.url })),
    ...[...byCity.entries()].map(([k, items]) => {
      const [s, c] = k.split('|');
      return { t: 'City', n: `${c}, ${codeOf(s)}`, p: `${items.length} ${plural(items.length, 'rink', 'rinks')}`, u: cityPath(s, c) };
    }),
    ...stateNames.map((s) => ({ t: 'State', n: s, p: `${byState.get(s).length} rinks`, u: statePath(s) })),
    ...findCounts.filter((x) => x.n).map(({ c, n }) => ({ t: 'Type', n: c.name, p: `${n} rinks`, u: findPath(c) })),
    ...posts.map((p) => ({ t: 'Guide', n: p.meta.h1 || p.meta.title, p: p.meta.excerpt || '', u: p.path })),
    ...topics.searchEntries,
  ])
);

writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((e) => `  <url><loc>${SITE_URL}${e.path}</loc><lastmod>${e.lastmod || BUILD_DATE}</lastmod><priority>${e.priority}</priority></url>`).join('\n')}
</urlset>
`
);
{
  const downloadDir = join(DIST, 'download', EBOOK_DOWNLOAD_SLUG);
  mkdirSync(downloadDir, { recursive: true });
  cpSync(join(ROOT, EBOOK_SOURCE_PDF), join(downloadDir, EBOOK_PDF_NAME));
  const thankYou = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Download your guide</title>
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${SITE_URL}${EBOOK_DOWNLOAD_PATH}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="stylesheet" href="/assets/css/style.css?v=${ASSET_VERSION}">
</head>
<body class="page ebook-thanks">
<a class="skip-link" href="#main">Skip to main content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="/" aria-label="Ice Skating Near You home">
      <img src="/assets/img/logo-mark.svg" alt="Ice Skating Near You" width="44" height="44">
      <span class="brand-text"><b>Ice Skating</b><span>Near You</span></span>
    </a>
  </div>
</header>
<main id="main">
  <div class="section">
    <div class="wrap-narrow">
      <section class="ebook-thanks-card">
        <h1>Thank you for your purchase</h1>
        <p>Your copy of <cite>${esc(EBOOK_TITLE)}</cite> by Liora F. is ready to download. A receipt was also sent to the email you used at checkout.</p>
        <p><a class="btn btn-primary" href="${EBOOK_PDF_HREF}" download="${EBOOK_PDF_NAME}">Download the PDF</a></p>
        <p class="ebook-thanks-note">Save the file to your phone or computer so you can open it at the rink. If you have trouble with the download, email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> and we will help.</p>
      </section>
    </div>
  </div>
</main>
<footer class="site-footer">
  <div class="wrap">
    <p class="footer-legal">&copy; ${YEAR} IceSkatingNearYou.com.</p>
  </div>
</footer>
</body>
</html>
`;
  writePage(EBOOK_DOWNLOAD_PATH, thankYou);
}

writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /download/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
writeFileSync(join(DIST, 'ads.txt'), 'google.com, pub-9332749804326149, DIRECT, f08c47fec0942fa0\n');
writeFileSync(
  join(DIST, 'site.webmanifest'),
  JSON.stringify({
    name: SITE_NAME,
    short_name: 'Ice Skating',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0b3a75',
    icons: [
      { src: '/assets/img/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }, null, 2)
);

/* --- report ---------------------------------------------------------------- */

let pageCount = 0;
(function count(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) count(join(dir, e.name));
    else if (e.name.endsWith('.html')) pageCount++;
  }
})(DIST);

const oneRinkCities = [...byCity.values()].filter((items) => items.length === 1).length;
console.log(`Built ${pageCount} pages into dist/`);
console.log(`  ${listings.length} listings, ${stateNames.length} states, ${byCity.size} cities (${oneRinkCities} one-rink cities noindex), ${posts.length} blog posts, ${sitemap.length} sitemap URLs`);
{
  const counts = { coordinates: 0, address: 0, none: 0, cityLevelAddress: 0, phone: 0, noPhone: 0 };
  for (const l of listings) {
    const target = directionsTargets(l);
    counts[target ? target.kind : 'none'] += 1;
    if (!l.street) counts.cityLevelAddress += 1;
    if (telHref(l.phone)) counts.phone += 1;
    else counts.noPhone += 1;
  }
  console.log(`  directions: ${counts.coordinates} use coordinates, ${counts.address} use a name-and-address fallback, ${counts.none} omitted (no coordinates or address)`);
  console.log(`  directions: ${counts.cityLevelAddress} have coordinates but no street (city-level address only)`);
  console.log(`  phones: ${counts.phone} callable, ${counts.noPhone} with no phone number (Call Now omitted)`);
}
console.log(`  dropped ${droppedNonVenues.length} non-rink listings`);
for (const line of droppedNonVenues.slice(0, 25)) console.log(`    - ${line}`);
if (droppedNonVenues.length > 25) console.log(`    ...and ${droppedNonVenues.length - 25} more`);
console.log(`  topic pages: ${JSON.stringify(topics.counts)}`);
if (topics.outdoorReport) {
  console.log(`  outdoor pages: ${topics.outdoorReport.added.map((item) => `${item.path} (${item.count})`).join(', ')}`);
  console.log(`  outdoor skipped: ${topics.outdoorReport.skipped.map((item) => `${item.name}: ${item.reason}`).join(' | ')}`);
}
if (!hasData) console.log('  note: data/listings.json is empty. Run `npm run import -- <outscraper export>` to publish rinks.');
{
  const used = new Set(listings.map((l) => l.image.id));
  const themes = {};
  const byCity = new Map();
  for (const l of listings) {
    themes[l.image.theme] = (themes[l.image.theme] || 0) + 1;
    const key = `${l.city}|${l.stateCode}`;
    if (!byCity.has(key)) byCity.set(key, []);
    byCity.get(key).push(l.image.id);
  }
  let worst = { city: '', n: 0, unique: 0 };
  for (const [city, ids] of byCity) {
    if (ids.length < 4) continue;
    const unique = new Set(ids).size;
    if (ids.length - unique > worst.n - worst.unique) worst = { city, n: ids.length, unique };
  }
  console.log(`  lifestyle photos: ${lifestylePhotos.length} in the catalog, ${used.size} used on listings (${JSON.stringify(themes)})`);
  if (worst.n) console.log(`  photo variety: busiest repeat is ${worst.city} (${worst.unique} different photos across ${worst.n} rinks)`);
}
console.log('  note: Google listing photo URLs are not published. Cards use hosted Pexels photos, not hotlinked images.');
console.log(`  manual AdSense units: square ${AD_SLOTS.square}, vertical ${AD_SLOTS.vertical}, horizontal ${AD_SLOTS.horizontal}; fixed header ${AD_FIXED.header}, header mobile ${AD_FIXED.headerMobile}, in-content 350 ${AD_FIXED.content350}`);
{
  const counts = {};
  for (const l of listings) for (const b of l.badges || []) counts[b.label] = (counts[b.label] || 0) + 1;
  counts['Open now (eligible)'] = listings.filter((l) => l.openHours).length;
  console.log(`  badges: ${JSON.stringify(counts)}; social links on ${socialCount} rinks`);
}
