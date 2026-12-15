/**
 * Full-detail sections for a single rink page: prices, hours, parking,
 * programs, food and things to do nearby, tips and FAQs.
 *
 * The content lives in data/enrichment.json, keyed by Google place id (so an
 * Outscraper import does not wipe it). Add an entry there to enrich another
 * rink. build.mjs asks for `enrichmentFor(listing)` and uses what
 * `renderEnrichment` returns. Nothing here invents a fact: every block carries
 * the source links given in the data, and anything unconfirmed is listed under
 * `confirm` so the page tells visitors to ask the rink.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const FILE = join(ROOT, 'data/enrichment.json');
const ALL = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {};

const DAY_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export function enrichmentFor(listing) {
  if (!listing) return null;
  return ALL[listing.placeId] || ALL[listing.id] || null;
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const ext = 'target="_blank" rel="nofollow noopener noreferrer"';
const link = (s) => `<a href="${esc(s.url)}" ${ext}>${esc(s.label)}</a>`;
const sourceLine = (sources) => (sources?.length ? `<p class="data-note">Sources: ${sources.map(link).join(', ')}.</p>` : '');
const list = (items) => `<ul class="enrich-list">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;

function placeCards(items) {
  return `<ul class="enrich-places">${items.map((p) => `<li>
        <h3>${p.url ? `<a href="${esc(p.url)}" ${ext}>${esc(p.name)}</a>` : esc(p.name)}</h3>
        <p class="enrich-meta">${[p.address, p.distance].filter(Boolean).map(esc).join(' &middot; ')}</p>
        ${p.hours ? `<p><b>Hours:</b> ${esc(p.hours)}</p>` : ''}
        ${p.phone ? `<p><b>Phone:</b> ${esc(p.phone)}</p>` : ''}
        ${p.note ? `<p>${esc(p.note)}</p>` : ''}
      </li>`).join('\n      ')}</ul>`;
}

/** The weekday-by-weekday table, in the same markup as the Google hours table. */
function hoursTable(hours) {
  const byDay = {};
  for (const row of hours.rows) for (const d of row.days) byDay[d] = row.value;
  return `<table class="hours-table"><tbody>${DAY_ORDER.map((d) => `<tr><th scope="row">${cap(d)}</th><td>${byDay[d] ? esc(byDay[d]) : '<span class="missing">Not listed</span>'}</td></tr>`).join('')}</tbody></table>`;
}

/** schema.org OpeningHoursSpecification, one per day like the Google-hours path. */
function hoursSpec(hours) {
  const specs = [];
  for (const row of hours.rows) {
    for (const d of row.days) {
      for (const win of row.windows || [{ opens: row.opens, closes: row.closes }]) {
        specs.push({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: `https://schema.org/${cap(d)}`,
          opens: win.opens,
          closes: win.closes,
          ...(hours.validFrom ? { validFrom: hours.validFrom } : {}),
          ...(hours.validThrough ? { validThrough: hours.validThrough } : {}),
        });
      }
    }
  }
  return specs;
}

/**
 * Returns { html, faqs, openingHoursSpec, hoursSummary } for a listing, or
 * null when it has no enrichment entry.
 */
function contactLine(c) {
  if (!c) return '';
  const bits = [];
  if (c.phone) bits.push(`Call <a href="tel:${esc(c.phone.replace(/[^+\d]/g, ''))}">${esc(c.phone)}</a>${c.phoneNote ? ` (${esc(c.phoneNote)})` : ''}.`);
  if (c.email) bits.push(`Email <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>.`);
  if (c.support) bits.push(`Ticket support: <a href="mailto:${esc(c.support)}">${esc(c.support)}</a>.`);
  if (c.instagram) bits.push(`<a href="${esc(c.instagram)}" ${ext}>Instagram</a>.`);
  return bits.length ? `<p>${bits.join(' ')}</p>` : '';
}

