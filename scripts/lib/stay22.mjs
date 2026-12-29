/**
 * Stay22 lodging maps and Allez links for rink listing pages.
 *
 * Affiliate id is Dave's Stay22 account (mindfulmarketingagen), already live
 * on waterfallsnearyou.com. Coordinates and addresses must already exist on
 * the listing; callers skip the section when neither is usable rather than
 * guessing a location.
 *
 * Campaign IDs use underscores because Stay22 splits hyphenated names.
 */

import { addressQuery, coordinatePair } from './directions.mjs';

export const STAY22_AID = 'mindfulmarketingagen';
export const STAY22_CAMPAIGN = 'listing_page';
export const STAY22_EMBED_HEIGHT = 420;

function listingCoords(listing) {
  const pair = coordinatePair(listing);
  if (!pair) return null;
  const [lat, lng] = pair.split(',').map(Number);
  return { lat, lng };
}

/** Street address Stay22 can resolve, or '' when the listing has none. */
export function stayAddress(listing) {
  const full = String(listing?.fullAddress || '').trim();
  if (full) return full;
  const street = String(listing?.street || '').trim();
  if (street) {
    return [street, listing.city, listing.stateCode, listing.postalCode].filter(Boolean).join(', ');
  }
  return addressQuery(listing);
}

export function hasStayLocation(listing) {
  return Boolean(listingCoords(listing) || stayAddress(listing));
}

function stayParams(listing) {
  const params = new URLSearchParams();
  params.set('aid', STAY22_AID);
  const coords = listingCoords(listing);
  if (coords) {
    params.set('lat', String(coords.lat));
    params.set('lng', String(coords.lng));
  } else {
    const address = stayAddress(listing);
    if (!address) return null;
    params.set('address', address);
  }
  params.set('campaign', STAY22_CAMPAIGN);
  return params;
}

export function stay22EmbedUrl(listing) {
  const params = stayParams(listing);
  if (!params) return null;
  return `https://www.stay22.com/embed/gm?${params}`;
}

export function stay22AllezUrl(listing) {
  const params = stayParams(listing);
  if (!params) return null;
  return `https://www.stay22.com/allez/roam?${params}`;
}

export function stayIntro(listing) {
  const name = String(listing?.name || 'this rink').trim() || 'this rink';
  const city = String(listing?.city || '').trim();
  const state = String(listing?.stateCode || '').trim();
  const place = [city, state].filter(Boolean).join(', ');
  if (place) {
    return `If you are visiting ${name} and staying overnight, the map below shows hotels and other places to stay near ${place}. Booking close to the rink makes it easier to get to a public skate session.`;
  }
  return `If you are visiting ${name} and staying overnight, the map below shows hotels and other places to stay nearby. Booking close to the rink makes it easier to get to a public skate session.`;
}
