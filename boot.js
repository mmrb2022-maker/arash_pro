/* ثبت یکپارچهٔ PWA؛ هیچ به‌روزرسانی بدون تأیید اعمال نمی‌شود. */
if ('serviceWorker' in navigator) {
 addEventListener('load', () => {
  navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(reg => {
   if (window.ARASH_PWA) window.ARASH_PWA.attach(reg);
  }).catch(() => {
   const el=document.getElementById('pwaOfflineStatus');
   if(el)el.textContent='آماده‌سازی آفلاین ناموفق بود؛ اتصال و مجوز ذخیره‌سازی مرورگر را بررسی و صفحه را دوباره باز کن.';
  });
 });
}
