/**
 * Badges and social links for rink listings.
 *
 * Every badge comes from a rule over data we hold. Nothing is awarded by
 * hand and nothing is guessed. The rules:
 *
 *   Open now          Worked out in the visitor's browser from the hours on
 *                     the rink's Google listing, in the rink's own time zone.
 *                     Only rinks whose every listed day parses cleanly, that
 *                     are not marked temporarily closed, and whose time zone
 *                     is certain from their location.
 *   People's Favorite Among the most-reviewed rinks in its state (top 10% by
 *                     Google review count, at least the top 1 and at most the
 *                     top 5), with a rating of 4.3 or higher and 100+ reviews.
 *   Most Liked        At least 80% of its Google reviews are 5 stars, from
 *                     50 or more reviews.
 *   Best for Kids     The Google listing carries a kid signal (good for kids,
 *                     kids' birthdays, kid-friendly activities, family
 *                     friendly, a children's party service, or a kid or family
 *                     review topic), and it is rated 4.3+ from 25+ reviews.
 *   Best for Beginners The listing carries a learner signal (skating lessons,
 *                     skate rentals, a skating instructor listing, or a
 *                     lessons, learn-to-skate or skate-helper review topic),
 *                     and it is rated 4.3+ from 25+ reviews.
 *
 * Social links come from data/socials.json: accounts linked from each rink's
 * own website, kept only when the handle matches the rink's name or site.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export const BADGE_RULES = {
  favorite: { label: "People's Favorite", minRating: 4.3, minReviews: 100, share: 0.1, maxPerState: 5 },
  liked: { label: 'Most Liked', minFiveStarShare: 0.8, minReviews: 50 },
  kids: { label: 'Best for Kids', minRating: 4.3, minReviews: 25 },
  beginners: { label: 'Best for Beginners', minRating: 4.3, minReviews: 25 },
};

/* ------------------------------------------------------------ time zones */

/* One zone per state. Split states return null near the line so a rink is
   never shown as open an hour early or late. Boundaries are approximate,
   so anything within ~0.25 degrees of them gets no Open now badge. */
const STATE_TZ = {
  AL: 'America/Chicago', AK: 'America/Anchorage', AZ: 'America/Phoenix', AR: 'America/Chicago',
  CA: 'America/Los_Angeles', CO: 'America/Denver', CT: 'America/New_York', DE: 'America/New_York',
  DC: 'America/New_York', GA: 'America/New_York', HI: 'Pacific/Honolulu', IL: 'America/Chicago',
  IA: 'America/Chicago', LA: 'America/Chicago', ME: 'America/New_York', MD: 'America/New_York',
  MA: 'America/New_York', MN: 'America/Chicago', MS: 'America/Chicago', MO: 'America/Chicago',
  MT: 'America/Denver', NV: 'America/Los_Angeles', NH: 'America/New_York', NJ: 'America/New_York',
  NM: 'America/Denver', NY: 'America/New_York', NC: 'America/New_York', OH: 'America/New_York',
  OK: 'America/Chicago', PA: 'America/New_York', RI: 'America/New_York', SC: 'America/New_York',
  UT: 'America/Denver', VT: 'America/New_York', VA: 'America/New_York', WA: 'America/Los_Angeles',
  WV: 'America/New_York', WI: 'America/Chicago', WY: 'America/Denver',
};
const E = 'America/New_York', C = 'America/Chicago', M = 'America/Denver', P = 'America/Los_Angeles';
const NEAR = 0.25;
const side = (value, line, below, above) => (Math.abs(value - line) < NEAR ? null : value < line ? below : above);

export function timeZoneFor(l) {
  const { lat, lng, stateCode: s } = l;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  switch (s) {
    case 'FL': return side(lng, -85.0, C, E);
    case 'IN':
      if (lat > 41.0 && lng < -86.6) return lng > -86.85 ? null : C; // Gary and Lake County area
      if (lat < 38.5 && lng < -86.6) return lng > -86.85 ? null : C; // Evansville area
      return E;
    case 'KY': return side(lng, -86.0, C, E);
    case 'TN': return side(lng, -84.9, C, E);
    case 'MI':
      if (lat < 46.2 && lng < -87.3 && lat > 45.0) return lng > -87.55 ? null : C; // Menominee, Dickinson, Iron
      if (lng < -89.4) return C; // Gogebic
      return E;
    case 'ND': return lat < 47.6 && lng < -101.3 ? (lng > -101.55 ? null : M) : C;
    case 'SD': return side(lng, -100.6, M, C);
    case 'NE': return side(lng, -101.4, M, C);
    case 'KS': return side(lng, -101.4, M, C);
    case 'TX': return side(lng, -104.9, M, C);
    case 'ID': return side(lat, 45.6, M, P);
    case 'OR': return lng > -117.3 && lat < 44.6 ? M : (lng > -117.55 ? null : P);
    default: return STATE_TZ[s] || null;
  }
}

