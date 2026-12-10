/**
 * Directions and call links for a rink listing.
 *
 * Directions hand off to the visitor's maps app with the rink as the
 * destination and no start point, so the app uses the visitor's current
 * location. The Google URL is the default (Android, Windows, and browsers
 * without JavaScript). site.js swaps in the Apple URL on iPhone, iPad, and Mac.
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

export function directionsTargets(listing) {
  const coords = coordinatePair(listing);
  if (coords) {
    const place = listing?.placeId ? `&destination_place_id=${encodeURIComponent(listing.placeId)}` : '';
    return {
      kind: 'coordinates',
      google: `https://www.google.com/maps/dir/?api=1&destination=${coords}&travelmode=driving${place}`,
      apple: `https://maps.apple.com/?daddr=${coords}&dirflg=d`,
    };
  }
  const query = addressQuery(listing);
  if (!query) return null;
  const encoded = encodeURIComponent(query);
  return {
    kind: 'address',
    google: `https://www.google.com/maps/dir/?api=1&destination=${encoded}&travelmode=driving`,
    apple: `https://maps.apple.com/?daddr=${encoded}&dirflg=d`,
  };
}

/** tel: href, or '' when the number is missing or too short to dial. */
export function telHref(phone) {
  const compact = String(phone || '').replace(/[^\d+]/g, '');
  const digits = compact.replace(/\D/g, '');
  if (digits.length < 10) return '';
  return `tel:${compact}`;
}
