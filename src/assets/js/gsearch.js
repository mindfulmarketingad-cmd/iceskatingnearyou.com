/* Search-first layout: the homepage search box with suggestions, the near-you
   carousel, and the /search/ results page. Everything runs in the browser from
   /data/rinks.json. Approximate location comes from /api/geo (IP, no prompt);
   precise location only after the visitor taps a location button. */
(function () {
  'use strict';

  var ISN = window.ISN = window.ISN || {};

  /* ------------------------------------------------------------ helpers */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function miles(a, b, c, d) {
    var r = Math.PI / 180;
    var x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2);
    return 7917.6 * Math.asin(Math.sqrt(Math.min(1, x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)));
  }
  function fmtMiles(m) { return m < 10 ? m.toFixed(1) + ' mi' : Math.round(m) + ' mi'; }
  function num(n) { return Number(n || 0).toLocaleString('en-US'); }
  var STAR = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor"/></svg>';
  function inUS(lat, lng) { return lat > 17 && lat < 72 && lng > -180 && lng < -64; }

  var STATES = {
    AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
    DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
    IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
    MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
    NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
    NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
    RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
    VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming'
  };

  /* Feature codes come from the build (featureCodes in scripts/build.mjs). */
  var FEATURES = [
    ['indoor', 'Indoor', 'indoor ice rinks', ['indoor', 'indoors', 'inside', 'arena', 'arenas', 'year round', 'year-round']],
    ['outdoor', 'Outdoor', 'outdoor ice skating', ['outdoor', 'outdoors', 'outside', 'pond', 'ponds', 'rooftop', 'open air', 'ice trail', 'skating trail', 'skating ribbon']],
    ['seasonal', 'Seasonal', 'seasonal and holiday rinks', ['seasonal', 'holiday', 'holidays', 'christmas', 'winter village', 'winter wonderland', 'pop up', 'pop-up']],
    ['hockey', 'Hockey', 'hockey rinks', ['hockey', 'stick and puck', 'stick n puck', 'pickup hockey', 'drop in hockey', 'drop-in hockey', 'adult hockey', 'youth hockey']],
    ['figure', 'Figure skating', 'figure skating rinks', ['figure skating', 'figure', 'freestyle', 'skating club']],
    ['lessons', 'Lessons', 'ice skating lessons', ['lessons', 'lesson', 'learn to skate', 'learn to ice skate', 'classes', 'class', 'skating school', 'coaching', 'coach', 'instruction']],
    ['rentals', 'Skate rentals', 'rinks with skate rentals', ['skate rental', 'skate rentals', 'rental skates', 'rent skates', 'rentals', 'rental']],
    ['curling', 'Curling', 'curling rinks', ['curling']],
    ['parties', 'Parties', 'ice rink birthday parties', ['birthday', 'birthdays', 'birthday party', 'birthday parties', 'party', 'parties']],
    ['accessible', 'Accessible', 'wheelchair accessible rinks', ['wheelchair', 'accessible', 'wheelchair accessible']],
    ['kids', 'Good for kids', 'kid-friendly ice rinks', ['kids', 'kid', 'children', 'child', 'family', 'families', 'toddler', 'toddlers']]
  ];
  var FEATURE_BY = {};
  FEATURES.forEach(function (f) { FEATURE_BY[f[0]] = f; });
  var FILTER_CHIPS = ['indoor', 'outdoor', 'hockey', 'lessons', 'figure', 'kids'];
  var STOP = ('ice skating skate skates skater skaters rink rinks arena arenas public open session sessions near me my in at the a an of for ' +
    'to and best top good great rated around close closest nearest nearby find where place places go area local cheap free ' +
    'what whats is are around within city state skateing skatin iceskating icerink icerinks place usa us').split(' ');

  function dl(a, b, max) {
    // Optimal string alignment distance, stops early past max.
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = null, prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i], low = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v;
        if (v < low) low = v;
      }
      if (low > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }
  function allowed(len) { return len >= 8 ? 2 : len >= 5 ? 1 : 0; }

  /* ------------------------------------------------------------ open now */
  var DAY = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  var DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var mowCache = {};
  function minuteOfWeek(tz) {
    if (mowCache[tz] != null) return mowCache[tz];
    try {
      var o = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      var d = DAY[o.weekday], h = Number(o.hour) % 24;
      return (mowCache[tz] = d == null || isNaN(h) ? -1 : d * 1440 + h * 60 + Number(o.minute));
    } catch (e) { return (mowCache[tz] = -1); }
  }
  function clock(min) {
    min = ((min % 1440) + 1440) % 1440;
    var h = Math.floor(min / 60), m = min % 60;
    return (h % 12 || 12) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  /* null when hours are unknown, else {open, text, short} */
  function openStatus(win, tz) {
    if (!win || !win.length || !tz) return null;
    var now = minuteOfWeek(tz);
    if (now < 0) return null;
    var i, w;
    for (i = 0; i < win.length; i++) {
      w = win[i];
      if ((now >= w[0] && now < w[1]) || (now + 10080 >= w[0] && now + 10080 < w[1])) {
        if (w[1] - w[0] >= 1440) return { open: true, text: 'Open 24 hours', short: 'Open 24 hours' };
        return { open: true, text: 'Open · closes ' + clock(w[1]), short: 'Open until ' + clock(w[1]) };
      }
    }
    var best = null;
    for (i = 0; i < win.length; i++) {
      var start = win[i][0] % 10080, gap = start > now ? start - now : start + 10080 - now;
      if (best == null || gap < best.gap) best = { gap: gap, start: start };
    }
    if (!best) return { open: false, text: 'Closed', short: 'Closed' };
    var sameDay = Math.floor(best.start / 1440) === Math.floor(now / 1440) && best.start > now;
    var tomorrow = Math.floor(best.start / 1440) === (Math.floor(now / 1440) + 1) % 7;
    return { open: false, text: 'Closed · opens ' + (sameDay ? '' : tomorrow ? 'tomorrow ' : DAYN[Math.floor(best.start / 1440)] + ' ') + clock(best.start), short: 'Closed' };
  }
  ISN.openStatus = openStatus;
  function paintOpen(scope) {
    (scope || document).querySelectorAll('.nc-card[data-open-hours]').forEach(function (card) {
      var line = card.querySelector('.nc-open'), st;
      try { st = openStatus(JSON.parse(card.getAttribute('data-open-hours')), card.getAttribute('data-tz')); } catch (e) { return; }
      if (!st || !line) return;
      line.textContent = st.open ? st.short : 'Closed now';
      line.className = 'nc-open ' + (st.open ? 'is-open' : 'is-closed');
      line.hidden = false;
    });
  }

  /* ------------------------------------------------------------ data */
  var dataPromise = null;
  function loadData() {
    if (dataPromise) return dataPromise;
    dataPromise = fetch('/data/rinks.json').then(function (r) {
      if (!r.ok) throw new Error('rinks ' + r.status);
      return r.json();
    }).then(function (rows) {
      var cityMap = {}, stateMap = {}, zips = {}, vocab = {};
      var rinks = rows.map(function (k, i) {
        var parts = String(k.c).split(', '), code = parts.pop(), cityName = parts.join(', ');
        var r = {
          i: i, name: k.n, url: k.u, city: cityName, st: code, place: k.c, lat: k.a, lng: k.o, rating: k.r || 0, reviews: k.v || 0,
          img: k.i, alt: k.t, tel: k.tel, tags: k.g ? k.g.split(' ') : [], score: k.s || 0, zip: k.zp || '', closed: !!k.x,
          hours: k.h || null, tz: k.z || null, lname: k.n.toLowerCase()
        };
        r.ltoks = r.lname.replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
        r.ltoks.forEach(function (t) { vocab[t] = 1; });
        var key = cityName.toLowerCase() + '|' + code;
        if (!cityMap[key]) cityMap[key] = { name: cityName, lname: cityName.toLowerCase(), st: code, label: cityName + ', ' + code, rinks: [], lat: 0, lng: 0 };
        cityMap[key].rinks.push(r);
        if (!stateMap[code]) stateMap[code] = { code: code, name: STATES[code] || code, lname: (STATES[code] || code).toLowerCase(), rinks: [] };
        stateMap[code].rinks.push(r);
        if (r.zip) (zips[r.zip] = zips[r.zip] || []).push(r);
        return r;
      });
      var cities = Object.keys(cityMap).map(function (k) {
        var c = cityMap[k];
        c.count = c.rinks.length;
        c.lat = c.rinks.reduce(function (s, r) { return s + r.lat; }, 0) / c.count;
        c.lng = c.rinks.reduce(function (s, r) { return s + r.lng; }, 0) / c.count;
        return c;
      }).sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
      var states = Object.keys(stateMap).map(function (k) { var s = stateMap[k]; s.count = s.rinks.length; return s; })
        .sort(function (a, b) { return b.count - a.count; });
      return { rinks: rinks, cities: cities, states: states, stateBy: stateMap, zips: zips, vocab: vocab };
    });
    return dataPromise;
  }
  ISN.data = loadData;
  var pagesPromise = null;
  function loadPages() {
    if (!pagesPromise) pagesPromise = fetch('/data/search-index.json').then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
    return pagesPromise;
  }

  /* ------------------------------------------------------------ location */
  var LOC_KEY = 'isn:loc', LOC_MAX = 30 * 864e5;
  function savedLoc() {
    try {
      var v = JSON.parse(localStorage.getItem(LOC_KEY) || 'null');
      if (v && Date.now() - v.t < LOC_MAX && isFinite(v.lat) && isFinite(v.lng)) return v;
    } catch (e) {}
    return null;
  }
  function saveLoc(lat, lng) {
    var v = { lat: lat, lng: lng, t: Date.now(), precise: 1 };
    try { localStorage.setItem(LOC_KEY, JSON.stringify(v)); } catch (e) {}
    return v;
  }
  var ipPromise = null;
  function ipLoc() {
    if (!ipPromise) {
      ipPromise = fetch('/api/geo', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (g) {
        if (!g || g.latitude == null || g.longitude == null || !isFinite(g.latitude)) return null;
        var lat = Number(g.latitude), lng = Number(g.longitude);
        if (!inUS(lat, lng)) return null;
        return { lat: lat, lng: lng, label: g.city || '', ip: 1 };
      }).catch(function () { return null; });
    }
    return ipPromise;
  }
  function bestLoc() { var s = savedLoc(); return s ? Promise.resolve(s) : ipLoc(); }
  function geolocate() {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) { reject(new Error('no geolocation')); return; }
      navigator.geolocation.getCurrentPosition(function (p) {
        resolve(saveLoc(p.coords.latitude, p.coords.longitude));
      }, reject, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
    });
  }
  ISN.bestLoc = bestLoc; ISN.geolocate = geolocate;

  /* ------------------------------------------------------------ search box */
  function boldRest(label, q) {
    var l = label.toLowerCase(), i = l.indexOf(q);
    if (!q || i < 0) return esc(label);
    return '<b>' + esc(label.slice(0, i)) + '</b>' + esc(label.slice(i, i + q.length)) + '<b>' + esc(label.slice(i + q.length)) + '</b>';
  }
  var PIN = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0113 0c0 4.9-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  var MAG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  /* State pages scope the box to one state: plain words get "in <State>" added. */
  function scopeOf(form) {
    var g = form.closest('[data-state]');
    return g ? { code: g.getAttribute('data-state'), name: g.getAttribute('data-state-name') } : null;
  }
  function scopeQuery(v, scope) {
    if (!scope) return v;
    var l = ' ' + v.toLowerCase() + ' ';
    if (!v) return 'ice skating in ' + scope.name;
    if (l.indexOf(' ' + scope.name.toLowerCase() + ' ') > -1 || /\d{5}/.test(l) || /near me|nearby|closest|nearest/.test(l)) return v;
    return v + ' in ' + scope.name;
  }
  ISN.scopeQuery = scopeQuery;

  function suggest(d, raw, scope) {
    var q = raw.trim().toLowerCase().replace(/\s+/g, ' '), items = [];
    if (scope) {
      var sc = scope.code, sn = scope.name;
      d = { cities: d.cities.filter(function (c) { return c.st === sc; }), states: [], rinks: d.rinks.filter(function (r) { return r.st === sc; }) };
      if (!q) {
        items.push({ label: 'Ice skating in ' + sn, q: 'ice skating in ' + sn, kind: 'q' });
        d.cities.slice(0, 4).forEach(function (c) { items.push({ label: c.label, sub: c.count + (c.count === 1 ? ' rink' : ' rinks'), q: 'ice skating in ' + c.label, kind: 'city' }); });
        items.push({ label: 'Ice rinks near me', q: 'ice skating near me', kind: 'q' });
        return items;
      }
    }
    if (!q) {
      items.push({ label: 'Ice skating near me', q: 'ice skating near me', kind: 'q' });
      ['Outdoor ice skating near me', 'Indoor ice rinks near me', 'Ice skating lessons near me', 'Ice rinks open now near me']
        .forEach(function (t) { items.push({ label: t, q: t.toLowerCase(), kind: 'q' }); });
      return items;
    }
    if (/^\d{3,5}$/.test(q)) {
      items.push({ label: 'Ice rinks near ' + q, q: 'ice rinks near ' + q, kind: 'q' });
      return items;
    }
    FEATURES.forEach(function (f) {
      if (items.length < 2 && q.length >= 3 && f[2].indexOf(q) === 0) items.push({ label: f[2].charAt(0).toUpperCase() + f[2].slice(1) + ' near me', q: f[2] + ' near me', kind: 'q' });
    });
    var startsWord = function (name) { return name.indexOf(q) === 0 || name.indexOf(' ' + q) > -1; };
    var cityHits = d.cities.filter(function (c) { return startsWord(c.lname) || startsWord(c.label.toLowerCase()); });
    cityHits.sort(function (a, b) { return (b.lname.indexOf(q) === 0) - (a.lname.indexOf(q) === 0) || b.count - a.count; });
    cityHits.slice(0, 3).forEach(function (c) { items.push({ label: c.label, sub: 'City', q: 'ice skating in ' + c.label, kind: 'city' }); });
    d.states.filter(function (s) { return startsWord(s.lname) || s.code.toLowerCase() === q; }).slice(0, 2)
      .forEach(function (s) { items.push({ label: s.name, sub: 'State', q: 'ice skating in ' + s.name, kind: 'city' }); });
    var words = q.split(' ');
    var rinkHits = d.rinks.filter(function (r) {
      return words.every(function (w) { return r.ltoks.some(function (t) { return t.indexOf(w) === 0; }); });
    }).sort(function (a, b) { return b.score - a.score; }).slice(0, 5);
    rinkHits.forEach(function (r) { items.push({ label: r.name, sub: r.place, url: r.url, img: r.img, kind: 'rink' }); });
    if (!items.length && q.length >= 4) {
      // Typo-tolerant fallback: compare against the start of each city name.
      var fuzzy = d.cities.map(function (c) {
        return { c: c, d: dl(q, c.lname.slice(0, q.length), 1) };
      }).filter(function (x) { return x.d <= 1; }).sort(function (a, b) { return a.d - b.d || b.c.count - a.c.count; }).slice(0, 3);
      fuzzy.forEach(function (x) { items.push({ label: x.c.label, sub: 'City', q: 'ice skating in ' + x.c.label, kind: 'city', fuzzy: 1 }); });
    }
    if (!items.length) items.push({ label: raw.trim(), q: scope ? scopeQuery(raw.trim(), scope) : raw.trim(), kind: 'q' });
    return items.slice(0, 9);
  }

  function initSearchBox(form) {
    var input = form.querySelector('input[name="q"]'), list = form.querySelector('.gsug');
    var clear = form.querySelector('[data-clear]'), locate = form.querySelector('[data-locate]');
    if (!input || !list) return;
    var items = [], cur = -1, data = null, scope = scopeOf(form);
    function syncClear() { if (clear) clear.hidden = !input.value; }
    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); cur = -1; form.classList.remove('is-open'); }
    function render() {
      if (!data) return;
      var q = input.value.trim().toLowerCase();
      items = suggest(data, input.value, scope);
      if (!items.length) { close(); return; }
      list.innerHTML = items.map(function (it, i) {
        var lead = it.kind === 'rink'
          ? '<span class="gsug-img"><img src="' + esc(it.img) + '" alt="" width="40" height="40" loading="lazy"></span>'
          : '<span class="gsug-ico">' + (it.kind === 'city' ? PIN : MAG) + '</span>';
        return '<li role="option" id="' + list.id + '-' + i + '" data-i="' + i + '"' + (i === cur ? ' aria-selected="true" class="is-cur"' : '') + '>' + lead +
          '<span class="gsug-label">' + (it.fuzzy ? esc(it.label) : boldRest(it.label, q)) + '</span>' +
          (it.sub ? '<span class="gsug-sub">' + esc(it.sub) + '</span>' : '') + '</li>';
      }).join('');
      list.hidden = false;
      form.classList.add('is-open');
      input.setAttribute('aria-expanded', 'true');
    }
    function choose(it) {
      if (!it) return;
      if (it.url) { location.href = it.url; return; }
      input.value = it.q;
      submit();
    }
    function submit() {
      var v = input.value.trim();
      if (scope) v = scopeQuery(v, scope);
      location.href = '/search/?q=' + encodeURIComponent(v || 'ice skating near me');
    }
    function load() {
      loadData().then(function (d) { data = d; if (document.activeElement === input) render(); }).catch(function () {});
    }
    input.addEventListener('focus', function () { load(); render(); });
    input.addEventListener('input', function () { cur = -1; syncClear(); render(); });
    input.addEventListener('keydown', function (e) {
      if (list.hidden || !items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + items.length + (cur < 0 && e.key === 'ArrowUp' ? 1 : 0)) % items.length;
        Array.prototype.forEach.call(list.children, function (li, i) {
          li.classList.toggle('is-cur', i === cur);
          if (i === cur) li.setAttribute('aria-selected', 'true'); else li.removeAttribute('aria-selected');
        });
        input.setAttribute('aria-activedescendant', list.id + '-' + cur);
      } else if (e.key === 'Enter' && cur > -1) {
        e.preventDefault(); choose(items[cur]);
      } else if (e.key === 'Escape') { close(); }
    });
    list.addEventListener('mousedown', function (e) {
      var li = e.target.closest('li');
      if (li) { e.preventDefault(); choose(items[Number(li.getAttribute('data-i'))]); }
    });
    input.addEventListener('blur', function () { setTimeout(close, 150); });
    form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    if (clear) clear.addEventListener('click', function () { input.value = ''; syncClear(); input.focus(); render(); });
    if (locate) {
      locate.addEventListener('click', function () {
        locate.classList.add('is-busy');
        var v = input.value.trim() || 'ice skating near me';
        if (!/near me/i.test(v) && !/\d{5}/.test(v)) v = 'ice skating near me';
        geolocate().then(function (p) {
          location.href = '/search/?q=' + encodeURIComponent(v) + '&lat=' + p.lat.toFixed(4) + '&lng=' + p.lng.toFixed(4);
        }).catch(function () {
          locate.classList.remove('is-busy');
          location.href = '/search/?q=' + encodeURIComponent(v);
        });
      });
    }
    syncClear();
    ISN.submitBox = submit;
  }
  document.querySelectorAll('[data-gsearch]').forEach(initSearchBox);
  document.querySelectorAll('[data-gsubmit]').forEach(function (b) {
    b.addEventListener('click', function () { if (ISN.submitBox) ISN.submitBox(); });
  });
  document.querySelectorAll('[data-lucky]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = document.querySelector('[data-gsearch]'), f = form && form.querySelector('input[name="q"]'), v = f ? f.value.trim() : '';
      var sc = form ? scopeOf(form) : null;
      v = sc ? scopeQuery(v || 'best ice rinks', sc) : v;
      location.href = '/search/?lucky=1&q=' + encodeURIComponent(v || 'best ice rinks near me');
    });
  });

  /* ------------------------------------------------------------ near-you carousel */
  function initCarousel(box) {
    var track = box.querySelector('[data-nc-track]'), title = box.querySelector('[data-nc-title]'), note = box.querySelector('[data-nc-note]');
    var prev = box.querySelector('[data-nc-prev]'), next = box.querySelector('[data-nc-next]');
    function arrows() {
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    }
    function step(dir) { track.scrollBy({ left: dir * Math.max(240, track.clientWidth * 0.85), behavior: 'smooth' }); }
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(arrows); }, { passive: true });
    window.addEventListener('resize', arrows);
    paintOpen(track);
    arrows();
    var sg = box.closest('[data-state]'), stCode = sg ? sg.getAttribute('data-state') : '', stName = sg ? sg.getAttribute('data-state-name') : '';
    function show(loc) {
      if (!loc || !inUS(loc.lat, loc.lng)) return;
      loadData().then(function (d) {
        var list = d.rinks.filter(function (r) { return !r.closed && (!stCode || r.st === stCode); })
          .map(function (r) { return { r: r, d: miles(loc.lat, loc.lng, r.lat, r.lng) }; })
          .sort(function (a, b) { return a.d - b.d; }).slice(0, 14);
        if (!list.length || list[0].d > (stCode ? 60 : 250)) {
          if (loc.precise && stCode) note.textContent = 'You are not near ' + stName + ', so these are its top-rated rinks.';
          return;
        }
        track.innerHTML = list.map(function (x) {
          var r = x.r;
          return '<li><a class="nc-card" href="' + esc(r.url) + '"' + (r.hours ? ' data-open-hours="' + esc(JSON.stringify(r.hours)) + '" data-tz="' + esc(r.tz) + '"' : '') + '>' +
            '<span class="nc-thumb"><img src="' + esc(r.img) + '" alt="' + esc(r.alt || r.name) + '" width="64" height="64" loading="lazy" decoding="async"></span>' +
            '<span class="nc-body"><span class="nc-name">' + esc(r.name) + '</span><span class="nc-loc">' + esc(r.place) + ' · ' + fmtMiles(x.d) + '</span>' +
            '<span class="nc-meta">' + (r.rating ? '<span class="nc-rate"><span class="nc-star" aria-hidden="true">&#9733;</span><b>' + r.rating.toFixed(1) + '</b> <em>(' + num(r.reviews) + ')</em></span>' : '') +
            '<span class="nc-open" hidden></span></span></span></a></li>';
        }).join('');
        paintOpen(track);
        track.scrollLeft = 0;
        arrows();
        var near = loc.ip && loc.label ? loc.label : (list[0].r.city);
        title.textContent = loc.precise ? 'Ice rinks near you' + (stCode ? ' in ' + stName : '') : 'Ice rinks near ' + near;
        note.innerHTML = (loc.precise ? 'Sorted by distance from your location. ' : 'Based on your approximate location. ') +
          '<button type="button" class="link-btn" data-nc-precise>' + (loc.precise ? 'Update my location' : 'Use my precise location') + '</button>';
      }).catch(function () {});
    }
    box.addEventListener('click', function (e) {
      if (!e.target.closest('[data-nc-precise]')) return;
      note.textContent = 'Finding rinks near you...';
      geolocate().then(show).catch(function () {
        note.textContent = 'Location was not shared. Search by ZIP or city above instead.';
      });
    });
    var go = function () { bestLoc().then(show); };
    if ('requestIdleCallback' in window) window.requestIdleCallback(go, { timeout: 2000 }); else setTimeout(go, 500);
  }
  document.querySelectorAll('[data-nc]').forEach(initCarousel);

  /* ------------------------------------------------------------ /search/ results */
  var box = document.querySelector('[data-gs]');
  if (!box) return;

  var params = new URLSearchParams(location.search);
  var raw = (params.get('q') || '').trim();
  var state = {
    tags: (params.get('tag') || '').split(',').filter(function (t) { return FEATURE_BY[t]; }),
    open: params.get('open') === '1', r4: params.get('r4') === '1', sort: params.get('sort') || ''
  };
  var input = box.querySelector('input[name="q"]');
  if (input) { input.value = raw; var c = box.querySelector('[data-clear]'); if (c) c.hidden = !raw; }
  document.title = (raw ? raw + ' - ' : '') + 'Search Ice Rinks | Ice Skating Near You';

  var el = {
    fix: box.querySelector('[data-gs-fix]'), filters: box.querySelector('[data-gs-filters]'), about: box.querySelector('[data-gs-about]'),
    list: box.querySelector('[data-gs-list]'), list2: box.querySelector('[data-gs-list2]'), more: box.querySelector('[data-gs-more]'),
    extra: box.querySelector('[data-gs-extra]'), h1: box.querySelector('[data-gs-h1]'), ad: box.querySelector('[data-gs-ad]')
  };
  var PER = 20, shown = PER, current = null;

  function cleanText(q) {
    return (' ' + q.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9,'\s-]+/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim() + ' ');
  }

  function parse(d, q, exact) {
    var p = { q: q, near: false, open: false, r4: false, tags: [], city: null, st: null, zip: '', words: [], fixed: '' };
    var t = cleanText(q);
    if (/ (near me|nearby|near by|close to me|around me|closest|nearest|near my location|close by) /.test(t)) p.near = true;
    if (/ open (now|today|tonight|late|right now) /.test(t)) { p.open = true; t = t.replace(/ open (now|today|tonight|late|right now) /, ' '); }
    if (/ (top rated|highly rated|best rated|4 stars?|5 stars?|four stars?|five stars?) /.test(t)) { p.r4 = true; }
    var zm = t.match(/ (\d{5})(?:\d{4})? /);
    if (zm) { p.zip = zm[1]; t = t.replace(zm[0], ' '); }
    // Features, longest phrase first.
    var syn = [];
    FEATURES.forEach(function (f) { f[3].forEach(function (w) { syn.push([w, f[0]]); }); });
    syn.sort(function (a, b) { return b[0].length - a[0].length; });
    syn.forEach(function (s) {
      var k = ' ' + s[0] + ' ';
      if (t.indexOf(k) > -1) { if (p.tags.indexOf(s[1]) < 0) p.tags.push(s[1]); t = t.replace(k, ' '); }
    });
    t = t.replace(/,/g, ' , ');
    t = ' ' + t.replace(/\s+/g, ' ').trim() + ' ';
    // City with a state ("boston ma", "boston, massachusetts").
    var cities = d.cities.slice().sort(function (a, b) { return b.lname.length - a.lname.length || b.count - a.count; });
    var i, c, forms;
    for (i = 0; i < cities.length && !p.city; i++) {
      c = cities[i];
      forms = [c.lname + ' , ' + c.st.toLowerCase(), c.lname + ' ' + c.st.toLowerCase(), c.lname + ' , ' + (STATES[c.st] || '').toLowerCase(), c.lname + ' ' + (STATES[c.st] || '').toLowerCase()];
      for (var f = 0; f < forms.length; f++) {
        if (t.indexOf(' ' + forms[f] + ' ') > -1) { p.city = c; t = t.replace(' ' + forms[f] + ' ', ' '); break; }
      }
    }
    if (!p.city) {
      // A city that shares its state's name (New York) wins over the state.
      for (i = 0; i < cities.length; i++) {
        c = cities[i];
        if (c.lname === (STATES[c.st] || '').toLowerCase() && t.indexOf(' ' + c.lname + ' ') > -1 && c.count >= 3) { p.city = c; t = t.replace(' ' + c.lname + ' ', ' '); break; }
      }
    }
    if (!p.city) {
      var sts = d.states.slice().sort(function (a, b) { return b.lname.length - a.lname.length; });
      for (i = 0; i < sts.length; i++) {
        if (t.indexOf(' ' + sts[i].lname + ' ') > -1) { p.st = sts[i]; t = t.replace(' ' + sts[i].lname + ' ', ' '); break; }
      }
      if (!p.st) {
        var cm = t.match(/ , ([a-z]{2}) /);
        if (cm && d.stateBy[cm[1].toUpperCase()]) { p.st = d.stateBy[cm[1].toUpperCase()]; t = t.replace(cm[0], ' '); }
      }
      for (i = 0; i < cities.length; i++) {
        c = cities[i];
        if (p.st && c.st !== p.st.code) continue;
        if (c.lname.length >= 3 && t.indexOf(' ' + c.lname + ' ') > -1) {
          // Prefer the biggest city of that name (the list is sorted by count within equal lengths).
          var same = cities.filter(function (x) { return x.lname === c.lname && (!p.st || x.st === p.st.code); }).sort(function (a, b) { return b.count - a.count; });
          p.city = same[0]; t = t.replace(' ' + c.lname + ' ', ' ');
          break;
        }
      }
      if (p.city && p.st && p.city.st === p.st.code) p.st = null;
    }
    t = t.replace(/ , /g, ' ');
    var words = t.split(' ').filter(function (w) { return w && STOP.indexOf(w) < 0 && !/^\d+$/.test(w); });
    // Bare two-letter state code left over ("rinks in mn").
    if (!p.city && !p.st) {
      words = words.filter(function (w) {
        if (w.length === 2 && d.stateBy[w.toUpperCase()] && !d.vocab[w]) { p.st = d.stateBy[w.toUpperCase()]; return false; }
        return true;
      });
    }
    // Spelling fixes for place and feature words that match no rink name.
    if (!exact) {
      var unknown = words.filter(function (w) { return !d.vocab[w] && !Object.keys(d.vocab).some(function (v) { return w.length >= 4 && v.indexOf(w) === 0; }); });
      if (unknown.length) {
        var fixedAny = false;
        var tryFix = function (phrase) {
          var lim = allowed(phrase.replace(/ /g, '').length), best = null;
          if (!lim) return null;
          if (!p.city) d.cities.forEach(function (cc) {
            var dd = dl(phrase, cc.lname, lim);
            if (dd <= lim && (!p.st || cc.st === p.st.code) && (!best || dd < best.d || (dd === best.d && cc.count > best.n))) best = { d: dd, n: cc.count, city: cc };
          });
          if (!p.city && !p.st) d.states.forEach(function (s) {
            var dd = dl(phrase, s.lname, lim);
            if (dd <= lim && (!best || dd < best.d)) best = { d: dd, n: s.count, st: s };
          });
          if (phrase.indexOf(' ') < 0) FEATURES.forEach(function (f) {
            f[3].forEach(function (w) {
              if (w.indexOf(' ') > -1 || w.length < 5) return;
              var dd = dl(phrase, w, lim);
              if (dd <= lim && (!best || dd < best.d)) best = { d: dd, n: 0, tag: f[0] };
            });
          });
          return best;
        };
        // Two-word places first ("new yrok"), then single words.
        for (var n = 2; n >= 1; n--) {
          for (i = 0; i + n <= words.length; i++) {
            var seg = words.slice(i, i + n);
            if (!seg.some(function (w) { return unknown.indexOf(w) > -1; })) continue;
            var hit = tryFix(seg.join(' '));
            if (!hit) continue;
            if (hit.city) p.city = hit.city; else if (hit.st) p.st = hit.st; else if (p.tags.indexOf(hit.tag) < 0) p.tags.push(hit.tag);
            words.splice(i, n);
            fixedAny = true;
            i--;
          }
        }
        if (fixedAny) p.fixed = describe(p, true);
      }
    }
    p.words = words;
    return p;
  }

  function describe(p, forFix) {
    var what = p.tags.length ? FEATURE_BY[p.tags[0]][2] : 'ice skating';
    if (p.open) what += ' open now';
    var where = p.city ? ' in ' + p.city.label : p.st ? ' in ' + p.st.name : p.zip ? ' near ' + p.zip : p.near || forFix ? ' near me' : '';
    return (p.words.length && !forFix ? p.words.join(' ') + ' ' : '') + what + where;
  }

  function origin(d, p) {
    var lat = parseFloat(params.get('lat')), lng = parseFloat(params.get('lng'));
    if (isFinite(lat) && isFinite(lng)) { saveLoc(lat, lng); return Promise.resolve({ lat: lat, lng: lng, label: 'your location', kind: 'gps' }); }
    if (p.city) return Promise.resolve({ lat: p.city.lat, lng: p.city.lng, label: p.city.label, kind: 'city' });
    if (p.zip) {
      var z = d.zips[p.zip];
      if (!z) {
        var near3 = d.rinks.filter(function (r) { return r.zip && r.zip.slice(0, 3) === p.zip.slice(0, 3); });
        if (near3.length) z = near3;
      }
      if (z) return Promise.resolve({ lat: avg(z, 'lat'), lng: avg(z, 'lng'), label: p.zip, kind: 'zip' });
      return bestLoc().then(function (v) { return v ? { lat: v.lat, lng: v.lng, label: v.precise ? 'your location' : v.label || 'your area', kind: 'ip', zipMiss: 1 } : null; });
    }
    if (p.st) return Promise.resolve(null);
    if (p.words.length && !p.near) return bestLoc().then(function (v) { return v ? { lat: v.lat, lng: v.lng, label: v.label || 'you', kind: 'soft' } : null; });
    return bestLoc().then(function (v) { return v ? { lat: v.lat, lng: v.lng, label: v.precise ? 'your location' : (v.label || 'your area'), kind: v.precise ? 'gps' : 'ip' } : null; });
  }
  function avg(list, k) { return list.reduce(function (s, r) { return s + r[k]; }, 0) / list.length; }

  function nameScore(r, words) {
    if (!words.length) return 1;
    var hit = 0;
    words.forEach(function (w) {
      if (r.ltoks.some(function (t) { return t.indexOf(w) === 0; }) || r.city.toLowerCase() === w) hit++;
      else if (w.length >= 5 && r.ltoks.some(function (t) { return dl(w, t, 1) <= 1; })) hit += 0.8;
    });
    return hit / words.length;
  }

  function compute(d, p, o) {
    var notes = [];
    var pool = d.rinks.map(function (r) { return { r: r, d: o ? miles(o.lat, o.lng, r.lat, r.lng) : null, m: 1 }; });
    var nameOnly = p.words.length > 0;
    if (nameOnly) {
      pool.forEach(function (x) { x.m = nameScore(x.r, p.words); });
      var full = pool.filter(function (x) { return x.m >= 0.99; });
      var half = pool.filter(function (x) { return x.m >= 0.5; });
      if (full.length) pool = full;
      else if (half.length) pool = half;
      else { notes.push('No rink names match "' + p.words.join(' ') + '", so these are the closest matches for the rest of your search.'); nameOnly = false; }
    }
    var placeKind = p.city ? 'city' : p.st ? 'state' : o && (o.kind === 'zip' || o.kind === 'gps' || o.kind === 'ip') ? 'point' : '';
    if (p.city) {
      var inCity = pool.filter(function (x) { return x.r.city === p.city.name && x.r.st === p.city.st; });
      var around = pool.filter(function (x) { return x.d != null && x.d <= 25; });
      pool = around.length > inCity.length ? around : inCity;
    } else if (p.st) {
      pool = pool.filter(function (x) { return x.r.st === p.st.code; });
    } else if (placeKind === 'point' && !nameOnly) {
      var radius = [25, 50, 100, 250];
      var within = [];
      for (var i = 0; i < radius.length; i++) {
        within = pool.filter(function (x) { return x.d <= radius[i]; });
        if (within.length >= 8) break;
      }
      pool = within.length ? within : pool.slice().sort(function (a, b) { return a.d - b.d; }).slice(0, 20);
    }
    var base = pool;
    var tags = state.tags.length ? state.tags : [];
    var filtered = base.filter(function (x) {
      var r = x.r;
      if (tags.length && !tags.every(function (t) { return r.tags.indexOf(t) > -1; })) return false;
      if (state.r4 && !(r.rating >= 4)) return false;
      if (state.open) { var st = openStatus(r.hours, r.tz); if (!st || !st.open) return false; }
      return true;
    });
    if (!filtered.length && base.length && (tags.length || state.r4 || state.open)) {
      notes.push('No rinks here match every filter' + (state.open ? ' (opening hours are only known for some rinks)' : '') + ', so these are all the rinks without them.');
      filtered = base;
    }
    var sort = state.sort || (placeKind === 'point' && !nameOnly ? 'distance' : 'best');
    var key = {
      best: function (a, b) { return (b.m - a.m) || (a.r.closed - b.r.closed) || (b.r.score - a.r.score) || ((a.d || 0) - (b.d || 0)); },
      distance: function (a, b) { return (a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d) || b.r.score - a.r.score; },
      rating: function (a, b) { return (b.r.rating - a.r.rating) || (b.r.reviews - a.r.reviews); },
      reviews: function (a, b) { return b.r.reviews - a.r.reviews; }
    }[sort] || null;
    filtered.sort(key || function () { return 0; });
    if (sort === 'distance' || sort === 'best') {
      // Temporarily closed rinks go to the bottom.
      filtered.sort(function (a, b) { return a.r.closed - b.r.closed; });
    }
    return { list: filtered, notes: notes, sort: sort, placeKind: placeKind };
  }

  function row(x) {
    var r = x.r, st = r.closed ? null : openStatus(r.hours, r.tz);
    var tagText = r.tags.filter(function (t) { return t !== 'kids' && t !== 'accessible'; }).slice(0, 2).map(function (t) { return FEATURE_BY[t][1]; }).join(' · ');
    var dest = r.lat + ',' + r.lng;
    var dir = 'https://www.google.com/maps/dir/?api=1&destination=' + dest;
    var address = r.name + (r.place ? ', ' + r.place : '');
    return '<li class="sr">' +
      '<a class="sr-thumb" href="' + esc(r.url) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(r.img) + '" alt="" width="96" height="96" loading="lazy" decoding="async"></a>' +
      '<div class="sr-body"><h3 class="sr-name"><a href="' + esc(r.url) + '">' + esc(r.name) + '</a></h3>' +
      '<p class="sr-meta">' + (r.rating ? '<span class="sr-rate"><b>' + r.rating.toFixed(1) + '</b> <span class="sr-star">' + STAR + '</span> <em>(' + num(r.reviews) + ')</em></span>' : '<span class="sr-norate">No rating yet</span>') +
      (tagText ? ' · ' + esc(tagText) : '') + '</p>' +
      '<p class="sr-loc">' + esc(r.place) + (x.d != null ? ' · ' + fmtMiles(x.d) : '') + '</p>' +
      (r.closed ? '<p class="sr-open is-closed">Temporarily closed on Google</p>' : st ? '<p class="sr-open ' + (st.open ? 'is-open' : 'is-closed') + '">' + esc(st.text) + '</p>' : '') +
      '<p class="sr-actions"><a class="sr-btn" href="' + esc(dir) + '" data-directions data-lat="' + esc(r.lat) + '" data-lng="' + esc(r.lng) + '" data-address="' + esc(address) + '" data-name="' + esc(r.name) + '" target="_blank" rel="nofollow noopener noreferrer">Directions</a>' +
      (r.tel ? '<a class="sr-btn" href="' + esc(r.tel) + '">Call</a>' : '') +
      '<a class="sr-btn" href="' + esc(r.url) + '">Hours &amp; details</a></p></div></li>';
  }

  function chips() {
    var html = '<button type="button" class="fchip" data-f="open" aria-pressed="' + state.open + '">Open now</button>' +
      '<button type="button" class="fchip" data-f="r4" aria-pressed="' + state.r4 + '">4+ stars</button>' +
      FILTER_CHIPS.map(function (t) {
        return '<button type="button" class="fchip" data-tag="' + t + '" aria-pressed="' + (state.tags.indexOf(t) > -1) + '">' + esc(FEATURE_BY[t][1]) + '</button>';
      }).join('') +
      state.tags.filter(function (t) { return FILTER_CHIPS.indexOf(t) < 0; }).map(function (t) {
        return '<button type="button" class="fchip" data-tag="' + t + '" aria-pressed="true">' + esc(FEATURE_BY[t][1]) + '</button>';
      }).join('') +
      '<label class="fsort"><span class="visually-hidden">Sort by</span><select data-sort>' +
      [['best', 'Best match'], ['distance', 'Distance'], ['rating', 'Rating'], ['reviews', 'Most reviews']].map(function (o) {
        return '<option value="' + o[0] + '"' + (current && current.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></label>';
    el.filters.innerHTML = html;
  }

  function syncUrl() {
    var u = new URLSearchParams(location.search);
    ['tag', 'open', 'r4', 'sort'].forEach(function (k) { u.delete(k); });
    if (state.tags.length) u.set('tag', state.tags.join(','));
    if (state.open) u.set('open', '1');
    if (state.r4) u.set('r4', '1');
    if (state.sort) u.set('sort', state.sort);
    history.replaceState(null, '', '/search/?' + u.toString());
  }

  var ctx = null;
  function draw() {
    var d = ctx.d, p = ctx.p, o = ctx.o;
    current = compute(d, p, o);
    chips();
    var list = current.list;
    var where = p.city ? 'in ' + p.city.label : p.st ? 'in ' + p.st.name : o && o.kind === 'zip' ? 'near ' + o.label : o && o.kind === 'gps' ? 'near your location' : o && o.kind === 'ip' && o.label ? 'near ' + o.label : '';
    var what = state.tags.length ? FEATURE_BY[state.tags[0]][2] : 'ice rinks';
    var aboutText = list.length + ' ' + (list.length === 1 ? 'result' : 'results');
    if (!raw) aboutText = list.length + ' ice rinks ' + (where || 'nationwide');
    var note = current.notes.slice();
    if (!o && !p.city && !p.st && !p.words.length) note.push('We could not tell where you are, so these are the top-rated rinks nationwide. <button type="button" class="link-btn" data-gs-locate>Use my location</button>');
    if (o && o.zipMiss) note.push('We have no rinks listed in ZIP ' + esc(p.zip) + ', so these are near your approximate area.');
    if (o && o.kind === 'ip' && !p.city && !p.st && !p.zip) note.push('Based on your approximate location. <button type="button" class="link-btn" data-gs-locate>Use my precise location</button>');
    el.about.innerHTML = esc(aboutText) + (where && raw ? ' · ' + esc(what + ' ' + where) : '') + (note.length ? '<span class="serp-note">' + note.join(' ') + '</span>' : '');
    el.h1.textContent = (what.charAt(0).toUpperCase() + what.slice(1)) + (where ? ' ' + where : '');
    var visible = list.slice(0, shown);
    el.list.innerHTML = visible.slice(0, 6).map(row).join('');
    el.list2.innerHTML = visible.slice(6).map(row).join('');
    if (window.applyDirectionsLinks) {
      window.applyDirectionsLinks(el.list);
      window.applyDirectionsLinks(el.list2);
    }
    el.more.hidden = list.length <= shown;
    if (!list.length) {
      el.list.innerHTML = '<li class="sr-empty">No rinks matched. Try a city, a state or a ZIP code, or <a href="/states/">browse by state</a>.</li>';
    }
  }

  function extras(d, p) {
    if (!raw) return;
    loadPages().then(function (pages) {
      var words = cleanText(raw).trim().split(' ').filter(function (w) { return w && STOP.indexOf(w) < 0 && w !== ','; });
      if (p.city) words = p.city.lname.split(' ');
      else if (p.st) words = p.st.lname.split(' ');
      if (!words.length && !p.tags.length) return;
      var hits = pages.filter(function (it) {
        if (it.t === 'Rink') return false;
        var hay = (it.n + ' ' + it.p).toLowerCase();
        if (p.city && it.t === 'City') return it.n.toLowerCase() === p.city.label.toLowerCase();
        if (p.st && it.t === 'State') return it.n.toLowerCase() === p.st.lname;
        return words.length && words.every(function (w) { return hay.indexOf(w) > -1; });
      }).slice(0, 6);
      if (!hits.length) return;
      el.extra.innerHTML = '<h2 class="serp-h2">Pages and guides</h2><ul class="serp-pages">' + hits.map(function (it) {
        return '<li><a href="' + esc(it.u) + '">' + esc(it.n) + '</a><span>' + esc(it.t) + ' · ' + esc(it.p) + '</span></li>';
      }).join('') + '</ul>';
    });
  }

  el.filters.addEventListener('click', function (e) {
    var b = e.target.closest('.fchip');
    if (!b || !ctx) return;
    var f = b.getAttribute('data-f'), t = b.getAttribute('data-tag');
    if (f === 'open') state.open = !state.open;
    if (f === 'r4') state.r4 = !state.r4;
    if (t) { var i = state.tags.indexOf(t); if (i > -1) state.tags.splice(i, 1); else state.tags.push(t); }
    shown = PER; syncUrl(); draw();
  });
  el.filters.addEventListener('change', function (e) {
    if (!e.target.matches('[data-sort]') || !ctx) return;
    state.sort = e.target.value;
    if (state.sort === 'distance' && !ctx.o) {
      geolocate().then(function (v) { ctx.o = { lat: v.lat, lng: v.lng, label: 'your location', kind: 'gps' }; syncUrl(); draw(); })
        .catch(function () { syncUrl(); draw(); });
      return;
    }
    syncUrl(); draw();
  });
  el.more.addEventListener('click', function () { shown += PER; draw(); });
  box.addEventListener('click', function (e) {
    if (!e.target.closest('[data-gs-locate]')) return;
    geolocate().then(function (v) {
      var u = new URLSearchParams(location.search);
      u.set('lat', v.lat.toFixed(4)); u.set('lng', v.lng.toFixed(4));
      if (!u.get('q')) u.set('q', 'ice skating near me');
      location.href = '/search/?' + u.toString();
    }).catch(function () { el.about.insertAdjacentHTML('beforeend', '<span class="serp-note">Location was not shared. Try a ZIP or city.</span>'); });
  });

  loadData().then(function (d) {
    var exact = params.get('exact') === '1';
    var p = parse(d, raw || 'ice skating near me', exact);
    if (!raw) p.near = true;
    if (p.open && params.get('open') !== '0') state.open = true;
    if (p.r4 && params.get('r4') !== '0') state.r4 = true;
    if (p.tags.length && !params.get('tag')) state.tags = p.tags.slice();
    if (p.fixed) {
      el.fix.innerHTML = 'Showing results for <b>' + esc(p.fixed) + '</b>. <span class="serp-fix-alt">Search instead for <a href="/search/?exact=1&q=' + encodeURIComponent(raw) + '">' + esc(raw) + '</a></span>';
      el.fix.hidden = false;
    }
    return origin(d, p).then(function (o) {
      ctx = { d: d, p: p, o: o };
      draw();
      extras(d, p);
      if (params.get('lucky') === '1' && current.list.length) location.replace(current.list[0].r.url);
    });
  }).catch(function () {
    el.about.textContent = 'Search could not load. Refresh the page, or browse by state instead.';
  });
})();