/* ----------------------------------------------------------------- hours */

function clockMinutes(text, fallbackMeridiem) {
  const m = String(text).trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] || 0);
  const mer = (m[3] || fallbackMeridiem || '').toUpperCase();
  if (!mer || h < 1 || h > 12 || min > 59) return null;
  if (mer === 'AM' && h === 12) h = 0;
  if (mer === 'PM' && h !== 12) h += 12;
  return h * 60 + min;
}

/**
 * Weekly open windows in minutes from Sunday 00:00, or null if any day is
 * missing or cannot be read. Windows that run past midnight carry over.
 */
export function weeklyWindows(hours) {
  if (!hours) return null;
  const out = [];
  for (let d = 0; d < 7; d++) {
    const v = String(hours[DAYS[d]] || '').trim();
    if (!v) return null;
    if (/^closed$/i.test(v)) continue;
    const base = d * 1440;
    if (/^open 24 hours$/i.test(v)) { out.push([base, base + 1440]); continue; }
    for (const win of v.split(/\s*\/\s*|,\s*/)) {
      const [a, b, extra] = win.split(/\s*[-–—]\s*/);
      if (!a || !b || extra) return null;
      const endMer = /pm/i.test(b) ? 'PM' : /am/i.test(b) ? 'AM' : null;
      if (!endMer) return null;
      const end = clockMinutes(b);
      let start = clockMinutes(a, endMer);
      // "11-2PM" means 11 AM to 2 PM, not 11 PM.
      if (start != null && !/(am|pm)/i.test(a) && start > end && end !== 0) start = clockMinutes(a, endMer === 'PM' ? 'AM' : 'PM');
      if (start == null || end == null) return null;
      let close = base + end;
      if (end <= start) close += 1440; // past midnight
      out.push([base + start, close]);
    }
  }
  return out;
}

/* ---------------------------------------------------------------- signals */

const aboutPairs = (l) => Object.entries(l.about || {}).flatMap(([g, vals]) => (vals || []).map((v) => `${g}|${v}`));

