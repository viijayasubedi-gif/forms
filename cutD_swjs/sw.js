// sw.js - one shared offline service worker for all forms in this folder.
// Put it in the SAME folder as the four form files (or above them), then register it from each form.
//
// WHEN YOU CHANGE ANY FORM: raise the number below (forms-v2, forms-v3 ...), upload, and open the forms once online.
var CACHE = 'testforms-v3';   // TEST repository only

// Must match your real file names exactly (case matters on GitHub).
var FILES = [
  './',
  './cutdetail.html',
  './logdetail.html',
  './participants.html',
  './hwc.html',
  './species.txt'
];

// Install: download every form into the cache. One missing file does not stop the others.
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(FILES.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function (err) { console.warn('SW: not cached', u, err); });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

// Activate: remove old cache versions and take control of open pages.
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('testforms-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Fetch: open from the cache first (works with no internet); when online, refresh the cache quietly.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return res;
      }).catch(function () { return hit || (req.mode === 'navigate' ? caches.match('./') : undefined); });
      if (hit) e.waitUntil(net);   // let the background refresh finish
      return hit || net;
    })
  );
});
