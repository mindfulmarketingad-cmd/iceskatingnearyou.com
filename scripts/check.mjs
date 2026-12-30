/**
 * Verifies the built site in dist/. Run after a build:
 *
 *   npm run check        (or `npm test` to build and check)
 *
 * Fails (exit 1) on:
 * - an internal link, image, script or stylesheet that does not resolve to a
 *   file in dist/, or an in-page #anchor with no matching id
 * - a target="_blank" link without rel="noopener"
 * - an indexable page without exactly one <h1>, a canonical tag pointing at
 *   itself, a <title> of 60 characters or less, or a meta description of
 *   150-160 characters
 * - JSON-LD that does not parse
 * - emoji anywhere in the HTML
 * - a sitemap.xml URL that does not exist or is marked noindex
 * - ads.txt not matching the required line exactly
 * - a blog post that uses og-image.jpg or has no hosted hero
 * - a /{state}/ page whose featured image, H1, filter, listicles, related
 *   content and FAQ are out of order, or with content between the filter
 *   and the first listicle item
 * - an indexable generated page whose main content is below the thin-content
 *   word-count floor for that page type
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOG_FEATURED_POOL, DEFAULT_BLOG_FEATURED_ID, featuredImageForBlogPost, featuredImageForPath, loadLifestylePhotos, OUTDOOR_FEATURED_PAGES } from './lib/lifestyle.mjs';
import { directionsDataAttrs, directionsTargets, telHref } from './lib/directions.mjs';
import { listingMapEmbedUrl, listingMapLabel, listingMapQuery } from './lib/listing-map.mjs';
import { STAY22_AID, STAY22_CAMPAIGN, stay22AllezUrl, stay22EmbedUrl } from './lib/stay22.mjs';
import { STATES, slugify } from './lib/listings.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE_URL = 'https://www.iceskatingnearyou.com';
const listingsFile = join(ROOT, 'data/listings.json');
const listingsData = existsSync(listingsFile) ? JSON.parse(readFileSync(listingsFile, 'utf8')) : {};
const importedAt = listingsData.importedAt ? new Date(listingsData.importedAt) : null;
const DATA_DATE_LABEL = importedAt && !Number.isNaN(importedAt.getTime())
  ? importedAt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  : null;
loadLifestylePhotos(ROOT);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (s) => esc(s).replace(/'/g, '&#39;');
const decodeEntities = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function attrOf(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return match ? decodeEntities(match[1]) : '';
}
const ADS_TXT = 'google.com, pub-9332749804326149, DIRECT, f08c47fec0942fa0';
const EMOJI = /\p{Extended_Pictographic}/u;

if (!existsSync(DIST)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const files = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else files.push(p);
  }
})(DIST);

const htmlFiles = files.filter((f) => f.endsWith('.html'));
const errors = [];
const warn = (file, msg) => errors.push(`${relative(DIST, file) || 'index.html'}: ${msg}`);

function collectTyped(node, type, out) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectTyped(item, type, out);
    return;
  }
  const nodeType = node['@type'];
  if (nodeType === type || (Array.isArray(nodeType) && nodeType.includes(type))) out.push(node);
  for (const value of Object.values(node)) collectTyped(value, type, out);
}

function jsonLdTextHasStock(value) {
  return typeof value === 'string'
    && (value.includes('/assets/img/lifestyle/') || value.includes('images.pexels.com') || value.includes('googleusercontent.com'));
}

/** BlogPosting may name the hosted hero. IceSkatingRink and every other type may not. */
function scanJsonLdPhotos(node, hits) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) scanJsonLdPhotos(item, hits);
    return;
  }
  const nodeType = node['@type'];
  const types = Array.isArray(nodeType) ? nodeType : nodeType ? [nodeType] : [];
  if (types.includes('IceSkatingRink') && jsonLdTextHasStock(JSON.stringify(node))) {
    hits.add('stock or remote photo used in IceSkatingRink structured data');
  }
  const skipOwnStrings = types.includes('BlogPosting') || types.includes('IceSkatingRink');
  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') scanJsonLdPhotos(value, hits);
    else if (!skipOwnStrings && jsonLdTextHasStock(value)) hits.add('stock or remote photo used in structured data');
  }
}

