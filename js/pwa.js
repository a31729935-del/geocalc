/* GeoCalc – offline start on web hosting (service worker). Does nothing for file:// (Android assets). */
(function (root) {
  'use strict';
  var nav = root.navigator, doc = root.document;
  if (!nav || !('serviceWorker' in nav) || !/^https?:$/.test(root.location.protocol)) return;
  var wantsReload = false;
  function offer(worker) {
    if (doc.getElementById('updateBar')) return;
    var T = function (s) { return root.GC.t(s); };
    var bar = doc.createElement('div'); bar.id = 'updateBar'; bar.className = 'update-bar'; bar.setAttribute('role', 'status');
    var text = doc.createElement('span'); text.textContent = T('A new version is available.');
    var btn = doc.createElement('button'); btn.className = 'btn small'; btn.textContent = T('Reload');
    btn.addEventListener('click', function () { wantsReload = true; worker.postMessage('skipWaiting'); });
    bar.appendChild(text); bar.appendChild(btn); doc.body.appendChild(bar);
  }
  root.addEventListener('load', function () {
    nav.serviceWorker.register('sw.js').then(function (reg) {
      if (reg.waiting && nav.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && nav.serviceWorker.controller) offer(w); });
      });
    }).catch(function () { /* the app still works online */ });
    nav.serviceWorker.addEventListener('controllerchange', function () { if (wantsReload) { wantsReload = false; root.location.reload(); } });
  });
})(typeof window !== 'undefined' ? window : globalThis);