export function kidSignals(l) {
  const f = l.features || [];
  const out = [];
  if (f.includes('Good for kids')) out.push('a “good for kids” tag');
  if (f.includes('Birthday parties')) out.push('birthday parties');
  const about = aboutPairs(l);
  if (about.some((p) => /^Children\|Good for kids birthday/i.test(p)) && !out.includes('birthday parties')) out.push('kids’ birthday parties');
  if (about.some((p) => /^Children\|Kid-friendly activities/i.test(p))) out.push('kid-friendly activities');
  if (about.some((p) => /\|Family-friendly/i.test(p))) out.push('a family-friendly tag');
  if (/children'?s party service/i.test(l.subtypes || '')) out.push('a children’s party service listing');
  const tags = (l.reviewTags || []).join(' | ');
  if (/kid|family|child|skate helper/i.test(tags)) out.push('review topics about kids or families');
  return out;
}

export function beginnerSignals(l) {
  const f = l.features || [];
  const out = [];
  if (f.includes('Skating lessons')) out.push('skating lessons');
  if (f.includes('Skate rentals')) out.push('skate rentals');
  if (/skating instructor/i.test(l.subtypes || '')) out.push('a skating instructor listing');
  const tags = (l.reviewTags || []).join(' | ');
  if (/lesson|learn|skate helper|beginner/i.test(tags)) out.push('review topics about lessons or skate helpers');
  return out;
}

export function fiveStarShare(l) {
  const p = l.reviewsPerScore;
  if (!p) return 0;
  const total = Object.values(p).reduce((a, b) => a + (Number(b) || 0), 0);
  return total ? (Number(p[5]) || 0) / total : 0;
}

/* ----------------------------------------------------------------- apply */

/**
 * Attaches l.badges ([{ key, label, why }]), l.openHours (weekly windows or
 * null) and l.timeZone to every listing. `canShowOpen(l)` lets the caller
 * veto Open now (for example when a note says the hours are out of date).
 */
export function applyBadges(listings, { canShowOpen = () => true } = {}) {
  const R = BADGE_RULES;
  const byState = new Map();
  for (const l of listings) {
    if (!byState.has(l.state)) byState.set(l.state, []);
    byState.get(l.state).push(l);
  }
  const favorites = new Set();
  for (const items of byState.values()) {
    const reviewed = items.filter((l) => l.reviews > 0).sort((a, b) => b.reviews - a.reviews);
    const k = Math.max(1, Math.min(R.favorite.maxPerState, Math.round(reviewed.length * R.favorite.share)));
    for (const l of reviewed.slice(0, k)) {
      if (l.rating >= R.favorite.minRating && l.reviews >= R.favorite.minReviews) favorites.add(l);
    }
  }
  for (const l of listings) {
    const badges = [];
    const open = l.status !== 'CLOSED_TEMPORARILY' && canShowOpen(l) ? weeklyWindows(l.hours) : null;
    const tz = open && open.length ? timeZoneFor(l) : null;
    l.openHours = tz ? open : null;
    l.timeZone = tz;
    if (favorites.has(l)) {
      badges.push({ key: 'favorite', label: R.favorite.label, why: `One of the most-reviewed rinks in ${l.state}, rated ${l.rating.toFixed(1)} from ${l.reviews.toLocaleString('en-US')} Google reviews.` });
    }
    const share = fiveStarShare(l);
    if (l.reviews >= R.liked.minReviews && share >= R.liked.minFiveStarShare) {
      badges.push({ key: 'liked', label: R.liked.label, why: `${Math.round(share * 100)}% of its ${l.reviews.toLocaleString('en-US')} Google reviews are 5 stars.` });
    }
    const rated = (rule) => l.rating >= rule.minRating && l.reviews >= rule.minReviews;
    const kids = kidSignals(l);
    if (kids.length && rated(R.kids)) {
      badges.push({ key: 'kids', label: R.kids.label, why: `Its Google listing shows ${kids.slice(0, 2).join(' and ')}, and it is rated ${l.rating.toFixed(1)}.` });
    }
    const learn = beginnerSignals(l);
    if (learn.length && rated(R.beginners)) {
      badges.push({ key: 'beginners', label: R.beginners.label, why: `Its Google listing shows ${learn.slice(0, 2).join(' and ')}, and it is rated ${l.rating.toFixed(1)}.` });
    }
    l.badges = badges;
  }
}

/* ---------------------------------------------------------------- socials */

export const SOCIAL_LABELS = { facebook: 'Facebook', instagram: 'Instagram', x: 'X', tiktok: 'TikTok', youtube: 'YouTube' };

const SOCIAL_HOSTS = {
  facebook: /^https:\/\/www\.facebook\.com\/[^\s"'<>]+$/,
  instagram: /^https:\/\/www\.instagram\.com\/[A-Za-z0-9._]+\/$/,
  x: /^https:\/\/x\.com\/[A-Za-z0-9_]+$/,
  tiktok: /^https:\/\/www\.tiktok\.com\/@[A-Za-z0-9._]+$/,
  youtube: /^https:\/\/www\.youtube\.com\/(@[A-Za-z0-9._-]+|channel\/[A-Za-z0-9_-]+|c\/[^\s"'<>/]+|user\/[^\s"'<>/]+)$/,
};

/** Attaches l.socials ({ facebook, instagram, ... } with full URLs) where known. */
export function applySocials(listings, root) {
  const file = join(root, 'data/socials.json');
  if (!existsSync(file)) return 0;
  const { rinks = {} } = JSON.parse(readFileSync(file, 'utf8'));
  let n = 0;
  for (const l of listings) {
    const s = rinks[l.placeId] || rinks[l.id];
    if (!s) continue;
    const clean = {};
    for (const key of Object.keys(SOCIAL_LABELS)) {
      if (s[key] && SOCIAL_HOSTS[key].test(s[key])) clean[key] = s[key];
    }
    if (Object.keys(clean).length) { l.socials = clean; n++; }
  }
  return n;
}