function checkRinkPage(file, html, path, rinkNodes) {
  const section = html.match(/<section class="rink-details"[\s\S]*?<\/section>/);
  if (!section) {
    warn(file, 'rink page is missing the Rink details block');
    return;
  }
  const block = section[0];
  if (!/<h2 id="rink-details-heading">Rink details<\/h2>/.test(block)) warn(file, 'Rink details heading is missing');
  if (DATA_DATE_LABEL && !block.includes(`Data last updated ${DATA_DATE_LABEL}.`)) {
    warn(file, `Data last updated note is missing or not ${DATA_DATE_LABEL}`);
  }
  if (/\bNot listed\b|\bundefined\b|\bnull\b/.test(block.replace(/<[^>]+>/g, ' '))) warn(file, 'Rink details block contains an empty or placeholder value');
  const pairs = [...block.matchAll(/<dt>([^<]*)<\/dt><dd>([\s\S]*?)<\/dd>/g)];
  if (!pairs.length) warn(file, 'Rink details block has no facts');
  for (const pair of pairs) {
    const label = pair[1].trim();
    const text = pair[2].replace(/<[^>]+>/g, '').trim();
    if (!label || !text) warn(file, 'Rink details block has an empty label or value');
  }
  if (rinkNodes.length !== 1) warn(file, `${rinkNodes.length} IceSkatingRink nodes`);
  const node = rinkNodes[0];
  if (!node) return;
  if (node.aggregateRating) warn(file, 'IceSkatingRink includes aggregateRating');
  if (node.mainEntityOfPage !== SITE_URL + path) warn(file, `mainEntityOfPage is ${node.mainEntityOfPage}`);
  const websiteHref = (block.match(/<dt>Website<\/dt><dd><a href="([^"]+)"/) || [])[1];
  const website = websiteHref ? websiteHref.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"') : '';
  if (website) {
    if (!Array.isArray(node.sameAs) || node.sameAs.length !== 1 || node.sameAs[0] !== website) {
      warn(file, 'sameAs does not match the rink website');
    }
    if (node.url !== website) warn(file, 'JSON-LD url is not the rink website');
  } else if (node.sameAs) {
    warn(file, 'sameAs is set without a website in Rink details');
  } else if (node.url !== SITE_URL + path) {
    warn(file, `JSON-LD url ${node.url} is not the www rink page`);
  }
  const amenityText = (block.match(/<dt>Amenities<\/dt><dd>([^<]*)<\/dd>/) || [])[1];
  if (amenityText) {
    const expected = amenityText.split(', ').map((name) => name.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"'));
    const got = Array.isArray(node.amenityFeature) ? node.amenityFeature : [];
    if (got.length !== expected.length) warn(file, 'amenityFeature count does not match the visible amenities');
    got.forEach((feature, i) => {
      if (!feature || feature['@type'] !== 'LocationFeatureSpecification' || feature.value !== true || feature.name !== expected[i]) {
        warn(file, `amenityFeature ${i} is not a real LocationFeatureSpecification`);
      }
    });
  } else if (node.amenityFeature) {
    warn(file, 'amenityFeature is set without a visible amenities row');
  }
  const priceText = (block.match(/<dt>Price<\/dt><dd>([^<]*)<\/dd>/) || [])[1];
  if (priceText) {
    if (!/^(\$|\$\$|\$\$\$|\$\$\$\$)$/.test(node.priceRange || '')) warn(file, `priceRange is ${JSON.stringify(node.priceRange)}`);
  } else if (node.priceRange) {
    warn(file, 'priceRange is set without a visible price');
  }

  const aside = (html.match(/<aside class="detail-side">[\s\S]*?<\/aside>/) || [])[0] || '';
  if (!aside) {
    warn(file, 'rink page is missing the visit sidebar');
    return;
  }
  const directions = (aside.match(/<a class="btn btn-primary btn-block"[^>]*>Get directions<\/a>/) || [])[0] || '';
  if (!directions) {
    warn(file, 'rink page sidebar is missing Get directions');
  } else {
    const href = attrOf(directions, 'href');
    const aria = attrOf(directions, 'aria-label');
    const dest = `${node.geo?.latitude},${node.geo?.longitude}`;
    if (!href.startsWith(`https://www.google.com/maps/dir/?api=1&destination=${dest}`)) {
      warn(file, `Get directions href is ${href}`);
    }
    if (/[?&]origin=/.test(href)) warn(file, 'Get directions sets an origin');
    if (!/\sdata-directions(?:\s|=|>)/.test(directions)) warn(file, 'Get directions is missing data-directions');
    if (Number(attrOf(directions, 'data-lat')) !== Number(node.geo?.latitude) || Number(attrOf(directions, 'data-lng')) !== Number(node.geo?.longitude)) {
      warn(file, 'Get directions is missing listing coordinates');
    }
    if (!attrOf(directions, 'data-address') && !(attrOf(directions, 'data-lat') && attrOf(directions, 'data-lng'))) {
      warn(file, 'Get directions is missing a destination');
    }
    if (directions.includes('data-apple-maps')) warn(file, 'Get directions still uses data-apple-maps');
    if (aria !== `Get directions to ${node.name}`) warn(file, `directions aria-label is ${aria}`);
    if (!/target="_blank"/.test(directions) || !/rel="nofollow noopener noreferrer"/.test(directions)) {
      warn(file, 'Get directions is missing a new-tab rel');
    }
  }
  const call = (aside.match(/<a class="btn btn-outline btn-block"[^>]*>Call Now<\/a>/) || [])[0] || '';
  const phoneHref = decodeEntities((aside.match(/<dt>Phone<\/dt><dd><a href="(tel:[^"]+)"/) || [])[1] || '');
  if (phoneHref) {
    if (!call) warn(file, 'sidebar phone has no Call Now button');
    else if (attrOf(call, 'href') !== phoneHref) warn(file, `Call Now href ${attrOf(call, 'href')} != ${phoneHref}`);
    else if (attrOf(call, 'aria-label') !== `Call ${node.name}`) warn(file, `Call Now aria-label is ${attrOf(call, 'aria-label')}`);
    if (directions && call && aside.indexOf(directions) > aside.indexOf(call)) warn(file, 'Call Now is before Get directions');
  } else if (call) {
    warn(file, 'Call Now is present without a phone number');
  } else if (!aside.includes('<dt>Phone</dt><dd><span class="missing">Not listed</span>')) {
    warn(file, 'phone fact is neither a number nor Not listed');
  }

  const listing = (listingsData.listings || []).find((row) =>
    row.name === node.name
    && Number(row.lat) === Number(node.geo?.latitude)
    && Number(row.lng) === Number(node.geo?.longitude)
  );
  if (!listing) {
    warn(file, 'rink page listing could not be matched for map checks');
    return;
  }
  const mapQuery = listingMapQuery(listing);
  const mapSrc = listingMapEmbedUrl(listing);
  const mapBlock = (html.match(/<section class="listing-minimap"[\s\S]*?<\/section>/) || [])[0] || '';
  if (mapQuery) {
    if (!mapBlock) warn(file, 'rink page is missing the listing minimap');
    else {
      const label = listingMapLabel(listing);
      if (!mapBlock.includes(`aria-label="${attr(label)}"`)) {
        warn(file, `minimap aria-label is missing "${label}"`);
      }
      if (!mapBlock.includes(`title="${attr(label)}"`)) {
        warn(file, `minimap iframe title is missing "${label}"`);
      }
      if (!mapBlock.includes('loading="lazy"')) warn(file, 'minimap iframe is not lazy-loaded');
      if (!mapBlock.includes('listing-minimap-frame')) warn(file, 'minimap is missing a reserved-height frame');
      const embed = (mapBlock.match(/data-embed-src="([^"]+)"/) || [])[1] || '';
      const decoded = embed.replace(/&amp;/g, '&');
      if (decoded !== mapSrc) warn(file, `minimap embed is ${decoded || '(none)'}`);
      if (!mapBlock.includes('>Get directions</a>')) warn(file, 'minimap is missing Get directions');
      const mapDirections = (mapBlock.match(/<a class="btn btn-outline btn-sm"[^>]*>Get directions<\/a>/) || [])[0] || '';
      if (mapDirections && (!/\sdata-directions(?:\s|=|>)/.test(mapDirections) || mapDirections.includes('data-apple-maps'))) {
        warn(file, 'minimap Get directions is missing data-directions');
      }
    }
  } else if (mapBlock) {
    warn(file, 'minimap is present without listing coordinates or an address');
  }

  const stayBlock = (html.match(/<section class="where-to-stay"[\s\S]*?<\/section>/) || [])[0] || '';
  const stayEmbed = stay22EmbedUrl(listing);
  const stayAllez = stay22AllezUrl(listing);
  if (stayEmbed && stayAllez) {
    if (!stayBlock) warn(file, 'rink page is missing the Where to Stay section');
    else {
      if (!stayBlock.includes(`Where to Stay Near ${esc(listing.name)}`)) {
        warn(file, 'Where to Stay heading is missing the listing name');
      }
      if (!stayBlock.includes('id="where-to-stay"') && !html.includes('id="where-to-stay"')) {
        warn(file, 'Where to Stay section is missing id="where-to-stay"');
      }
      if (!stayBlock.includes('loading="lazy"')) warn(file, 'Stay22 iframe is not lazy-loaded');
      if (!stayBlock.includes('where-to-stay-frame')) warn(file, 'Stay22 embed is missing a reserved-height frame');
      const embed = ((stayBlock.match(/data-embed-src="([^"]+)"/) || [])[1] || '').replace(/&amp;/g, '&');
      if (embed !== stayEmbed) warn(file, `Stay22 embed is ${embed || '(none)'}`);
      if (!embed.includes(`aid=${STAY22_AID}`) || !embed.includes(`campaign=${STAY22_CAMPAIGN}`)) {
        warn(file, 'Stay22 embed is missing the affiliate id or listing_page campaign');
      }
      const cta = (stayBlock.match(/<a class="btn btn-primary"[^>]*>See stays near /) || [])[0] || '';
      const href = attrOf(cta, 'href').replace(/&amp;/g, '&');
      if (href !== stayAllez) warn(file, `Stay22 CTA is ${href || '(none)'}`);
      if (!/rel="sponsored nofollow noopener"/.test(cta) || !/target="_blank"/.test(cta)) {
        warn(file, 'Stay22 CTA is missing sponsored nofollow noopener');
      }
      if (!stayBlock.includes('Stay links are affiliate links')) warn(file, 'Stay22 affiliate disclosure is missing');
      const detailsAt = html.indexOf('class="rink-details"');
      const stayAt = html.indexOf('id="where-to-stay"');
      if (detailsAt !== -1 && stayAt !== -1 && stayAt < detailsAt) {
        warn(file, 'Where to Stay appears above the main listing content');
      }
    }
  } else if (stayBlock) {
    warn(file, 'Where to Stay is present without a listing location');
  }
}

function checkListingCtas(file, html) {
  if (!html.includes('class="entry') && !html.includes('rink-card')) return;
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  let entryWarned = false;
  for (const match of markup.matchAll(/<li class="entry(?: entry-compact)?"[\s\S]*?<\/li>/g)) {
    if (entryWarned) break;
    const entry = match[0];
    const directions = (entry.match(/<a class="btn btn-outline btn-sm"[^>]*>Get directions<\/a>/) || [])[0] || '';
    if (!directions) {
      warn(file, 'rink listing is missing Get directions');
      entryWarned = true;
      break;
    }
    const href = attrOf(directions, 'href');
    const aria = attrOf(directions, 'aria-label');
    if (!href.startsWith('https://www.google.com/maps/dir/?api=1&destination=') || /[?&]origin=/.test(href)) {
      warn(file, `listing Get directions URL is ${href}`);
      entryWarned = true;
    }
    if (!/\sdata-directions(?:\s|=|>)/.test(directions) || directions.includes('data-apple-maps')) {
      warn(file, 'listing Get directions is missing data-directions');
      entryWarned = true;
    }
    if (!(attrOf(directions, 'data-lat') && attrOf(directions, 'data-lng')) && !attrOf(directions, 'data-address')) {
      warn(file, 'listing Get directions is missing coordinates and an address');
      entryWarned = true;
    }
    if (!aria.startsWith('Get directions to ')) {
      warn(file, `listing directions aria-label is ${aria}`);
      entryWarned = true;
    }
    if (entry.includes('Phone not listed') && entry.includes('>Call Now</a>')) {
      warn(file, 'Call Now is shown for a rink with no phone');
      entryWarned = true;
    }
    const numberLink = entry.match(/<a href="(tel:[^"]+)">/);
    if (numberLink && !entry.includes('>Call Now</a>')) {
      warn(file, 'listing with a phone number is missing Call Now');
      entryWarned = true;
    }
    const call = (entry.match(/<a class="btn btn-outline btn-sm"[^>]*>Call Now<\/a>/) || [])[0] || '';
    if (call) {
      const tel = attrOf(call, 'href');
      if (!/^tel:\+?\d{10,}$/.test(tel)) {
        warn(file, `Call Now href is ${tel}`);
        entryWarned = true;
      }
      if (!attrOf(call, 'aria-label').startsWith('Call ')) {
        warn(file, 'Call Now aria-label is missing the rink name');
        entryWarned = true;
      }
      if (entry.indexOf('>Get directions</a>') > entry.indexOf('>Call Now</a>')) {
        warn(file, 'Call Now appears before Get directions');
        entryWarned = true;
      }
    }
  }
  let cardWarned = false;
  for (const match of markup.matchAll(/<article class="card rink-card[\s\S]*?<\/article>/g)) {
    if (cardWarned) break;
    const card = match[0];
    const directions = (card.match(/<a class="btn btn-outline btn-sm"[^>]*>Get directions<\/a>/) || [])[0] || '';
    if (!directions) {
      warn(file, 'rink card is missing Get directions');
      cardWarned = true;
      break;
    }
    const href = attrOf(directions, 'href');
    if (!href.startsWith('https://www.google.com/maps/dir/?api=1&destination=') || /[?&]origin=/.test(href)) {
      warn(file, `rink card Get directions URL is ${href}`);
      cardWarned = true;
    }
    if (!/\sdata-directions(?:\s|=|>)/.test(directions) || directions.includes('data-apple-maps')) {
      warn(file, 'rink card Get directions is missing data-directions');
      cardWarned = true;
    }
    if (!(attrOf(directions, 'data-lat') && attrOf(directions, 'data-lng')) && !attrOf(directions, 'data-address')) {
      warn(file, 'rink card Get directions is missing coordinates and an address');
      cardWarned = true;
    }
    if (!attrOf(directions, 'aria-label').startsWith('Get directions to ')) {
      warn(file, 'rink card directions aria-label is missing the rink name');
      cardWarned = true;
    }
    const call = (card.match(/<a class="btn btn-outline btn-sm"[^>]*>Call Now<\/a>/) || [])[0] || '';
    if (call) {
      if (!/^tel:\+?\d{10,}$/.test(attrOf(call, 'href'))) {
        warn(file, `rink card Call Now href is ${attrOf(call, 'href')}`);
        cardWarned = true;
      }
      if (!attrOf(call, 'aria-label').startsWith('Call ')) {
        warn(file, 'rink card Call Now aria-label is missing the rink name');
        cardWarned = true;
      }
      if (card.indexOf('>Get directions</a>') > card.indexOf('>Call Now</a>')) {
        warn(file, 'rink card Call Now appears before Get directions');
        cardWarned = true;
      }
    }
  }
}

const urlPathFor = (file) => {
  const rel = '/' + relative(DIST, file).replace(/\\/g, '/');
  return rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel;
};

function resolves(target) {
  const clean = decodeURIComponent(target.split('#')[0].split('?')[0]);
  if (!clean) return true;
  const p = join(DIST, clean);
  if (existsSync(p) && statSync(p).isFile()) return true;
  return existsSync(join(p, 'index.html'));
}

const idsByFile = new Map();
const getIds = (file, html) => {
  if (!idsByFile.has(file)) idsByFile.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return idsByFile.get(file);
};

const noindexPaths = new Set();
let linkCount = 0;

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const path = urlPathFor(file);
  const isRedirectStub = /http-equiv="refresh"/.test(html);
  const noindex = /<meta name="robots" content="noindex/.test(html);
  if (noindex) noindexPaths.add(path);

  // Strip inline scripts/JSON so code is not read as markup.
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');

  for (const m of markup.matchAll(/\s(href|src)="([^"]*)"/g)) {
    const url = m[2].replace(/&amp;/g, '&');
    if (url.startsWith('/') && !url.startsWith('//')) {
      linkCount++;
      if (/^\/states\/[a-z-]+\/?$/.test(url.split('#')[0])) warn(file, `legacy state URL ${url}; use /{state}/`);
      if (!resolves(url)) warn(file, `broken internal ${m[1]}: ${url}`);
      const hash = url.split('#')[1];
      if (hash) {
        const targetFile = url.split('#')[0] ? null : file;
        if (targetFile && !getIds(file, html).has(hash)) warn(file, `missing anchor: ${url}`);
      }
    } else if (url.startsWith('#') && url.length > 1) {
      linkCount++;
      if (!getIds(file, html).has(url.slice(1))) warn(file, `missing anchor: ${url}`);
    }
  }

  for (const m of markup.matchAll(/<a\b[^>]*>/g)) {
    const tag = m[0];
    if (/target="_blank"/.test(tag) && !/rel="[^"]*noopener/.test(tag)) warn(file, `target=_blank without noopener: ${tag.slice(0, 120)}`);
    const href = (tag.match(/href="([^"]*)"/) || [])[1] || '';
    if (/^https?:\/\//.test(href) && !href.startsWith(SITE_URL) && !/rel="/.test(tag)) warn(file, `external link without rel: ${href}`);
  }

  if (EMOJI.test(html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ''))) warn(file, 'contains emoji');
  if (html.includes('googleusercontent.com') || html.includes('streetviewpixels-pa.googleapis.com')) warn(file, 'hotlinked Google photo URL');
  if (html.includes('images.pexels.com')) warn(file, 'hotlinked Pexels photo URL');
  if (/<img\b[^>]*\ssrc="[^"]*\/fallbacks\/rink-/.test(markup)) warn(file, 'listing image src is still an SVG fallback');
  for (const img of markup.matchAll(/<img\b[^>]*\/assets\/img\/lifestyle\/[^>]*>/g)) {
    if (!/\balt="[^"]+"/.test(img[0])) warn(file, `lifestyle image missing alt text: ${img[0].slice(0, 120)}`);
  }
  if (html.includes('aggregateRating')) warn(file, 'third-party aggregateRating in schema');
  if (html.includes('https://iceskatingnearyou.com')) warn(file, 'absolute URL uses the apex host instead of www');

  const rinkNodes = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const parsed = JSON.parse(m[1]);
      const hits = new Set();
      scanJsonLdPhotos(parsed, hits);
      for (const hit of hits) warn(file, hit);
      collectTyped(parsed, 'IceSkatingRink', rinkNodes);
    } catch {
      warn(file, 'JSON-LD does not parse');
    }
  }
  if (rinkNodes.length) checkRinkPage(file, html, path, rinkNodes);
  checkListingCtas(file, html);

  if (path === '/') {
    for (const img of markup.matchAll(/<img\b[^>]*>/g)) {
      const alt = (img[0].match(/\balt="([^"]*)"/) || [])[1];
      if (!alt) warn(file, `image missing alt text: ${img[0].slice(0, 100)}`);
    }
  }

  if (isRedirectStub) continue;

  const h1s = (markup.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) warn(file, `${h1s} <h1> elements`);
  if (noindex) continue;

  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const titleText = title.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  if (!titleText || titleText.length > 60) warn(file, `title is ${titleText.length} chars: ${titleText}`);
  const desc = ((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '')
    .replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  if (desc.length < 150 || desc.length > 160) warn(file, `description is ${desc.length} chars: ${desc}`);
  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (canonical !== SITE_URL + path) warn(file, `canonical ${canonical} != ${SITE_URL + path}`);
}

