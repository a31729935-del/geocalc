/* GeoCalc service worker – precaches the app files. Question downloads (another origin) are not touched:
   they are cached in IndexedDB by js/qbank_sync.js.
   VERSION and ASSETS are written by `node tools/build.js`; run it after changing any app file. */
var VERSION = '500f25df61dc';
var ASSETS = ["./","index.html","manifest.webmanifest","css/style.css","assets/icons/icon.svg","assets/icons/icon-192.png","assets/icons/icon-512.png","js/calculator.js","js/converter.js","js/statistics.js","js/history.js","js/charts.js","js/icons.js","js/geography.js","js/geography2.js","js/class12.js","js/engine.js","js/learn.js","js/translations.js","js/trans_ui.js","js/trans_calc.js","js/trans_res.js","js/trans_qbank.js","js/qbank_config.js","js/qbank_core.js","js/qbank_seed.js","js/qbank_sync.js","js/scientific.js","js/ui.js","js/qbank_ui.js","js/app.js","js/pwa.js"];
var CACHE = 'geocalc-' + VERSION;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ASSETS.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('geocalc-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.url.indexOf(self.registration.scope) !== 0) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return c.match('index.html').then(function (page) { return page || fetch(req); });
      return fetch(req);
    });
  }));
});
