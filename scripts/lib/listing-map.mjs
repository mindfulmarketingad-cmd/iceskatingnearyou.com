/**
 * Listing-page minimap and Stay22 "Where to Stay" markup.
 *
 * The minimap is a keyless Google Maps embed pinned on the listing's real
 * coordinates, or on its real address when coordinates are missing. Stay22
 * uses the same location. Neither block is rendered when the listing has
 * no usable location.
 */

import { addressQuery, coordinatePair, directionsDataAttrs, directionsTargets } from './directions.mjs';
import { hasStayLocation, stay22AllezUrl, stay22EmbedUrl, stayIntro, STAY22_EMBED_HEIGHT } from './stay22.mjs';

export const MINIMAP_HEIGHT = 240;

function escapeHtml(value, esc) {
  if (typeof esc === 'function') return esc(value);
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function attrEscape(value, attr) {
  if (typeof attr === 'function') return attr(value);
  return escapeHtml(value);
}

/** Query used to pin the listing: coordinates first, then a real address. */
export function listingMapQuery(listing) {
  const coords = coordinatePair(listing);
  if (coords) return coords;
  const full = String(listing?.fullAddress || '').trim();
  if (full) return full;
  return addressQuery(listing);
}

export function listingMapEmbedUrl(listing) {
  const query = listingMapQuery(listing);
  if (!query) return '';
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
}

export function listingMapLabel(listing) {
  const name = String(listing?.name || 'this rink').trim() || 'this rink';
  const city = String(listing?.city || '').trim();
  const state = String(listing?.stateCode || '').trim();
  if (city && state) return `Map of ${name} in ${city}, ${state}`;
  if (city) return `Map of ${name} in ${city}`;
  return `Map of ${name}`;
}

function lazyEmbedFrame({ className, src, title, height, esc, attr }) {
  const safeTitle = attrEscape(title, attr);
  const safeSrc = attrEscape(src, attr);
  return `<div class="${className}-frame" data-lazy-embed>
      <iframe class="${className}-map listing-embed-js" data-embed-src="${safeSrc}" title="${safeTitle}" width="100%" height="${height}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
      <noscript>
        <style>.listing-embed-js{display:none!important}</style>
        <iframe class="${className}-map" src="${safeSrc}" title="${safeTitle}" width="100%" height="${height}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
      </noscript>
    </div>`;
}

function directionsLink(listing, attr) {
  const targets = directionsTargets(listing);
  if (!targets) return '';
  const name = String(listing?.name || 'this rink');
  return `<a class="btn btn-outline btn-sm" href="${attrEscape(targets.google, attr)}" ${directionsDataAttrs(listing, (value) => attrEscape(value, attr))} target="_blank" rel="nofollow noopener noreferrer" aria-label="${attrEscape(`Get directions to ${name}`, attr)}">Get directions</a>`;
}

export function listingMinimapHtml(listing, { esc, attr } = {}) {
  const src = listingMapEmbedUrl(listing);
  if (!src) return '';
  const label = listingMapLabel(listing);
  const directions = directionsLink(listing, attr);
  return `<section class="listing-minimap" aria-label="${attrEscape(label, attr)}">
      ${lazyEmbedFrame({ className: 'listing-minimap', src, title: label, height: MINIMAP_HEIGHT, esc, attr })}
      ${directions ? `<p class="listing-minimap-actions">${directions}</p>` : ''}
    </section>`;
}

export function listingStayHtml(listing, { esc, attr } = {}) {
  if (!hasStayLocation(listing)) return '';
  const embed = stay22EmbedUrl(listing);
  const allez = stay22AllezUrl(listing);
  if (!embed || !allez) return '';
  const name = String(listing?.name || 'this rink').trim() || 'this rink';
  const heading = `Where to Stay Near ${name}`;
  const title = `Places to stay near ${name}`;
  return `<section class="where-to-stay" id="where-to-stay" aria-labelledby="where-to-stay-h">
      <h2 id="where-to-stay-h">${escapeHtml(heading, esc)}</h2>
      <p>${escapeHtml(stayIntro(listing), esc)}</p>
      ${lazyEmbedFrame({ className: 'where-to-stay', src: embed, title, height: STAY22_EMBED_HEIGHT, esc, attr })}
      <p class="where-to-stay-cta"><a class="btn btn-primary" href="${attrEscape(allez, attr)}" rel="sponsored nofollow noopener" target="_blank">See stays near ${escapeHtml(name, esc)}</a></p>
      <p class="where-to-stay-note">Stay links are affiliate links. If you book through Stay22 we may earn a commission at no extra cost to you. See our <a href="/disclaimer/">disclaimer</a>.</p>
    </section>`;
}
