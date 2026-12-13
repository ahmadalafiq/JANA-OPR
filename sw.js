/* Service worker shell PWA: simpan fail shell sahaja (Portal sendiri sentiasa dari rangkaian).
   Rangkaian dahulu, cache jika luar talian — kemas kini shell terus kelihatan tanpa tukar versi. */
var C = 'opr-pwa-v1';
var FAIL = ['./', 'manifest.webmanifest', 'ikon/ikon.svg', 'ikon/192.png', 'ikon/512.png', 'ikon/apple-180.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FAIL); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n !== C; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res.ok) { var s = res.clone(); caches.open(C).then(function (c) { c.put(r, s); }); }
    return res;
  }).catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || caches.match('./'); }); }));
});
