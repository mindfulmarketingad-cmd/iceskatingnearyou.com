/**
 * Viator affiliate "Book a visit" section.
 *
 * Partner IDs come from live ThingsToDoOrlando.com booking links
 * (pid=P00320180, mcid=42383). Search result links use medium=link,
 * matching viatorSearchUrl() in that repo. Do not invent or swap IDs.
 */

export const VIATOR_PID = 'P00320180';
export const VIATOR_MCID = '42383';
export const VIATOR_MEDIUM = 'link';

export function viatorSearchUrl(text) {
  const query = String(text || 'ice skating').replace(/\s+/g, ' ').trim() || 'ice skating';
  const params = [
    ['text', query],
    ['pid', VIATOR_PID],
    ['mcid', VIATOR_MCID],
    ['medium', VIATOR_MEDIUM],
  ]
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
  return `https://www.viator.com/searchResults/all?${params}`;
}

/**
 * If a blog post mentions a US state, point the CTA at that state.
 * Longer names are matched first so "New York" wins over a shorter token.
 */
export function viatorPlaceFromText(text, stateNames = []) {
  const hay = String(text || '');
  const states = [...stateNames].sort((a, b) => b.length - a.length);
  for (const state of states) {
    const escaped = state.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(hay)) {
      return { placeLabel: state, searchText: `ice skating ${state}` };
    }
  }
  return { placeLabel: '', searchText: 'ice skating' };
}

export function viatorBookSection({ placeLabel = '', searchText = 'ice skating', esc }) {
  const escape = typeof esc === 'function' ? esc : (s) => String(s ?? '');
  const heading = placeLabel
    ? `Book a Skating Experience in ${placeLabel}`
    : 'Book a Skating Experience';
  const line = placeLabel
    ? `Looking for a guided skate, holiday rink visit, or ice skating tour in ${placeLabel}? Browse current Viator experiences and book a visit.`
    : 'Looking for a guided skate, holiday rink visit, or ice skating tour? Browse current Viator experiences and book a visit.';
  const url = viatorSearchUrl(searchText);
  return `<section class="viator-book" aria-labelledby="viator-book-heading">
  <p class="eyebrow">Experiences</p>
  <h2 id="viator-book-heading">${escape(heading)}</h2>
  <p>${escape(line)}</p>
  <p><a class="btn btn-primary" href="${escape(url)}" target="_blank" rel="sponsored noopener">Book a visit on Viator</a></p>
  <p class="viator-book-disclosure">IceSkatingNearYou.com is a Viator affiliate. We may earn a commission if you book through this link, at no extra cost to you.</p>
</section>`;
}