/* sitemap.xml */
const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const url of sitemapUrls) {
  const path = url.replace(SITE_URL, '');
  if (!url.startsWith(`${SITE_URL}/`) && url !== `${SITE_URL}/`) errors.push(`sitemap.xml: ${url} is not on the www host`);
  if (!resolves(path)) errors.push(`sitemap.xml: ${url} does not exist`);
  if (noindexPaths.has(path)) errors.push(`sitemap.xml: ${url} is noindex`);
}
if (new Set(sitemapUrls).size !== sitemapUrls.length) errors.push('sitemap.xml: duplicate URLs');

/* root files */
const ads = readFileSync(join(DIST, 'ads.txt'), 'utf8').trim();
if (ads !== ADS_TXT) errors.push(`ads.txt is "${ads}"`);
if (!/Sitemap: https:\/\/www\.iceskatingnearyou\.com\/sitemap\.xml/.test(readFileSync(join(DIST, 'robots.txt'), 'utf8'))) errors.push('robots.txt has no www sitemap line');
if (sitemap.includes('googleusercontent.com') || sitemap.includes('https://iceskatingnearyou.com/')) errors.push('sitemap.xml contains a non-www or Google photo URL');
if (sitemapUrls.some((url) => /\/states\/[a-z-]+\/?$/.test(url.replace(SITE_URL, '')))) {
  errors.push('sitemap.xml still lists a /states/{state}/ URL');
}

