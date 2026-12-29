/* Site-wide: mobile navigation toggle. */
(function () {
  'use strict';
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
})();

/* Point directions links at Apple Maps on iPhone, iPad, and Mac.
   The HTML default is Google Maps, which is what Android and other desktops use.
   Neither URL sets a start point, so the maps app starts from the current location. */
(function () {
  'use strict';

  function prefersAppleMaps() {
    var ua = navigator.userAgent || '';
    var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    var blob = platform + ' ' + ua;
    if (/iPhone|iPad|iPod/i.test(blob)) return true;
    // iPadOS 13+ reports a desktop Mac user agent, but it is a touch device.
    if (navigator.maxTouchPoints > 1 && /Mac/i.test(blob)) return true;
    if (/Macintosh|Mac OS X|MacIntel/i.test(ua) || /^Mac/i.test(platform)) return true;
    return false;
  }

  function applyDirectionsLinks(root) {
    if (!prefersAppleMaps()) return;
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('a[data-apple-maps]').forEach(function (link) {
      var href = link.getAttribute('data-apple-maps');
      if (href) link.setAttribute('href', href);
    });
  }

  applyDirectionsLinks(document);
  window.applyDirectionsLinks = applyDirectionsLinks;

  /* Load listing-page map iframes only when their reserved frame nears the
     viewport, so the embeds never block first paint. */
  (function loadLazyEmbeds() {
    var frames = document.querySelectorAll('[data-lazy-embed]');
    if (!frames.length) return;
    function load(frame) {
      var iframe = frame.querySelector('iframe[data-embed-src]');
      var src = iframe && iframe.getAttribute('data-embed-src');
      if (!iframe || !src || iframe.getAttribute('src')) return;
      iframe.setAttribute('src', src);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (!entries[i].isIntersecting) continue;
          load(entries[i].target);
          io.unobserve(entries[i].target);
        }
      }, { rootMargin: '240px' });
      for (var i = 0; i < frames.length; i++) io.observe(frames[i]);
    } else {
      for (var j = 0; j < frames.length; j++) load(frames[j]);
    }
  })();

  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[data-apple-maps]') : null;
    if (!link || !prefersAppleMaps()) return;
    var href = link.getAttribute('data-apple-maps');
    if (href) link.setAttribute('href', href);
  }, true);
})();

/* "Open now" badges. Each carries the rink's weekly hours from its Google
   listing (minutes from Sunday 00:00) and its time zone. The badge shows only
   when the current time in that zone falls inside a listed window. */
(function () {
  'use strict';
  var badges = document.querySelectorAll('[data-open-hours][data-tz]');
  if (!badges.length || !window.Intl || !Intl.DateTimeFormat) return;
  var DAY = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  var cache = {};
  function minuteOfWeek(tz) {
    if (cache[tz] != null) return cache[tz];
    try {
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      var d = DAY[o.weekday];
      var h = Number(o.hour) % 24;
      if (d == null || isNaN(h)) return (cache[tz] = -1);
      return (cache[tz] = d * 1440 + h * 60 + Number(o.minute));
    } catch (e) {
      return (cache[tz] = -1);
    }
  }
  Array.prototype.forEach.call(badges, function (el) {
    var now = minuteOfWeek(el.getAttribute('data-tz'));
    if (now < 0) return;
    var windows;
    try { windows = JSON.parse(el.getAttribute('data-open-hours')); } catch (e) { return; }
    var open = windows.some(function (w) {
      // A Saturday window that runs past midnight spills into Sunday morning.
      return (now >= w[0] && now < w[1]) || (now + 10080 >= w[0] && now + 10080 < w[1]);
    });
    if (open) el.hidden = false;
  });
})();
