/**
 * Paid "Verified" listing ($59 for one year) for rink owners and managers.
 *
 * The payment link belongs to the centralized hub Stripe account
 * (acct_1MOoSILlgxXvIOfe, Mindful Marketing Agency LLC). Buttons pass the
 * rink's slug as client_reference_id so each payment shows which listing it is for.
 * Checkout collects the rink or business name, the listing URL and the
 * contact email.
 *
 * After a payment, add the rink to data/verified.json
 * ({ "rinks": [{ "id": "<slug or place_id>", "until": "YYYY-MM-DD" }] })
 * and rebuild. Verified rinks get a "Verified" badge on their page and cards.
 * Verified does NOT change the ranked lists.
 */

export const VERIFIED_PRICE_LABEL = 'US$59';
export const VERIFIED_PRICE_TERM = '/ 1 year';
export const VERIFIED_PAYMENT_URL = 'https://buy.stripe.com/5kQaEY82eat2aYKgSafrW1j';
export const VERIFIED_PAGE_PATH = '/get-verified/';
export const VERIFIED_THANKS_PATH = '/get-verified/thanks/';

export const VERIFIED_FEATURES = [
  'Claim an existing listing or add a new business',
  'Verified badge',
  'Edit description, hours, phone, website and social links',
  'Logo + up to 8 photos',
  'Up to 2 categories',
];

/** Checkout URL, with the listing slug as client_reference_id when known.
    Stripe allows letters, numbers, dashes and underscores there. */
export function verifiedCheckoutUrl(slug = '') {
  if (!VERIFIED_PAYMENT_URL) return '/contact/';
  const ref = String(slug || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 200);
  return ref ? `${VERIFIED_PAYMENT_URL}?client_reference_id=${ref}` : VERIFIED_PAYMENT_URL;
}

/** The pricing card, styled after the card the owner supplied. */
export function verifiedPricingCard({ esc, attr, slug = '' }) {
  const href = attr(verifiedCheckoutUrl(slug));
  return `<div class="verified-card">
  <h2 class="verified-card-title">Verified</h2>
  <p class="verified-card-price"><span class="verified-card-amount">${esc(VERIFIED_PRICE_LABEL)}</span> <span class="verified-card-term">${esc(VERIFIED_PRICE_TERM)}</span></p>
  <ul class="verified-card-list">
${VERIFIED_FEATURES.map((f) => `    <li>${esc(f)}</li>`).join('\n')}
  </ul>
  <p class="verified-card-actions">
    <a class="btn verified-btn-primary" href="${href}" rel="noopener">Add a business</a>
    <a class="btn verified-btn-outline" href="${href}" rel="noopener">Claim a listing</a>
  </p>
</div>`;
}