/* State pages: /{state}/ layout, featured image, one video, FAQ schema, no search hero. */
const stateSlugs = new Set(Object.values(STATES).map((name) => slugify(name)));
const statePagePaths = [...stateSlugs].map((slug) => `/${slug}/`).filter((pagePath) => existsSync(join(DIST, pagePath, 'index.html')));
for (const pagePath of statePagePaths) {
  const html = readFileSync(join(DIST, pagePath, 'index.html'), 'utf8');
  if (html.includes('data-gsearch') || html.includes('gh-form')) errors.push(`${pagePath}: state page still has the Google-style search box`);
  const featuredAt = html.indexOf('class="hub-hero-img state-featured"');
  const h1At = html.indexOf('<h1');
  const ledeAt = html.indexOf('class="lede"');
  const videoAt = html.indexOf('class="state-video"');
  const filterAt = html.indexOf('data-list-tools');
  const listAt = html.indexOf('state-listicle');
  const relatedAt = html.indexOf('id="related-content"');
  const faqAt = html.indexOf('class="faq"');
  if (!(featuredAt > -1 && h1At > featuredAt && ledeAt > h1At && filterAt > ledeAt && listAt > filterAt && relatedAt > listAt && faqAt > relatedAt)) {
    errors.push(`${pagePath}: state page sections are out of order`);
  }
  if (videoAt === -1 || videoAt > filterAt) {
    errors.push(`${pagePath}: skating video must sit above the filter tool`);
  }
  const formEnd = html.indexOf('</form>', filterAt);
  const firstEntry = html.indexOf('<li class="entry', formEnd);
  if (formEnd === -1 || firstEntry === -1) {
    errors.push(`${pagePath}: filter tool or first listicle item is missing`);
  } else {
    const between = html.slice(formEnd + '</form>'.length, firstEntry)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\/?(?:div|ol|ul|section)(?:\s[^>]*)?>/g, '')
      .replace(/\s+/g, '');
    if (between) errors.push(`${pagePath}: content sits between the filter tool and the first listicle item`);
  }
  if (!html.includes('class="hub-hero-img state-featured"') || !html.includes('/assets/img/lifestyle/')) {
    errors.push(`${pagePath}: missing featured image`);
  }
  const featuredTag = (html.match(/<figure class="hub-hero-img state-featured">[\s\S]*?<img [^>]+>/) || [])[0] || '';
  if (!/width="1200"/.test(featuredTag) || !/height="675"/.test(featuredTag)) {
    errors.push(`${pagePath}: featured image is missing width/height attributes`);
  }
  if (!html.includes('<video') || !html.includes('/assets/video/hero.mp4')) {
    errors.push(`${pagePath}: missing the state video`);
  }
  if (!html.includes('"@type":"FAQPage"') && !html.includes('"@type": "FAQPage"')) {
    errors.push(`${pagePath}: missing FAQPage JSON-LD`);
  }
}

