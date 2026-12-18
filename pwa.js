/* ARASH PWA — نصب، آماده‌سازی آفلاین و به‌روزرسانی با تأیید کاربر */
(() => {
 'use strict';
 const VERSION='2.4.2', $=id=>document.getElementById(id);
 let registration=null, installPrompt=null, checking=false, applying=false, lastAuto=0, announced=false;
 const watched=new WeakSet(), watchedWorkers=new WeakSet();
 function text(id,value){const el=$(id);if(el)el.textContent=value;}
 function paintInstall(){
  if(!$('pwaInstall'))return;
  const installed=matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
  text('pwaInstallStatus',installed?'برنامه در حالت مستقل باز شده است.':installPrompt?'آرش آمادهٔ نصب روی گوشی است.':'برای نصب در کروم، منوی سه‌نقطهٔ مرورگر ← «نصب برنامه» یا «افزودن به صفحهٔ اصلی» را بزن.');
  $('pwaInstall').hidden=installed;
  $('pwaInstall').textContent=installPrompt?'نصب آرش روی گوشی':'راهنمای نصب روی گوشی';
 }
 async function paintOffline(){
  if(!('serviceWorker' in navigator)||!('caches' in window)){text('pwaOfflineStatus','این مرورگر از آماده‌سازی آفلاین پشتیبانی نمی‌کند؛ کروم به‌روز را امتحان کن.');return;}
  try{
   const cache=await caches.open('arash-pro-v'+VERSION), reqs=await cache.keys();
   const paths=new Set(reqs.map(r=>new URL(r.url).pathname.split('/').pop()));
   const ready=['index.html','ui.js','data.js','system.js','system.css','pwa.js','app.css'].every(p=>paths.has(p));
   text('pwaOfflineStatus',ready?'آمادهٔ استفادهٔ آفلاین؛ پس از نصب می‌توانی اینترنت را قطع کنی.':'در حال آماده‌سازی فایل‌های آفلاین؛ اینترنت را تا نمایش پیام آماده نگه دار.');
  }catch{ text('pwaOfflineStatus','ذخیرهٔ آفلاین قابل بررسی نیست؛ مجوز ذخیره‌سازی مرورگر را بررسی کن.'); }
 }
 function connection(){text('pwaConnection',navigator.onLine?'اتصال دستگاه برقرار است؛ دسترسی به سرور هنگام بررسی آزموده می‌شود.':'دستگاه آفلاین است؛ برنامه با داده‌های ذخیره‌شده کار می‌کند.');}
 function pending(){
  const ready=!!registration?.waiting;
  $('pwaApply').hidden=!ready;
  document.querySelectorAll('[data-update-dot]').forEach(el=>{el.hidden=!ready;});
  if(ready){
   text('pwaUpdateStatus','نسخهٔ تازه دانلود شده و آمادهٔ اعمال است. ابتدا ویرایش‌های باز را ذخیره کن.');
   if(!announced){announced=true;window.ARASH_SYS?.notify('نسخهٔ تازه آماده است؛ بیشتر ← نصب و به‌روزرسانی.','info',6000);}
  }
 }
 function watchWorker(worker){
  if(!worker||watchedWorkers.has(worker))return;watchedWorkers.add(worker);
  worker.addEventListener('statechange',()=>{
   if(worker.state==='installed'){
    setTimeout(()=>{pending();paintOffline();},0);
   }
   if(worker.state==='redundant'&&!registration?.waiting)text('pwaUpdateStatus','دریافت کامل نسخهٔ تازه انجام نشد؛ نسخهٔ فعلی محفوظ است. دوباره بررسی کن.');
  });
 }
 function attach(reg){
  registration=reg;
  if(!watched.has(reg)){
   watched.add(reg);watchWorker(reg.installing);
   reg.addEventListener('updatefound',()=>{text('pwaUpdateStatus','در حال دریافت کامل نسخهٔ تازه؛ پس از دانلود، دکمهٔ اعمال نمایش داده می‌شود.');watchWorker(reg.installing);});
  }
  pending();paintOffline();
 }
 async function check(manual=false){
  connection();if(checking)return;
  if(!navigator.onLine){text('pwaUpdateStatus','آفلاین هستی؛ پس از اتصال، دوباره بررسی کن.');pending();return;}
  if(!manual&&Date.now()-lastAuto<60000)return;
  lastAuto=Date.now();checking=true;$('pwaCheck').disabled=true;
  text('pwaUpdateStatus','در حال بررسی نسخهٔ جدید…');
  let timeout;
  try{
   const controller=new AbortController();timeout=setTimeout(()=>controller.abort(),15000);
   const res=await fetch('version.json?check='+Date.now(),{cache:'no-store',signal:controller.signal});
   if(!res.ok)throw Error('server');
   const info=await res.json();
   if(typeof info.version!=='string'||!/^\d+\.\d+\.\d+$/.test(info.version))throw Error('version');
   text('pwaLatest',info.version);
   if(!registration)registration=await navigator.serviceWorker?.getRegistration();
   if(!registration)throw Error('worker');
   attach(registration);await registration.update();
   if(registration.waiting){pending();}
   else if(registration.installing){text('pwaUpdateStatus','در حال دانلود فایل‌های نسخهٔ تازه؛ این صفحه را باز نگه دار.');watchWorker(registration.installing);}
   else if(info.version===VERSION)text('pwaUpdateStatus','نسخهٔ نصب‌شده به‌روز است.');
   else text('pwaUpdateStatus','نسخهٔ تازه روی سرور منتشر شده است؛ دریافت آن هنوز کامل نیست. کمی بعد دوباره بررسی کن.');
   try{localStorage.setItem('arash-last-update-check',String(Date.now()));}catch{}
   text('pwaLastCheck',new Date().toLocaleString('fa-IR'));
  }catch{ text('pwaUpdateStatus','بررسی کامل نشد؛ اینترنت یا سرور در دسترس نیست. نسخهٔ فعلی و سوابق تغییری نکردند.');pending(); }
  finally{clearTimeout(timeout);checking=false;$('pwaCheck').disabled=false;paintOffline();}
 }
 async function apply(){
  if(applying)return;
  const worker=registration?.waiting;
  if(!worker){text('pwaUpdateStatus','هنوز نسخهٔ آماده‌ای برای اعمال نیست. ابتدا بررسی کن.');return;}
  const confirm=window.ARASHUI?await window.ARASHUI.confirm('نسخهٔ تازه اعمال و برنامه دوباره باز شود؟ ابتدا تغییرات فرم‌های باز را ذخیره کن. سوابق ذخیره‌شده حذف نمی‌شوند.',{title:'اعمال به‌روزرسانی',confirm:'اعمال و بازکردن مجدد',cancel:'فعلاً نه'}):window.confirm('نسخهٔ تازه اعمال و برنامه دوباره باز شود؟');
  if(!confirm)return;
  applying=true;$('pwaApply').disabled=true;text('pwaUpdateStatus','در حال فعال‌سازی نسخهٔ تازه…');
  navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
  worker.postMessage({type:'SKIP_WAITING'});
  setTimeout(()=>{if(applying){applying=false;$('pwaApply').disabled=false;text('pwaUpdateStatus','اگر نسخه فعال نشد، برنامه را ببند و دوباره باز کن؛ داده‌ها را پاک نکن.');}},15000);
 }
 window.ARASH_PWA={attach,check,version:VERSION};
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;paintInstall();});
 window.addEventListener('appinstalled',()=>{installPrompt=null;paintInstall();text('pwaInstallStatus','آرش نصب شد؛ از آیکن آن در گوشی بازش کن.');});
 document.addEventListener('DOMContentLoaded',()=>{
  text('pwaVersion',VERSION);paintInstall();connection();paintOffline();
  try{const last=Number(localStorage.getItem('arash-last-update-check'));if(last)text('pwaLastCheck',new Date(last).toLocaleString('fa-IR'));}catch{}
  $('pwaCheck').onclick=()=>check(true);$('pwaApply').onclick=apply;
  if($('pwaInstall')) $('pwaInstall').onclick=async()=>{
   if(!installPrompt){text('pwaInstallStatus','در کروم اندروید: منوی سه‌نقطهٔ مرورگر ← «نصب برنامه» یا «افزودن به صفحهٔ اصلی». اگر این گزینه را نمی‌بینی، سایت را در کرومِ به‌روز باز کن و اجازه بده فایل‌های آفلاین کامل شوند.');return;}
   const prompt=installPrompt;installPrompt=null;await prompt.prompt();await prompt.userChoice;paintInstall();
  };
  if(!('serviceWorker' in navigator)){text('pwaUpdateStatus','به‌روزرسانی آفلاین در این مرورگر پشتیبانی نمی‌شود.');$('pwaCheck').disabled=true;return;}
  navigator.serviceWorker.ready.then(reg=>{attach(reg);check(false);paintOffline();}).catch(()=>{});
 });
 window.addEventListener('online',()=>check(false));window.addEventListener('offline',()=>{connection();pending();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check(false);});
 window.addEventListener('arash-page',e=>{if(e.detail==='updates'){paintInstall();paintOffline();check(false);}});
})();