export function renderEnrichment(listing) {
  const e = enrichmentFor(listing);
  if (!e) return null;
  const name = listing.name;
  const parts = [];

  parts.push(`<section class="rink-enrich" aria-labelledby="enrich-glance">
      <h2 id="enrich-glance">${esc(name)}: prices, hours and visitor guide</h2>
      <p class="enrich-checked"><strong>Prices and hours last checked ${esc(e.checkedLabel)}</strong>${e.operatorUrl ? ` against <a href="${esc(e.operatorUrl)}" ${ext}>${esc(e.operatorLabel || "the operator's page")}</a>` : ''}. Rinks change schedules and prices, so confirm before you go.</p>
      ${e.notice ? `<div class="notice"><p>${esc(e.notice)}</p></div>` : ''}
      <p>${esc(e.intro)}</p>
      ${e.glance?.length ? `<dl class="fact-list enrich-glance">
        ${e.glance.map((g) => `<div><dt>${esc(g.label)}</dt><dd>${esc(g.value)}</dd></div>`).join('\n        ')}
      </dl>` : ''}
      ${e.bookingUrl ? `<p><a class="btn btn-primary" href="${esc(e.bookingUrl)}" ${ext}>Book tickets on the rink's site</a></p>` : ''}
    </section>`);

  if (e.prices) {
    parts.push(`<section aria-labelledby="enrich-prices">
      <h2 id="enrich-prices">Prices and skate rental</h2>
      <p>${esc(e.prices.intro)}</p>
      ${e.prices.rows?.length ? `<table class="hours-table enrich-prices"><tbody>${e.prices.rows.map((r) => `<tr><th scope="row">${esc(r.label)}</th><td>${esc(r.value)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${list(e.prices.notes || [])}
      ${sourceLine(e.prices.sources)}
    </section>`);
  }

  if (e.hours) {
    parts.push(`<section aria-labelledby="enrich-hours">
      <h2 id="enrich-hours">Public skate hours and season</h2>
      <p>${esc(e.hours.intro)}</p>
      ${e.hours.rows?.length ? hoursTable(e.hours) : ''}
      ${e.hours.googleNote ? `<p class="data-note">${esc(e.hours.googleNote)}</p>` : ''}
      ${e.hours.holiday?.length ? `<h3>Holiday hours</h3>${list(e.hours.holiday)}` : ''}
      ${sourceLine(e.hours.sources)}
    </section>`);
  }

  if (e.events?.items?.length) {
    parts.push(`<section aria-labelledby="enrich-events">
      <h2 id="enrich-events">${esc(e.events.heading || 'Events on the ice')}</h2>
      <p>${esc(e.events.intro || '')}</p>
      <ul class="enrich-list">${e.events.items.map((ev) => `<li><b>${esc(ev.date)}:</b> ${esc(ev.name)}, ${esc(ev.time)}</li>`).join('')}</ul>
      ${sourceLine(e.events.source ? [e.events.source] : [])}
    </section>`);
  }

  for (const sec of e.sections || []) {
    parts.push(`<section aria-labelledby="enrich-${esc(sec.id)}">
      <h2 id="enrich-${esc(sec.id)}">${esc(sec.heading)}</h2>
      ${(sec.paragraphs || []).map((t) => `<p>${esc(t)}</p>`).join('\n      ')}
      ${sec.list?.length ? list(sec.list) : ''}
      ${sourceLine(sec.sources)}
    </section>`);
  }

  if (e.parking) {
    parts.push(`<section aria-labelledby="enrich-parking">
      <h2 id="enrich-parking">Parking, transit and accessibility</h2>
      ${e.parking.parking?.length ? `<h3>Parking</h3>${list(e.parking.parking)}` : ''}
      ${e.parking.transit?.length ? `<h3>Getting there</h3>${list(e.parking.transit)}` : ''}
      ${e.parking.access?.length ? `<h3>Accessibility</h3>${list(e.parking.access)}` : ''}
      ${sourceLine(e.parking.sources)}
    </section>`);
  }

  if (e.programs?.length || e.amenities?.length) {
    parts.push(`<section aria-labelledby="enrich-programs">
      <h2 id="enrich-programs">Lessons, parties, rentals and amenities</h2>
      ${(e.programs || []).map((p) => `<h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>`).join('\n      ')}
      ${e.amenities?.length ? `<h3>Amenities and rules</h3>${list(e.amenities)}` : ''}
    </section>`);
  }

  if (e.food?.items?.length) {
    parts.push(`<section aria-labelledby="enrich-food">
      <h2 id="enrich-food">Food near ${esc(name)}</h2>
      <p>${esc(e.food.intro || '')}</p>
      ${placeCards(e.food.items)}
      ${sourceLine(e.food.sources)}
    </section>`);
  }

  if (e.todo?.items?.length) {
    parts.push(`<section aria-labelledby="enrich-todo">
      <h2 id="enrich-todo">Things to do near ${esc(name)}</h2>
      <p>${esc(e.todo.intro || '')}</p>
      ${placeCards(e.todo.items)}
      ${sourceLine(e.todo.sources)}
    </section>`);
  }

  if (e.tips?.length || e.confirm?.length) {
    parts.push(`<section aria-labelledby="enrich-tips">
      <h2 id="enrich-tips">Visitor tips</h2>
      ${e.tips?.length ? list(e.tips) : ''}
      ${e.confirm?.length ? `<h3>Ask the rink before you go</h3><p>These details were not published on any page we could read on ${esc(e.checkedLabel)}, so we have not guessed:</p>${list(e.confirm)}${contactLine(e.contact)}` : ''}
      ${sourceLine(e.sources)}
      <p class="data-note">Prices and hours last checked ${esc(e.checkedLabel)}.</p>
    </section>`);
  }

  return {
    html: parts.join('\n    '),
    faqs: e.faqs || [],
    openingHoursSpec: e.hours?.rows?.length && !e.hours.noStructuredHours ? hoursSpec(e.hours) : null,
    hoursSummary: e.hours?.rows?.length ? e.hours.summary || null : null,
  };
}
