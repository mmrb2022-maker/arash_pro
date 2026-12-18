/* ARASH Pro — Service Worker
   راهبرد: پوستهٔ برنامه از کش، دارایی‌ها «کش + تازه‌سازی پس‌زمینه».
   با هر انتشار، VER را بالا ببر؛ کلید کش از همین ساخته می‌شود. */
const VER = '2.3.0';
const CACHE = 'arash-pro-v' + VER;
const ASSETS = [
  './',
  './index.html',
  './app.css?v=2.3.0',
  './system.css?v=2.3.0',
  './system.js?v=2.3.0',
  './data.js?v=2.3.0',
  './ui.js?v=2.3.0',
  './boot.js?v=2.3.0',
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
      .then(c => c.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('arash-pro-v') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // صفحه‌ها: شبکه اول، آفلاین از کش
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).then(res => {
        if (!res.ok) throw new Error('Navigation failed');
        const copy = res.clone();
        event.waitUntil(caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => null));
        return res;
      }).catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  // فایل‌های نسخه‌دار هرگز با فایل نسخهٔ دیگر جایگزین نمی‌شوند.
  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) await cache.put(req, res.clone());
      return res;
    })
  );
});

/* (H6) فقط با پیام صریح صفحه، نسخهٔ تازه جای قدیمی را می‌گیرد */
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
