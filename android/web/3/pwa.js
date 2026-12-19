/* Android adapter — origin ثابت، فایل‌های داخلی و به‌روزرسانی امضاشده */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id), native=window.ArashAndroid;
 let last=0;
 function paint(){
  if(!native)return;
  const s=JSON.parse(native.status());
  $('pwaVersion').textContent=s.nativeVersion+' / '+s.webVersion;
  $('pwaLatest').textContent=s.readyVersion||s.webVersion;
  $('pwaConnection').textContent=s.online?'اتصال اینترنت دستگاه برقرار است.':'آفلاین؛ برنامه با فایل‌های داخلی کار می‌کند.';
  $('pwaUpdateStatus').textContent=s.message;
  $('pwaCheck').disabled=!!s.checking;
  $('pwaApply').hidden=!s.ready;
  $('pwaLastCheck').textContent=s.lastCheck?new Date(s.lastCheck).toLocaleString('fa-IR'):'هنوز بررسی نشده';
  document.querySelectorAll('[data-update-dot]').forEach(el=>el.hidden=!s.ready);
 }
 function check(manual=false){if(!manual&&Date.now()-last<60000)return;last=Date.now();native.checkUpdate();paint();}
 const blobs=new Map(), create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL), click=HTMLAnchorElement.prototype.click;
 URL.createObjectURL=blob=>{const url=create(blob);blobs.set(url,blob);return url;};
 URL.revokeObjectURL=url=>{blobs.delete(url);revoke(url);};
 HTMLAnchorElement.prototype.click=function(){
  const blob=blobs.get(this.href);
  if(!blob){return click.call(this);}
  const name=this.download||'ARASH_backup.json';
  blob.arrayBuffer().then(buffer=>{const bytes=new Uint8Array(buffer);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));native.saveDocument(name,blob.type||'application/json',btoa(binary));}).catch(()=>window.ARASH_SYS?.notify('ساخت فایل ناموفق بود.','danger'));
 };
 window.print=()=>native.printPage();
 document.addEventListener('DOMContentLoaded',()=>{
  const first=$('updates').querySelector('.card');
  first.querySelector('h2').textContent='اپلیکیشن اندروید آرش';
  first.querySelector('p').textContent='نسخهٔ نصب‌شدهٔ اندروید؛ فایل‌های برنامه داخل APK هستند و از اولین اجرا آفلاین کار می‌کنند.';
  $('pwaInstallStatus').textContent='آرش روی گوشی نصب شده است. برای انتقال سوابق مرورگر، فایل پشتیبان را در همین اپ بازیابی کن.';
  $('pwaInstall').hidden=true;
  first.querySelector('.install-steps').innerHTML='<li>ثبت مطالعه و برنامه‌ریزی بدون اینترنت انجام می‌شود.</li><li>برای نسخهٔ تازه، دکمهٔ بررسی به‌روزرسانی را بزن.</li><li>فقط بستهٔ دارای امضای معتبر دریافت می‌شود؛ اعمال آن با تأیید تو است.</li>';
  $('pwaOfflineStatus').textContent='آمادهٔ استفادهٔ آفلاین؛ فایل‌ها داخل اپلیکیشن موجودند.';
  first.querySelectorAll('.muted')[1].textContent='داده‌ها روی همین دستگاه و جدا از مرورگر ذخیره می‌شوند. پیش از حذف اپ یا پاک‌کردن داده‌های آن پشتیبان بگیر؛ همگام‌سازی ابری وجود ندارد.';
  $('pwaCheck').onclick=()=>check(true);
  $('pwaApply').onclick=async()=>{const ok=await window.ARASHUI.confirm('نسخهٔ جدید اعمال و برنامه دوباره باز شود؟ ویرایش‌های ذخیره‌نشده را ابتدا ذخیره کن؛ سوابق ذخیره‌شده حفظ می‌شوند.',{title:'به‌روزرسانی اندروید',confirm:'اعمال نسخهٔ جدید',cancel:'فعلاً نه'});if(ok)native.applyUpdate();};
  paint();check();
 });
 window.ARASH_PWA={attach:()=>{},check:()=>check(true)};
 window.addEventListener('arash-native-status',paint);
 window.addEventListener('online',()=>check());
 window.addEventListener('arash-page',e=>{if(e.detail==='updates'){paint();check();}});
})();
