/* ARASH Pro — Service Worker
   راهبرد: پوستهٔ برنامه از کش، دارایی‌ها «کش + تازه‌سازی پس‌زمینه».
   با هر انتشار، VER را بالا ببر؛ کلید کش از همین ساخته می‌شود. */
const VER = '2.4.1';
const CACHE = 'arash-pro-v' + VER;
const ASSETS = [
  './',
  './index.html',
  './app.css?v=2.4.1',
  './system.css?v=2.4.1',
  './system.js?v=2.4.1',
  './data.js?v=2.4.1',
  './ui.js?v=2.4.1',
  './boot.js?v=2.4.1',
  './pwa.js?v=2.4.1',
  './version.json',
  './brand/icon-maskable-512.png',
  './brand/install-qr.png',
  './android/download-qr.png',
  './brand/icon-dark-160.png',
  './brand/icon-light-160.png',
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

  // فایل نصب و صفحهٔ دانلود باید مستقل از پوستهٔ اپ باز شوند. QR در کش موجود است.
  if (new URL(req.url).pathname.includes('/android/') && !new URL(req.url).pathname.endsWith('/download-qr.png')) return;

  // نسخه‌سنجی همیشه از شبکه است؛ نبود اینترنت نباید «به‌روز است» گزارش شود.
  if (new URL(req.url).pathname.endsWith('/version.json')) {
    event.respondWith(fetch(req, {cache:'no-store'}));
    return;
  }
  // پوستهٔ نصب‌شده تا تأیید کاربر ثابت می‌ماند؛ ورود آنلاین هم خودکار نسخه را عوض نمی‌کند.
  if (req.mode === 'navigate') {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const hit=await cache.match('./index.html');
      return hit || fetch(req, {cache:'no-store'});
    }));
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
