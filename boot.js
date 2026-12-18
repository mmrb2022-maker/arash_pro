/*!
 * ARASH Pro — boot.js
 * ثبت سرویس‌ورکر و به‌روزرسانی کنترل‌شده (از index.html بیرون آمد تا CSP سخت‌گیرانه ممکن شود).
 */
/* (H6) به‌روزرسانی بی‌صدا ممنوع: سرویس‌ورکر تازه فقط با تأیید کاربر فعال می‌شود */
  if ('serviceWorker' in navigator) {
    addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg => {
        if (window.ARASH_SYS) window.ARASH_SYS.watchSW(reg);
      }).catch(() => {});
    });
  }
