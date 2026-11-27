/**
 * Paid "Learn to Ice Skate" ebook CTA and download paths.
 *
 * Keep this module separate from the Viator "Book a visit" block so those
 * sections can be edited independently. The payment link belongs to the
 * IceSkatingNearYou Stripe account (acct_1UgXNvA1ecCDI99M). The thank-you
 * path is unguessable on purpose; do not link it from public pages.
 */

export const EBOOK_TITLE = 'Learn to Ice Skate: The First-Timer & Family Guide';
export const EBOOK_AUTHOR = 'Liora F.';
export const EBOOK_PRICE_LABEL = '$9.99';
export const EBOOK_PAYMENT_URL = 'https://buy.stripe.com/8x2cN44HDcsyadN9WOdZ600';
export const EBOOK_COVER_SRC = '/assets/img/ebook/learn-to-ice-skate-cover.jpg';
export const EBOOK_COVER_WIDTH = 400;
export const EBOOK_COVER_HEIGHT = 517;
export const EBOOK_DOWNLOAD_SLUG = 'learn-to-ice-skate-XCxnzrDTMOJkYCzNediDvhEOkwOiH6A0';
export const EBOOK_DOWNLOAD_PATH = `/download/${EBOOK_DOWNLOAD_SLUG}/`;
export const EBOOK_PDF_NAME = 'learn-to-ice-skate.pdf';
export const EBOOK_PDF_HREF = `${EBOOK_DOWNLOAD_PATH}${EBOOK_PDF_NAME}`;
export const EBOOK_SOURCE_PDF = 'src/downloads/learn-to-ice-skate.pdf';

export function ebookBuySection({ esc } = {}) {
  const escape = typeof esc === 'function'
    ? esc
    : (s) => String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  return `<section class="ebook-cta" aria-labelledby="ebook-cta-heading">
  <img src="${EBOOK_COVER_SRC}" alt="Cover of ${escape(EBOOK_TITLE)}" width="${EBOOK_COVER_WIDTH}" height="${EBOOK_COVER_HEIGHT}" loading="lazy" decoding="async">
  <div class="ebook-cta-body">
    <p class="eyebrow">First-timer guide</p>
    <h2 id="ebook-cta-heading">${escape(EBOOK_TITLE)}</h2>
    <p class="ebook-cta-byline">By ${escape(EBOOK_AUTHOR)} <span aria-hidden="true">&middot;</span> <span class="ebook-cta-price">${escape(EBOOK_PRICE_LABEL)}</span></p>
    <p>A 12-page PDF for first-timers and families: what to wear, how rentals should fit, your first 10 steps, how to fall and get up safely, and printable extras.</p>
    <p><a class="btn btn-primary" href="${escape(EBOOK_PAYMENT_URL)}" rel="noopener noreferrer">Buy the guide for ${escape(EBOOK_PRICE_LABEL)}</a></p>
  </div>
</section>`;
}
