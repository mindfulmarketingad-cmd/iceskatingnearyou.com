/**
 * Paid "Learn to Ice Skate" ebook CTA, product page, and download paths.
 *
 * Keep this module separate from the Viator "Book a visit" block so those
 * sections can be edited independently. The payment link belongs to the
 * centralized hub Stripe account (acct_1MOoSILlgxXvIOfe, Mindful Marketing
 * Agency LLC). The thank-you path is unguessable on purpose; do not link it
 * from public pages.
 *
 * Sitewide CTAs go to the product page, not to Stripe. The $9.99 price
 * is shown only on the product page and at checkout.
 */

export const EBOOK_TITLE = 'Learn to Ice Skate: The First-Timer & Family Guide';
export const EBOOK_AUTHOR = 'Liora F.';
export const EBOOK_PRICE_LABEL = '$9.99';
export const EBOOK_PAYMENT_URL = 'https://buy.stripe.com/8x24gAaamcBa5Eq59sfrW1k';
export const EBOOK_COVER_SRC = '/assets/img/ebook/learn-to-ice-skate-cover.jpg';
export const EBOOK_COVER_WIDTH = 400;
export const EBOOK_COVER_HEIGHT = 517;
export const EBOOK_CTA_LABEL = 'Get the Guide';
export const EBOOK_PAGE_PATH = '/learn-to-ice-skate-guide/';
export const EBOOK_PAGE_TITLE = 'Learn to Ice Skate Guide for Beginners (PDF)';
export const EBOOK_PAGE_DESCRIPTION = 'A learn to ice skate guide for first-timers and families. This ice skating for beginners PDF covers clothing, fit, and first steps in a how to ice skate ebook.';
export const EBOOK_OG_IMAGE = '/assets/img/ebook/og-learn-to-ice-skate-guide.jpg';
export const EBOOK_PREVIEWS = [
  {
    src: '/assets/img/ebook/preview-cover.jpg',
    alt: 'Cover of Learn to Ice Skate: The First-Timer and Family Guide by Liora F.',
    caption: 'Cover',
    width: 800,
    height: 1035,
  },
  {
    src: '/assets/img/ebook/preview-whats-inside.jpg',
    alt: 'A preview page from the learn to ice skate guide listing what is inside the PDF',
    caption: "What's inside",
    width: 800,
    height: 1035,
  },
  {
    src: '/assets/img/ebook/preview-first-steps.jpg',
    alt: 'A preview page from the ice skating for beginners PDF showing the first steps on the ice',
    caption: 'Your first 10 steps',
    width: 800,
    height: 1035,
  },
];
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
    <p class="ebook-cta-byline">By ${escape(EBOOK_AUTHOR)}</p>
    <p>A 12-page PDF for first-timers and families: what to wear, how rentals should fit, your first 10 steps, how to fall and get up safely, and printable extras.</p>
    <p><a class="btn btn-primary" href="${EBOOK_PAGE_PATH}">${escape(EBOOK_CTA_LABEL)}</a></p>
  </div>
</section>`;
}
