/**
 * Directions and call links for a rink listing.
 *
 * Directions hand off to the visitor's maps app with the rink as the
 * destination and no start point, so the app uses the visitor's current
 * location. The Google URL is the default (Android, desktop, crawlers, and
 * browsers without JavaScript). site.js rewrites the href to Apple Maps on
 * iPhone and iPad, including iPadOS reporting as a Mac with touch.
 * Coordinates win when they are usable. Otherwise the rink name plus its
 * address is the destination. With neither, there is no directions link.
 */

export function coordinatePair(listing) {
  const lat = Number(listing?.lat);
  const lng = Number(listing?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat === 0 && lng === 0) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return `${lat},${lng}`;
}

/** "Rink name, full address", or name plus street when that is all we have. */
export function addressQuery(listing) {
  const name = String(listing?.name || '').trim();
  if (!name) return '';
  const full = String(listing?.fullAddress || '').trim();
  if (full) return `${name}, ${full}`;
  const street = String(listing?.street || '').trim();
  if (!street) return '';
  const locality = [listing.city, listing.stateCode].filter(Boolean).join(', ');
  return [name, street, locality, listing.postalCode].filter(Boolean).join(', ');
}

function appleDirectionsUrl(destination, name) {
  const q = String(name || '').trim();
  return `https://maps.apple.com/?daddr=${destination}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
}

export function directionsTargets(listing) {
  const coords = coordinatePair(listing);
  const name = String(listing?.name || '').trim();
  if (coords) {
    return {
      kind: 'coordinates',
      google: `https://www.google.com/maps/dir/?api=1&destination=${coords}`,
      apple: appleDirectionsUrl(coords, name),
    };
  }
  const query = addressQuery(listing);
  if (!query) return null;
  const encoded = encodeURIComponent(query);
  return {
    kind: 'address',
    google: `https://www.google.com/maps/dir/?api=1&destination=${encoded}`,
    apple: appleDirectionsUrl(encoded, name),
  };
}

/**
 * Shared data attributes so one script can rewrite every directions link.
 * data-lat / data-lng are omitted when coordinates are unusable.
 */
export function directionsDataAttrs(listing, attrEscape) {
  const escape = typeof attrEscape === 'function' ? attrEscape : (value) => String(value ?? '');
  const parts = ['data-directions'];
  const coords = coordinatePair(listing);
  if (coords) {
    const comma = coords.indexOf(',');
    parts.push(`data-lat="${escape(coords.slice(0, comma))}"`, `data-lng="${escape(coords.slice(comma + 1))}"`);
  }
  const address = addressQuery(listing);
  if (address) parts.push(`data-address="${escape(address)}"`);
  const name = String(listing?.name || '').trim();
  if (name) parts.push(`data-name="${escape(name)}"`);
  return parts.join(' ');
}

/** tel: href, or '' when the number is missing or too short to dial. */
export function telHref(phone) {
  const compact = String(phone || '').replace(/[^\d+]/g, '');
  const digits = compact.replace(/\D/g, '');
  if (digits.length < 10) return '';
  return `tel:${compact}`;
}
