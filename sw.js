/* ARASH Pro — Service Worker
   راهبرد: پوستهٔ برنامه از کش، دارایی‌ها «کش + تازه‌سازی پس‌زمینه».
   با هر انتشار، VER را بالا ببر؛ کلید کش از همین ساخته می‌شود. */
const VER = '2.2.0';
const CACHE = 'arash-pro-v' + VER;
const ASSETS = [
  './',
  './index.html',
  './app.css',
  './system.css',
  './system.js',
  './data.js',
  './ui.js',
  './boot.js',
  './manifest.webmanifest',
  './brand/icon-dark.png',
  './brand/icon-light.png',
  './brand/icon-dark-192.png',
  './brand/wordmark-dark.png',
  './brand/wordmark-light.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => null))))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // صفحه‌ها: شبکه اول، آفلاین از کش
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  // دارایی‌ها: از کش بده، هم‌زمان تازه کن (نسخهٔ کهنه تا ابد نمی‌ماند)
  event.respondWith(
    caches.match(req).then(hit => {
      const fresh = fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => null);
        }
        return res;
      }).catch(() => hit);
      return hit || fresh;
    })
  );
});

/* (H6) فقط با پیام صریح صفحه، نسخهٔ تازه جای قدیمی را می‌گیرد */
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