function mainWordCount(html) {
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [html])[0]
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, ' ')
    .replace(/<div class="ad-slot[\s\S]*?<\/div>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return main ? main.split(' ').length : 0;
}

function thinFloorFor(pagePath) {
  if (/^\/[a-z0-9-]+\/$/.test(pagePath) && stateSlugs.has(pagePath.slice(1, -1))) return 280;
  if (/^\/[a-z0-9-]+\/[a-z0-9-]+\/$/.test(pagePath) && !pagePath.startsWith('/blog/') && !pagePath.startsWith('/find/') && !pagePath.startsWith('/near/') && !pagePath.startsWith('/map/') && !pagePath.startsWith('/open/')) return 180;
  if (/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\/$/.test(pagePath)) return 160;
  if (pagePath.startsWith('/find/') || pagePath.startsWith('/near/')) return 180;
  return 0;
}

for (const file of htmlFiles) {
  const pagePath = urlPathFor(file);
  const html = readFileSync(file, 'utf8');
  if (/<meta name="robots" content="noindex/.test(html)) continue;
  const floor = thinFloorFor(pagePath);
  if (!floor) continue;
  const words = mainWordCount(html);
  if (words < floor) errors.push(`${pagePath}: thin content (${words} words, floor ${floor})`);
}

/* Outdoor hubs need a unique hosted hero, not the site-wide social image. */
const seenHeroes = new Set();
for (const pagePath of Object.keys(OUTDOOR_FEATURED_PAGES)) {
  const file = join(DIST, pagePath, 'index.html');
  if (!existsSync(file)) {
    errors.push(`${pagePath}: outdoor page is missing`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  const image = featuredImageForPath(pagePath);
  const absolute = `${SITE_URL}${image.hero}`;
  if (seenHeroes.has(image.hero)) errors.push(`${pagePath}: featured photo is reused`);
  seenHeroes.add(image.hero);
  if (!html.includes(`class="hub-hero-img"`) || !html.includes(`src="${image.hero}"`)) {
    errors.push(`${pagePath}: missing on-page featured image ${image.hero}`);
  }
  if (!html.includes(`alt="${esc(image.alt)}"`)) errors.push(`${pagePath}: featured image alt does not describe the scene`);
  if (image.author && !html.includes(`>${esc(image.author)}</a>`)) errors.push(`${pagePath}: photographer credit is missing`);
  const og = (html.match(/<meta property="og:image" content="([^"]*)"/) || [])[1];
  const tw = (html.match(/<meta name="twitter:image" content="([^"]*)"/) || [])[1];
  if (og !== absolute) errors.push(`${pagePath}: og:image is ${og || 'missing'}`);
  if (tw !== absolute) errors.push(`${pagePath}: twitter:image is ${tw || 'missing'}`);
  if (html.includes('/assets/img/og-image.jpg')) errors.push(`${pagePath}: still uses the generic og-image.jpg`);
  const width = (html.match(/<meta property="og:image:width" content="([^"]*)"/) || [])[1];
  const height = (html.match(/<meta property="og:image:height" content="([^"]*)"/) || [])[1];
  if (width !== String(image.width) || height !== String(image.height)) {
    errors.push(`${pagePath}: og:image dimensions are ${width}x${height}, expected ${image.width}x${image.height}`);
  }
  if (!html.includes('"@type":"CollectionPage"') && !html.includes('"@type": "CollectionPage"')) {
    errors.push(`${pagePath}: CollectionPage schema is missing`);
  }
}

/* Blog posts need a hosted hero and that same photo as the social image. */
const outdoorHeroFiles = new Set(Object.values(OUTDOOR_FEATURED_PAGES).map((id) => `/assets/img/lifestyle/${id}.webp`));
if (outdoorHeroFiles.has(`/assets/img/lifestyle/${DEFAULT_BLOG_FEATURED_ID}.webp`)) {
  errors.push('default blog featured photo reuses an outdoor page hero');
}
for (const id of BLOG_FEATURED_POOL) {
  if (outdoorHeroFiles.has(`/assets/img/lifestyle/${id}.webp`)) errors.push(`blog pool photo ${id} reuses an outdoor page hero`);
}
const autoA = featuredImageForBlogPost({ slug: 'future-skate-guide' });
const autoB = featuredImageForBlogPost({ slug: 'future-skate-guide' });
if (autoA.hero !== autoB.hero || autoA.width !== 1200 || autoA.height !== 675 || !autoA.hero.startsWith('/assets/img/lifestyle/')) {
  errors.push('blog posts without an image do not get a stable 1200x675 lifestyle hero');
}
if (!BLOG_FEATURED_POOL.includes(autoA.id)) errors.push(`default blog photo ${autoA.id} is outside the public-skate pool`);
const override = featuredImageForBlogPost({ slug: 'future-skate-guide', image: 'pexels-6015973' });
if (override.id !== 'pexels-6015973') errors.push('per-post blog featured image was ignored');
const blogPostPaths = htmlFiles.map(urlPathFor).filter((pagePath) => /^\/blog\/[^/]+\/$/.test(pagePath));
if (!blogPostPaths.length) errors.push('no blog post pages were built');
for (const pagePath of blogPostPaths) {
  const file = join(DIST, pagePath, 'index.html');
  const html = readFileSync(file, 'utf8');
  if (html.includes('/assets/img/og-image.jpg')) errors.push(`${pagePath}: still uses the generic og-image.jpg`);
  const headStart = html.indexOf('<div class="hub-hero-inner">');
  const heroAt = html.indexOf('class="hub-hero-img"');
  if (headStart === -1 || heroAt === -1 || !html.slice(headStart, heroAt).includes('<h1')) {
    errors.push(`${pagePath}: missing featured image next to the heading`);
  }
  const figure = (html.match(/<figure class="hub-hero-img">[\s\S]*?<\/figure>/) || [])[0] || '';
  const heroSrc = (figure.match(/<img src="([^"]+)"/) || [])[1];
  if (!heroSrc || !heroSrc.startsWith('/assets/img/lifestyle/')) {
    errors.push(`${pagePath}: hero is not a hosted lifestyle photo`);
    continue;
  }
  if (!figure.includes('width="1200"') || !figure.includes('height="675"')) {
    errors.push(`${pagePath}: hero is not marked at its 1200x675 size`);
  }
  if (!/Photo by <a [^>]*rel="noopener noreferrer">[^<]+<\/a>/.test(figure) || !figure.includes('https://www.pexels.com/')) {
    errors.push(`${pagePath}: photographer credit is missing`);
  }
  const absolute = `${SITE_URL}${heroSrc}`;
  const og = (html.match(/<meta property="og:image" content="([^"]*)"/) || [])[1];
  const tw = (html.match(/<meta name="twitter:image" content="([^"]*)"/) || [])[1];
  if (og !== absolute) errors.push(`${pagePath}: og:image is ${og || 'missing'}`);
  if (tw !== absolute) errors.push(`${pagePath}: twitter:image is ${tw || 'missing'}`);
  if (!String(og || '').startsWith(`${SITE_URL}/`)) errors.push(`${pagePath}: og:image is not an absolute www URL`);
  const width = (html.match(/<meta property="og:image:width" content="([^"]*)"/) || [])[1];
  const height = (html.match(/<meta property="og:image:height" content="([^"]*)"/) || [])[1];
  if (width !== '1200' || height !== '675') errors.push(`${pagePath}: og:image dimensions are ${width}x${height}, expected 1200x675`);
  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (canonical !== `${SITE_URL}${pagePath}`) errors.push(`${pagePath}: canonical ${canonical || 'missing'} is not the www URL`);
  let postingImage = null;
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const nodes = [];
      collectTyped(JSON.parse(match[1]), 'BlogPosting', nodes);
      if (nodes[0] && nodes[0].image) postingImage = nodes[0].image;
    } catch { /* parse errors are already reported */ }
  }
  if (postingImage !== absolute) errors.push(`${pagePath}: BlogPosting image is ${postingImage || 'missing'}`);
  if (pagePath === '/blog/how-much-does-ice-skating-cost/') {
    if (heroSrc !== `/assets/img/lifestyle/${DEFAULT_BLOG_FEATURED_ID}.webp`) {
      errors.push(`${pagePath}: expected the public-skate featured photo ${DEFAULT_BLOG_FEATURED_ID}`);
    }
    if (outdoorHeroFiles.has(heroSrc)) errors.push(`${pagePath}: featured photo reuses an outdoor page hero`);
  }
}

/* Viator affiliate CTAs on state, city, and blog pages. */
{
  const { VIATOR_PID, VIATOR_MCID, VIATOR_MEDIUM, viatorSearchUrl } = await import('./lib/viator.mjs');
  const samples = [
    { path: '/new-york/', expect: 'ice skating New York' },
    { path: '/new-york/new-york/', expect: 'ice skating New York New York' },
    { path: '/blog/how-to-ice-skate-for-beginners/', expect: 'ice skating' },
  ];
  for (const sample of samples) {
    const file = join(DIST, sample.path.replace(/^\//, ''), 'index.html');
    if (!existsSync(file)) {
      errors.push(`${sample.path}: expected generated page for Viator CTA check is missing`);
      continue;
    }
    const html = readFileSync(file, 'utf8');
    const block = (html.match(/<section class="viator-book"[\s\S]*?<\/section>/) || [])[0] || '';
    if (!block) errors.push(`${sample.path}: missing Viator Book a visit section`);
    const href = (block.match(/href="([^"]+)"/) || [])[1] || '';
    const expected = viatorSearchUrl(sample.expect);
    if (!href.includes(`pid=${VIATOR_PID}`) || !href.includes(`mcid=${VIATOR_MCID}`) || !href.includes(`medium=${VIATOR_MEDIUM}`)) {
      errors.push(`${sample.path}: Viator link is missing affiliate params: ${href || '(none)'}`);
    }
    if (href && href !== expected.replace(/&/g, '&amp;') && href !== expected) {
      errors.push(`${sample.path}: Viator search URL is ${href}, expected ${expected}`);
    }
    if (!/rel="sponsored noopener"/.test(block)) errors.push(`${sample.path}: Viator CTA missing rel="sponsored noopener"`);
    if (!block.includes('IceSkatingNearYou.com is a Viator affiliate')) errors.push(`${sample.path}: missing Viator affiliate disclosure`);
  }
}

/* Ebook buy CTAs on the homepage, state, city, and blog pages. */
{
  const {
    EBOOK_PAYMENT_URL,
    EBOOK_PRICE_LABEL,
    EBOOK_TITLE,
    EBOOK_AUTHOR,
    EBOOK_CTA_LABEL,
    EBOOK_PAGE_PATH,
    EBOOK_PAGE_TITLE,
    EBOOK_PAGE_DESCRIPTION,
    EBOOK_DOWNLOAD_PATH,
    EBOOK_DOWNLOAD_SLUG,
    EBOOK_PDF_HREF,
    EBOOK_PREVIEWS,
    EBOOK_OG_IMAGE,
  } = await import('./lib/ebook.mjs');
  const samples = ['/', '/new-york/', '/new-york/new-york/', '/blog/how-to-ice-skate-for-beginners/'];
  for (const path of samples) {
    const file = path === '/' ? join(DIST, 'index.html') : join(DIST, path.replace(/^\//, ''), 'index.html');
    if (!existsSync(file)) {
      errors.push(`${path}: expected generated page for ebook CTA check is missing`);
      continue;
    }
    const html = readFileSync(file, 'utf8');
    const block = (html.match(/<section class="ebook-cta"[\s\S]*?<\/section>/) || [])[0] || '';
    if (!block) errors.push(`${path}: missing ebook buy CTA section`);
    if (!block.includes(EBOOK_TITLE.replace(/&/g, '&amp;')) && !block.includes(EBOOK_TITLE)) {
      errors.push(`${path}: ebook CTA is missing the guide title`);
    }
    if (block.includes(EBOOK_PRICE_LABEL) || block.includes('9.99')) {
      errors.push(`${path}: ebook CTA should not show the price`);
    }
    const href = (block.match(/href="([^"]+)"/) || [])[1] || '';
    if (href !== EBOOK_PAGE_PATH) errors.push(`${path}: ebook CTA link is ${href || '(none)'}, expected ${EBOOK_PAGE_PATH}`);
    if (!block.includes(EBOOK_CTA_LABEL)) errors.push(`${path}: ebook CTA is missing "${EBOOK_CTA_LABEL}"`);
    if (block.includes(EBOOK_PAYMENT_URL)) errors.push(`${path}: ebook CTA should not link straight to Stripe`);
    if (html.includes(EBOOK_DOWNLOAD_SLUG) || html.includes(EBOOK_DOWNLOAD_PATH)) {
      errors.push(`${path}: public page leaked the unguessable download path`);
    }
  }

  const productFile = join(DIST, EBOOK_PAGE_PATH.replace(/^\//, ''), 'index.html');
  if (!existsSync(productFile)) errors.push(`${EBOOK_PAGE_PATH}: product page is missing`);
  else {
    const html = readFileSync(productFile, 'utf8');
    if (/<meta name="robots" content="noindex/.test(html)) errors.push(`${EBOOK_PAGE_PATH}: product page should be indexable`);
    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    if (title.replace(/&amp;/g, '&') !== EBOOK_PAGE_TITLE) errors.push(`${EBOOK_PAGE_PATH}: title is ${title || 'missing'}`);
    if (!html.includes(EBOOK_PAGE_DESCRIPTION)) errors.push(`${EBOOK_PAGE_PATH}: meta description does not match`);
    if (!html.includes('<h1>Learn to Ice Skate Guide for Beginners</h1>')) errors.push(`${EBOOK_PAGE_PATH}: missing expected H1`);
    if (!html.includes(EBOOK_PRICE_LABEL)) errors.push(`${EBOOK_PAGE_PATH}: product page is missing ${EBOOK_PRICE_LABEL}`);
    if (!html.includes(EBOOK_PAYMENT_URL)) errors.push(`${EBOOK_PAGE_PATH}: product page is missing the Stripe payment link`);
    if (!html.includes(EBOOK_AUTHOR)) errors.push(`${EBOOK_PAGE_PATH}: product page is missing the author`);
    if (!html.includes('ebook-previews') || EBOOK_PREVIEWS.some((img) => !html.includes(img.src))) {
      errors.push(`${EBOOK_PAGE_PATH}: product page is missing preview images`);
    }
    if (!html.includes(EBOOK_OG_IMAGE)) errors.push(`${EBOOK_PAGE_PATH}: product page is missing the OG image`);
    if (!html.includes('/blog/how-to-ice-skate-for-beginners/') || !html.includes('/states/') || !html.includes('/search/')) {
      errors.push(`${EBOOK_PAGE_PATH}: product page is missing internal links to beginner guides or the rink finder`);
    }
    const types = [];
    for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try { types.push(JSON.parse(match[1])); } catch { /* reported elsewhere */ }
    }
    const flat = [];
    const walk = (node) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) { node.forEach(walk); return; }
      if (node['@graph']) walk(node['@graph']);
      if (node['@type']) flat.push(node);
      for (const v of Object.values(node)) if (v && typeof v === 'object') walk(v);
    };
    types.forEach(walk);
    const hasType = (name) => flat.some((n) => {
      const t = n['@type'];
      return t === name || (Array.isArray(t) && t.includes(name));
    });
    if (!hasType('FAQPage')) errors.push(`${EBOOK_PAGE_PATH}: missing FAQPage schema`);
    if (!hasType('Book')) errors.push(`${EBOOK_PAGE_PATH}: missing Book schema`);
    if (!hasType('Product')) errors.push(`${EBOOK_PAGE_PATH}: missing Product schema`);
    const offer = flat.find((n) => n['@type'] === 'Offer' || (n.offers && n.offers.price));
    const price = (offer && offer.price) || (flat.find((n) => n.offers)?.offers?.price);
    if (String(price) !== '9.99') errors.push(`${EBOOK_PAGE_PATH}: Product/Book offer price is ${price || 'missing'}`);
    if (html.includes(EBOOK_DOWNLOAD_SLUG)) errors.push(`${EBOOK_PAGE_PATH}: product page leaked the unguessable download path`);
  }
  if (!sitemapUrls.includes(`https://www.iceskatingnearyou.com${EBOOK_PAGE_PATH}`) && !sitemapUrls.includes(`${SITE_URL}${EBOOK_PAGE_PATH}`)) {
    errors.push(`sitemap.xml is missing ${EBOOK_PAGE_PATH}`);
  }
  const footerSample = readFileSync(join(DIST, 'index.html'), 'utf8');
  if (!footerSample.includes(`href="${EBOOK_PAGE_PATH}"`)) errors.push('homepage footer is missing the ebook product page link');

  const thanksFile = join(DIST, EBOOK_DOWNLOAD_PATH.replace(/^\//, ''), 'index.html');
  const pdfFile = join(DIST, EBOOK_PDF_HREF.replace(/^\//, ''));
  if (!existsSync(thanksFile)) errors.push(`${EBOOK_DOWNLOAD_PATH}: thank-you page is missing`);
  else {
    const html = readFileSync(thanksFile, 'utf8');
    if (!/<meta name="robots" content="noindex/.test(html)) errors.push(`${EBOOK_DOWNLOAD_PATH}: thank-you page is not noindex`);
    if (html.includes('googletagmanager.com') || html.includes('gtag/js') || html.includes('adsbygoogle.js')) {
      errors.push(`${EBOOK_DOWNLOAD_PATH}: thank-you page should not load analytics or ads`);
    }
    if (!html.includes(EBOOK_PDF_HREF) && !html.includes(EBOOK_PDF_HREF.replace(/&/g, '&amp;'))) {
      errors.push(`${EBOOK_DOWNLOAD_PATH}: thank-you page is missing the PDF download link`);
    }
    const h1s = (html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').match(/<h1[\s>]/g) || []).length;
    if (h1s !== 1) errors.push(`${EBOOK_DOWNLOAD_PATH}: thank-you page has ${h1s} <h1> elements`);
  }
  if (!existsSync(pdfFile)) errors.push(`${EBOOK_PDF_HREF}: PDF is missing from the unguessable path`);
  if (sitemapUrls.some((url) => url.includes(EBOOK_DOWNLOAD_SLUG) || url.includes('/download/'))) {
    errors.push('sitemap.xml includes the ebook download path');
  }
  const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
  if (!robots.includes('Disallow: /download/')) errors.push('robots.txt does not disallow /download/');
}

{
  const coords = directionsTargets({
    name: 'Test Rink', lat: 34.6, lng: -86.5, placeId: 'ChIJtest',
    fullAddress: '1 Main St, City, AL 35000', street: '1 Main St', phone: '+1 256-555-0100',
  });
  if (!coords || coords.kind !== 'coordinates') errors.push('directions: coordinates were not preferred');
  if (coords?.google !== 'https://www.google.com/maps/dir/?api=1&destination=34.6,-86.5') {
    errors.push(`directions: google coordinate URL is ${coords?.google}`);
  }
  if (coords?.apple !== 'https://maps.apple.com/?daddr=34.6,-86.5&q=Test%20Rink') errors.push(`directions: apple coordinate URL is ${coords?.apple}`);
  if (/[?&]origin=/.test(coords?.google || '') || /[?&]saddr=/.test(coords?.apple || '')) errors.push('directions: a start point was set');
  const coordAttrs = directionsDataAttrs({
    name: 'Test Rink', lat: 34.6, lng: -86.5, fullAddress: '1 Main St, City, AL 35000',
  }, (value) => String(value));
  if (!coordAttrs.includes('data-directions') || !coordAttrs.includes('data-lat="34.6"') || !coordAttrs.includes('data-lng="-86.5"') || !coordAttrs.includes('data-address="Test Rink, 1 Main St, City, AL 35000"')) {
    errors.push(`directions: coordinate data attributes are ${coordAttrs}`);
  }

  const addressed = directionsTargets({ name: 'Pond Rink', city: 'Anchorage', stateCode: 'AK', fullAddress: 'Anchorage, AK 99501' });
  const query = encodeURIComponent('Pond Rink, Anchorage, AK 99501');
  if (addressed?.kind !== 'address' || addressed.google !== `https://www.google.com/maps/dir/?api=1&destination=${query}`) {
    errors.push(`directions: google address URL is ${addressed?.google}`);
  }
  if (addressed?.apple !== `https://maps.apple.com/?daddr=${query}&q=Pond%20Rink`) errors.push(`directions: apple address URL is ${addressed?.apple}`);
  const addressAttrs = directionsDataAttrs({ name: 'Pond Rink', city: 'Anchorage', stateCode: 'AK', fullAddress: 'Anchorage, AK 99501' }, (value) => String(value));
  if (addressAttrs.includes('data-lat=') || !addressAttrs.includes('data-address="Pond Rink, Anchorage, AK 99501"')) {
    errors.push(`directions: address data attributes are ${addressAttrs}`);
  }

  const streetOnly = directionsTargets({ name: 'Street Rink', street: '10 Ice Rd', city: 'Boise', stateCode: 'ID', postalCode: '83702' });
  if (!streetOnly?.google.includes(encodeURIComponent('Street Rink, 10 Ice Rd, Boise, ID, 83702'))) {
    errors.push(`directions: street fallback is ${streetOnly?.google}`);
  }
  const zero = directionsTargets({ name: 'Zero', lat: 0, lng: 0, fullAddress: '1 Main St, City, AL 35000' });
  if (zero?.kind !== 'address') errors.push('directions: 0,0 should use the address');
  if (directionsTargets({ name: 'Nowhere', city: 'Boise', stateCode: 'ID' })) errors.push('directions: city alone should not build a destination');
  if (directionsTargets({ name: '', fullAddress: '1 Main St' })) errors.push('directions: a nameless address should not build a destination');
  if (telHref('+1 256-883-3774') !== 'tel:+12568833774') errors.push('tel: formatting failed');
  if (telHref('') !== '' || telHref('555') !== '') errors.push('tel: accepted a missing or short number');
}

{
  const sample = {
    name: 'Test Rink',
    city: 'Huntsville',
    stateCode: 'AL',
    lat: 34.6962608,
    lng: -86.5908899,
    fullAddress: '3185 Leeman Ferry Rd SW, Huntsville, AL 35801',
  };
  const embed = stay22EmbedUrl(sample);
  const allez = stay22AllezUrl(sample);
  if (!embed?.startsWith('https://www.stay22.com/embed/gm?')) errors.push(`stay22 embed URL is ${embed}`);
  if (!allez?.startsWith('https://www.stay22.com/allez/roam?')) errors.push(`stay22 allez URL is ${allez}`);
  const embedQ = embed ? new URL(embed).searchParams : null;
  const allezQ = allez ? new URL(allez).searchParams : null;
  if (embedQ?.get('aid') !== STAY22_AID) errors.push('stay22 embed is missing the affiliate id');
  if (embedQ?.get('campaign') !== STAY22_CAMPAIGN) errors.push('stay22 embed campaign is not listing_page');
  if (embedQ?.get('lat') !== '34.6962608' || embedQ?.get('lng') !== '-86.5908899') errors.push('stay22 embed did not use listing coordinates');
  if (allezQ?.get('aid') !== STAY22_AID || allezQ?.get('campaign') !== STAY22_CAMPAIGN) errors.push('stay22 allez is missing affiliate params');
  if (stay22EmbedUrl({ name: 'Nowhere' }) || stay22AllezUrl({ name: 'Nowhere' })) errors.push('stay22 built a URL without a location');
  const addressOnly = stay22EmbedUrl({ name: 'Pond Rink', fullAddress: '1 Main St, City, AL 35000' });
  if (!addressOnly?.includes('address=') || addressOnly.includes('lat=')) errors.push(`stay22 address fallback is ${addressOnly}`);
  if (listingMapEmbedUrl(sample) !== 'https://www.google.com/maps?q=34.6962608%2C-86.5908899&z=15&output=embed') {
    errors.push(`minimap embed URL is ${listingMapEmbedUrl(sample)}`);
  }
  if (listingMapLabel(sample) !== 'Map of Test Rink in Huntsville, AL') errors.push(`minimap label is ${listingMapLabel(sample)}`);
}

{
  const siteJs = readFileSync(join(DIST, 'assets/js/site.js'), 'utf8');
  if (!siteJs.includes("navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1")) {
    errors.push('site.js does not detect iPadOS reporting as MacIntel with touch');
  }
  if (!siteJs.includes('https://maps.apple.com/?daddr=')) errors.push('site.js does not rewrite directions links to Apple Maps');
  if (!siteJs.includes('a[data-directions]')) errors.push('site.js does not select a[data-directions]');
  if (siteJs.includes('data-apple-maps')) errors.push('site.js still looks for data-apple-maps');
  if (/Macintosh|Mac OS X/.test(siteJs) && /prefersAppleMaps/.test(siteJs)) {
    errors.push('site.js still sends desktop Mac visitors to Apple Maps');
  }
  const gsearchJs = readFileSync(join(DIST, 'assets/js/gsearch.js'), 'utf8');
  if (!gsearchJs.includes('data-directions')) errors.push('gsearch.js directions links are missing data-directions');
  if (gsearchJs.includes('data-apple-maps')) errors.push('gsearch.js still uses data-apple-maps');
}

{
  let leftoverApple = 0;
  let missingData = 0;
  let directionsCount = 0;
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
    leftoverApple += (html.match(/data-apple-maps=/g) || []).length;
    for (const tag of html.matchAll(/<a\b[^>]*href="https:\/\/www\.google\.com\/maps\/dir\/\?api=1[^"]*"[^>]*>/g)) {
      directionsCount++;
      if (!/\sdata-directions(?:\s|=|>)/.test(tag[0])) missingData++;
    }
  }
  if (leftoverApple) errors.push(`${leftoverApple} directions link(s) still use data-apple-maps`);
  if (missingData) errors.push(`${missingData} Google directions link(s) are missing data-directions`);
  if (!directionsCount) errors.push('built HTML has no Google directions links');
}

console.log(`Checked ${htmlFiles.length} HTML files, ${linkCount} internal links, ${sitemapUrls.length} sitemap URLs.`);
if (errors.length) {
  console.error(`\n${errors.length} problem(s):`);
  for (const e of errors.slice(0, 80)) console.error(`  - ${e}`);
  if (errors.length > 80) console.error(`  ...and ${errors.length - 80} more`);
  process.exit(1);
}
console.log('All checks passed.');
