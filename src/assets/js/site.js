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

  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[data-apple-maps]') : null;
    if (!link || !prefersAppleMaps()) return;
    var href = link.getAttribute('data-apple-maps');
    if (href) link.setAttribute('href', href);
  }, true);
})();
