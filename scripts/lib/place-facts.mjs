/**
 * Data-driven copy for directory pages. Every sentence restates a field
 * already on the listings or in data/prices.json. Missing prices, hours,
 * and tags are described as missing rather than guessed.
 */

const plural = (n, one, many) => (n === 1 ? one : many);
const num = (n) => Number(n).toLocaleString('en-US');

function joinNatural(words) {
  if (!words.length) return '';
  if (words.length === 1) return words[0];
  if (words.length === 2) return `${words[0]} and ${words[1]}`;
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

function dollarsIn(text) {
  return [...String(text || '').matchAll(/\$(\d+(?:\.\d{1,2})?)/g)].map((m) => Number(m[1]));
}

function money(n) {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

function rangeLabel(values) {
  if (!values.length) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  return min === max ? money(min) : `${money(min)} to ${money(max)}`;
}

function hasTag(l, tag) {
  return (l.features || []).includes(tag);
}

function cityCounts(items) {
  const counts = new Map();
  for (const l of items) counts.set(l.city, (counts.get(l.city) || 0) + 1);
  return [...counts.entries()]
    .map(([city, n]) => ({ city, n }))
    .sort((a, b) => b.n - a.n || a.city.localeCompare(b.city));
}

/**
 * @param {object[]} items
 * @param {{ priceFor?: Function, isClosed?: Function }} [opts]
 */
export function collectPlaceFacts(items, { priceFor = () => null, isClosed = () => false } = {}) {
  const n = items.length;
  const indoor = items.filter((l) => hasTag(l, 'Indoor rink'));
  const outdoor = items.filter((l) => hasTag(l, 'Outdoor rink'));
  const seasonal = items.filter((l) => hasTag(l, 'Seasonal rink'));
  const outdoorish = items.filter((l) => hasTag(l, 'Outdoor rink') || hasTag(l, 'Seasonal rink'));
  const hockey = items.filter((l) => hasTag(l, 'Hockey'));
  const lessons = items.filter((l) => hasTag(l, 'Skating lessons'));
  const rentals = items.filter((l) => hasTag(l, 'Skate rentals'));
  const figure = items.filter((l) => hasTag(l, 'Figure skating'));
  const kids = items.filter((l) => hasTag(l, 'Good for kids'));
  const parties = items.filter((l) => hasTag(l, 'Birthday parties'));
  const curling = items.filter((l) => hasTag(l, 'Curling'));
  const accessible = items.filter((l) => hasTag(l, 'Wheelchair accessible'));
  const withHours = items.filter((l) => l.hours);
  const sunday = withHours.filter((l) => l.hours.sunday && !isClosed(l.hours.sunday));
  const rated = items.filter((l) => l.rating);
  const withPhone = items.filter((l) => l.phone);
  const withSite = items.filter((l) => l.website);
  const priced = items.map((l) => ({ l, p: priceFor(l) })).filter((x) => x.p);
  const admissionValues = priced.flatMap((x) => dollarsIn(x.p.admission));
  const rentalValues = priced.flatMap((x) => dollarsIn(x.p.rental));
  const rentalIncluded = priced.filter((x) => /includ/i.test(String(x.p.rental || ''))).length;
  const cities = cityCounts(items);
  const top = items[0] || null;
  return {
    n,
    indoor,
    outdoor,
    seasonal,
    outdoorish,
    hockey,
    lessons,
    rentals,
    figure,
    kids,
    parties,
    curling,
    accessible,
    withHours,
    sunday,
    rated,
    withPhone,
    withSite,
    priced,
    admissionRange: rangeLabel(admissionValues),
    rentalRange: rangeLabel(rentalValues),
    rentalIncluded,
    cities,
    top,
    untaggedSetting: items.filter((l) => !hasTag(l, 'Indoor rink') && !hasTag(l, 'Outdoor rink') && !hasTag(l, 'Seasonal rink')),
  };
}

function named(items, limit = 3) {
  return joinNatural(items.slice(0, limit).map((l) => `${l.name} in ${l.city}`));
}

function countLine(count, total, singular, pluralNoun) {
  if (!count) return `None of the ${total} ${plural(total, 'listing mentions', 'listings mention')} ${pluralNoun}.`;
  return `${count} of ${total} ${plural(count, 'listing mentions', 'listings mention')} ${count === 1 ? singular : pluralNoun}.`;
}

/**
 * Unique local summary paragraphs for a set of rinks.
 * @returns {string} HTML paragraphs
 */
export function placeSummaryHtml(facts, { placeLabel, esc, kind = 'place' } = {}) {
  const { n } = facts;
  if (!n) return '';
  const cityBit = facts.cities.length
    ? facts.cities.length === 1
      ? n === 1
        ? `The rink sits in ${esc(facts.cities[0].city)}.`
        : `All ${n} rinks sit in ${esc(facts.cities[0].city)}.`
      : `${n} ${plural(n, 'rink is', 'rinks are')} spread across ${facts.cities.length} cities. ${esc(facts.cities[0].city)} has the most, with ${facts.cities[0].n}${facts.cities[1] ? `, followed by ${esc(facts.cities[1].city)} with ${facts.cities[1].n}` : ''}.`
    : '';

  const settingBits = [];
  if (facts.indoor.length) settingBits.push(`${facts.indoor.length} ${plural(facts.indoor.length, 'listing describes itself as indoor', 'listings describe themselves as indoor')}`);
  if (facts.outdoor.length) settingBits.push(`${facts.outdoor.length} ${plural(facts.outdoor.length, 'listing describes itself as outdoor', 'listings describe themselves as outdoor')}`);
  if (facts.seasonal.length) settingBits.push(`${facts.seasonal.length} ${plural(facts.seasonal.length, 'listing is tagged seasonal', 'listings are tagged seasonal')}`);
  const settingS = settingBits.length
    ? `${joinNatural(settingBits)}. ${facts.untaggedSetting.length ? `${facts.untaggedSetting.length} ${plural(facts.untaggedSetting.length, 'listing does', 'listings do')} not say indoor or outdoor in the Google text we store.` : 'Every listing here carries an indoor, outdoor, or seasonal tag.'}`
    : `None of the ${n} ${plural(n, 'listing', 'listings')} in ${esc(placeLabel)} say indoor, outdoor, or seasonal in the Google text we store, so confirm the ice with the rink.`;

  const seasonS = facts.outdoorish.length
    ? `${facts.outdoorish.length} ${plural(facts.outdoorish.length, 'rink is', 'rinks are')} tagged outdoor or seasonal, so that ice depends on the weather and the published season. Indoor ice, when a listing says so, is the year-round option.`
    : facts.indoor.length
      ? `The indoor ${plural(facts.indoor.length, 'tag points', 'tags point')} to year-round ice. Public skate still shares the sheet with hockey, lessons, and events.`
      : `Season dates are not stored as a separate field. Check the rink before you drive out, especially in warmer months.`;

  const hoursS = n === 1
    ? facts.withHours.length
      ? `The rink publishes opening hours on Google. ${facts.sunday.length ? 'It lists Sunday hours.' : 'It does not show Sunday hours right now.'} Building hours are not the same as public skate sessions.`
      : `The rink in ${esc(placeLabel)} has no opening hours in our data. Call or check the rink website before you go.`
    : facts.withHours.length
      ? `${facts.withHours.length} of ${n} rinks publish opening hours on Google. ${facts.sunday.length ? `${facts.sunday.length} ${plural(facts.sunday.length, 'lists', 'list')} Sunday hours, including ${esc(named(facts.sunday))}.` : 'None of those listings show Sunday hours right now.'} Building hours are not the same as public skate sessions.`
      : `None of the ${n} rinks in ${esc(placeLabel)} have opening hours in our data. Call or check the rink website before you go.`;

  const priceS = facts.priced.length
    ? `${facts.priced.length} ${plural(facts.priced.length, 'rink has', 'rinks have')} a public-skate price quoted from ${plural(facts.priced.length, 'its', 'their')} own website${facts.admissionRange ? `. Stored admission runs ${facts.admissionRange}` : ''}${facts.rentalRange ? `, and stored skate rental runs ${facts.rentalRange}` : ''}${facts.rentalIncluded ? `. ${facts.rentalIncluded} stored ${plural(facts.rentalIncluded, 'price lists', 'prices list')} skate rental as included in admission` : ''}. Rinks without a stored price are marked check with rink.`
    : `No public-skate admission or rental price is stored for ${esc(placeLabel)} yet. Ask the rink; this directory does not estimate prices.`;

  const programBits = [
    facts.hockey.length ? `${facts.hockey.length} hockey` : null,
    facts.figure.length ? `${facts.figure.length} figure skating` : null,
    facts.lessons.length ? `${facts.lessons.length} skating lessons` : null,
    facts.rentals.length ? `${facts.rentals.length} skate rentals` : null,
    facts.kids.length ? `${facts.kids.length} good for kids` : null,
    facts.parties.length ? `${facts.parties.length} birthday parties` : null,
    facts.curling.length ? `${facts.curling.length} curling` : null,
    facts.accessible.length ? `${facts.accessible.length} wheelchair accessible` : null,
  ].filter(Boolean);
  const programS = programBits.length
    ? `Listing tags in ${esc(placeLabel)} include ${joinNatural(programBits)}. A missing tag does not prove the rink lacks that program.`
    : `None of these listings mention hockey, lessons, skate rental, or similar programs in the text we store. Ask the rink what runs during public sessions.`;

  const lead = facts.top
    ? `${esc(facts.top.name)} in ${esc(facts.top.city)} ranks first${facts.top.rating ? `, with a ${facts.top.rating.toFixed(1)} Google rating from ${num(facts.top.reviews || 0)} ${plural(facts.top.reviews || 0, 'review', 'reviews')}` : ''}.`
    : '';

  const contactS = `${facts.withPhone.length} ${plural(facts.withPhone.length, 'rink lists', 'rinks list')} a phone number and ${facts.withSite.length} ${plural(facts.withSite.length, 'lists', 'list')} a website. ${facts.rated.length} ${plural(facts.rated.length, 'has', 'have')} a Google rating.`;

  const where = kind === 'metro'
    ? `This hub covers rinks inside the published radius, not only the downtown city limits.`
    : '';

  return `<p>${n} ice ${plural(n, 'rink is', 'rinks are')} listed for ${esc(placeLabel)}. ${lead} ${cityBit}</p>
<p>${settingS} ${seasonS}</p>
<p>${hoursS} ${priceS}</p>
<p>${programS} ${contactS} ${where}</p>`;
}

export function placeFaqItems(facts, placeLabel) {
  const faqs = [];
  if (facts.indoor.length || facts.outdoorish.length || facts.untaggedSetting.length) {
    faqs.push({
      q: `Are the ice rinks in ${placeLabel} indoor or outdoor?`,
      a: `${facts.indoor.length} ${plural(facts.indoor.length, 'listing is', 'listings are')} tagged indoor, ${facts.outdoor.length} outdoor, and ${facts.seasonal.length} seasonal. ${facts.untaggedSetting.length} ${plural(facts.untaggedSetting.length, 'listing does', 'listings do')} not say. Tags come from each rink's own Google text.`,
    });
  }
  if (facts.priced.length) {
    faqs.push({
      q: `How much does public ice skating cost in ${placeLabel}?`,
      a: `${facts.priced.length} ${plural(facts.priced.length, 'rink has', 'rinks have')} a price quoted from ${plural(facts.priced.length, 'its', 'their')} own website${facts.admissionRange ? `. Stored admission runs ${facts.admissionRange}` : ''}${facts.rentalRange ? ` and stored skate rental runs ${facts.rentalRange}` : ''}. Other rinks do not have a stored price, so check with the rink.`,
    });
  } else {
    faqs.push({
      q: `How much does public ice skating cost in ${placeLabel}?`,
      a: `No admission or rental price is stored for rinks in ${placeLabel} yet. This directory does not estimate prices. Call the rink or check its website.`,
    });
  }
  if (facts.lessons.length) {
    faqs.push({
      q: `Where can I take skating lessons in ${placeLabel}?`,
      a: `${facts.lessons.length} ${plural(facts.lessons.length, 'listing mentions', 'listings mention')} skating lessons, including ${named(facts.lessons)}. Ask the rink for the current class schedule.`,
    });
  }
  if (facts.hockey.length) {
    faqs.push({
      q: `Which rinks in ${placeLabel} mention hockey?`,
      a: `${facts.hockey.length} ${plural(facts.hockey.length, 'listing mentions', 'listings mention')} hockey, including ${named(facts.hockey)}. Public skate sessions still depend on the rink calendar.`,
    });
  }
  return faqs;
}

export function rinkPlanningHtml(l, { cityCount, stateCount, nearby, price, esc, hoursSummary }) {
  const setting = hasTag(l, 'Indoor rink')
    ? 'indoor'
    : hasTag(l, 'Outdoor rink') || hasTag(l, 'Seasonal rink')
      ? (hasTag(l, 'Seasonal rink') ? 'seasonal' : 'outdoor')
      : null;
  const settingS = setting
    ? `${esc(l.name)} is tagged as ${article(setting)} ${setting} rink in its Google listing.`
    : `${esc(l.name)} does not say indoor, outdoor, or seasonal in the Google text we store.`;
  const hoursS = hoursSummary
    ? `Listed hours: ${esc(hoursSummary)}. Public skate sessions run inside those hours and change often.`
    : `Opening hours are not listed for ${esc(l.name)}. Call or check the website before you go.`;
  const priceS = price
    ? `The rink's own website, checked ${esc(price.checked)}, lists${price.admission ? ` admission ${esc(price.admission)}` : ''}${price.admission && price.rental ? ' and' : ''}${price.rental ? ` skate rental ${esc(price.rental)}` : ''}${price.lessons ? `. Lessons: ${esc(price.lessons)}` : ''}.`
    : `No admission or rental price is stored for ${esc(l.name)}. Ask the rink; this page does not estimate a price.`;
  const programs = (l.features || []).filter((f) => !['Indoor rink', 'Outdoor rink', 'Seasonal rink', 'Wheelchair accessible'].includes(f));
  const programS = programs.length
    ? `The listing mentions ${joinNatural(programs.map((f) => esc(f.toLowerCase())))}.`
    : `The listing does not mention hockey, lessons, or skate rental. Ask what is offered during public sessions.`;
  const nearbyS = nearby?.length
    ? `The closest other rink in this directory is ${esc(nearby[0].l.name)} in ${esc(nearby[0].l.city)}, about ${Math.max(1, Math.round(nearby[0].miles))} ${plural(Math.max(1, Math.round(nearby[0].miles)), 'mile', 'miles')} away.`
    : `No other rink is listed within the nearby-search radius used on this page.`;
  const cityS = cityCount > 1
    ? `${esc(l.city)} has ${cityCount} rinks in this directory.`
    : `${esc(l.name)} is the only rink we list with a ${esc(l.city)} address. The city page stays available for people following a link, and it is kept out of the sitemap because it repeats this listing.`;
  return `<h2>Planning a visit to ${esc(l.name)}</h2>
<p>${settingS} ${hoursS}</p>
<p>${priceS} ${programS}</p>
<p>${cityS} ${esc(l.state)} has ${stateCount} ${plural(stateCount, 'rink', 'rinks')} in the directory. ${nearbyS} Confirm session times with the rink: public skating shares the ice with hockey, lessons, and events.</p>`;
}

function article(word) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

export function findStateSummaryHtml(facts, { stateName, cat, esc }) {
  return `<p>${facts.n} ${plural(facts.n, cat.singular, cat.plural)} in ${esc(stateName)} ${plural(facts.n, 'matches', 'match')} this tag. ${cat.intro}</p>
${placeSummaryHtml(facts, { placeLabel: `${stateName} ${cat.plural}`, esc, kind: 'find' })}`;
}
