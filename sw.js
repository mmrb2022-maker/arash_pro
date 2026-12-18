/* ARASH Pro — Service Worker
   راهبرد: پیش‌بارگذاری پوستهٔ برنامه و پاسخ آفلاین از کش.
   با هر تغییر نسخه، CACHE را بالا ببر تا کاربر نسخهٔ تازه بگیرد. */
const CACHE = 'arash-pro-v2.0.0';
const ASSETS = [
  './',
  './index.html',
  './app.css',
  './system.css',
  './system.js',
  './data.js',
  './ui.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS))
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

  // صفحات: شبکه اول، آفلاین از کش
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  // دارایی‌ها: کش اول
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }).catch(() => hit))
  );
});

/* (H6) فقط با پیام صریح صفحه، نسخهٔ تازه جای قدیمی را می‌گیرد */
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
