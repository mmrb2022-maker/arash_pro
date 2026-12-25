/*!
 * ARASH Pro — ui.js
 * لایهٔ رابط کاربری: رندر، رویدادها، نمودارها
 * نسخهٔ ۱٫۰
 */
(() => {
 'use strict';

 const { demoMode, safeStorage, stores, days, uid, ready, openDB, all, get, put, del, clear, replaceAll, setting, localDate, dayIndex, clockMinutes, validTimeRange, validWholeCount, validISODate, weekStart, slotActiveOn, hasOverlap, defaultMakeupSlot, makeupConfig, dayCounts, dailyParts, weeklyPreset, buildPresetSlots, slotsForDate, mistakeStateAt, resourceProgressTotals, chartActivityTotals, chartHeatmapActivity, reportRecordHasProgress, autoAllocateBacklog, ensurePastRecords, checksum, fingerprint, verifyFingerprint, validId, putMany, delMany, normalizeBackupStores, validateBackupData, seedDemoData, presetCapacity, slotMinutes, J_MONTHS, faNum, isoJalali, jalaliISO, jMonthLength, addJalaliMonths, jalaliMonthRange, formatJalali, formatGregorian } = window.ARASH;

 /* ---------- وضعیت محلی رابط ---------- */
 const $ = id => document.getElementById(id);
 let selectedDate = localDate(), monthCursor = new Date(), selectedCalendarDate = localDate();

/* P3-1: یک منبع واحد برای دقیقهٔ مفید؛ پیش‌تر نمودار از effectiveMs و گزارش از effectiveMs||focusedMs می‌خواند */
const focusMsOf = (r) => Number(r && (r.effectiveMs || r.focusedMs)) || 0;

const activityLabel = t => ({
  'مطالعه': 'مطالعه',
  'تست': 'تست',
  'مرور': 'مرور',
  'نهایی': 'نهایی',
  'کلاس': 'کلاس',
  'برنامه شخصی': 'برنامه شخصی',
  'جبرانی': 'جبرانی'
 } [t] || t);

function fa(n) {
  return Number(n || 0).toLocaleString('fa-IR')
 }

function faPct(n, digits = 1) {
  return Number(n || 0).toLocaleString('fa-IR', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + '٪'
 }

 function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
   '&': '&amp;',
   '<': '&lt;',
   '>': '&gt;',
   '"': '&quot;',
   "'": '&#39;'
  } [c]))
 }

/* هر مقداری که داخل attribute می‌رود باید از این‌جا بگذرد؛ esc تنها برای متن است.
   باگ اثبات‌شده: شناسهٔ رکورد از فایل پشتیبان می‌توانست از attribute بیرون بزند. */
function attr(v) {
  return esc(v).replace(/`/g, '&#96;')
 }

/* بازخورد: لایهٔ سیستم (توست/دیالوگ) — alert/confirm/prompt حذف شد (A1–A3) */
function _faMsg(msg) { return window.__arashFaText ? window.__arashFaText(msg) : msg }

function notify(msg, type, ms) {
  const t = _faMsg(msg)
  if (window.ARASHUI) return window.ARASHUI.notify(t, type || 'info', ms)
  alert(t)
 }

/* خطای فیلد: مقدار کاربر پاک نمی‌شود؛ کنار همان فیلد توضیح می‌آید
   (پیش‌تر فیلد بی‌صدا به مقدار قبلی برمی‌گشت و فقط یک توست عمومی می‌آمد). */
function fieldError(id, msg) {
  const el = $(id);
  if (!el) { notify(msg, 'danger', 5000); return false; }
  el.setAttribute('aria-invalid', 'true');
  el.classList.add('field-invalid');
  let hint = el.parentElement.querySelector('.field-msg[data-for="' + id + '"]');
  if (!hint) {
    hint = document.createElement('small');
    hint.className = 'field-msg';
    hint.dataset.for = id;
    hint.setAttribute('role', 'alert');
    el.parentElement.appendChild(hint);
  }
  hint.textContent = msg;
  try { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth' }); } catch {}
  notify(msg, 'danger', 5000);
  return false;
 }

function clearFieldErrors(scope) {
  (scope || document).querySelectorAll('.field-invalid').forEach((el) => {
    el.classList.remove('field-invalid');
    el.removeAttribute('aria-invalid');
  });
  (scope || document).querySelectorAll('.field-msg').forEach((el) => el.remove());
 }

function ask(msg, opts) {
  const t = _faMsg(msg)
  if (window.ARASHUI) return window.ARASHUI.confirm(t, opts || {})
  return confirm(t)
 }

function askInput(msg, def, opts) {
  const t = _faMsg(msg)
  if (window.ARASHUI) return window.ARASHUI.prompt(t, def == null ? '' : String(def), opts || {})
  return prompt(t, def)
 }

let chartRange = 30;

const PAGE_IDS = Array.from(document.querySelectorAll('.page')).map(x => x.id);
let currentPage = 'dashboard';

function pageFromHash() {
  const h = (location.hash || '').replace(/^#\/?/, '');
  return PAGE_IDS.includes(h) ? h : null
 }

/* showPage تنها مسیر تغییر صفحه است: کلاس‌ها، برچسب نوار و آدرس، همه یک‌جا. */
function showPage(p, opts = {}) {
  if (!PAGE_IDS.includes(p)) p = 'dashboard';
  currentPage = p;
  setMenu(false);
  document.querySelectorAll('.page').forEach(x => x.classList.toggle('active', x.id === p));
  updateToolbar();
  if (!opts.silent) {
    /* دکمهٔ بازگشت مرورگر باید صفحهٔ قبلی را برگرداند، نه اپ را ببندد */
    const target = '#' + p;
    if (location.hash !== target) {
      try { history.pushState({ page: p }, '', target); }
      catch { location.hash = target; }
    }
  }
  if (window.ARASH_SYS) window.ARASH_SYS.afterPage(p);
  window.dispatchEvent(new CustomEvent('arash-page',{detail:p}));
  document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('active', x.dataset.page === p || ((p === 'settingsRules' || p === 'settingsAppearance') && x.dataset.page === 'settings')));
  document.querySelectorAll('#bottomNav [data-page]').forEach(x => x.classList.toggle('active', x.dataset.page === p || ((p === 'settingsRules' || p === 'settingsAppearance') && x.dataset.page === 'settings')));
  closeMoreSheet();
  if (p === 'calendar') renderCalendar();

  if (p === 'reports') buildReport();
  if (p === 'charts') renderCharts();
  /* P2-1: صفحه‌های داده‌محور هنگام ورود تازه می‌شوند (کش کهنه / تب دوم / بازیابی از تب دیگر) */
  if (p === 'backlog' || p === 'mistakes' || p === 'plan' || p === 'resources' || p === 'dashboard') render();
 }

window.__arashShowPage = showPage;   /* برای میان‌برها و لایهٔ سیستم */

/* P2-1: اگر تب دیگری داده را عوض کرد، این تب هم دوباره رسم می‌کند */
if (window.ARASH.onExternalChange) window.ARASH.onExternalChange(() => {
  render();
  if (currentPage === 'reports') buildReport();
  if (currentPage === 'charts') renderCharts();
  if (currentPage === 'calendar') renderCalendar();
});

window.addEventListener('popstate', () => {
  const p = pageFromHash() || 'dashboard';
  if (p !== currentPage) showPage(p, { silent: true });
 });

/* تغییر دستی هش (یا مسیر جایگزین وقتی pushState در file:// کار نمی‌کند) */
window.addEventListener('hashchange', () => {
  const p = pageFromHash();
  if (p && p !== currentPage) showPage(p, { silent: true });
 });

$('nav')?.addEventListener('click', e => {
  let b = e.target.closest('button[data-page]');
  if (b) showPage(b.dataset.page)
 });

const moreSheet = $('moreSheet'),
  moreScrim = $('moreScrim');

function closeMoreSheet() {
  if (moreSheet) {
   moreSheet.classList.remove('open');
   moreSheet.setAttribute('aria-hidden', 'true')
  }
  if (moreScrim) moreScrim.classList.remove('open')
 }

function openMoreSheet() {
  moreSheet.classList.add('open');
  moreSheet.setAttribute('aria-hidden', 'false');
  moreScrim.classList.add('open')
 }

$('openMore').addEventListener('click', openMoreSheet);

$('closeMore').addEventListener('click', closeMoreSheet);

moreScrim.addEventListener('click', closeMoreSheet);

$('bottomNav').addEventListener('click', e => {
  const b = e.target.closest('button[data-page]');
  if (b) showPage(b.dataset.page)
 });

moreSheet.addEventListener('click', e => {
  const b = e.target.closest('button[data-page]');
  if (b) showPage(b.dataset.page)
 });

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeMoreSheet(); setMenu(false); }
 });

$('charts').addEventListener('click', e => {
  let r = e.target.closest('[data-chart-range]');
  if (r) {
   chartRange = Number(r.dataset.chartRange);
   $('charts').querySelectorAll('[data-chart-range]').forEach(x => x.classList.toggle('active', x === r));
   renderCharts()
  }
 });

const menu = $('nav'),
  scrim = $('menuScrim'),
  toolbar = $('scrollToolbar');

function setMenu(open) {
  open = !!open;
  menu?.classList.toggle('open', open);
  scrim.classList.toggle('open', open);
  document.body.classList.toggle('menu-open', open);
  menu?.setAttribute('aria-hidden', String(!open));
 }

function updateToolbar() {
  const names = {
   dashboard: 'میز کار',
   calendar: 'تقویم',
   plan: 'برنامهٔ هفتگی',
   resources: 'منابع و مباحث',
   mistakes: 'تست‌های اشتباه',
   reports: 'Reports',
   settings: 'تنظیمات',
   backup: 'پشتیبان‌گیری',
   charts: 'نمودارها',
   backlog: 'عقب‌ماندگی‌ها', updates: 'نصب و به‌روزرسانی'
  };
  const active = document.querySelector('.page.active');

 }

if ($('openMenu')) $('openMenu').onclick = () => setMenu(true);

if ($('toolbarMenu')) $('toolbarMenu').onclick = () => setMenu(true);

if ($('closeMenu')) $('closeMenu').onclick = () => setMenu(false);

scrim.onclick = () => setMenu(false);

let lastScroll = window.scrollY;

window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (y < 90) {
   toolbar.classList.remove('visible')
  } else if (y < lastScroll - 3) {
   toolbar.classList.add('visible')
  } else if (y > lastScroll + 5) {
   toolbar.classList.remove('visible')
  }
  lastScroll = y
 }, {
  passive: true
 });

updateToolbar();

/* هدف روزانهٔ دقیقهٔ مفید (تنظیمات → قوانین و عملکرد برنامه) */
let focusGoal = 90;

function setFocusGoal(v) {
  const n = Number(v);
  focusGoal = Number.isFinite(n) && n > 0 ? Math.round(n) : 90;
  return focusGoal
 }

/* سیستم تقویم نمایشی: جلالی (پیش‌فرض) یا میلادی */
let calSystem = 'jalali';

function setCalSystem(v) {
  calSystem = v === 'gregorian' ? 'gregorian' : 'jalali';
  document.documentElement.dataset.calendar = calSystem;
  return calSystem
 }

function dLabel(iso, opts = {}) {
  if (!iso) return '';
  return (calSystem === 'gregorian' ? formatGregorian : formatJalali)(String(iso).slice(0, 10), opts)
 }

function dateLabel(date) {
  return dLabel(date, { weekday: true })
 }

function dShort(date) {
  return dLabel(date, { style: 'short' })
 }

async function applyPresetSchedule() {
  let existing = await all('slots');
  if (!await ask('برنامهٔ هفتگی فعلی از امروز جایگزین می‌شود. سوابق گذشته و زنگ‌های جبرانی حفظ می‌شوند. ادامه می‌دهی؟')) return;
  let today = localDate(),
   pcfg = setCapCfg(await setting());
  for (let old of existing.filter(x => !x.isMakeup && slotActiveOn(x, today))) {
   await put('slots', {
    ...old,
    inactiveFrom: today,
    updatedAt: Date.now()
   });
  }
  for (let slot of buildPresetSlots(pcfg)) await put('slots', slot);
  let cfg = await setting();
  await put('settings', {
   ...cfg,
   id: 'main',
   weeklyPresetVersion: 1,
   weeklyPresetAppliedAt: Date.now()
  });
  $('presetScheduleStatus').textContent = 'برنامهٔ اصلی ذخیره شد؛ سه زنگ جبرانی را با درس و ظرفیت واقعی در همین صفحه تنظیم کن.';
  await render();
  notify('برنامهٔ هفتگی جدید ذخیره شد. سوابق قبلی حفظ شدند.', 'success');
 }

function renderWeeklyList(slots) {
  const host=$('weeklyList'), initialized=host.dataset.initialized==='1', opened=new Set([...host.querySelectorAll('.week-day[open]')].map(el=>Number(el.dataset.weekDay)));
  host.dataset.initialized='1';
  const makeupOpened=new Set([...host.querySelectorAll('.makeup-editor[open]')].map(el=>el.closest('[data-week-day]').dataset.weekDay));
  let today = localDate();
  $('weeklyList').innerHTML = days.map((d, i) => {
   let arr = slots.filter(s => s.day === i && slotActiveOn(s, today)).sort((a,b)=>Number(!!a.isMakeup)-Number(!!b.isMakeup)||a.start.localeCompare(b.start));
   const pending=slots.filter(x=>x.day===i&&x.activeFrom>today&&(!x.inactiveFrom||x.inactiveFrom>x.activeFrom));
   let rows = arr.filter(s=>!s.isMakeup).map((slot,k) => `<div class="part-row"><span class="part-no">${fa(k+1)}</span><span class="part-time" dir="ltr">${esc(slot.start)}–${esc(slot.end)}</span><b>${esc(slot.subject)}</b><span class="pill">${slot.isMakeup?'جبرانی · ':''}${esc(activityLabel(slot.type))}</span><span class="part-actions"><button class="btn alt sm" data-edit-slot="${attr(slot.id)}">ویرایش</button><button class="btn red sm" data-del-slot="${attr(slot.id)}">حذف</button></span></div>`).join('');
   return `<details class="week-day" data-week-day="${i}" ${(initialized?opened.has(i):i===dayIndex(selectedDate))?'open':''}><summary>${d}<span>${fa(arr.length)} زنگ</span></summary>${pending.length?`<div class="pending-plan-note">${pending.map(x=>`${esc(x.subject)} · ${fa(x.pages||x.tests||0)} ${x.pages?'صفحه':'تست'} · اعمال از ${esc(dateLabel(x.activeFrom))}`).join('<br>')}</div>`:''}<h3 class="daily-main-title">زنگ‌های اصلی</h3><div class="part-list">${rows}</div><section class="daily-makeup" data-daily-makeup="${i}"><h3>زنگ‌های جبرانی ${d}</h3><div class="daily-makeup-active"></div><details class="makeup-editor" ${makeupOpened.has(String(i))?'open':''}><summary>تنظیم زنگ‌های جبرانی</summary><div class="daily-makeup-form"></div><button class="btn sm" data-save-makeup-day="${i}">ذخیره و فعال‌سازی جبرانی‌های ${d}</button></details></section></details>`
  }).join('');
 }

function getSavedTheme() {
  return safeStorage.getItem('arash-theme')
 }

function applyTheme(theme) {
  let t = theme === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light') : theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  safeStorage.setItem('arash-theme', theme === 'system' ? 'system' : t);
  let meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = t === 'dark' ? '#211831' : '#5936a8';
  if ($('themeSelect')) $('themeSelect').value = theme === 'system' ? 'system' : t;
  const paths = t === 'dark' ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>' : '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>';
  for(const id of ['themeToggle','toolbarTheme']) {
   const el=$(id); if(!el)continue;
   el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
   el.setAttribute('aria-label',t==='dark'?'تغییر به حالت روشن':'تغییر به حالت تیره');
  }
  $('themeToggle').title = t === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره';
 }

async function saveTheme(theme) {
  applyTheme(theme);
  try {
   let cfg = await setting();
   await put('settings', {
    ...cfg,
    id: 'main',
    theme,
    updatedAt: Date.now()
   })
  } catch (e) {
   console.warn('تنظیم تم در IndexedDB ذخیره نشد', e)
  }
 }

async function toggleTheme() {
  let next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  await saveTheme(next);
 }

const resourceOrder = rows => rows.slice().sort((a,b)=>(Number(a.createdAt)||0)-(Number(b.createdAt)||0));
let resourceContext = {resources:[],records:[],allocations:[]};
async function refreshResourceContext(){
 const [resources,records,allocations]=await Promise.all(['resources','records','allocations'].map(all));
 resourceContext={resources:resourceOrder(resources),records,allocations};
}
function resolvedResource(slot,rec=null){
 const {resources,records,allocations}=resourceContext;
 if(rec) return resources.find(r=>r.id===rec.resourceId)||null;
 if(slot.resourceId)return resources.find(r=>r.id===slot.resourceId&&r.subject===slot.subject)||null;
 return resources.find(r=>r.subject===slot.subject&&(()=>{
  const t=resourceProgressTotals(r,records,allocations);
  return slot.type==='تست'||slot.type==='مرور' ? Number(r.tests)>t.tests : Number(r.pages)>t.pages;
 })())||null;
}
async function resolveRecordingSlot(slot,date){
 await refreshResourceContext();
 const old=await get('records',slot.id+'_'+date),r=resolvedResource(slot,old?.resourceId?old:null);
 return {...slot,resourceId:r?.id||old?.resourceId||slot.resourceId||null};
}
function fillSubjectResources(select,subject,resources,none='') {
 const previous=select.value, matches=resourceOrder(resources).filter(r=>r.subject===subject.trim());
 const auto=resolvedResource({subject:subject.trim(),type:select.id==='pResource'?$('pType').value:select.closest('dialog')?.querySelector('[name=type]')?.value||'مطالعه'});
 select.replaceChildren(new Option(!subject.trim()?'ابتدا درس را وارد کن':auto?'خودکار · '+auto.name:matches.length?'خودکار · منبع ناتمام متناسب وجود ندارد':'منبعی برای این درس ثبت نشده',none));
 for(const r of matches)select.add(new Option(r.name,r.id));
 select.value=matches.some(r=>r.id===previous)?previous:none;
 select.disabled=!subject.trim()||!matches.length;
}
async function refreshPlanResources(){fillSubjectResources($('pResource'),$('pSubject').value,await all('resources'));}
$('pSubject').addEventListener('input',refreshPlanResources);
$('pSubject').addEventListener('change',refreshPlanResources);
$('pType').addEventListener('change',refreshPlanResources);

async function addSlot() {
  clearFieldErrors($('plan'));
  let subject = $('pSubject').value.trim(),
   start = $('pStart').value,
   end = $('pEnd').value,
   pages = $('pPages').value.trim() === '' ? 0 : Number($('pPages').value),
   tests = $('pTests').value.trim() === '' ? 0 : Number($('pTests').value);
  if(!subject)return fieldError('pSubject','نام درس را وارد کن.');
  if(!validTimeRange(start,end))return fieldError('pEnd','بازهٔ زمانی معتبر وارد کن؛ پایان باید بعد از شروع و حداکثر ۴ ساعت بعد باشد.');
  const kind = $('pType').value;
  if (kind === 'مطالعه') tests = 0;
  else if (['تست','مرور'].includes(kind)) pages = 0;
  else { pages = 0; tests = 0; }
  if(!validWholeCount(pages))return fieldError('pPages','صفحه باید عدد صحیح نامنفی باشد.');
  if(!validWholeCount(tests))return fieldError('pTests','تست باید عدد صحیح نامنفی باشد.');
  if (['مطالعه','تست','مرور'].includes(kind) && !(pages || tests)) return fieldError(kind==='مطالعه'?'pPages':'pTests','ظرفیت مثبت متناسب با نوع زنگ وارد کن.');
  if ((await all('slots')).filter(s=>s.day===+$('pDay').value && !s.isMakeup && slotActiveOn(s,localDate())).length >= 9) return notify('سقف هر روز ۹ زنگ اصلی است.');
  let linked = $('pResource').value ? await get('resources', $('pResource').value) : null;
  if (linked && linked.subject !== subject) return notify('درس زنگ باید با درس منبع انتخاب‌شده یکسان باشد.');
  if (hasOverlap(await all('slots'), +$('pDay').value, start, end)) return fieldError('pStart','این بازهٔ زمانی با زنگ دیگری در همین روز تداخل دارد.');
  await put('slots', {
   id: uid(),
   day: +$('pDay').value,
   subject,
   resourceId: $('pResource').value || null,
   type: $('pType').value,
   start,
   end,
   pages,
   tests,
   createdAt: Date.now(),
   updatedAt: Date.now()
  });
  clearDrafts('p');
  $('pSubject').value = '';
  $('pPages').value = 0;
  $('pTests').value = 0;
  await render();
 }

async function addResource() {
  clearFieldErrors($('resources'));
  let subject = $('rSubject').value.trim(),
   name = $('rName').value.trim(),
   pages = $('rPages').value.trim() === '' ? 0 : Number($('rPages').value),
   tests = $('rTests').value.trim() === '' ? 0 : Number($('rTests').value);
  if(!subject)return fieldError('rSubject','نام درس را وارد کن.');
  if(!name)return fieldError('rName','نام منبع یا مبحث را وارد کن.');
  if (!validWholeCount(pages) || !validWholeCount(tests)) return notify('مجموع صفحات و تست‌ها باید عدد صحیح و غیرمنفی باشد.');
  await put('resources', {
   id: uid(),
   subject,
   name,
   pages,
   tests,
   createdAt: Date.now()
  });
  clearDrafts('r');
  $('rSubject').value = '';
  $('rName').value = '';
  await render();
 }

async function addMistake() {
  let subject = $('mSubject').value.trim(),
   chapter = $('mChapter').value.trim(),
   number = +$('mNumber').value;
  if (!subject || !chapter || !Number.isInteger(number) || number < 1) return notify('درس، مبحث و شمارهٔ تست معتبر وارد کن.');
  let list = await all('mistakes'),
   m = list.find(x => x.subject === subject && x.chapter === chapter && x.number === number),
   event = {
    at: Date.now(),
    kind: 'test-slot-error',
    sourceSlotId: $('mSourceSlot').value || null,
    sourceDate: selectedDate
   };
  if (m) {
   m.errors = (m.errors || 1) + 1;
   m.history = [...(m.history || []), event];
   m.sourceSlotId = $('mSourceSlot').value || m.sourceSlotId || null;
   m.sourceDate = selectedDate;
   m.status = 'open';
   m.correctAt = null;
   m.updatedAt = Date.now();
   await put('mistakes', m)
  } else await put('mistakes', {
   id: uid(),
   subject,
   chapter,
   number,
   status: 'open',
   errors: 1,
   sourceSlotId: $('mSourceSlot').value || null,
   sourceDate: selectedDate,
   history: [event],
   createdAt: Date.now()
  });
  clearDrafts('m');
  $('mNumber').value = '';
  await render();
 }

async function record(slot, timing = null, workDate = selectedDate) {
  slot = singleTask(await resolveRecordingSlot(slot,workDate));
  if (slot.type === 'تست') {
   const existing=await get('testRuns',slot.id+'_'+workDate);
   const saved=existing?await editTestSession(slot,workDate):await submitTestSession(slot,workDate);
   if(saved&&timing){const r=await get('records',slot.id+'_'+workDate);await put('records',{...r,...timing,timed:true});await render();}
   return !!saved;
  }
  if (slot.type === 'مرور') return notify('نتیجهٔ مرور از طریق تست‌های تخصیص‌یافته ثبت می‌شود. تست‌هایی را که درست پاسخ دادی علامت بزن.');
  const old = await get('records', slot.id + '_' + workDate);
  let allocs = await all('allocations');
  const pendingAllocations=[],deletedAllocations=[];
  let totalPages = slot.isMakeup ? (old?.makeupCompletedPages || 0) : (old?.pages || 0) + (old?.carriedPages || 0),
   totalTests = slot.isMakeup ? (old?.makeupCompletedTests || 0) : (old?.tests || 0) + (old?.carriedTests || 0),
   checked = !!old?.checked;
  if (slot.type === 'کلاس' || slot.type === 'نهایی' || slot.type === 'برنامه شخصی') {
   /* دو گزینهٔ صریح به‌جای «ادامه می‌دهم» که معنای پرسش را گم می‌کرد */
   if (window.ARASHUI && window.ARASHUI.choice) {
    const picked = await window.ARASHUI.choice(`«${slot.subject}» \u2066${slot.start}–${slot.end}\u2069\n\nاین فعالیت انجام شد؟`, [
     { label: 'انجام شد', value: 'done', kind: 'primary' },
     { label: 'انجام نشد', value: 'missed', kind: 'alt' }
    ], { title: 'ثبت فعالیت', cancel: false });
    if (picked === null || picked === undefined) return;
    checked = picked === 'done';
    if (!checked) {
     notify('به‌عنوان انجام‌نشده ثبت شد؛ در فهرست عقب‌ماندگی می‌ماند.', 'warn', 4000);
    }
   } else {
    checked = await ask('این فعالیت انجام شد؟', { title: 'ثبت فعالیت', confirm: 'انجام شد', cancel: 'انجام نشد' });
   }
  }
  else {
   if (slot.pages > 0) {
    let v = await askInput('مجموع صفحات انجام‌شده (ابتدا صفحات عقب‌مانده، سپس صفحات جدید)', String(totalPages));
    if (v === null) return;
    totalPages = Number(v);
    if (!Number.isInteger(totalPages) || totalPages < 0 || totalPages > slot.pages) return notify('یک عدد صحیح بین صفر و تعداد صفحات برنامه‌ریزی‌شده وارد کن.');
   }
   if (slot.tests > 0) {
    let v = await askInput('مجموع تست‌های انجام‌شده (ابتدا تست‌های عقب‌مانده، سپس تست‌های جدید)', String(totalTests));
    if (v === null) return;
    totalTests = Number(v);
    if (!Number.isInteger(totalTests) || totalTests < 0 || totalTests > slot.tests) return notify('یک عدد صحیح بین صفر و تعداد تست‌های برنامه‌ریزی‌شده وارد کن.');
   }
  }
  const binary = slot.type === 'کلاس' || slot.type === 'نهایی' || slot.type === 'برنامه شخصی',
   hasWork = (slot.pages || 0) > 0 || (slot.tests || 0) > 0,
   assignedNow = slot.isMakeup ? allocs.filter(a => a.makeupSlotId === slot.id && a.date === workDate) : [],
   goalPages = slot.isMakeup ? assignedNow.reduce((n, a) => n + (a.pages || 0), 0) : (slot.pages || 0),
   goalTests = slot.isMakeup ? assignedNow.reduce((n, a) => n + (a.tests || 0), 0) : (slot.tests || 0),
   complete = binary ? checked : (!hasWork || (totalPages >= goalPages && totalTests >= goalTests)),
   partial = !binary && !complete && (totalPages > 0 || totalTests > 0);
  let carriedPages = 0,
   carriedTests = 0,
   newPages = totalPages,
   newTests = totalTests;
  if (slot.isMakeup) {
   let assigned = allocs.filter(a => a.makeupSlotId === slot.id && a.date === workDate).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
   const assignedP = assigned.reduce((n, a) => n + (a.pages || 0), 0),
    assignedT = assigned.reduce((n, a) => n + (a.tests || 0), 0);
   if (totalPages > assignedP || totalTests > assignedT) return notify(`مقدار انجام‌شده نمی‌تواند از تخصیص واقعی بیشتر باشد؛ سقف ثبت: ${fa(assignedP)} صفحه و ${fa(assignedT)} تست.`);
   let leftP = totalPages,
    leftT = totalTests;
   const touched = [];
   for (let a of assigned) {
    let pTake = Math.min(a.pages || 0, leftP),
     tTake = Math.min(a.tests || 0, leftT);
    a.completedPages = pTake;
    a.completedTests = tTake;
    leftP -= pTake;
    leftT -= tTake;
    touched.push(a);
   }
   pendingAllocations.push(...touched);
  } else if (!binary) {
   // بازمحاسبهٔ تخصیص عقب‌ماندگی این زنگ هنگام ویرایش، به‌جای تکثیر رکوردها
   const stale = allocs.filter(a => a.makeupSlotId === slot.id && a.date === workDate).map(a => a.id);
   deletedAllocations.push(...stale);
   allocs = allocs.filter(a => !(a.makeupSlotId === slot.id && a.date === workDate));
   const prior = (await all('records')).filter(r => r.id !== slot.id + '_' + workDate && r.subject === slot.subject && !r.isMakeup && (r.date < workDate || (r.date === workDate && String(r.slotSnapshot?.start || '') < slot.start)) && r.type !== 'کلاس' && r.type !== 'نهایی' && r.type !== 'برنامه شخصی').sort((a, b) => a.date.localeCompare(b.date) || String(a.slotSnapshot?.start || '').localeCompare(String(b.slotSnapshot?.start || '')));
   let leftP = totalPages,
    leftT = totalTests;
   for (const source of prior) {
    if (!leftP && !leftT) break;
    const rel = allocs.filter(a => a.sourceRecordId === source.id),
     doneP = rel.reduce((n, a) => n + (a.completedPages || 0), 0),
     doneT = rel.reduce((n, a) => n + (a.completedTests || 0), 0),
     reserved = rel.filter(a => a.date >= workDate),
     reservedP = reserved.reduce((n, a) => n + Math.max(0, (a.pages || 0) - (a.completedPages || 0)), 0),
     reservedT = reserved.reduce((n, a) => n + Math.max(0, (a.tests || 0) - (a.completedTests || 0)), 0),
     debtP = Math.max(0, (source.plannedPages ?? source.slotSnapshot?.pages ?? 0) - (source.pages || 0) - doneP - reservedP),
     debtT = Math.max(0, (source.plannedTests ?? source.slotSnapshot?.tests ?? 0) - (source.tests || 0) - doneT - reservedT),
     takeP = Math.min(debtP, leftP),
     takeT = Math.min(debtT, leftT);
    if (takeP || takeT) {
     const a = {
      id: uid(),
      sourceRecordId: source.id,
      makeupSlotId: slot.id,
      date: workDate,
      subject: slot.subject,
      sourceDate: source.date,
      pages: takeP,
      tests: takeT,
      completedPages: takeP,
      completedTests: takeT,
      createdAt: Date.now(),
      autoCarry: true
     };
     pendingAllocations.push(a);
     allocs.push(a);
     carriedPages += takeP;
     carriedTests += takeT;
     leftP -= takeP;
     leftT -= takeT;
    }
   }
   newPages = totalPages - carriedPages;
   newTests = totalTests - carriedTests;
  }
  const resource = slot.resourceId ? await get('resources', slot.resourceId) : null;
  if(resource&&!slot.isMakeup&&!binary){
   const others=(await all('records')).filter(r=>r.id!==slot.id+'_'+workDate);
   const usableAllocations=allocs.filter(a=>!deletedAllocations.includes(a.id)&&!pendingAllocations.some(x=>x.id===a.id)).concat(pendingAllocations);
   const totals=resourceProgressTotals(resource,others,usableAllocations);
   const remainingPages=Math.max(0,(Number(resource.pages)||0)-totals.pages),remainingTests=Math.max(0,(Number(resource.tests)||0)-totals.tests);
   if(newPages>remainingPages||newTests>remainingTests){
    notify(`ثبت نشد: ظرفیت باقی‌ماندهٔ «${resource.name}» ${fa(remainingPages)} صفحه و ${fa(remainingTests)} تست است. مقدار را تا پایان این منبع ثبت کن؛ سپس برای ادامه، منبع بعدی را انتخاب کن یا ظرفیت منبع را اصلاح کن.`,'warn',9000);return false;
   }
  }
  const rec = {
   ...(old||{}),
   id: slot.id + '_' + workDate,
   date: workDate,
   slotId: slot.id,
   subject: slot.subject,
   resourceId: slot.resourceId || null,
   chapter: resource?.name || '',
   type: slot.type,
   isMakeup: !!slot.isMakeup,
   plannedPages: slot.pages || 0,
   plannedTests: slot.tests || 0,
   pages: slot.isMakeup ? 0 : newPages,
   tests: slot.isMakeup ? 0 : newTests,
   makeupCompletedPages: slot.isMakeup ? totalPages : 0,
   makeupCompletedTests: slot.isMakeup ? totalTests : 0,
   carriedPages,
   carriedTests,
   checked,
   status: binary ? (checked ? 'done' : 'missed') : (complete ? 'done' : partial ? 'partial' : 'missed'),
   slotSnapshot: {
    id: slot.id,
    day: slot.day,
    subject: slot.subject,
    type: slot.type,
    start: slot.start,
    end: slot.end,
    pages: slot.pages || 0,
    tests: slot.tests || 0,
    isMakeup: !!slot.isMakeup,
    resourceId: slot.resourceId || null
   },
   createdAt: old?.createdAt || Date.now(),
   updatedAt: Date.now()
  };
  if (timing) {
   rec.startedAt = timing.startedAt;
   rec.focusedMs = timing.focusedMs;
   rec.pauses = timing.pauses || [];
   rec.effectiveMs = timing.effectiveMs;
   const doneAmount = (rec.pages || 0) + (rec.carriedPages || 0);
   rec.pagesPerHour = timing.effectiveMs > 0 ? +(doneAmount / (timing.effectiveMs / 3600000)).toFixed(1) : 0;
   rec.timed = true;
  }
  if(deletedAllocations.length)await delMany('allocations',deletedAllocations);
  if(pendingAllocations.length)await putMany('allocations',pendingAllocations);
  await put('records', rec);
  await render();
  notify('عملکرد ذخیره شد.','success');
  return true;
 }

function chooseCorrectTests(start, end, initialCorrect = []) {
  return new Promise(resolve => {
   const previousFocus=document.activeElement;
   const overlay = document.createElement('div');
   overlay.className = 'test-check-overlay';
   const count = end - start + 1;
   const selected = new Set(initialCorrect.map(Number));
   const checks = Array.from({
    length: count
   }, (_, i) => {
    const n = start + i;
    return `<label class="test-check-item"><input type="checkbox" value="${n}" ${selected.has(n)?'checked':''}><span>${fa(n)}</span></label>`
   }).join('');
   overlay.innerHTML = `<section class="test-check-dialog" role="dialog" aria-modal="true" aria-labelledby="testCheckTitle"><header><h2 id="testCheckTitle">ثبت نتیجهٔ تست‌ها</h2><p>تست‌های صحیح را علامت بزن؛ تست‌های بدون علامت، غلط ثبت می‌شوند.</p><strong>بازهٔ تست ${fa(start)} تا ${fa(end)} · ${fa(count)} تست</strong></header><div class="test-check-actions"><button type="button" data-check-all>علامت‌زدن همه</button><button type="button" data-uncheck-all>پاک‌کردن انتخاب</button></div><div class="test-check-grid">${checks}</div><footer><button type="button" class="btn alt" data-cancel>انصراف</button><button type="button" class="btn" data-confirm>ثبت نتیجه</button></footer></section>`;
   const finish = value => {
    overlay.remove();
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
    resolve(value)
   };
   overlay.addEventListener('click', e => {
    if (e.target === overlay || e.target.closest('[data-cancel]')) {
     finish(null);
     return;
    }
    if (e.target.closest('[data-check-all]')) {
     overlay.querySelectorAll('.test-check-grid input').forEach(x => x.checked = true);
     return;
    }
    if (e.target.closest('[data-uncheck-all]')) {
     overlay.querySelectorAll('.test-check-grid input').forEach(x => x.checked = false);
     return;
    }
    if (e.target.closest('[data-confirm]')) {
     finish([...overlay.querySelectorAll('.test-check-grid input:checked')].map(x => Number(x.value)));
    }
   });
   overlay.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(null);return;}
    if(e.key!=='Tab')return;
    const controls=[...overlay.querySelectorAll('button,input')].filter(el=>!el.disabled&&el.getClientRects().length);
    const first=controls[0],last=controls.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
   });
   document.body.appendChild(overlay);
   overlay.querySelector('.test-check-grid input')?.focus();
  });
 }

async function submitTestSession(slot, workDate = selectedDate) {
  if(slot)slot=singleTask(await resolveRecordingSlot(slot,workDate));
  if (!slot || slot.type !== 'تست') return;
  if (!(slot.tests > 0)) return notify('برای این زنگ تعداد تست برنامه‌ریزی نشده است.');
  if(slot.isMakeup) {
   const aa=(await all('allocations')).filter(a=>a.makeupSlotId===slot.id&&a.date===workDate);
   const assigned=aa.reduce((n,a)=>n+(a.tests||0),0);
   if(!assigned)return notify('ابتدا تکلیف عقب‌مانده را به این زنگ تخصیص بده.');
   slot={...slot,tests:assigned};
  }
  const runId = slot.id + '_' + workDate;
  const prior = await get('testRuns', runId);
  if (prior) return notify('نتیجهٔ تست‌های این زنگ قبلاً ثبت شده است. برای جلوگیری از دوباره‌شماری، ثبت مجدد مسدود شد.', 'warn');
  /* P3-3: یک شیت به‌جای زنجیرهٔ «شمارهٔ تست» + «نام فصل» (همان الگوی ویرایش زنگ) */
  const resource = slot.resourceId ? await get('resources', slot.resourceId) : null;
  const form = await window.ARASHUI.form([
   { name: 'solved', label: 'تعداد تست حل‌شده', type: 'number', value: slot.tests, min: 1 },
   { name: 'start', label: 'شمارهٔ اولین تست این زنگ', type: 'number', value: 1, min: 1, hint: `این زنگ ${fa(slot.tests)} تست دارد؛ آخرین شماره خودکار حساب می‌شود.` },
   { name: 'chapter', label: 'نام فصل یا مبحث', value: resource?.name || '', placeholder: 'مثلاً فصل ۲ · دینامیک', hint: resource?.name ? 'از منبع مرتبط گرفته شد؛ اگر لازم است اصلاح کن.' : '' }
  ], {
   title: 'ثبت نتیجهٔ تست‌ها',
   message: `${esc(slot.subject)} · ${fa(slot.tests)} تست`,
   confirm: 'ادامه',
   validate: (v) => {
    if(!Number.isInteger(Number(v.solved)) || Number(v.solved)<1 || Number(v.solved)>slot.tests) return 'تعداد حل‌شده باید بین یک و ظرفیت زنگ باشد.';
    const n = Number(v.start);
    if (!Number.isInteger(n) || n < 1) return 'شمارهٔ شروع باید عدد صحیح مثبت باشد.';
    if (!String(v.chapter || '').trim()) return 'برای ثبت تست‌ها نام فصل یا مبحث لازم است.';
    return null;
   }
  });
  if (!form) return;
  const start = Number(form.start);
  const solved = Number(form.solved);
  const end = start + solved - 1;
  const chapter = String(form.chapter || '').trim();
  if (!chapter) return notify('برای ثبت تست‌ها نام فصل یا مبحث لازم است.');
  if(resource&&!slot.isMakeup){
   const totals=resourceProgressTotals(resource,(await all('records')).filter(r=>r.id!==runId),await all('allocations'));
   if(solved>Math.max(0,(Number(resource.tests)||0)-totals.tests)){
    notify('ثبت نشد: تعداد تست از ظرفیت باقی‌ماندهٔ منبع بیشتر است؛ مقدار یا منبع را اصلاح کن.','warn',6500);return false;
   }
  }
  const correct = await chooseCorrectTests(start, end);
  if (correct === null) return;
  const correctSet = new Set(correct),
   mistakes = await all('mistakes'),
   stamp = Date.now(),
   wrong = [];
  for (let n = start; n <= end; n++)
   if (!correctSet.has(n)) {
    wrong.push(n);
    let m = mistakes.find(x => x.subject === slot.subject && x.chapter === chapter && Number(x.number) === n);
    const event = {
     at: stamp,
     kind: 'test-slot-error',
     sourceSlotId: slot.id,
     sourceDate: workDate
    };
    if (m) {
     const duplicate = (m.history || []).some(h => h.kind === 'test-slot-error' && h.sourceSlotId === slot.id && h.sourceDate === workDate);
     if (!duplicate) {
      m.errors = (m.errors || 1) + 1;
      m.history = [...(m.history || []), event];
     }
     m.status = 'open';
     m.correctAt = null;
     m.sourceSlotId = slot.id;
     m.sourceDate = workDate;
     m.updatedAt = stamp;
     await put('mistakes', m);
    } else {
     m = {
      id: uid(),
      subject: slot.subject,
      chapter,
      number: n,
      status: 'open',
      errors: 1,
      sourceSlotId: slot.id,
      sourceDate: workDate,
      history: [event],
      createdAt: stamp,
      updatedAt: stamp
     };
     await put('mistakes', m);
     mistakes.push(m);
    }
   }
  await put('testRuns', {
   id: runId,
   slotId: slot.id,
   date: workDate,
   subject: slot.subject,
   chapter,
   start,
   end,
   correct: [...correctSet],
   wrong,
   createdAt: stamp
  });
  const old = await get('records', runId),
   resourceRef = resource?.id || null;
  await put('records', {
   ...(old || {}),
   id: runId,
   date: workDate,
   slotId: slot.id,
   subject: slot.subject,
   resourceId: resourceRef,
   chapter,
   type: 'تست',
   plannedTests: slot.tests,
   tests: solved,
   plannedPages: slot.pages || 0,
   pages: old?.pages || 0,
   checked: false,
   status: solved >= slot.tests ? 'done' : 'partial',
   slotSnapshot: {
    id: slot.id,
    subject: slot.subject,
    type: slot.type,
    start: slot.start,
    end: slot.end,
    tests: slot.tests,
    pages: slot.pages || 0
   },
   createdAt: old?.createdAt || stamp,
   updatedAt: stamp
  });
  if(slot.isMakeup) {
   const aa=(await all('allocations')).filter(a=>a.makeupSlotId===slot.id&&a.date===workDate).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
   let left=solved;
   for(const a of aa){a.completedTests=Math.min(a.tests||0,left);left-=a.completedTests;}
   if(aa.length)await putMany('allocations',aa);
   const rec=await get('records',runId); await put('records',{...rec,isMakeup:true,tests:0,makeupCompletedTests:solved,slotSnapshot:{...rec.slotSnapshot,isMakeup:true}});
  }
  notify(`ثبت شد: ${fa(correctSet.size)} صحیح و ${fa(wrong.length)} غلط. تست‌های غلط به فهرست مرور اضافه شدند.`,'success');
  await render();
  return true;
 }

function currentMistakeStatus(m) {
  return mistakeStateAt(m, Infinity).status;
 }

async function editTestSession(slot, workDate = selectedDate) {
  const runId = slot.id + '_' + workDate;
  const run = await get('testRuns', runId);
  if (!run) return notify('برای این زنگ نتیجه‌ای ثبت نشده است.');
  const chosen = await chooseCorrectTests(run.start, run.end, run.correct || []);
  if (chosen === null) return;
  const nextCorrect = new Set(chosen),
   oldWrong = new Set(run.wrong || []),
   nextWrong = new Set();
  for (let n = run.start; n <= run.end; n++)
   if (!nextCorrect.has(n)) nextWrong.add(n);
  const allMistakes = await all('mistakes'),
   stamp = Date.now();
  for (const n of new Set([...oldWrong, ...nextWrong])) {
   let m = allMistakes.find(x => x.subject === run.subject && x.chapter === run.chapter && Number(x.number) === n);
   if (!m && nextWrong.has(n)) {
    const event = {
     at: stamp,
     kind: 'test-slot-error',
     sourceSlotId: slot.id,
     sourceDate: workDate
    };
    m = {
     id: uid(),
     subject: run.subject,
     chapter: run.chapter,
     number: n,
     status: 'open',
     errors: 1,
     sourceSlotId: slot.id,
     sourceDate: workDate,
     history: [event],
     createdAt: stamp,
     updatedAt: stamp
    };
    await put('mistakes', m);
    allMistakes.push(m);
    continue;
   }
   if (!m) continue;
   m.history = m.history || [];
   const lastForRun = m.history.filter(h => h.sourceSlotId === slot.id && h.sourceDate === workDate && ['test-slot-error', 'test-slot-corrected'].includes(h.kind)).sort((a, b) => (a.at || 0) - (b.at || 0)).at(-1);
   if (oldWrong.has(n) && !nextWrong.has(n)) {
    if (lastForRun?.kind !== 'test-slot-corrected') m.history.push({
     at: stamp,
     kind: 'test-slot-corrected',
     sourceSlotId: slot.id,
     sourceDate: workDate
    });
   } else if (!oldWrong.has(n) && nextWrong.has(n)) {
    if (lastForRun?.kind !== 'test-slot-error') {
     m.history.push({
      at: stamp,
      kind: 'test-slot-error',
      sourceSlotId: slot.id,
      sourceDate: workDate
     });
     m.errors = (m.errors || 1) + 1;
    }
   }
   m.status = currentMistakeStatus(m);
   m.correctAt = m.status === 'correct' ? stamp : null;
   m.updatedAt = stamp;
   await put('mistakes', m);
  }
  await put('testRuns', {
   ...run,
   correct: [...nextCorrect].sort((a, b) => a - b),
   wrong: [...nextWrong].sort((a, b) => a - b),
   updatedAt: stamp,
   editHistory: [...(run.editHistory || []), {
    at: stamp,
    previousCorrect: run.correct || [],
    previousWrong: run.wrong || []
   }]
  });
  notify(`نتیجه اصلاح شد: ${fa(nextCorrect.size)} صحیح و ${fa(nextWrong.size)} غلط.`);
  await render();
  return true;
 }

async function reviewAction(m, correct, slotId, workDate = selectedDate) {
  if (!slotId) return notify('نتیجه فقط از داخل زنگ مرور قابل ثبت است.');
  const history = m.history || [],
   already = history.some(h => h.reviewSlotId === slotId && h.reviewDate === workDate && h.kind === 'review-correct');
  if (already) return notify('نتیجهٔ این تست قبلاً در همین زنگ مرور ثبت شده است.');
  const event = {
   at: Date.now(),
   kind: correct ? 'review-correct' : 'review-wrong',
   reviewSlotId: slotId,
   reviewDate: workDate
  };
  m.history = [...history, event];
  if (correct) {
   m.status = 'correct';
   m.correctAt = event.at
  } else {
   m.errors = (m.errors || 1) + 1;
   m.status = 'open';
   m.correctAt = null
  }
  m.updatedAt = event.at;
  await put('mistakes', m);
  await render();
 }

async function deleteWithConfirm(store, id, msg) {
  if (!await ask(msg, { title: 'حذف', danger: true, confirm: 'حذف می‌کنم', cancel: 'نگه دار' })) return;
  if(store==='slots'){ const s=await get('slots',id); if(s)await put('slots',{...s,inactiveFrom:localDate(),updatedAt:Date.now()}); }
  else await del(store, id);
  await render()
 }

function renderDashboardProgress(resources, records, allocations, daySlots = []) {
  let pDone = 0,
   pTotal = 0,
   tDone = 0,
   tTotal = 0,
   fallback = false;
  for (const r of resources) {
   const rr = records.filter(x => !x.isMakeup && (x.resourceId === r.id || (!x.resourceId && x.subject === r.subject && x.chapter === r.name)));
   const ids = new Set(rr.map(x => x.id));
   pDone += rr.reduce((a, x) => a + (Number(x.pages) || 0), 0) + allocations.filter(a => ids.has(a.sourceRecordId)).reduce((a, x) => a + (Number(x.completedPages) || 0), 0);
   tDone += rr.reduce((a, x) => a + (Number(x.tests) || 0), 0) + allocations.filter(a => ids.has(a.sourceRecordId)).reduce((a, x) => a + (Number(x.completedTests) || 0), 0);
   pTotal += Number(r.pages) || 0;
   tTotal += Number(r.tests) || 0;
  }
  /* اگر هیچ منبعی ثبت نشده باشد، ظرفیت زنگ‌های همان روز مبنای درصد می‌شود */
  if (!pTotal && !tTotal && daySlots.length) {
   const capped = daySlots.filter(s => needsCapacity(s) && hasCapacity(s)),
    recOf = id => records.find(x => x.slotId === id && x.date === selectedDate);
   if (capped.length) {
    fallback = true;
    for (const s of capped) {
     const rr = recOf(s.id),
      cap = Number(s.pages) || 0,
      capT = Number(s.tests) || 0;
     pTotal += cap;
     tTotal += capT;
     pDone += Math.min(cap, Number(rr?.pages || 0) + Number(rr?.carriedPages || 0) + Number(rr?.makeupCompletedPages || 0));
     tDone += Math.min(capT, Number(rr?.tests || 0) + Number(rr?.carriedTests || 0) + Number(rr?.makeupCompletedTests || 0));
    }
   }
  }
  const pp = pTotal ? Math.min(100, pDone / pTotal * 100) : 0,
   tp = tTotal ? Math.min(100, tDone / tTotal * 100) : 0,
   ppText = pTotal ? faPct(pp) : '—',
   tpText = tTotal ? faPct(tp) : '—',
   ppNote = pTotal ? `${fa(pDone)} از ${fa(pTotal)} صفحه${fallback ? ' (ظرفیت زنگ‌های روز انتخابی)' : ''}` : 'منبعی ثبت نشده',
   tpNote = tTotal ? `${fa(tDone)} از ${fa(tTotal)} تست${fallback ? ' (ظرفیت زنگ‌های روز انتخابی)' : ''}` : 'منبعی ثبت نشده';
  const todayFocus = records
   .filter(r => r.date === selectedDate && focusMsOf(r))
   .reduce((n, r) => n + focusMsOf(r), 0);
  const focusMin = Math.round(todayFocus / 60000),
   goalPct = focusGoal ? Math.min(100, focusMin / focusGoal * 100) : 0,
   goalTone = goalPct >= 100 ? 'goal-hit' : goalPct >= 50 ? 'goal-mid' : 'goal-low',
   goalNote = focusGoal
    ? `${fa(focusMin)} از ${fa(focusGoal)} دقیقه`
    : `${fa(focusMin)} دقیقه ثبت‌شده`,
   focusCard = `<div class="mini-progress-card focus-goal"><div class="mini-progress-ring ${goalTone}" style="--value:${goalPct.toFixed(1)}%"><span>${faPct(goalPct, 0)}</span></div><div><b>دقیقهٔ مفید ${selectedDate===localDate()?'امروز':'روز انتخابی'}</b><small>${goalNote}${goalPct >= 100 ? ' · هدف کامل شد' : ''}</small></div></div>`;
  $('dashboardProgress').innerHTML = `<div class="mini-progress-card"><div class="mini-progress-ring" style="--value:${pp}%"><span>${ppText}</span></div><div><b>پیشرفت صفحات${fallback ? ' روز انتخابی' : ' · کل منابع'}</b><small>${ppNote}</small></div></div><div class="mini-progress-card"><div class="mini-progress-ring silver" style="--value:${tp}%"><span>${tpText}</span></div><div><b>پیشرفت تست‌ها${fallback ? ' روز انتخابی' : ' · کل منابع'}</b><small>${tpNote}</small></div></div>` + focusCard;
 }

async function finalizeDay() {
  const date = selectedDate,
   old = await get('finalizations', date);
  if (old) {
   notify('این روز قبلاً ثبت نهایی شده است. برای اصلاح، عملکرد زنگ مربوط را ویرایش کن؛ آمار و عقب‌ماندگی‌ها خودکار دوباره محاسبه می‌شوند.');
   return;
  }
  const slots = (await all('slots')).filter(s => s.day === dayIndex(date) && slotActiveOn(s, date)).sort((a, b) => a.start.localeCompare(b.start));
  const records = await all('records'),mistakes=await all('mistakes'),
   byId = new Map(records.filter(r => r.date === date).map(r => [r.slotId, r]));
  const missing = slots.filter(s => !byId.has(s.id));
  const done = slots.filter(s=>slotCompleted(s,byId.get(s.id),mistakes,slots,date)).length;
  const pendingMissingCount=missing.filter(s=>!slotCompleted(s,null,mistakes,slots,date)).length;
  if (!await ask(`ثبت نهایی روز ${date}\n\nتعداد زنگ‌ها: ${slots.length}\nتکمیل‌شده: ${done}\nثبت‌نشده و منتقل‌شونده به عقب‌ماندگی: ${pendingMissingCount}\n\nادامه می‌دهی؟`)) return;
  /* نوشتن گروهی: پیش‌تر هر زنگ یک get + یک put جدا می‌گرفت (۱۲ زنگ → ۲۴ تراکنش) */
  await refreshResourceContext();
  const newRecords = missing.map(slot => {
    const resource = resolvedResource(slot);
    return {
     id: slot.id + '_' + date,
     date,
     slotId: slot.id,
     subject: slot.subject,
     resourceId: resource?.id || slot.resourceId || null,
     chapter: resource?.name || '',
     type: slot.type,
     isMakeup: !!slot.isMakeup,
     plannedPages: slot.pages || 0,
     plannedTests: slot.tests || 0,
     pages: 0,
     tests: 0,
     carriedPages: 0,
     carriedTests: 0,
     checked: false,
     status:slotCompleted(slot,null,mistakes,slots,date)?'done':'missed',
     slotSnapshot: {
      id: slot.id,
      day: slot.day,
      subject: slot.subject,
      type: slot.type,
      start: slot.start,
      end: slot.end,
      pages: slot.pages || 0,
      tests: slot.tests || 0,
      isMakeup: !!slot.isMakeup,
      resourceId: resource?.id || slot.resourceId || null
     },
     createdAt: Date.now(),
     updatedAt: Date.now(),
     finalizedMissing: true
    };
   });
  if (newRecords.length) await putMany('records', newRecords);
  const after = await all('records'),
   dayRows = after.filter(r => r.date === date),
   doneCount = dayRows.filter(r => r.status === 'done').length;
  const next = new Date(date + 'T12:00:00');
  next.setDate(next.getDate() + 1);
  const nextDate = localDate(next);
  await autoAllocateBacklog(nextDate);
  await put('finalizations', {
   id: date,
   date,
   finalizedAt: Date.now(),
   plannedCount: slots.length,
   doneCount,
   missingCount: pendingMissingCount,
   nextDate,
   version: 1
  });
  if ($('dayFinalStatus')) $('dayFinalStatus').textContent = `ثبت شد · ${fa(doneCount)} از ${fa(slots.length)} زنگ تکمیل · ${fa(pendingMissingCount)} مورد به عقب‌ماندگی منتقل شد.`;
  selectedDate = nextDate;
  $('dashboardDate').value = selectedDate;
  await render();
  await renderCalendar();
  if ($('reports').classList.contains('active')) await buildReport();
  if (window.ARASHUI && window.ARASHUI.celebrate) {
   window.ARASHUI.celebrate({
    title: 'روز ثبت شد',
    text: `${fa(doneCount)} از ${fa(slots.length)} زنگ کامل شد · ${fa(missing.length)} مورد به عقب‌ماندگی رفت · فردا باز شد.`
   });
  }
  notify('روز با موفقیت ثبت نهایی شد؛ عقب‌ماندگی‌ها حفظ شدند و برنامهٔ روز بعد باز شد.', 'success');
 }

async function renderFinalPolicyAudit() {
  const [slots, resources] = await Promise.all([all('slots'), all('resources')]);
  const subjects = [...new Set([...resources.map(r => r.subject), ...slots.filter(s => !s.isMakeup).map(s => s.subject)].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fa'));
  const rows = subjects.map(subject => {
   const own = slots.filter(s => !s.isMakeup && s.subject === subject);
   const review = own.filter(s => s.type === 'مرور').length;
   const finals = own.filter(s => s.type === 'نهایی').length;
   return {
    subject,
    review,
    finals,
    ok: review === 1 && finals === 2,
    reviewGap: Math.max(0, 1 - review),
    finalGap: Math.max(0, 2 - finals)
   };
  });
  const host = $('finalPolicyAudit');
  if (!host) return;
  host.innerHTML = rows.length ? rows.map(r => `<div class="item ${r.ok?'done':'partial'}"><div class="item-top"><b>${esc(r.subject)}</b><span class="pill ${r.ok?'ok':'warn'}">${r.ok?'کامل':'نیازمند تنظیم'}</span></div><div class="muted">مرور خطا: ${fa(r.review)} از ۱ · نهایی: ${fa(r.finals)} از ۲</div>${r.ok?'':`<div class="muted">کمبود: ${r.reviewGap?` ${fa(r.reviewGap)} زنگ مرور` : ''}${r.reviewGap&&r.finalGap?' و ':''}${r.finalGap?` ${fa(r.finalGap)} زنگ نهایی`:''}</div>`}</div>`).join('') : '<div class="empty">هنوز درس یا زنگی تعریف نشده است.</div>';
  const valid = rows.filter(r => r.ok).length;
  host.dataset.valid = String(valid);
  host.dataset.total = String(rows.length);
 }

async function renderFinalBacklog() {
  const [records, slots] = await Promise.all([all('records'), all('slots')]);
  const byId = new Map(slots.map(s => [s.id, s]));
  const pending = records.filter(r => r.type === 'نهایی' && r.status !== 'done' && r.date < localDate()).sort((a, b) => a.date.localeCompare(b.date) || String(a.slotSnapshot?.start || '').localeCompare(String(b.slotSnapshot?.start || '')));
  $('finalBacklogCount').textContent = fa(pending.length);
  $('finalBacklogList').innerHTML = pending.length ? pending.map(r => {
   const s = byId.get(r.slotId) || r.slotSnapshot || {};
   return `<div class="item final missed"><div class="item-top"><b>${esc(r.subject||s.subject||'درس نامشخص')} · ${esc(r.date)}</b><span class="pill warn">انجام‌نشده</span></div><div class="muted">${esc(s.start||'')}–${esc(s.end||'')} · جلسهٔ نهایی</div><div class="actions"><button class="btn sm" data-final-complete="${esc(r.id)}">ثبت انجام نهایی</button></div></div>`
  }).join('') : '<div class="empty">عقب‌ماندگی نهاییِ باز وجود ندارد.</div>';
 }

async function completeFinalBacklog(recordId) {
  const r = await get('records', recordId);
  if (!r || r.type !== 'نهایی') return notify('جلسهٔ نهایی پیدا نشد.');
  if (r.status === 'done') return notify('این جلسه قبلاً تکمیل شده است.');
  r.checked = true;
  r.status = 'done';
  r.updatedAt = Date.now();
  r.finalBacklogCompletedAt = Date.now();
  await put('records', r);
  await render();
  notify('جلسهٔ نهایی تکمیل شد و از فهرست عقب‌ماندگی خارج شد.');
 }

/* (H4) هم‌آمیزی رندر: چند درخواست هم‌زمان، یک بازسازی DOM */
let _renderInFlight = null,
 _renderDirty = false;
/* هم‌آمیزی رندر + پرچم dirty: اگر در حین رندر، وضعیت تازه‌ای نوشته شود،
   یک رندر دیگر در پایان اجرا می‌شود تا DOM هرگز کهنه نماند. */
async function render() {
  if (_renderInFlight) {
   _renderDirty = true;
   try { await _renderInFlight; } catch {}
   if (!_renderDirty) return;
   _renderDirty = false;
   return render();
  }
  _renderInFlight = (async () => { try { await renderNow(); } finally { _renderInFlight = null; } })();
  await _renderInFlight;
  if (_renderDirty) { _renderDirty = false; return render(); }
 }

async function renderNow() {
  await refreshResourceContext();
  let [slots, resources, records, mistakes] = await Promise.all(stores.slice(0, 4).map(all));
  slots = slots.map(singleTask);
  let testRuns = await all('testRuns');
  let finalized = await get('finalizations', selectedDate);
  if ($('dayFinalStatus')) $('dayFinalStatus').textContent = finalized ? `این روز در ${new Date(finalized.finalizedAt).toLocaleString('fa-IR')} ثبت نهایی شده است؛ اصلاح عملکرد همچنان مجاز است.` : 'ثبت روز فقط با تأیید تو انجام می‌شود.';
  let day = dayIndex(selectedDate),
   todaySlots = calendarSlots(slots,records,selectedDate).sort((a, b) => a.start.localeCompare(b.start));
  let recMap = new Map(records.filter(r => r.date === selectedDate).map(r => [r.slotId, r]));
  const mainSlots=todaySlots.filter(s=>!s.isMakeup), makeupSlots=todaySlots.filter(s=>s.isMakeup);
  const isCurrentDay=selectedDate===localDate();
  $('dashboard').querySelector('h1').textContent=isCurrentDay?'میز کار امروز':'میز کار · '+dateLabel(selectedDate);
  $('dashboard').querySelector('.today-mark').textContent=isCurrentDay?'امروز':'تاریخ انتخاب‌شده';
  $('dashboard').querySelector('.today-summary h2').textContent=isCurrentDay?'خلاصهٔ امروز':'خلاصهٔ روز انتخاب‌شده';
  const clock=new Date(),nowMinutes=clock.getHours()*60+clock.getMinutes();
  const next=timerState?.date===selectedDate?todaySlots.find(x=>x.id===timerState.slotId):todaySlots.find(x=>!slotCompleted(x,recMap.get(x.id),mistakes,todaySlots,selectedDate)&&(!isCurrentDay||(clockMinutes(x.end)||0)>nowMinutes));
  let nextBrief=$('nextSlotBrief');if(!nextBrief){nextBrief=document.createElement('section');nextBrief.id='nextSlotBrief';nextBrief.className='card next-slot-brief';$('dashboardProgress').before(nextBrief);}
  const nextResource=next?resolvedResource(next,recMap.get(next.id)):null;
  nextBrief.innerHTML=next?`<span class="eyebrow">${timerState?.slotId===next.id&&timerState?.date===selectedDate?'در حال تمرکز':'قدم بعدی'}</span><h2>${esc(next.subject)} · ${esc(activityLabel(next.type))}${next.isMakeup?' · جبرانی':''}</h2><div class="next-slot-meta"><span dir="ltr">${esc(next.start)}–${esc(next.end)}</span><span>${nextResource?'منبع: '+esc(nextResource.name):'منبع تعیین نشده'}</span></div>${capacityLineHTML(next)}<button type="button" class="btn alt sm" data-focus-slot="${attr(next.id)}">رفتن به زنگ</button>`:'<span class="eyebrow">وضعیت برنامه</span><p class="muted">'+(todaySlots.length?'زنگ انجام‌نشدهٔ پیشِ رو برای این تاریخ وجود ندارد؛ برای دیدن یا ویرایش عملکرد، فهرست زنگ‌ها را بررسی کن.':'برای این تاریخ زنگی در برنامه نیست.')+'</p>';

  $('todaySlots').innerHTML = mainSlots.length ? mainSlots.map(s => slotHTML(s, recMap.get(s.id), mistakes, todaySlots, testRuns)).join('') : '<div class="empty">برای این روز زنگ اصلی ثبت نشده است.</div>';
  $('todayMakeupSlots').innerHTML = makeupSlots.length ? makeupSlots.map(s => slotHTML(s, recMap.get(s.id), mistakes, todaySlots, testRuns)).join('') : '<div class="empty">برای این روز زنگ جبرانی فعال نشده است. در برنامهٔ هفتگی، جبرانی همین روز را ذخیره و فعال کن.</div>';

  let source = $('mSourceSlot'),
   previous = source.value;
  source.innerHTML = '<option value="">انتخاب نشده</option>' + slots.filter(s => s.type === 'تست').map(s => `<option value="${attr(s.id)}">${slotActiveOn(s,selectedDate)?'فعال':'آرشیوی / آینده'} · ${days[s.day]} · ${esc(s.subject)} · ${esc(s.start)}${s.activeFrom?' · از '+esc(s.activeFrom):''}${s.inactiveFrom?' · تا پیش از '+esc(s.inactiveFrom):''}</option>`).join('');
  if (previous && slots.some(s => s.id === previous && s.type === 'تست')) source.value = previous;
  fillSubjectResources($('pResource'),$('pSubject').value,resources);
  $('statSlots').textContent = fa(todaySlots.length);
  $('statDone').textContent = fa(todaySlots.filter(s => slotCompleted(s,recMap.get(s.id),mistakes,todaySlots,selectedDate)).length);
  const dayPages = records.filter(r => r.date === selectedDate).reduce((a, r) => a + (r.pages || 0) + (r.carriedPages || 0) + (r.makeupCompletedPages || 0), 0),
   dayTests = records.filter(r => r.date === selectedDate).reduce((a, r) => a + (r.tests || 0) + (r.carriedTests || 0) + (r.makeupCompletedTests || 0), 0),
   capPages = todaySlots.filter(s => needsCapacity(s)).reduce((a, s) => a + (Number(s.pages) || 0), 0),
   capTests = todaySlots.filter(s => needsCapacity(s)).reduce((a, s) => a + (Number(s.tests) || 0), 0);
  $('statPages').textContent = fa(dayPages);
  $('statTests').textContent = fa(dayTests);
  if ($('statPagesLabel')) $('statPagesLabel').textContent = capPages ? `از ${fa(capPages)} صفحهٔ برنامه` : 'صفحهٔ خوانده‌شده';
  if ($('statTestsLabel')) $('statTestsLabel').textContent = capTests ? `از ${fa(capTests)} تست برنامه` : 'تست انجام‌شده';
  $('todayText').textContent = dateLabel(selectedDate);
  if ($('dashboardDate')) $('dashboardDate').value = selectedDate;
  renderWeeklyList(slots);
  let allocations = await all('allocations');
  renderDashboardProgress(resources, records, allocations, todaySlots);
  const orderedResources=resourceOrder(resources), resourceSubjects=[...new Set(orderedResources.map(r=>r.subject))];
  const openedResourceSubjects=new Set([...$('resourceList').querySelectorAll('details.resource-subject[open]')].map(el=>el.dataset.subject));
  $('resourceList').innerHTML = resources.length ? resourceSubjects.map(subject=>`<details class="resource-subject week-day" data-subject="${attr(subject)}" ${openedResourceSubjects.has(subject)?'open':''}><summary><b>${esc(subject)}</b><span>${fa(orderedResources.filter(r=>r.subject===subject).length)} منبع</span></summary><div class="resource-subject-list">` + orderedResources.filter(r=>r.subject===subject).map(r => {
   let tot = resourceProgressTotals(r, records, allocations),
    p = tot.pages,
    t = tot.tests,
    pct = Math.min(100, Math.round(((r.pages ? p / r.pages : 0) + (r.tests ? t / r.tests : 0)) / ((r.pages ? 1 : 0) + (r.tests ? 1 : 0) || 1) * 100));
   return `<div class="item"><div class="item-top"><b>${esc(r.name)}</b><span class="pill">${esc(r.subject)}</span></div><div class="progress"><span style="width:${pct}%"></span></div><div class="muted">صفحه ${fa(Math.min(p,r.pages))}/${fa(r.pages)} · تست ${fa(Math.min(t,r.tests))}/${fa(r.tests)} · ${faPct(pct)}</div><div class="actions"><button class="btn alt sm" data-edit-resource="${attr(r.id)}">ویرایش</button><button class="btn red sm" data-del-resource="${attr(r.id)}">حذف</button></div></div>`
  }).join('')+'</div></details>').join('') : '<div class="empty">هنوز منبعی ثبت نشده است.</div>';
  $('mistakeList').innerHTML = mistakes.length ? mistakes.sort((a, b) => b.createdAt - a.createdAt).map(m => `<div class="item"><div class="item-top"><b>${esc(m.subject)} · تست ${fa(m.number)}</b><span class="pill ${m.status==='correct'?'ok':'warn'}">${m.status==='correct'?'✓ اصلاح‌شده':'باز'}</span></div><div class="muted">${esc(m.chapter)} · تعداد خطا: ${fa(m.errors||1)}${(m.errors||1)>1?' · ×'+fa(m.errors||1):''} · ${m.sourceSlotId?'متصل به زنگ تست':'بدون اتصال به زنگ'}</div><details><summary>تاریخچهٔ اشتباه و مرور</summary>${(m.history||[]).map(h=>`<div class="muted">${new Date(h.at).toLocaleString('fa-IR')} · ${h.kind==='review-correct'?'درست':h.kind==='review-wrong'?'دوباره غلط':h.kind==='test-slot-corrected'?'اصلاح نتیجهٔ تست':'ثبت خطا'}</div>`).join('')}</details></div>`).join('') : '<div class="empty">هنوز تست اشتباهی ثبت نشده است.</div>';
  $('testSessionEntry').innerHTML = `<label>تاریخ ثبت نتیجه</label><input type="date" id="testEntryDate" value="${selectedDate}">` + todaySlots.filter(s=>s.type==='تست').map(s=>`<div class="item"><b>${esc(s.subject)} · ${esc(s.start)}</b><button class="btn alt sm" ${testRuns.some(r=>r.id===s.id+'_'+selectedDate)?'data-test-edit':'data-test-submit'}="${attr(s.id)}">${testRuns.some(r=>r.id===s.id+'_'+selectedDate)?'ویرایش نتیجه':'ثبت تعداد حل‌شده و تست‌های غلط'}</button></div>`).join('');
  $('testEntryDate').onchange = async e => { if(validISODate(e.target.value)){selectedDate=e.target.value; await render();} };
  $('mistakeTrends').innerHTML = mistakeTrendHTML(mistakes, slots);
  await renderFinalBacklog();
  await renderFinalPolicyAudit();
  await renderBacklog(slots, records);
  await renderMakeups();
  await loadSettings();
  restoreDraftFields();
  updateCapacityFields();

  if ($('calendar').classList.contains('active')) await renderCalendar();
  if ($('charts').classList.contains('active')) await renderCharts();
  if (window.ARASH_SYS) window.ARASH_SYS.enhance();
 }

function chartEsc(v) {
  return esc(v)
 }

function chartLine(values, colorClass, opts = {}) {
  if (!values.length) return '';
  const goal = Number(opts.goal) || 0;
  let w = 340,
   h = 142,
   l = 22,
   r = 8,
   t = 12,
   b = 24,
   max = Math.max(1, ...values, goal),
   x = i => l + (values.length < 2 ? 0 : i * (w - l - r) / (values.length - 1)),
   y = v => h - b - (v / max) * (h - t - b),
   pts = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img"><line class="chart-gridline" x1="${l}" y1="${t}" x2="${w-r}" y2="${t}"/><line class="chart-gridline" x1="${l}" y1="${(t+h-b)/2}" x2="${w-r}" y2="${(t+h-b)/2}"/><line class="chart-gridline" x1="${l}" y1="${h-b}" x2="${w-r}" y2="${h-b}"/>${goal ? `<line class="chart-goal-line" x1="${l}" y1="${y(goal)}" x2="${w-r}" y2="${y(goal)}"/><text class="chart-goal-label" x="${l+2}" y="${Math.max(9, y(goal)-4)}">هدف ${fa(goal)}</text>` : ''}<polyline class="${colorClass}" points="${pts}"/>${values.map((v,i)=>`<circle class="${colorClass==='chart-line-a'?'chart-dot-a':'chart-dot-b'}" cx="${x(i)}" cy="${y(v)}" r="3.4"><title>${opts.labels ? esc(opts.labels[i])+' · ' : ''}${fa(v)}</title></circle>`).join('')}<text x="${l}" y="${h-5}">شروع</text><text x="${w-r}" y="${h-5}" text-anchor="end">آخرین</text></svg>`
 }

function chartCard(title, sub, body) {
  return `<div class="chart-card"><h3>${title}</h3><div class="chart-sub">${sub}</div>${body}</div>`
 }

function chartRing(title, done, total, unit) {
  let pct = total ? Math.min(100, done / total * 100) : 0;
  if (!total)
   return chartCard(title, 'ظرفیتی برای این بخش تعیین نشده', `<div class="chart-ring-wrap"><div class="chart-ring na" style="--pct:0%"><b>—</b></div><div><div class="chart-big">—</div><div class="chart-meta">برای درصد، ابتدا منبع اضافه کن و ظرفیت ${unit} آن را تعیین کن.</div><div class="chart-meta">ظرفیت هر زنگ را هم می‌توانی از کارت همان زنگ تعیین کنی.</div></div></div>`);
  return chartCard(title, 'درصد پیشرفت کلی', `<div class="chart-ring-wrap"><div class="chart-ring" style="--pct:${pct.toFixed(2)}%"><b>${faPct(pct)}</b></div><div><div class="chart-big" dir="ltr">${Math.round(done).toLocaleString('fa-IR')}<span style="font-size:12px;color:#a99bbd"> / ${Math.round(total).toLocaleString('fa-IR')}</span></div><div class="chart-meta" dir="rtl">${unit} انجام‌شده</div><div class="chart-meta">${Math.max(0,Math.round(total-done)).toLocaleString('fa-IR')} باقی‌مانده</div></div></div>`)
 }

function chartBarRows(rows) {
  if (!rows.length) return '<div class="chart-empty">برای مقایسهٔ پیشرفت درس‌ها، ابتدا منبع اضافه کن.</div>';
  return `<div class="chart-bars">${rows.map(x=>`<div class="chart-bar-row"><span class="chart-bar-label" title="${chartEsc(x.label)}">${chartEsc(x.label)}</span><div class="chart-bar-track"><div class="chart-bar-fill" style="width:${Math.max(0,Math.min(100,x.value))}%"></div></div><span class="chart-bar-value">${faPct(x.value)}</span></div>`).join('')}</div>`
 }

async function renderCharts() {
  const previousRings=[...document.querySelectorAll('#chartOverview .chart-ring')].map(el=>el.style.getPropertyValue('--pct'));
  let [resources, records, mistakes, slots, allocs] = await Promise.all(['resources', 'records', 'mistakes', 'slots', 'allocations'].map(all));
  slots=slots.map(singleTask);
  let d0 = new Date();
  d0.setDate(d0.getDate() - (chartRange - 1));
  let from = localDate(d0),
   to = localDate();
  let recent = records.filter(r => r.date >= from && r.date <= to);
  let names = [...new Set(resources.map(r => r.subject))];
  let data;
  {
   $('chartsModeNote').textContent = demoMode ? 'فضای آزمایشی · محاسبه‌شده از منابع و فعالیت نمونه.' : 'فضای واقعی · محاسبه‌شده از منابع و سابقهٔ فعالیت تو.';
   let pagesDone = 0,
    testsDone = 0;
   for (let r of resources) {
    let totals = resourceProgressTotals(r, records, allocs);
    pagesDone += totals.pages;
    testsDone += totals.tests
   }
   let subjectStats = names.map(subject => {
    let group = resources.filter(r => r.subject === subject),
     pg = 0,
     pt = 0,
     tg = 0,
     tt = 0;
    for (let r of group) {
     let totals = resourceProgressTotals(r, records, allocs);
     pg += Math.min(Number(r.pages) || 0, totals.pages);
     pt += Number(r.pages) || 0;
     tg += Math.min(Number(r.tests) || 0, totals.tests);
     tt += Number(r.tests) || 0
    }
    return {
     subject,
     pages: pg,
     pageTotal: pt,
     tests: tg,
     testTotal: tt
    }
   });
   data = {
    names: subjectStats.map(x => x.subject),
    pages: subjectStats.map(x => x.pages),
    pageTotals: subjectStats.map(x => x.pageTotal),
    tests: subjectStats.map(x => x.tests),
    testTotals: subjectStats.map(x => x.testTotal)
   };
   let dates = [];
   for (let i = chartRange - 1; i >= 0; i--) {
    let dt = new Date();
    dt.setDate(dt.getDate() - i);
    dates.push(localDate(dt))
   }
   data.dates = dates;
   data.p = dates.map(dt => chartActivityTotals(recent.filter(r => r.date === dt)).pages);
   data.t = dates.map(dt => chartActivityTotals(recent.filter(r => r.date === dt)).tests);
   let events = mistakes.flatMap(m => (m.history || []).map(h => ({
    at: h.at,
    kind: h.kind
   })));
   data.mistakes = {
    open: mistakes.filter(m => m.status !== 'correct').length,
    correct: mistakes.filter(m => m.status === 'correct').length,
    repeated: mistakes.filter(m => (m.errors || 1) > 1).length,
    events: dates.map(dt => events.filter(e => localDate(new Date(e.at)) === dt && (e.kind === 'test-slot-error' || e.kind === 'review-wrong')).length)
   };
   let scheduledPages = 0,
    scheduledTests = 0,
    scheduledSessions = 0;
   for (let dt of dates) {
    let active = slots.filter(x => x.day === dayIndex(dt) && slotActiveOn(x, dt));
    scheduledPages += active.reduce((a, x) => a + (Number(x.pages) || 0), 0);
    scheduledTests += active.reduce((a, x) => a + (Number(x.tests) || 0), 0);
    scheduledSessions += active.length
   }
   let actualTotals = chartActivityTotals(recent),
    actualPages = actualTotals.pages,
    actualTests = actualTotals.tests;
   data.planned = {
    pages: scheduledPages,
    donePages: actualPages,
    tests: scheduledTests,
    doneTests: actualTests,
    sessions: scheduledSessions,
    doneSessions: recent.filter(x => x.status === 'done').length
   };
  }
  let pDone = data.pages.reduce((a, b) => a + b, 0),
   pTotal = data.pageTotals.reduce((a, b) => a + b, 0),
   tDone = data.tests.reduce((a, b) => a + b, 0),
   tTotal = data.testTotals.reduce((a, b) => a + b, 0);
  let insight=$('premiumInsights');
  if(!insight){insight=document.createElement('div');insight.id='premiumInsights';insight.className='chart-grid two';$('charts').appendChild(insight);}
  const summary=data.names.map((name,i)=>({name,done:data.pages[i]+data.tests[i],total:data.pageTotals[i]+data.testTotals[i],pct:((data.pageTotals[i]?data.pages[i]/data.pageTotals[i]:0)+(data.testTotals[i]?data.tests[i]/data.testTotals[i]:0))/((data.pageTotals[i]?1:0)+(data.testTotals[i]?1:0)||1)*100}));
  const rings=summary.filter(x=>x.total).map(x=>`<div class="subject-orbit"><div class="chart-ring" style="--pct:${Math.min(100,x.pct).toFixed(2)}%"><b>${faPct(x.pct)}</b></div><b>${esc(x.name)}</b></div>`).join('');
  const journey=resourceOrder(resources).map(r=>{const t=resourceProgressTotals(r,records,allocs),complete=(!(r.pages>0)||t.pages>=r.pages)&&(!(r.tests>0)||t.tests>=r.tests)&&(r.pages>0||r.tests>0);return `<li class="resource-milestone ${complete?'complete':''}"><b>${esc(r.subject)} · ${esc(r.name)}</b><span>${r.pages>0?`${fa(Math.min(t.pages,r.pages))} از ${fa(r.pages)} صفحه`:''}${r.pages>0&&r.tests>0?' · ':''}${r.tests>0?`${fa(Math.min(t.tests,r.tests))} از ${fa(r.tests)} تست`:''}${!(r.pages>0||r.tests>0)?'ظرفیت تعیین نشده':''}</span><small>${complete?'تکمیل‌شده':t.pages||t.tests?'در حال پیشرفت':'هنوز آغاز نشده'}</small></li>`}).join('');
  insight.innerHTML=chartCard('نمای دایره‌ای درس‌ها','میانگین درصد صفحات و تست‌ها؛ فقط ظرفیت‌های تعیین‌شده',rings?`<div class="subject-orbits">${rings}</div>`:'<p class="muted">— · هنوز منبع دارای ظرفیت ثبت نشده است.</p>')+chartCard('مسیر منابع','به‌ترتیب ثبت؛ وضعیت واقعی هر منبع',journey?`<ol class="resource-journey">${journey}</ol>`:'<p class="muted">— · هنوز منبعی ثبت نشده است.</p>');
  $('chartOverview').innerHTML = chartRing('پیشرفت صفحات', pDone, pTotal, 'صفحه') + chartRing('پیشرفت تست‌ها', tDone, tTotal, 'تست');
  if(document.documentElement.dataset.effects!=='reduced'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   document.querySelectorAll('#chartOverview .chart-ring').forEach((el,i)=>{
    const from=previousRings[i],to=el.style.getPropertyValue('--pct');
    if(from&&from!==to&&el.animate)el.animate([{'--pct':from},{'--pct':to}],{duration:350,easing:'ease-out'});
   });
  }
  let rows = [];
  data.names.forEach((n, i) => {
   rows.push({
    label: n + ' · صفحه',
    value: data.pageTotals[i] ? data.pages[i] / data.pageTotals[i] * 100 : 0
   }, {
    label: n + ' · تست',
    value: data.testTotals[i] ? data.tests[i] / data.testTotals[i] * 100 : 0
   })
  });
  $('chartSubjects').innerHTML = chartBarRows(rows);
  for(const [id,title]of [['chartTrends','روند فعالیت و زمان مفید'],['chartMistakes','جزئیات تست‌های اشتباه'],['chartHeatmap','نقشهٔ استمرار'],['premiumInsights','نمای دایره‌ای و مسیر منابع']]){
   const element=$(id);if(!element||element.closest('.analysis-details'))continue;
   const section=id==='chartHeatmap'?element.parentElement:element;
   const heading=section.previousElementSibling;if(heading?.classList.contains('chart-section-label'))heading.hidden=true;
   const wrapper=document.createElement('details');wrapper.className='analysis-details';
   const summary=document.createElement('summary');summary.textContent=title;
   section.before(wrapper);wrapper.append(summary,section);
  }
  const plannedCard=$('chartPlanned').parentElement,plannedLabel=plannedCard.previousElementSibling,subjectCard=$('chartSubjects').parentElement;
  if(plannedLabel?.classList.contains('chart-section-label'))subjectCard.after(plannedLabel,plannedCard);
  const footnote=$('charts').querySelector('.charts-footnote');if(footnote)$('charts').appendChild(footnote);


  $('chartTrends').innerHTML = chartCard('صفحات انجام‌شده', 'صفحات انجام‌شده در هر روز', chartLine(data.p, 'chart-line-a') + `<div class="chart-meta">مجموع: ${data.p.reduce((a,b)=>a+b,0).toLocaleString('fa-IR')} صفحه</div>`) + chartCard('تست‌های انجام‌شده', 'تست‌های انجام‌شده در هر روز', chartLine(data.t, 'chart-line-b') + `<div class="chart-meta">مجموع: ${data.t.reduce((a,b)=>a+b,0).toLocaleString('fa-IR')} تست</div>`);
  const focusDates = [];
  for (let i = 0; i < chartRange; i++) {
   const dd = new Date();
   dd.setDate(dd.getDate() - (chartRange - 1 - i));
   focusDates.push(localDate(dd));
  }
  const focusSeries = focusDates.map(dt => {
   const ms = recent.filter(r => r.date === dt && focusMsOf(r)).reduce((n, r) => n + focusMsOf(r), 0);
   return Math.round(ms / 60000);
  });
  const winStart = Math.max(0, focusSeries.length - 7),
   avg7 = Math.round(focusSeries.slice(winStart).reduce((a, b) => a + b, 0) / Math.max(1, focusSeries.length - winStart)),
   hitDays = focusSeries.slice(winStart).filter(v => v >= focusGoal).length,
   goalCfg = await setting();
  setFocusGoal(goalCfg.focusGoalMinutes);
  $('chartTrends').insertAdjacentHTML('beforeend', chartCard('دقایق مفید', `هدف روزانه: ${fa(focusGoal)} دقیقه · میانگین ۷ روز: ${fa(avg7)} دقیقه`, chartLine(focusSeries, 'chart-line-b', { goal: focusGoal }) + `<div class="chart-meta">مجموع: ${fa(focusSeries.reduce((a, b) => a + b, 0))} دقیقه</div><div class="chart-meta">${fa(Math.min(7, focusSeries.length))} روز اخیر · ${fa(hitDays)} روز به هدف رسیده</div>`));
  let me = data.mistakes,
   errline = chartLine(me.events, 'chart-line-a');
  $('chartMistakes').innerHTML = mistakeTrendHTML(mistakes, slots) + chartCard('وضعیت اشتباهات', 'وضعیت فعلی اشتباهات ثبت‌شده', `<div class="chart-status"><div><b>${me.open}</b><small>باز</small></div><div><b>${me.correct}</b><small>اصلاح‌شده</small></div><div><b>${me.repeated}</b><small>تکرارشده</small></div></div><div class="chart-meta" style="margin-top:12px">«تکرارشده» یعنی این تست بیش از یک‌بار غلط گزارش شده است.</div>`) + chartCard('روند اشتباهات', 'خطاهای جدید و تکراری در هر روز', errline + `<div class="chart-meta">${me.events.reduce((a,b)=>a+b,0)} خطا در بازهٔ انتخابی</div>`);
  let heatDates = [];
  for (let i = 83; i >= 0; i--) {
   let dt = new Date();
   dt.setDate(dt.getDate() - i);
   heatDates.push(localDate(dt))
  }
  let heatVals = heatDates.map(dt => {
   let rs = records.filter(r => r.date === dt);
   return chartHeatmapActivity(rs)
  });
  $('chartHeatmap').innerHTML = `<div class="chart-sub">۱۲ هفتهٔ گذشته · شدت فعالیت روزانه</div><div class="heatmap">${heatDates.map((dt,i)=>{let v=heatVals[i],mx=Math.max(1,...heatVals),level=v?Math.min(4,Math.max(1,Math.ceil(v/mx*4))):0;return `<div class="heat-cell" data-level="${level}" title="${esc(dateLabel(dt))} · ${fa(v)} واحد فعالیت"></div>`}).join('')}</div><div class="heat-legend">کمتر <i></i><i></i><i></i><i></i><i></i> بیشتر</div>`;
  let pl = data.planned;
  $('chartPlanned').innerHTML = `<div class="planned-legend"><span><i style="background:#b89ae8"></i>برنامه</span><span><i style="background:#72c9b6"></i>انجام‌شده</span></div>${[['صفحات',pl.pages,pl.donePages],['تست',pl.tests,pl.doneTests],['زنگ‌ها',pl.sessions,pl.doneSessions]].map(([label,total,done])=>`<div class="chart-bar-row" style="grid-template-columns:75px 1fr 86px;margin:13px 0"><span class="chart-bar-label">${label}</span><div class="chart-bar-track" style="height:12px"><div style="display:flex;width:100%;height:100%"><div style="width:${total?Math.min(100,done/total*100):0}%;background:linear-gradient(90deg,#72c9b6,#a3e6d8);border-radius:20px"></div></div></div><span class="chart-bar-value">${Math.round(done)} / ${Math.round(total)}</span></div>`).join('')}<div class="chart-meta">هر دو عدد «برنامه» و «انجام‌شده» در همین بازهٔ زمانی محاسبه شده‌اند.</div>`;
 }

function setCapCfg(cfg) {
  const p = Number(cfg?.presetPagesPer75), t = Number(cfg?.presetTestsPer75);
  capCfg.pagesPer75 = Number.isFinite(p) && p > 0 ? p : 10;
  capCfg.testsPer75 = Number.isFinite(t) && t >= 0 ? t : 3;
  return capCfg
 }

function needsCapacity(s) {
  return s && (s.type === 'مطالعه' || s.type === 'تست')
 }

function hasCapacity(s) {
  return Number(s?.pages) > 0 || Number(s?.tests) > 0
 }

const capCfg = { pagesPer75: 10, testsPer75: 3 };

function capacitySuggestion(s) {
  const cap = presetCapacity(s.start, s.end, capCfg);
  return s.type === 'تست' ? { pages: 0, tests: cap.tests, minutes: cap.minutes }
   : { pages: cap.pages, tests: 0, minutes: cap.minutes }
 }

function capacityLineHTML(s) {
  if (s.type === 'مرور') return `<div class="muted">ظرفیت تکلیف این زنگ: ${fa(s.tests)} تست</div>`;
  if (!needsCapacity(s)) return '';
  if (!hasCapacity(s)) {
   const sug = capacitySuggestion(s),
    isOld = s.preset || (s.createdAt && s.createdAt < Date.now() - 86400000),
    label = isOld ? 'پیشنهاد ظرفیت' : 'تعیین ظرفیت';
   return `<div class="muted cap-missing">ظرفیت تعیین نشده <button class="btn alt sm" data-capacity="${attr(s.id)}" data-sug="${sug.pages},${sug.tests}">${label}</button></div>`
  }
  return `<div class="muted">برنامه: ${fa(s.pages)} صفحه · ${fa(s.tests)} تست</div>`
 }

async function suggestCapacity(slotId, sugRaw) {
  const s = await get('slots', slotId);
  if (!s) return notify('این زنگ پیدا نشد.');
  const isTest=['تست','مرور'].includes(s.type), raw=await askInput(isTest?'ظرفیت تست این زنگ':'ظرفیت صفحهٔ این زنگ',String((isTest?s.tests:s.pages)|| (isTest?capacitySuggestion(s).tests:capacitySuggestion(s).pages)));
  if(raw===null)return;
  const n=Number(raw); if(!Number.isInteger(n)||n<1)return notify('ظرفیت باید عدد صحیح مثبت باشد.');
  await put('slots',{...s,pages:isTest?0:n,tests:isTest?n:0,updatedAt:Date.now()});
  await render();
  notify('ظرفیت زنگ ذخیره شد.');
 }

function singleTask(s) {
 return {...s, pages: s.type==='مطالعه'?s.pages||0:0, tests:['تست','مرور'].includes(s.type)?s.tests||0:0};
}
function reviewAssignment(target,mistakes,daySlots,workDate = selectedDate) {
 const used=new Set();
 for(const bell of daySlots.filter(x=>x.type==='مرور'&&x.subject===target.subject).sort((a,b)=>a.start.localeCompare(b.start))) {
  const cutoff=new Date(workDate+'T'+bell.start+':00').getTime();
  const own = m=>(m.history||[]).some(h=>h.reviewSlotId===bell.id&&h.reviewDate===workDate);
  const candidates=mistakes.filter(m=>m.subject===bell.subject&&!used.has(m.id)&&(own(m)||((m.createdAt||0)<=cutoff&&mistakeStateAt(m,cutoff).status!=='correct'))).sort((a,b)=>Number(own(b))-Number(own(a))||(a.createdAt||0)-(b.createdAt||0));
  const assigned=candidates.slice(0,Math.max(0,Number(bell.tests)||0));
  assigned.forEach(m=>used.add(m.id));
  if(bell.id===target.id)return assigned;
 }
 return [];
}
function slotHTML(s, r, mistakes, daySlots = [], testRuns = [], workDate = selectedDate) {
  s = singleTask(s);
  const resource=resolvedResource(s,r), sourceLine=resource ? `منبع: ${esc(resource.name)}${!r&&!s.resourceId?' · پیش‌فرض':''}` : r?'منبع تعیین نشده':s.resourceId?'منبع انتخاب‌شده در دسترس نیست':resourceContext.resources.some(x=>x.subject===s.subject)?'منبع ناتمام متناسب با این فعالیت وجود ندارد':'برای این درس منبعی ثبت نشده';
  let done = r?.status === 'done',
   partial = r?.status === 'partial',
   cls = s.type === 'کلاس' ? 'class' : s.type === 'نهایی' ? 'final' : s.type === 'برنامه شخصی' ? 'personal' : s.type === 'مرور' ? 'review' : s.type === 'تست' ? 'test' : 'study',
   task = [],
   assigned = [],
   attempted = [];
  if (s.type === 'مرور') {
   assigned = reviewAssignment(s,mistakes,daySlots,workDate);
   attempted = assigned.filter(m => (m.history || []).some(h => h.reviewSlotId === s.id && h.reviewDate === workDate && ['review-correct', 'review-wrong'].includes(h.kind)));
   task = assigned.filter(m => mistakeStateAt(m).status !== 'correct');
   let allCorrect = assigned.length > 0 && assigned.every(m => (m.history || []).some(h => h.reviewSlotId === s.id && h.reviewDate === workDate && h.kind === 'review-correct'));
   done = allCorrect;
   partial = attempted.length > 0 && !done;
  }
  if (done) cls += ' done';
  else if (partial) cls += ' partial';
  else if (s.type === 'نهایی') cls += ' missed';
  let capBar = '';
  if (needsCapacity(s) && hasCapacity(s)) {
   const capP = Number(s.pages) || 0,
    capT = Number(s.tests) || 0,
    doneP = Math.min(capP, s.isMakeup ? Number(r?.makeupCompletedPages || 0) : Number(r?.pages || 0) + Number(r?.carriedPages || 0)),
    doneT = Math.min(capT, s.isMakeup ? Number(r?.makeupCompletedTests || 0) : Number(r?.tests || 0) + Number(r?.carriedTests || 0)),
    pctP = capP ? Math.round(doneP / capP * 100) : (capT ? Math.round(doneT / capT * 100) : 0),
    label = capP
     ? `${fa(doneP)} از ${fa(capP)} صفحه · ${faPct(pctP, 0)}`
     : `${fa(doneT)} از ${fa(capT)} تست · ${faPct(pctP, 0)}`;
   capBar = `<div class="progress slot-progress"><span style="width:${Math.max(0, Math.min(100, pctP))}%"></span></div><div class="muted slot-progress-note">${label}</div>`;
  }
  return `<div class="item ${cls}"><div class="item-top"><b>${esc(s.subject)} · ${esc((s.isMakeup?'جبرانی / ':'')+activityLabel(s.type))}</b><span class="pill" dir="ltr">${esc(s.start)}–${esc(s.end)}</span></div>${focusMsOf(r)?`<div class="muted timer-line">◷ ${fa(Math.round(focusMsOf(r)/60000))} دقیقهٔ مفید${r.pagesPerHour ? ` · سرعت ${fa(r.pagesPerHour)} صفحه در ساعت` : ' · صفحه‌ای ثبت نشده'}</div>`:''}<div class="muted slot-resource">${sourceLine}</div>${capacityLineHTML(s)}${capBar}${r?`<div class="muted">عملکرد: ${s.isMakeup?`${fa(r.makeupCompletedPages||0)} صفحه از تخصیص جبرانی · ${fa(r.makeupCompletedTests||0)} تست از تخصیص جبرانی`:`${fa(r.pages)} صفحه + ${fa(r.carriedPages||0)} مانده قدیمی · ${fa(r.tests)} تست + ${fa(r.carriedTests||0)} مانده قدیمی`} · ${r.checked?'تکمیل‌شده':''}</div>`:''}<div class="actions">${s.type!=='مرور'?`<button class="btn sm" data-record="${attr(s.id)}">ثبت / ویرایش عملکرد</button>`:''}${s.type!=='مرور'?`<button class="btn alt sm" data-timer-start="${attr(s.id)}">${timerIsFor(s.id,workDate)?'در حال تمرکز…':'شروع تمرکز'}</button>`:''}</div>${s.type==='تست'||s.isMakeup?`<details class="slot-extra-actions"><summary>گزینه‌های بیشتر</summary><div class="actions">${s.type==='تست'?'<button class="btn alt sm" data-goto="mistakes">بانک تست‌های اشتباه</button>':''}${s.isMakeup?`<button class="btn alt sm" data-assign="${attr(s.id)}">تخصیص تکلیف قدیمی</button>`:''}</div></details>`:''}${s.type==='مرور'?`<details open><summary>تکلیف مرور · ${fa(task.length)} تست باقی‌مانده از ${fa(assigned.length)} تست این زنگ</summary>${task.length?task.map(m=>`<div class="item"><b>تست ${fa(m.number)}</b> · ${esc(m.chapter)} <span class="muted">خطا ${fa(mistakeStateAt(m).errors)} بار${mistakeStateAt(m).errors>1?' · ×'+fa(mistakeStateAt(m).errors):''}</span><div class="actions"><button class="btn sm" data-correct="${attr(m.id)}" data-review-slot="${attr(s.id)}">درست زدم</button><button class="btn alt sm" data-wrong="${attr(m.id)}" data-review-slot="${attr(s.id)}">اشتباه شد</button></div></div>`).join(''):assigned.length?'<div class="muted">تکالیف ثبت‌شده یا حل‌نشده، در زنگ مرور بعدی در اولویت می‌مانند.</div>':'<div class="muted">برای این زنگ اشتباهی در صف نیست.</div>'}</details>`:''}</div>`
 }

async function renderBacklog(slots, records) {
  records = await window.ARASH.backlogSources(localDate(), slots, records);
  let byId = new Map(slots.map(s => [s.id, s])),
   allocs = await all('allocations'),
   rows = [];
  for (let r of records) {
   let s = r.slotSnapshot || byId.get(r.slotId);
   if (!s || r.isMakeup || s.isMakeup || r.type === 'کلاس' || r.type === 'نهایی' || r.type === 'برنامه شخصی') continue;
   let related = allocs.filter(a => a.sourceRecordId === r.id),
    completedP = related.reduce((n, a) => n + (a.completedPages || 0), 0),
    completedT = related.reduce((n, a) => n + (a.completedTests || 0), 0),
    pg = Math.max(0, (r.plannedPages ?? s.pages ?? 0) - (r.pages || 0) - completedP),
    ts = Math.max(0, (r.plannedTests ?? s.tests ?? 0) - (r.tests || 0) - completedT);
   if ((pg || ts) && r.date < localDate()) rows.push({
    s,
    r,
    pg,
    ts
   })
  }
  rows.sort((a, b) => a.r.date.localeCompare(b.r.date));
  const subjects=[...new Set(rows.map(x=>x.r.subject||x.s.subject))];
  $('backlogList').innerHTML = subjects.length ? subjects.map(subject=>{
   const group=rows.filter(x=>(x.r.subject||x.s.subject)===subject), totalP=group.reduce((n,x)=>n+x.pg,0),totalT=group.reduce((n,x)=>n+x.ts,0);
   return `<details class="backlog-subject" open><summary><b>${esc(subject)}</b><span>${fa(totalP)} صفحه · ${fa(totalT)} تست · ${fa(group.length)} تکلیف</span></summary><div class="backlog-subject-items">${group.map(x=>{
    const rel=allocs.filter(a=>a.sourceRecordId===x.r.id),reservedP=rel.reduce((n,a)=>n+Math.max(0,(a.pages||0)-(a.completedPages||0)),0),reservedT=rel.reduce((n,a)=>n+Math.max(0,(a.tests||0)-(a.completedTests||0)),0);
    return `<div class="item backlog-task"><div class="item-top"><b>${esc(activityLabel(x.r.type||x.s.type))}</b><span class="pill">${x.r.manual?'ثبت دستی':'زنگ برنامه'}</span></div><div class="muted">${esc(dateLabel(x.r.date))} · ${x.s.start&&x.s.end?`<bdi>${esc(x.s.start)}–${esc(x.s.end)}</bdi>`:'ساعت تعیین نشده'}</div><div class="muted">${esc(x.r.chapter||'')}</div><div>باقی‌مانده: ${fa(x.pg)} صفحه · ${fa(x.ts)} تست</div>${reservedP||reservedT?`<div class="muted">در صف جبرانی: ${fa(reservedP)} صفحه · ${fa(reservedT)} تست</div>`:''}</div>`;
   }).join('')}</div></details>`;
  }).join('') : '<div class="empty">عقب‌ماندگی‌ای وجود ندارد.</div>';

 }

async function renderDailyMakeups() {
 const slots=(await all('slots')).filter(s=>s.isMakeup&&slotActiveOn(s,localDate()));
 for(let d=0;d<7;d++) {
  const host=document.querySelector(`[data-daily-makeup="${d}"] .daily-makeup-active`);if(!host)continue;
  const arr=slots.filter(s=>s.day===d).sort((a,b)=>a.start.localeCompare(b.start));
  host.innerHTML=arr.length?'<div class="part-list">'+arr.map((x,i)=>`<div class="part-row"><span class="part-no">${fa(i+1)}</span><span class="part-time" dir="ltr">${esc(x.start)}–${esc(x.end)}</span><b>${esc(x.subject)}</b><span class="pill">جبرانی · ${esc(activityLabel(x.type))}</span><span class="part-actions"><button class="btn alt sm" data-edit-slot="${attr(x.id)}">ویرایش</button><button class="btn red sm" data-del-slot="${attr(x.id)}">حذف</button></span></div>`).join('')+'</div>':'<div class="muted">هنوز جبرانی فعالی برای این روز نیست.</div>';
 }
}
async function saveMakeupDay(day) {
 const cfg=await setting(),slots=await all('slots'),active=slots.filter(s=>slotActiveOn(s,localDate())), values=[];
 const candidates=active.filter(s=>!(s.isMakeup&&s.day===day&&Number.isInteger(s.makeupIndex)));
 const mainEnd=Math.max(0,...active.filter(s=>s.day===day&&!s.isMakeup).map(s=>clockMinutes(s.end)||0));
 for(let i=0;i<3;i++) {
  const prefix=`mkcfg-${day}-${i}`,type=$(prefix+'-type').value;
  const c={subject:$(prefix+'-subject').value.trim(),type,start:$(prefix+'-start').value,end:$(prefix+'-end').value,pages:type==='مطالعه'?Number($(prefix+'-pages').value):0,tests:type==='تست'?Number($(prefix+'-tests').value):0};
  values.push(c);if(!c.subject)continue;
  if(!validTimeRange(c.start,c.end)||!validWholeCount(c.pages)||!validWholeCount(c.tests)||!(c.pages||c.tests))return notify('درس، ساعت و ظرفیت مثبت هر جبرانی را کامل کن.');
  if(clockMinutes(c.start)<mainEnd)return notify('جبرانی باید پس از زنگ‌های اصلی همان روز باشد.');
  if(hasOverlap(candidates,day,c.start,c.end))return notify('ساعت جبرانی با زنگ دیگری تداخل دارد.');
  candidates.push({...c,day,id:'candidate-'+i});
 }
 const changes=[];
 for(let i=0;i<3;i++) {
  const c=values[i];if(!c.subject)continue;
  const existing=active.find(s=>s.isMakeup&&s.day===day&&s.makeupIndex===i);
  if(!existing && active.filter(s=>s.isMakeup&&s.day===day).length+changes.filter(s=>!active.some(a=>a.id===s.id)).length>=3)return notify('برای هر روز حداکثر سه زنگ جبرانی مجاز است.');
  changes.push({...existing,...c,id:existing?.id||uid(),day,makeupIndex:i,isMakeup:true,activeFrom:existing?.activeFrom||localDate(),createdAt:existing?.createdAt||Date.now(),updatedAt:Date.now()});
 }
 if(!changes.length)return notify('حداقل یک جبرانی دارای درس و ظرفیت وارد کن.');
 await putMany('slots',changes);
 await put('settings',{...cfg,id:'main',makeupSlotsByDay:{...(cfg.makeupSlotsByDay||{}),[day]:values},updatedAt:Date.now()});
 clearDrafts(`mkcfg-${day}-`);
 if(day===dayIndex(selectedDate))await autoAllocateBacklog(selectedDate);
 await render();notify('جبرانی‌ها ذخیره و فعال شدند؛ در میز کارِ همان روز نمایش داده می‌شوند.','success');
}

async function addMakeup() {
  const day = +$('mkDay').value,
   index = +$('mkIndex').value,
   cfg = makeupConfig(await setting(), day, index),
   subject = String(cfg.subject || '').trim(),
   start = cfg.start,
   end = cfg.end,
   pages = cfg.type === 'تست' ? 0 : Number(cfg.pages) || 0,
   tests = cfg.type === 'تست' ? Number(cfg.tests) || 0 : 0;
  if (!subject || !validTimeRange(start, end)) return notify('ابتدا درس و ساعت معتبر این زنگ را در تنظیمات وارد و ذخیره کن (حداکثر ۴ ساعت).');
  if (!validWholeCount(pages) || !validWholeCount(tests) || (!pages && !tests)) return notify('برای زنگ انتخاب‌شده حداقل یک ظرفیت مثبت و عدد صحیح صفحه یا تست تعیین کن.');
  let allSlots = (await all('slots')).filter(s=>slotActiveOn(s,localDate()));
  if (allSlots.filter(x => x.isMakeup && x.day === day).length >= 3) return notify('برای این روز هر سه جایگاه جبرانی قبلاً ساخته شده‌اند.', 'warn');
  if (allSlots.some(x => x.isMakeup && x.day === day && x.makeupIndex === index)) return notify('این زنگ جبرانی قبلاً ساخته شده است؛ برای تغییر تنظیمات ابتدا زنگ موجود را حذف کن.');
  const mainEnd = Math.max(0,...allSlots.filter(s=>s.day===day&&!s.isMakeup&&slotActiveOn(s,localDate())).map(s=>clockMinutes(s.end)||0));
  if (clockMinutes(start)<mainEnd) return notify('زنگ جبرانی باید پس از پایان زنگ‌های اصلی باشد.');
  if (hasOverlap(allSlots, day, start, end)) return notify('ساعت این زنگ با یکی از زنگ‌های همان روز یا روز مجاور تداخل دارد.');
  await put('slots', {
   id: uid(),
   day,
   makeupIndex: index,
   subject,
   type: cfg.type || 'مطالعه',
   start,
   end,
   pages,
   tests,
   isMakeup: true,
   createdAt: Date.now(),
   updatedAt: Date.now()
  });
  let targetDate = selectedDate;
  if (dayIndex(targetDate) !== day || targetDate < localDate()) {
   let d = new Date(localDate() + 'T12:00:00');
   while (dayIndex(localDate(d)) !== day) d.setDate(d.getDate() + 1);
   targetDate = localDate(d);
  }
  await autoAllocateBacklog(targetDate);
  await render();
  notify('زنگ جبرانی از تنظیمات مستقل ساخته شد.', 'success');
 }

async function assignMakeup(slotId, workDate = selectedDate) {
  let slot = await get('slots', slotId);
  if (!slot || !slot.isMakeup) return;
  let targetDate = workDate;
  if (dayIndex(targetDate) !== slot.day || targetDate < localDate()) {
   let d = new Date(localDate() + 'T12:00:00');
   while (dayIndex(localDate(d)) !== slot.day) d.setDate(d.getDate() + 1);
   targetDate = localDate(d);
  }
  await autoAllocateBacklog(targetDate);
  await render();
  let allocs = (await all('allocations')).filter(a => a.makeupSlotId === slot.id && a.date === targetDate);
  let p = allocs.reduce((n, a) => n + (a.pages || 0), 0),
   t = allocs.reduce((n, a) => n + (a.tests || 0), 0);
  notify(`تخصیص خودکار انجام شد: ${fa(p)} صفحه و ${fa(t)} تست؛ به ترتیب قدیمی‌ترین تکالیف.`)
 }

async function renderMakeups() {
  let slots = (await all('slots')).filter(s => s.isMakeup && slotActiveOn(s,localDate())).sort((a, b) => a.day - b.day || a.start.localeCompare(b.start)),
   allocs = await all('allocations');
  $('makeupList').innerHTML = slots.length ? slots.map(s => {
   let aa = allocs.filter(a => a.makeupSlotId === s.id),
    ap = aa.reduce((n, a) => n + (a.pages || 0), 0),
    at = aa.reduce((n, a) => n + (a.tests || 0), 0),
    cp = aa.reduce((n, a) => n + (a.completedPages || 0), 0),
    ct = aa.reduce((n, a) => n + (a.completedTests || 0), 0);
   return `<div class="item"><div class="row"><b>${days[s.day]} · زنگ ${fa((s.makeupIndex??0)+1)} · ${esc(s.subject)}</b><span class="pill" dir="ltr">${esc(s.start)}–${esc(s.end)}</span></div><div class="muted">${esc(activityLabel(s.type))} · ظرفیت ${fa(s.pages)} صفحه / ${fa(s.tests)} تست</div><div class="muted">تخصیص‌یافته: ${fa(ap)} صفحه و ${fa(at)} تست · انجام‌شده: ${fa(cp)} صفحه و ${fa(ct)} تست</div><div class="actions"><button class="btn alt sm" data-assign="${attr(s.id)}">تخصیص خودکار عقب‌ماندگی</button><button class="btn red sm" data-del-slot="${attr(s.id)}">حذف زنگ جبرانی</button></div></div>`
  }).join('') : '<div class="empty">هنوز زنگ جبرانی ساخته نشده است.</div>'
 }

async function loadSettings() {
  let s = await setting();
  setCalSystem(s.calendarSystem);
  paintCalChoice();
  savedProgramStart=s.startDate||localDate();
  $('sStartDate').value = savedProgramStart;
  $('sGoal').value = s.goal || '';
  if ($('sFocusGoal')) $('sFocusGoal').value = String(s.focusGoalMinutes || focusGoal || 90);
  setCapCfg(s);
  if ($('sPresetPages')) $('sPresetPages').value = String(capCfg.pagesPer75);
  if ($('sPresetTests')) $('sPresetTests').value = String(capCfg.testsPer75);
  applyTheme(s.theme || getSavedTheme() || 'dark');
  $('themeSelect').value = getSavedTheme() === 'system' ? 'system' : document.documentElement.dataset.theme;
  const currentMakeups=(await all('slots')).filter(x=>x.isMakeup&&slotActiveOn(x,localDate()));
  let html = '';
  for (let d = 0; d < 7; d++) {
   html += `<section class="item" style="margin:12px 0"><b>${days[d]}</b><div class="grid daily-config-grid">`;
   for (let i = 0; i < 3; i++) {
    let c = currentMakeups.find(x=>x.day===d&&x.makeupIndex===i) || makeupConfig(s, d, i),
     prefix = `mkcfg-${d}-${i}`;
    html += `<div class="card" style="padding:12px"><b>زنگ جبرانی ${fa(i+1)}</b><div class="field"><label for="${prefix}-subject">درس</label><input id="${prefix}-subject" value="${esc(c.subject)}" placeholder="مثلاً فیزیک"></div><div class="field"><label for="${prefix}-type">نوع فعالیت</label><select id="${prefix}-type"><option value="مطالعه" ${c.type==='مطالعه'?'selected':''}>مطالعه</option><option value="تست" ${c.type==='تست'?'selected':''}>تست</option></select></div><div class="grid"><div class="field"><label for="${prefix}-start">شروع</label><input type="time" id="${prefix}-start" value="${esc(c.start)}"></div><div class="field"><label for="${prefix}-end">پایان</label><input type="time" id="${prefix}-end" value="${esc(c.end)}"></div></div><div class="grid"><div class="field"><label for="${prefix}-pages">ظرفیت صفحه</label><input type="number" min="0" step="1" id="${prefix}-pages" value="${Number(c.pages)||0}"></div><div class="field"><label for="${prefix}-tests">ظرفیت تست</label><input type="number" min="0" step="1" id="${prefix}-tests" value="${Number(c.tests)||0}"></div></div></div>`;
   }
   html += '</div></section>';
  }
  document.querySelectorAll('.daily-makeup-form').forEach(el=>el.replaceChildren());
  $('makeupDaySettings').innerHTML = html;
  for(let d=0;d<7;d++) {
   const host=document.querySelector(`[data-daily-makeup="${d}"]`);
   const form=$(`mkcfg-${d}-0-subject`)?.closest('section');
   if(host&&form) {const grid=form.querySelector('.grid');host.querySelector('.daily-makeup-form').appendChild(grid);form.remove();}
  }
  await renderDailyMakeups();
 }

function paintCalChoice() {
  const jal = $('calJalali'), greg = $('calGregorian');
  if (!jal || !greg) return;
  jal.classList.toggle('active', calSystem === 'jalali');
  greg.classList.toggle('active', calSystem === 'gregorian');
  if ($('calNote')) $('calNote').textContent = calSystem === 'jalali'
   ? 'همهٔ تاریخ‌ها شمسی نمایش داده می‌شوند؛ داده‌ها در پس‌زمینه میلادی ذخیره می‌شوند تا هیچ سابقه‌ای جابه‌جا نشود.'
   : 'تاریخ‌ها میلادی نمایش داده می‌شوند؛ ذخیره‌سازی همچنان میلادی است و تغییر تقویم هیچ سابقه‌ای را جابه‌جا نمی‌کند.'
 }

async function chooseCalSystem(v) {
  setCalSystem(v);
  paintCalChoice();
  const old = await setting();
  await put('settings', { ...old, id: old.id || 'main', calendarSystem: calSystem });
  if ($('headerDate')) $('headerDate').textContent = dateLabel(localDate());
  if ($('toolbarDate')) $('toolbarDate').textContent = dateLabel(localDate());
  if ($('todayText')) $('todayText').textContent = dateLabel(selectedDate);
  await render();
  await renderCalendar();
  notify(calSystem === 'jalali' ? 'تقویم روی شمسی تنظیم شد.' : 'تقویم روی میلادی تنظیم شد.');
 }

async function saveSettings() {
  let old = await setting(),
   makeupSlotsByDay = {};
  for (let d = 0; d < 7; d++) {
   makeupSlotsByDay[d] = [];
   for (let i = 0; i < 3; i++) {
    let prefix = `mkcfg-${d}-${i}`,
     c = {
      subject: $(prefix + '-subject').value.trim(),
      type: $(prefix + '-type').value,
      start: $(prefix + '-start').value,
      end: $(prefix + '-end').value,
      pages: Number($(prefix + '-pages').value),
      tests: Number($(prefix + '-tests').value)
     };
    if(c.type==='مطالعه')c.tests=0;else c.pages=0;
    if (!validWholeCount(c.pages) || !validWholeCount(c.tests)) return notify(`ظرفیت صفحه و تست زنگ ${i+1} روز ${days[d]} باید عدد صحیح نامنفی باشد.`);
    if (c.subject && (!validTimeRange(c.start, c.end) || (!c.pages && !c.tests))) return notify(`تنظیمات زنگ ${i+1} روز ${days[d]} ناقص است؛ ساعت معتبر و ظرفیت مثبت وارد کن.`);
    makeupSlotsByDay[d].push(c);
   }
  }
  let requestedStart = $('sStartDate').value || old.startDate || localDate();
  if (!validISODate(requestedStart)) return notify('تاریخ شروع برنامه معتبر نیست.');
  const capP = Number($('sPresetPages')?.value), capT = Number($('sPresetTests')?.value);
  clearFieldErrors(document.getElementById('settingsRules'));
  if ($('sPresetPages') && (!Number.isInteger(capP) || capP < 1 || capP > 200)) {
   return fieldError('sPresetPages', 'ظرفیت پیش‌فرض صفحه باید عددی صحیح بین ۱ و ۲۰۰ باشد (مقدار فعلی: ' + fa(capP || 0) + ').');
  }
  if ($('sPresetTests') && (!Number.isInteger(capT) || capT < 0 || capT > 100)) {
   return fieldError('sPresetTests', 'ظرفیت پیش‌فرض تست باید عددی صحیح بین ۰ و ۱۰۰ باشد (مقدار فعلی: ' + fa(capT || 0) + ').');
  }
  const goalRaw = Number($('sFocusGoal')?.value);
  if ($('sFocusGoal') && (!Number.isInteger(goalRaw) || goalRaw < 5 || goalRaw > 600)) {
   return fieldError('sFocusGoal', 'هدف دقیقهٔ مفید باید عددی صحیح بین ۵ و ۶۰۰ باشد (مقدار فعلی: ' + fa(goalRaw || 0) + ').');
  }
  setFocusGoal(Number.isInteger(goalRaw) && goalRaw >= 5 ? goalRaw : (old.focusGoalMinutes || 90));
  let s = {
   ...old,
   id: 'main',
   focusGoalMinutes: Number.isInteger(goalRaw) && goalRaw >= 5 ? goalRaw : (old.focusGoalMinutes || 90),
   presetPagesPer75: Number.isInteger(capP) && capP > 0 ? capP : (old.presetPagesPer75 || 10),
   presetTestsPer75: Number.isInteger(capT) && capT >= 0 ? capT : (old.presetTestsPer75 ?? 3),
   theme: getSavedTheme() || 'dark',
   goal: $('sGoal').value,
   startDate: requestedStart,
   makeupCount: 3,
   makeupByDay: {
    0: 3,
    1: 3,
    2: 3,
    3: 3,
    4: 3,
    5: 3,
    6: 3
   },
   makeupSlotsByDay,
   priority: 'oldest',
   carry: 'oldFirst',
   change: 'future',
   updatedAt: Date.now()
  };
  await put('settings', s);
  clearDrafts('s');clearDrafts('mkcfg-');
  setCapCfg(s);
  let rg = range90();
  if (selectedCalendarDate < rg.start || selectedCalendarDate > rg.end) selectedCalendarDate = rg.start;
  monthCursor = new Date(selectedCalendarDate + 'T12:00:00');
  await renderMakeups();
  await renderCalendar();
  await render();
  notify(`تنظیمات ذخیره شد؛ هدف روزانه ${fa(focusGoal)} دقیقهٔ مفید.`);
 }

function calendarSlots(slots,records,date){
 const byId=new Map(records.filter(r=>r.date===date).map(r=>[r.slotId,r]));
 return slotsForDate(slots,records,date).map(s=>{
  const r=byId.get(s.id);return r?.slotSnapshot?{...s,...r.slotSnapshot,id:s.id,subject:r.subject||r.slotSnapshot.subject||s.subject,type:r.type||s.type,pages:r.plannedPages??r.slotSnapshot.pages??s.pages,tests:r.plannedTests??r.slotSnapshot.tests??s.tests}:s;
 });
}
function slotCompleted(slot,rec,mistakes,planned,date){
 if(slot.type!=='مرور')return rec?.status==='done';
 const tasks=reviewAssignment(slot,mistakes,planned,date);
 return tasks.length>0&&tasks.every(m=>(m.history||[]).some(h=>h.reviewSlotId===slot.id&&h.reviewDate===date&&h.kind==='review-correct'));
}
function calendarState(date,planned,records,mistakes){
 if(date>=localDate()||!planned.length)return 'neutral';
 const byId=new Map(records.filter(r=>r.date===date).map(r=>[r.slotId,r]));
 const done=planned.every(s=>{
  if(s.type!=='مرور')return byId.get(s.id)?.status==='done';
  const tasks=reviewAssignment(s,mistakes,planned,date);
  return tasks.every(m=>(m.history||[]).some(h=>h.reviewSlotId===s.id&&h.reviewDate===date&&h.kind==='review-correct'));
 });
 return done?'complete':'partial';
}
async function calendarActionSlot(id,date){
 const [slots,records]=await Promise.all([all('slots'),all('records')]);
 return calendarSlots(slots,records,date).find(s=>s.id===id);
}
let calendarRenderId=0;
async function renderCalendar() {
  await refreshResourceContext();
  const requestId=++calendarRenderId;
  let [records, slots, mistakes, testRuns] = await Promise.all(['records','slots','mistakes','testRuns'].map(all)),
   today = localDate(),
   range = range90(),
   cells = [],
   label = '',
   daysInMonth = 0,
   offset = 0;

  if (calSystem === 'gregorian') {
   const y = monthCursor.getFullYear(),
    m = monthCursor.getMonth();
   label = formatGregorian(localDate(new Date(y, m, 1)), { style: 'month-year' });
   const first = new Date(y, m, 1);
   offset = (first.getDay() + 1) % 7;
   daysInMonth = new Date(y, m + 1, 0).getDate();
   for (let d = 1; d <= daysInMonth; d++) cells.push({ iso: localDate(new Date(y, m, d)), num: d });
  } else {
   const j = isoJalali(localDate(monthCursor)),
    rg = jalaliMonthRange(j.jy, j.jm);
   label = J_MONTHS[j.jm - 1] + ' ' + faNum(j.jy);
   offset = rg.offset;
   daysInMonth = rg.length;
   for (let d = 1; d <= daysInMonth; d++) cells.push({ iso: jalaliISO(j.jy, j.jm, d), num: d });
  }

  $('monthLabel').textContent = label;

  let html = days.map(d => `<div class="stats" style="text-align:center;font-size:11px">${d}</div>`).join('');
  for (let i = 0; i < offset; i++) html += '<div class="cal-pad"></div>';

  for (const cell of cells) {
   const dt = cell.iso,
    inRange = dt >= range.start && dt <= range.end,
    dayRecords = records.filter(r => r.date === dt),
    planned = calendarSlots(slots, records, dt),
    state = calendarState(dt,planned,records,mistakes),
    isToday = dt === today;
   html += `<button class="daybtn ${dt === selectedCalendarDate ? 'active' : ''} ${isToday ? 'today' : ''}" data-date="${dt}" data-state="${state}" aria-pressed="${dt===selectedCalendarDate}" title="${esc(dateLabel(dt))} · ${state==='complete'?'برنامه کامل انجام شده':state==='partial'?'برنامه کامل انجام نشده':'آینده یا بدون برنامه'}" ${(inRange || dayRecords.length) ? '' : 'disabled'} style="min-width:0;opacity:${(inRange || dayRecords.length)?1:.35};border:${dt === selectedCalendarDate ? '2px solid #b79bff' : '1px solid transparent'}">${faNum(cell.num)}</button>`
  }
  if(requestId!==calendarRenderId)return;
  $('monthGrid').innerHTML = html;
  $('calendarWeekStrip').innerHTML = days.map((d, i) => {
   let dt = new Date(selectedCalendarDate + 'T12:00:00');
   dt.setDate(dt.getDate() - dayIndex(selectedCalendarDate) + i);
   let ds = localDate(dt),
    rg = range90(),
    ok = (ds >= rg.start && ds <= rg.end) || records.some(r => r.date === ds),
    num = calSystem === 'gregorian' ? dt.getDate() : isoJalali(ds).jd;
   return `<button class="daybtn ${ds===selectedCalendarDate?'active':''}" data-date="${ds}" data-state="${calendarState(ds,calendarSlots(slots,records,ds),records,mistakes)}" aria-pressed="${ds===selectedCalendarDate}" title="${esc(dateLabel(ds))}" ${ok?'':'disabled'}>${d}<small>${faNum(num)}</small></button>`
  }).join('');
  const date=selectedCalendarDate,planned=calendarSlots(slots,records,date),map=new Map(records.filter(r=>r.date===date).map(r=>[r.slotId,r]));
  $('calendarDayProgram').dataset.date=date;
  $('calendarDayTitle').textContent=dateLabel(date)+` · ${fa(planned.filter(s=>slotCompleted(s,map.get(s.id),mistakes,planned,date)).length)} از ${fa(planned.length)} زنگ کامل`;
  const main=planned.filter(s=>!s.isMakeup),makeups=planned.filter(s=>s.isMakeup);
  const opened=new Set([...$('calendarDayProgram').querySelectorAll('details.calendar-slot-detail[open]')].map(el=>el.dataset.detailKey));
  const calendarCard=slot=>{const key=date+'_'+slot.id,r=map.get(slot.id),done=slotCompleted(slot,r,mistakes,planned,date);return `<details class="calendar-slot-detail" data-detail-key="${attr(key)}" ${opened.has(key)?'open':''}><summary><b>${esc(slot.subject)} · ${esc(activityLabel(slot.type))}</b><span dir="ltr">${esc(slot.start)}–${esc(slot.end)}</span><small>${slot.isMakeup?'جبرانی · ':''}${done?'کامل':r?.status==='partial'?'نیمه‌کاره':r?'انجام‌نشده':'ثبت نشده'} · ${slot.pages?fa(slot.pages)+' صفحه':slot.tests?fa(slot.tests)+' تست':'بدون ظرفیت عددی'}</small></summary>${slotHTML(slot,r,mistakes,planned,testRuns,date)}</details>`;};
  $('calendarMainSlots').innerHTML=main.length?main.map(calendarCard).join(''):'<div class="empty">برای این روز زنگ اصلی ثبت نشده است.</div>';
  $('calendarMakeupSlots').innerHTML=makeups.length?makeups.map(calendarCard).join(''):'<div class="empty">برای این روز زنگ جبرانی ثبت نشده است.</div>';
  if(window.ARASH_SYS)window.ARASH_SYS.enhance();
 }

function range90() {
  let candidate = savedProgramStart,
   s = validISODate(candidate) ? candidate : (validISODate(selectedCalendarDate) ? selectedCalendarDate : localDate()),
   a = new Date(s + 'T12:00:00'),
   b = new Date(a);
  b.setDate(b.getDate() + 89);
  return {
   start: s,
   end: localDate(b)
  }
 }

async function buildReport() {
 let start = weekStart($('reportDate').value || localDate());
 $('reportDate').value = start;
 const wEnd = new Date(start + 'T12:00:00');
 wEnd.setDate(wEnd.getDate() + 6);
 if ($('reportDateFa')) $('reportDateFa').textContent = `هفتهٔ ${dShort(start)} تا ${dShort(localDate(wEnd))}${calSystem === 'gregorian' ? '' : ' (شمسی)'}`;

 let slots = await all('slots'),
  records = await all('records'),
  mistakes = await all('mistakes'),
  rows = [],
  maxCols = 0,
  tot = {
   pages: 0,
   pagesPlan: 0,
   tests: 0,
   testsPlan: 0,
   focus: 0,
   doneSlots: 0,
   partialSlots: 0,
   allSlots: 0,
   activeDays: 0
  };

 for (let i = 0; i < 7; i++) {
  let dt = new Date(start + 'T12:00:00');
  dt.setDate(dt.getDate() + i);
  let date = localDate(dt),
   di = dayIndex(date),
   arr = slots.filter(s => s.day === di && slotActiveOn(s, date)).map(s => ({
    ...s
   })),
   seen = new Set(arr.map(s => s.id));
  for (let r of records.filter(x => x.date === date && x.slotSnapshot && !seen.has(x.slotId))) {
   arr.push({
    ...r.slotSnapshot,
    id: r.slotId,
    subject: r.subject || r.slotSnapshot.subject,
    type: r.type || r.slotSnapshot.type
   });
   seen.add(r.slotId)
  }
  arr.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  maxCols = Math.max(maxCols, arr.length);
  let dayHas = false;
  for (let s of arr) {
   const rec = records.find(x => x.slotId === s.id && x.date === date),
    activity=chartActivityTotals(rec?[rec]:[]),
    p = activity.pages,
    t = activity.tests,
    cp = Number(s.capacityPages != null ? s.capacityPages : s.pages) || 0,
    ct = Number(s.capacityTests != null ? s.capacityTests : s.tests) || 0,
    f = focusMsOf(rec);
   tot.pages += p;
   tot.tests += t;
   tot.focus += f;
   tot.allSlots++;
   if (cp > 0) tot.pagesPlan += cp;
   if (ct > 0) tot.testsPlan += ct;
   /* همان تعریفی که میز کار و نمودارها دارند: status === 'done'
      (پیش‌تر گزارش هر رکورد نیمه‌کاره را هم «انجام‌شده» می‌شمرد) */
   if (slotCompleted(s,rec,mistakes,arr,date)) { tot.doneSlots++; dayHas = true }
   else if (reportRecordHasProgress(rec)) { tot.partialSlots++; dayHas = true }
  }
  if (dayHas) tot.activeDays++;
  rows.push({
   date,
   day: days[di],
   arr
  })
 }

 const empty = tot.allSlots === 0;
 if ($('reportSummary')) {
  const pct = tot.pagesPlan ? Math.round(tot.pages / tot.pagesPlan * 100) : 0;
  const chips = [
   [`${fa(tot.pages)}${tot.pagesPlan ? ' از ' + fa(tot.pagesPlan) : ''}`, 'صفحه'],
   [`${fa(tot.tests)}${tot.testsPlan ? ' از ' + fa(tot.testsPlan) : ''}`, 'تست'],
   [`${fa(Math.round(tot.focus / 60000))}′`, 'دقیقهٔ مفید'],
   [`${fa(tot.doneSlots)} از ${fa(tot.allSlots)}`, 'زنگ کامل'],
   [fa(tot.partialSlots), 'زنگ نیمه‌کاره'],
   [`${fa(tot.activeDays)} از ۷`, 'روز فعال'],
   [`${fa(pct)}٪`, 'پوشش ظرفیت']
  ];
  let mk = 0,
   mc = 0;
  for (const m of mistakes) {
   const at = Number(m.createdAt) || 0;
   const md = at ? localDate(new Date(at)) : '';
   if (md >= start && md <= localDate(wEnd)) {
    mk++;
    if (m.status === 'correct') mc++
   }
  }
  chips.push([fa(mk), 'اشتباه ثبت‌شده']);
  chips.push([fa(mc), 'اشتباه اصلاح‌شده']);
  $('reportSummary').innerHTML = `<div class="report-summary">${chips.map(([v, l]) => `<div class="rs-chip${v === '۰' ? ' zero' : ''}"><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
 }

 if (empty) {
  $('reportTable').innerHTML = '<div class="empty">برای این هفته هیچ زنگی در برنامه نیست. اول در «برنامهٔ هفتگی» یا «تنظیمات → برنامه‌ریزی» زنگ‌ها را بساز.<br><br><button class="btn sm" data-goto="plan">رفتن به برنامهٔ هفتگی</button></div>';
  return
 }

 const faCells = (s, date) => {
  const rec = records.find(x => x.slotId === s.id && x.date === date),
   p = Number(rec && rec.pages) || 0,
   t = Number(rec && rec.tests) || 0,
   cp = Number(s.capacityPages != null ? s.capacityPages : s.pages) || 0,
   ct = Number(s.capacityTests != null ? s.capacityTests : s.tests) || 0,
   f = focusMsOf(rec),
   has = reportRecordHasProgress(rec),
   full = (cp > 0 ? p >= cp : false) || (ct > 0 ? t >= ct : false) || (!cp && !ct && has && t > 0);
  const cls = has ? 'good' : 'bad';
  return `<td class="${cls}"><b>${esc(s.subject)}</b></td>`;
 };

 let head = '<tr><th>روز</th>' + Array.from({
  length: maxCols
 }, (_, i) => `<th>زنگ ${fa(i + 1)}</th>`).join('') + '</tr>';
 let body = rows.map(day => {
  let cells = Array.from({
   length: maxCols
  }, (_, i) => {
   let s = day.arr[i];
   if (!s) return '<td class="muted">—</td>';
   return faCells(s, day.date)
  }).join('');
  return `<tr><th><button type="button" class="report-day" data-report-day="${day.date}" title="برنامهٔ این روز">${day.day}<br><small>${dShort(day.date)}</small></button></th>${cells}</tr>`
 }).join('');
 $('reportTable').innerHTML = `<table><thead>${head}</thead><tbody>${body}</tbody></table>`
}

async function exportBackup() {
  let data = {
   app: 'ARASH Pro',
   version: 2,
   createdAt: new Date().toISOString(),
   stores: {}
  };
  for (let s of stores) data.stores[s] = await all(s);
  /* اثر انگشت تازه: SHA-256 روی JSON با کلیدهای مرتب (تغییر ترتیب کلیدها
     دیگر فایل را «دست‌کاری‌شده» نشان نمی‌دهد) */
  let envelope = {
   ...data,
   checksum: await fingerprint(data)
  };
  /* (H7) خروجی بدون محافظت، در دست هر کسی که فایل را بگیرد خواناست.
     پیش‌فرض پیشنهادی: رمزدار. انتخاب با کاربر است. */
  let out = envelope, suffix = '';
  if (window.ARASHUI) {
   const withPass = await ask('پشتیبان را با رمز محافظت کنم؟\n\nبدون رمز، هر کسی این فایل را باز کند همهٔ سوابق را می‌خواند.', {
    title: 'خروجی پشتیبان',
    confirm: 'با رمز',
    cancel: 'بدون رمز'
   });
   if (withPass) {
    const pw = await askInput('یک رمز برای این فایل بگذار (حداقل ۸ نویسه). این رمز را جایی نگه دار؛ اگر گم شود بازیابی ممکن نیست.', '');
    if (pw === null) return notify('خروجی لغو شد.', 'warn');
    if (String(pw).length < 8) return notify('رمز کوتاه‌تر از ۸ نویسه بود؛ خروجی لغو شد.', 'danger');
    try {
     const enc = await window.ARASH_SYS.encryptBackup(JSON.stringify(envelope), String(pw));
     out = { app: 'ARASH Pro', version: 3, encrypted: true, createdAt: new Date().toISOString(), checksum: checksum(JSON.stringify(envelope)), ...enc };
     suffix = '_ramz';
    } catch (e) {
     return notify('ساخت نسخهٔ رمزدار ناموفق بود: ' + e.message, 'danger');
    }
   } else {
    notify('پشتیبان بدون رمز ساخته شد؛ آن را جای امن نگه دار.', 'warn', 4000);
   }
  }
  let blob = new Blob([JSON.stringify(out, null, 2)], {
    type: 'application/json'
   }),
   url = URL.createObjectURL(blob),
   a = document.createElement('a');
  a.href = url;
  a.download = 'ARASH_backup_' + localDate() + suffix + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500)
 }

async function checkStorage() {
  let el = $('storageStatus');
  if (!navigator.storage) {
   el.textContent = 'این مرورگر نمی‌تواند وضعیت نگهداری پایدار را گزارش کند.';
   return
  }
  try {
   let p = await navigator.storage.persisted();
   el.textContent = p ? 'نگهداری پایدار فعال است؛ ولی پاک‌کردن دستی دادهٔ مرورگر همچنان می‌تواند اطلاعات را حذف کند.' : 'نگهداری پایدار فعال نیست. با دکمهٔ زیر درخواست بده.'
  } catch (e) {
   el.textContent = 'وضعیت در دسترس نیست.'
  }
 }

async function requestPersistence() {
  if (!navigator.storage?.persist) return notify('این نسخهٔ Chrome از درخواست نگهداری پایدار اطلاعات پشتیبانی نمی‌کند.');
  try {
   let ok = await navigator.storage.persist();
   $('storageStatus').textContent = ok ? 'کروم نگهداری پایدار را قبول کرد؛ ولی پاک‌کردن دستی دادهٔ مرورگر همچنان اطلاعات را حذف می‌کند.' : 'کروم اجازهٔ نگهداری پایدار نداد؛ پشتیبان JSON را مرتب بگیر.'
  } catch (e) {
   notify('درخواست ناموفق بود: ' + e.message, 'danger')
  }
 }

async function importBackup() {
  let f = $('importFile').files[0];
  if (!f) return notify('ابتدا فایل پشتیبان را انتخاب کن.');
  try {
   let data = JSON.parse(await f.text());
   /* (H7) فایل رمزدار: نسخهٔ ۳ */
   if (data && data.encrypted) {
    if (!window.ARASH_SYS) throw Error('لایهٔ رمزگشایی در دسترس نیست.');
    const pw = await askInput('این پشتیبان رمزدار است. رمز فایل را وارد کن.', '');
    if (pw === null) return notify('بازیابی لغو شد.');
    let plain;
    try { plain = await window.ARASH_SYS.decryptBackup(data, String(pw)); }
    catch (e) { throw Error('رمز درست نیست یا فایل آسیب دیده است.'); }
    data = JSON.parse(plain);
    notify('رمز درست بود؛ فایل باز شد.', 'success');
   }
   if (data.app !== 'ARASH Pro' || ![1, 2].includes(data.version) || !data.stores || !stores.slice(0, 5).every(s => Array.isArray(data.stores[s]))) throw Error('ساختار فایل معتبر نیست.');
   normalizeBackupStores(data);
   for (let s of stores) {
    if (data.version === 1 && s === 'allocations') data.stores[s] = [];
    if (!Array.isArray(data.stores[s])) throw Error('ساختار بخش «' + s + '» در فایل پشتیبان نامعتبر است.');
    let ids = new Set();
    for (let x of data.stores[s]) {
     if (!x || !validId(x.id) || ids.has(x.id)) throw Error('شناسهٔ یک رکورد نامعتبر یا تکراری است.');
     ids.add(x.id)
    }
   }
   if (data.version === 2 && !data.checksum) throw Error('فایل پشتیبان نسخهٔ ۲ اثر انگشت (checksum) ندارد.');
   validateBackupData(data);
   if (data.checksum) {
    let copy = {
     ...data
    };
    delete copy.checksum;
    if (!await verifyFingerprint(copy, data.checksum)) throw Error('بررسی سلامت فایل شکست خورد؛ ممکن است فایل تغییر کرده یا ناقص باشد.')
   }
   if (!await ask('بازیابی، اطلاعات فعلی را جایگزین می‌کند. ابتدا پشتیبان بگیر. ادامه می‌دهی؟')) return;
   await replaceAll(data);

   await render();
   await renderCalendar();
   notify('بازیابی با موفقیت انجام شد.', 'success')
  } catch (e) {
   notify('بازیابی ناموفق بود: ' + e.message, 'danger', 6000)
  }
 }

async function editSlot(id) {
  let s = await get('slots', id);
  if (!s) return;
  const resources = await all('resources'),allSlots=await all('slots'),nowDate=localDate();
  if(s.inactiveFrom&&s.inactiveFrom>nowDate){
   const pending=allSlots.find(x=>x.previousSlotId===s.id&&x.activeFrom===s.inactiveFrom)||allSlots.find(x=>x.id!==s.id&&x.activeFrom===s.inactiveFrom&&x.day===s.day&&x.start===s.start&&x.subject===s.subject&&(!x.inactiveFrom||x.inactiveFrom>x.activeFrom));
   if(pending)s=pending;
  }
  const todayHasRecord=(await all('records')).some(r=>r.slotId===s.id&&r.date===nowDate);
  const nextDate=new Date(nowDate+'T12:00:00');nextDate.setDate(nextDate.getDate()+1);
  const editDate=s.activeFrom>nowDate?s.activeFrom:todayHasRecord?localDate(nextDate):nowDate;
  const effectiveSlots=allSlots.filter(x=>slotActiveOn(x,editDate)).map(x=>({...x,activeFrom:undefined,inactiveFrom:undefined}));
  const TYPES = ['مطالعه', 'تست', 'مرور', 'نهایی', 'کلاس', 'برنامه شخصی'];
  const NONE = '__none__';
  if (!(window.ARASHUI && window.ARASHUI.form)) { notify('ویرایش در دسترس نیست.', 'danger'); return; }
  /* یک شیت، یک ذخیره — پیش‌تر هفت دیالوگ پشت‌سرهم بود */
  const res = await window.ARASHUI.form([
   { name: 'subject', label: 'نام درس', value: s.subject, placeholder: 'حسابان' },
   { name: 'type', label: 'نوع فعالیت', type: 'select', value: s.type, options: TYPES.map(t => ({ value: t, label: t })) },
   { name: 'start', label: 'شروع', type: 'time', value: s.start },
   { name: 'end', label: 'پایان', type: 'time', value: s.end },
   { name: 'pages', label: 'صفحات برنامه‌ریزی‌شده', type: 'number', value: s.pages || 0, min: 0 },
   { name: 'tests', label: 'تست‌های برنامه‌ریزی‌شده', type: 'number', value: s.tests || 0, min: 0 },
   {
    name: 'resourceId', label: 'منبع یا مبحث مرتبط', type: 'select', value: s.resourceId || NONE,
    options: [{ value: NONE, label: 'بدون منبع مرتبط' }].concat(resourceOrder(resources).filter(r=>r.subject===s.subject).map(r => ({ value: r.id, label: `${r.subject} · ${r.name}` })))
   }
  ], {
   title: 'ویرایش زنگ',
   onMount: dlg=>{
    const subject=dlg.querySelector('[name="subject"]'),select=dlg.querySelector('[name="resourceId"]');
    const refresh=()=>fillSubjectResources(select,subject.value,resources,NONE);
    subject.addEventListener('input',refresh);subject.addEventListener('change',refresh);const type=dlg.querySelector('[name=type]');
    const controls=()=>{dlg.querySelector('[name=pages]').closest('.field').hidden=type.value!=='مطالعه';dlg.querySelector('[name=tests]').closest('.field').hidden=!['تست','مرور'].includes(type.value);};
    type.addEventListener('change',()=>{refresh();controls();});refresh();controls();
   },
   message: `${days[s.day]} · اعمال از ${dateLabel(editDate)}؛ برنامه و عملکرد ثبت‌شدهٔ قبل از این تاریخ حفظ می‌شوند.`,
   confirm: 'ذخیرهٔ تغییرات',
   validate: (v) => {
    if (!v.subject.trim()) return 'نام درس نمی‌تواند خالی باشد.';
    if (!TYPES.includes(v.type)) return 'نوع فعالیت معتبر نیست.';
    if (!validTimeRange(v.start, v.end)) return 'بازهٔ زمانی معتبر نیست؛ پایان باید بعد از شروع و حداکثر ۴ ساعت بعد باشد.';
    if (s.isMakeup && clockMinutes(v.start)<Math.max(0,...allSlots.filter(x=>x.day===s.day&&!x.isMakeup&&slotActiveOn(x,localDate())).map(x=>clockMinutes(x.end)||0))) return 'زنگ جبرانی باید پس از زنگ‌های اصلی باشد.';
    if (hasOverlap(effectiveSlots, s.day, v.start, v.end, s.id)) return 'این بازهٔ زمانی با زنگ دیگری در همین روز تداخل دارد.';
    if ((v.type==='مطالعه'&&!validWholeCount(Number(v.pages))) || (['تست','مرور'].includes(v.type)&&!validWholeCount(Number(v.tests)))) return 'صفحه و تست باید عدد صحیح نامنفی باشند.';
    if (['مطالعه','تست','مرور'].includes(v.type) && !(Number(v.type==='مطالعه'?v.pages:v.tests)>0)) return 'ظرفیت متناسب با نوع فعالیت باید مثبت باشد.';
    const rid = v.resourceId === NONE ? null : v.resourceId;
    const target = rid ? resources.find(r => r.id === rid) : null;
    if (rid && !target) return 'منبع انتخاب‌شده معتبر نیست.';
    if (target && target.subject !== v.subject.trim()) return 'درس زنگ باید با درس منبع انتخاب‌شده یکسان باشد.';
    return null;
   }
  });
  if (!res) return;
  let subject = res.subject,
   type = res.type,
   start = res.start,
   end = res.end,
   pages = res.type === 'مطالعه' ? Number(res.pages) : 0,
   tests = ['تست','مرور'].includes(res.type) ? Number(res.tests) : 0,
   resourceId = res.resourceId === NONE ? null : res.resourceId;
  const now = localDate(),
   tomorrowDate = (() => {
    let d = new Date(now + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    return localDate(d)
   })();
  await ensurePastRecords();
  const hasTodayRecord=(await all('records')).some(r=>r.slotId===s.id&&r.date===now);
  const baseDate=hasTodayRecord?tomorrowDate:now;
  const effectiveFrom = s.activeFrom && s.activeFrom > baseDate ? s.activeFrom : baseDate;
  if (s.activeFrom && s.activeFrom > now) {
   await put('slots', {
    ...s,
    subject: subject.trim() || s.subject,
    resourceId,
    type,
    start,
    end,
    pages,
    tests,
    updatedAt: Date.now()
   });
  } else {
   const oldVersion = {
    ...s,
    inactiveFrom: effectiveFrom,
    updatedAt: Date.now()
   };
   const newVersion = {
    ...s,
    id: uid(),
    previousSlotId:s.id,
    subject: subject.trim() || s.subject,
    resourceId,
    type,
    start,
    end,
    pages,
    tests,
    createdAt: Date.now(),
    activeFrom: effectiveFrom,
    updatedAt: Date.now()
   };
   delete newVersion.inactiveFrom;delete newVersion.pastSeededThrough;
   await putMany('slots',[oldVersion,newVersion]);
  }
  await render();
  notify(`تغییرات ذخیره شد؛ اعمال از ${dateLabel(effectiveFrom)}.`,'success');
 }

async function editResource(id) {
  let r = await get('resources', id);
  if (!r) return;
  let subject = await askInput('درس', r.subject);
  if (subject === null) return;
  let name = await askInput('نام فصل / مبحث', r.name);
  if (name === null) return;
  let pagesRaw = await askInput('مجموع صفحات', r.pages);
  if (pagesRaw === null) return;
  let pages = Number(pagesRaw);
  if (!validWholeCount(pages)) return notify('تعداد صفحات باید عدد صحیح و غیرمنفی باشد.');
  let testsRaw = await askInput('مجموع تست‌ها', r.tests);
  if (testsRaw === null) return;
  let tests = Number(testsRaw);
  if (!validWholeCount(tests)) return notify('تعداد تست‌ها باید عدد صحیح و غیرمنفی باشد.');
  await put('resources', {
   ...r,
   subject: subject.trim() || r.subject,
   name: name.trim() || r.name,
   pages,
   tests,
   updatedAt: Date.now()
  });
  await render()
 }


function mistakeTrendHTML(mistakes, slots) {
 const dates = Array.from({length:chartRange},(_,i)=>{const d=new Date(); d.setDate(d.getDate()-chartRange+1+i);return localDate(d)});
 const events = mistakes.flatMap(m=>(m.history||[]).filter(h=>['test-slot-error','review-wrong'].includes(h.kind)).map(h=>({...h,subject:m.subject,slotId:h.sourceSlotId||h.reviewSlotId||m.sourceSlotId})));
 if(!events.length) return '<div class="empty">— · هنوز خطایی برای نمودار ثبت نشده است.</div>';
 const groups = [...new Set(events.map(e=>e.subject+'|'+(e.slotId||'')))];
 return groups.map(key=>{const sep=key.indexOf('|'), subject=key.slice(0,sep), id=key.slice(sep+1), slot=slots.find(s=>s.id===id); const series=dates.map(d=>events.filter(e=>e.subject===subject&&(e.slotId||'')===id&&localDate(new Date(e.at))===d).length);return chartCard(esc(subject),slot?esc(days[slot.day]+' · '+slot.start):'بدون زنگ مرتبط',chartLine(series,'chart-line-a',{labels:dates.map(dShort)})+`<div class="chart-meta">${fa(series.reduce((a,b)=>a+b,0))} خطا در ${fa(chartRange)} روز</div>`)}).join('');
}
$('addManualBacklog').onclick = async () => {
 const v = await window.ARASHUI.form([{name:'subject',label:'درس'},{name:'type',label:'نوع تکلیف',type:'select',value:'مطالعه',options:[{value:'مطالعه',label:'مطالعه'},{value:'تست',label:'تست'}]},{name:'count',label:'ظرفیت باقی‌مانده',type:'number',min:1},{name:'date',label:'تاریخ تکلیف',type:'date',value:localDate(new Date(Date.now()-86400000))}],{title:'عقب‌ماندگی دستی',validate:v=>!String(v.subject||'').trim()||!Number.isInteger(Number(v.count))||Number(v.count)<1||!validISODate(v.date)||v.date>=localDate()?'درس، تعداد مثبت و تاریخ گذشته لازم است.':null});
 if(!v)return; const cfg=await setting(); await put('settings',{...cfg,id:'main',manualBacklog:[...(cfg.manualBacklog||[]),{id:uid(),subject:v.subject.trim(),type:v.type,count:Number(v.count),date:v.date,createdAt:Date.now()}]}); await render();
};
// تمام تنظیمات جبرانی در برنامه؛ دکمه‌های اصلی همان شناسه‌ها را حفظ می‌کنند.
const makeupSettings = $('makeupDaySettings').closest('.card');
$('plan').appendChild(makeupSettings);makeupSettings.hidden=true;
const saveMakeupButton = document.createElement('button'); saveMakeupButton.className='btn'; saveMakeupButton.textContent='ذخیرهٔ تنظیمات جبرانی'; saveMakeupButton.onclick=saveSettings; makeupSettings.appendChild(saveMakeupButton);
const makeupManagement = $('makeupList').parentElement.parentElement;
$('plan').appendChild(makeupManagement);makeupManagement.hidden=true;
$('modeStatus').textContent = demoMode ? 'حالت آزمایشی' : 'حالت واقعی';

$('modeHelp').textContent = demoMode ? 'دادهٔ نمونه در یک پایگاه‌دادهٔ جداگانه فعال است؛ دادهٔ واقعی تو دست‌نخورده مانده.' : 'پایگاه‌دادهٔ اصلی تو فعال است؛ دادهٔ آزمایشی جدا نگه‌داری می‌شود.';

/* چیپ فضای کاری فقط در حالت آزمایشی دیده می‌شود؛ در حالت واقعی حذف شد */
if ($('workspaceChip')) { $('workspaceChip').textContent = demoMode ? 'فضای آزمایشی · دادهٔ نمونه' : ''; $('workspaceChip').hidden = !demoMode }

$('switchLive').onclick = () => {
  if (safeStorage.setItem('arash-mode', 'live')) location.reload();
  else notify('تغییر فضا به اجازهٔ ذخیره‌سازی مرورگر نیاز دارد؛ فضای فعلی باز می‌ماند.')
 };

$('switchDemo').onclick = () => {
  if (safeStorage.setItem('arash-mode', 'demo')) location.reload();
  else notify('تغییر فضا به اجازهٔ ذخیره‌سازی مرورگر نیاز دارد؛ فضای فعلی باز می‌ماند.')
 };

$('resetDemo').onclick = async () => {
  if (!demoMode) return notify('ابتدا وارد فضای آزمایشی شو.');
  if (!await ask('تمام داده‌های نمونه در فضای آزمایشی پاک شود؟ فضای واقعی تغییری نمی‌کند.')) return;
  for (const st of stores) await clear(st);
  await seedDemoData();
  await render();
  await renderCalendar();
  notify('اطلاعات فضای آزمایشی پاک‌سازی شد.');
 };

document.querySelectorAll('[data-jump]').forEach(b => b.onclick = () => showPage(b.dataset.jump));

$('themeToggle').onclick = toggleTheme;
if ($('toolbarTheme')) $('toolbarTheme').onclick = toggleTheme;


// ترجیحات بصری فقط روی همین دستگاه؛ بدون تغییر رکوردها یا مهاجرت داده.
let savedProgramStart='';
const DRAFT_KEY=demoMode?'arash-form-drafts-demo':'arash-form-drafts-live';
let restoredDrafts=[];try{restoredDrafts=JSON.parse(sessionStorage.getItem(DRAFT_KEY)||'[]');}catch{}
const draftFields=new Map(Array.isArray(restoredDrafts)?restoredDrafts.filter(x=>Array.isArray(x)&&x.length===2):[]);
const draftSelector='#sGoal,#sStartDate,#sFocusGoal,#sPresetPages,#sPresetTests,[id^="mkcfg-"],#pDay,#pSubject,#pResource,#pType,#pStart,#pEnd,#pPages,#pTests,#rSubject,#rName,#rPages,#rTests,#mSubject,#mChapter,#mNumber,#mSourceSlot';
function persistDrafts(){try{sessionStorage.setItem(DRAFT_KEY,JSON.stringify([...draftFields]));}catch{}}
function restoreDraftFields(){for(const [id,value]of draftFields){const el=$(id);if(el)el.value=value;}fillSubjectResources($('pResource'),$('pSubject').value,resourceContext.resources);const chosen=draftFields.get('pResource');if(chosen&&[...$('pResource').options].some(o=>o.value===chosen))$('pResource').value=chosen;}
function clearDrafts(prefix=''){for(const id of draftFields.keys())if(!prefix||id.startsWith(prefix))draftFields.delete(id);persistDrafts();}
document.addEventListener('input',e=>{if(e.target.matches?.(draftSelector)){draftFields.set(e.target.id,e.target.value);persistDrafts();}});
document.addEventListener('change',e=>{if(e.target.matches?.(draftSelector)){draftFields.set(e.target.id,e.target.value);persistDrafts();}});
window.addEventListener('beforeunload',e=>{if(draftFields.size){e.preventDefault();e.returnValue='';}});
function updateCapacityFields(){
 const type=$('pType')?.value;
 for(const [id,show]of [['pPages',type==='مطالعه'],['pTests',['تست','مرور'].includes(type)]])if($(id))$(id).closest('.field').hidden=!show;
}
$('pType').addEventListener('change',updateCapacityFields);
const themeSystemOption=new Option('مطابق تنظیم دستگاه','system');$('themeSelect').appendChild(themeSystemOption);
const visualCard=document.createElement('div');visualCard.className='card visual-preferences';
visualCard.innerHTML='<h3>آرامش بصری</h3><div class="field"><label for="visualEffects">میزان جلوه‌ها</label><select id="visualEffects"><option value="subtle">ظریف و متعادل</option><option value="reduced">کاهش حرکت و شفافیت</option></select></div><div class="field"><label for="quietFocus">نمای خلوت هنگام تمرکز</label><select id="quietFocus"><option value="off">نمای عادی</option><option value="on">کاهش تأکید بخش‌های فرعی</option></select></div><p class="muted">تنظیم کاهش حرکت دستگاه همیشه رعایت می‌شود. این انتخاب‌ها روی عملکرد و سوابق اثری ندارند.</p>';
$('settingsAppearance').appendChild(visualCard);
function applyVisualPreferences(){
 document.documentElement.dataset.effects=safeStorage.getItem('arash-effects')==='reduced'?'reduced':'subtle';
 document.documentElement.dataset.quietFocus=safeStorage.getItem('arash-quiet-focus')==='on'?'on':'off';
 $('visualEffects').value=document.documentElement.dataset.effects;$('quietFocus').value=document.documentElement.dataset.quietFocus;
}
$('visualEffects').onchange=e=>{safeStorage.setItem('arash-effects',e.target.value);applyVisualPreferences();};
$('quietFocus').onchange=e=>{safeStorage.setItem('arash-quiet-focus',e.target.value);applyVisualPreferences();};
applyVisualPreferences();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(getSavedTheme()==='system')applyTheme('system');});

$('themeSelect').onchange = e => saveTheme(e.target.value);

$('applyPresetSchedule').onclick = applyPresetSchedule;

$('addSlot').onclick = addSlot;

$('addMakeup').onclick = addMakeup;

$('addResource').onclick = addResource;

$('addMistake').onclick = addMistake;

$('saveSettings').onclick = saveSettings;

$('defaults').onclick = async () => {
  if (await ask('تنظیمات فعلی با مقادیر پیش‌فرض جایگزین شود؟')) {
   await put('settings', {
    id: 'main',
    goal: '',
    startDate: localDate(),
    makeupCount: 3,
    priority: 'oldest',
    carry: 'oldFirst',
    change: 'future'
   });
   await loadSettings()
  }
 };

$('persistBtn').onclick = requestPersistence;

$('exportBtn').onclick = exportBackup;

$('importBtn').onclick = importBackup;



if ($('calJalali')) $('calJalali').onclick = () => chooseCalSystem('jalali');
if ($('calGregorian')) $('calGregorian').onclick = () => chooseCalSystem('gregorian');

$('makeReport').onclick = buildReport;
$('reportDate').addEventListener('change', () => { buildReport() });
document.addEventListener('click', (e) => {
 const d = e.target.closest('[data-report-day]');
 if (d) { selectedCalendarDate = d.dataset.reportDay; monthCursor=new Date(selectedCalendarDate+'T12:00:00'); showPage('calendar'); return }
 const g = e.target.closest('[data-goto]');
 if (g) { if(g.dataset.goto==='mistakes'&&g.closest('#calendarDayProgram'))selectedDate=selectedCalendarDate; showPage(g.dataset.goto); }
});

$('printReport').onclick = () => window.print();

function shiftMonth(delta) {
  if (calSystem === 'gregorian') {
   monthCursor.setMonth(monthCursor.getMonth() + delta);
   renderCalendar();
   return
  }
  const j = isoJalali(localDate(monthCursor)),
   n = addJalaliMonths(j.jy, j.jm, delta);
  monthCursor = new Date(jalaliISO(n.jy, n.jm, 1) + 'T12:00:00');
  renderCalendar()
 }

$('prevMonth').onclick = () => shiftMonth(-1);

$('nextMonth').onclick = () => shiftMonth(1);

$('thisMonth').onclick = () => {
  let rg = range90(),
   today = localDate();
  selectedCalendarDate = today < rg.start ? rg.start : today > rg.end ? rg.end : today;
  monthCursor = new Date(selectedCalendarDate + 'T12:00:00');
  renderCalendar()
 };

$('wipeBtn').onclick = async () => {
  if (await ask('تمام اطلاعات آرش در این مرورگر برای همیشه حذف می‌شود. مطمئنی؟', { title: 'حذف همهٔ داده‌ها', danger: true, confirm: 'حذف می‌کنم', cancel: 'منصرف شدم' }) && await ask('تأیید نهایی: همهٔ برنامه‌ها، منابع، سوابق و اشتباهات حذف شوند؟', { title: 'تأیید نهایی', danger: true, confirm: 'بله، همه را حذف کن', cancel: 'نه' })) {
   for (let s of stores) await clear(s);
   await render();
   notify('اطلاعات حذف شد.', 'success')
  }
 };

document.addEventListener('click', async e => {
  let b = e.target.closest('button');
  if (!b) return;
  const actionDate=b.closest('#calendarDayProgram')?.dataset.date||selectedDate;
  if (b.dataset.settingsPage) {
   showPage(b.dataset.settingsPage);
   return;
  }
  if (b.id === 'finalizeDay') {
   await finalizeDay();
   return;
  }
  if (b.dataset.finalComplete) {
   await completeFinalBacklog(b.dataset.finalComplete);
   return;
  }
  if (b.hasAttribute('data-save-makeup-day')) {await saveMakeupDay(Number(b.dataset.saveMakeupDay));return;}
  if (b.dataset.editSlot) await editSlot(b.dataset.editSlot);
  if (b.dataset.editResource) await editResource(b.dataset.editResource);
  if (b.dataset.delSlot) await deleteWithConfirm('slots', b.dataset.delSlot, 'این زنگ از برنامهٔ هفتگی حذف شود؟ سوابق موجود حفظ می‌شوند.');
  if (b.dataset.delResource) {
   let rr = await get('resources', b.dataset.delResource),
    used = (await all('records')).some(x => x.subject === rr?.subject);
   await deleteWithConfirm('resources', b.dataset.delResource, used ? 'این منبع سابقهٔ فعالیت دارد. فقط تعریف منبع حذف می‌شود و سوابق می‌مانند. ادامه می‌دهی؟' : 'این منبع حذف شود؟');
  }
  if (b.dataset.capacity) {
   await suggestCapacity(b.dataset.capacity, b.dataset.sug);
   return;
  }
  if(b.dataset.focusSlot){const el=$('dashboard').querySelector(`[data-record="${CSS.escape(b.dataset.focusSlot)}"]`);if(el){el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.effects==='reduced'?'auto':'smooth'});el.focus({preventScroll:true});}return;}
  if (b.dataset.timerStart) {
   await startTimer(b.dataset.timerStart,actionDate);
   return;
  }
  if (b.dataset.record) {
   let s = await calendarActionSlot(b.dataset.record,actionDate);
   if (s) await record(s,null,actionDate)
  }
  if (b.dataset.testSubmit) {
   let s = await calendarActionSlot(b.dataset.testSubmit,actionDate);
   if (s) await submitTestSession(s,actionDate)
  }
  if (b.dataset.testEdit) {
   let s = await calendarActionSlot(b.dataset.testEdit,actionDate);
   if (s) await editTestSession(s,actionDate)
  }
  if (b.dataset.assign) await assignMakeup(b.dataset.assign,actionDate);
  if (b.dataset.correct || b.dataset.wrong) {
   let m = await get('mistakes', b.dataset.correct || b.dataset.wrong);
   if (m) await reviewAction(m, !!b.dataset.correct, b.dataset.reviewSlot || null,actionDate)
  }
  if (b.dataset.date) {
   selectedCalendarDate = b.dataset.date;
   await renderCalendar();
  }
 });

/* ============================================================
   زمان‌سنج تمرکز (Focus Timer)
   - در localStorage نگه‌داری می‌شود تا با بستن برنامه از دست نرود
   - وقفهٔ خودکار بعد از ۵ دقیقه بی‌تحرکی یا پنهان‌شدن صفحه
   ============================================================ */
const TIMER_KEY = 'arash-timer';
const IDLE_LIMIT = 5 * 60 * 1000;

let timerState = readTimer();
let timerTick = null;

function readTimer() {
  try {
    const raw = safeStorage.getItem(TIMER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function writeTimer(t) {
  if (t) safeStorage.setItem(TIMER_KEY, JSON.stringify(t));
  else safeStorage.removeItem(TIMER_KEY);
  timerState = t;
}
function timerIsFor(slotId, workDate = selectedDate) {
  return !!timerState && timerState.slotId === slotId && timerState.date === workDate;
}
function timerElapsedMs(t = timerState) {
  if (!t) return 0;
  const now = Date.now();
  const paused = (t.pausedMs || 0) + (t.pauseStartedAt ? now - t.pauseStartedAt : 0);
  return Math.max(0, now - t.startedAt - paused);
}
function formatClock(ms) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = n => String(n).padStart(2, '0');
  return faNum((h ? h + ':' : '') + pad(m) + ':' + pad(s));
}
function focusBar() { return $('focusBar'); }

function paintTimer() {
  const bar = focusBar();
  if (!bar) return;
  if (!timerState) {
    bar.hidden = true;
    document.body.classList.remove('focus-mode');
    document.body.classList.remove('timer-active');
    return;
  }
  bar.hidden = false;
  document.body.classList.add('timer-active');
  /* نوشتن فقط در صورت تغییر: هر ثانیه DOM بی‌دلیل بازنویسی نمی‌شود */
  const setText = (id, val) => { const el = $(id); if (el && el.textContent !== val) el.textContent = val; };
  setText('focusSubject', timerState.subject || 'در حال تمرکز');
  setText('focusClock', formatClock(timerElapsedMs()));
  const paused = !!timerState.pauseStartedAt;
  setText('focusPause', paused ? 'ادامه' : 'مکث');
  setText('focusNote', paused
    ? (timerState.pauseReason === 'idle' ? 'وقفهٔ خودکار (بی‌تحرکی)' : 'در وقفه')
    : 'در حال تمرکز روی ' + (timerState.subject || 'این زنگ'));
}

function startTicking() {
  if (timerTick) return;
  timerTick = setInterval(() => {
    if (!timerState) return;
    if (!timerState.pauseStartedAt && Date.now() - (timerState.lastActivity || timerState.startedAt) > IDLE_LIMIT) {
      pauseTimer('idle');
      notify('۵ دقیقه بی‌تحرک بودی؛ تایمر خودکار در وقفه رفت. با «ادامه» برگرد.');
    }
    paintTimer();
  }, 1000);
}

async function startTimer(slotId, workDate = selectedDate) {
  if (timerState && (timerState.slotId !== slotId || timerState.date !== workDate))
    return notify('یک تایمر دیگر در حال اجراست. اول آن را تمام کن.');
  if (timerState && timerState.slotId === slotId) return focusBar().scrollIntoView({ block: 'nearest' });
  const slot = await calendarActionSlot(slotId,workDate);
  if (!slot) return notify('این زنگ پیدا نشد.');
  if (slot.type === 'مرور') return notify('برای زنگ مرور، تایمر معنا ندارد؛ نتیجه از طریق تست‌ها ثبت می‌شود.');
  writeTimer({
    slotId,
    date: workDate,
    subject: slot.subject,
    startedAt: Date.now(),
    pausedMs: 0,
    pauseStartedAt: null,
    pauses: [],
    lastActivity: Date.now()
  });
  paintTimer();
  startTicking();
  await render();
}

function pauseTimer(reason) {
  if (!timerState || timerState.pauseStartedAt) return;
  timerState.pauseStartedAt = Date.now();
  timerState.pauseReason = reason || 'manual';
  writeTimer(timerState);
  paintTimer();
}
function resumeTimer() {
  if (!timerState || !timerState.pauseStartedAt) return;
  const ms = Date.now() - timerState.pauseStartedAt;
  timerState.pausedMs = (timerState.pausedMs || 0) + ms;
  timerState.pauses = [...(timerState.pauses || []), { at: timerState.pauseStartedAt, ms, reason: timerState.pauseReason || 'manual' }];
  timerState.pauseStartedAt = null;
  timerState.pauseReason = null;
  timerState.lastActivity = Date.now();
  writeTimer(timerState);
  paintTimer();
}

async function stopTimer() {
  if (!timerState) return;
  const effectiveMs = timerElapsedMs();
  const focusedMs = Date.now() - timerState.startedAt;
  const payload = {
    startedAt: timerState.startedAt,
    focusedMs,
    effectiveMs,
    pauses: timerState.pauses || []
  };
  const slotId = timerState.slotId;
  const timerDate = timerState.date;
  if (effectiveMs < 60 * 1000) {
    if (!await ask('کمتر از یک دقیقه تمرکز ثبت شده است. تایمر لغو شود؟')) return;
    writeTimer(null); paintTimer(); await render();
    return;
  }
  const slot = await calendarActionSlot(slotId,timerDate);
  if (!slot) { notify('این زنگ پیدا نشد؛ زمان ثبت نشد.'); return; }
  if (slot.type === 'مرور') { notify('زنگ مرور با تایمر ثبت نمی‌شود.'); return; }
  if (!await ask(`تایمر بسته شود؟\n\nزمان مفید: ${fa(Math.round(effectiveMs / 60000))} دقیقه\nاکنون مقدار انجام‌شده را ثبت می‌کنیم.`)) return;
  pauseTimer('recording');
  const saved=await record(slot,payload,timerDate);
  if(saved){writeTimer(null);paintTimer();clearInterval(timerTick);timerTick=null;}
  else notify('جلسهٔ تمرکز حفظ شد و در مکث است؛ برای ادامه یا ثبت دوباره از نوار تمرکز استفاده کن.','info',5500);
}

async function restoreTimer() {
  if (!timerState) return;
  if (!timerState.startedAt) { writeTimer(null); return; }
  startTicking();
  paintTimer();
  if (timerState.date && timerState.date !== selectedDate) {
    // تایمر از روز دیگری مانده؛ حواس کاربر را جمع می‌کنیم
    notify(`یک تایمر باز از ${dShort(timerState.date)} مانده است. آن را تمام کن یا لغو کن.`);
  }
  if (timerState.hiddenAt) {
    const away = Date.now() - timerState.hiddenAt;
    if (away > IDLE_LIMIT) pauseTimer('idle');
    timerState.hiddenAt = null;
    writeTimer(timerState);
  }
}

/* --- فعالیت کاربر برای تشخیص بی‌تحرکی --- */
['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev =>
  document.addEventListener(ev, () => {
    if (!timerState || timerState.pauseStartedAt) return;
    timerState.lastActivity = Date.now();
    safeStorage.setItem(TIMER_KEY, JSON.stringify(timerState));
  }, { passive: true })
);
document.addEventListener('visibilitychange', () => {
  if (!timerState) return;
  if (document.visibilityState === 'hidden') {
    timerState.hiddenAt = Date.now();
    writeTimer(timerState);
  } else {
    const away = timerState.hiddenAt ? Date.now() - timerState.hiddenAt : 0;
    timerState.hiddenAt = null;
    if (away > IDLE_LIMIT) {
      timerState.pausedMs = (timerState.pausedMs || 0) + away;
      timerState.pauses = [...(timerState.pauses || []), { at: Date.now() - away, ms: away, reason: 'background' }];
    }
    timerState.lastActivity = Date.now();
    writeTimer(timerState);
    paintTimer();
  }
});
window.addEventListener('beforeunload', () => { if (timerState) writeTimer(timerState); });

/* --- دکمه‌های نوار تمرکز --- */
if ($('focusPause')) $('focusPause').addEventListener('click', () => {
  if (!timerState) return;
  timerState.pauseStartedAt ? resumeTimer() : pauseTimer('manual');
});
if ($('focusStop')) $('focusStop').addEventListener('click', async e => { e.preventDefault(); await stopTimer(); });
if ($('focusCancel')) $('focusCancel').addEventListener('click', async () => {
  if (!timerState) return;
  if (!await ask('تایمر بدون ثبت زمان لغو شود؟')) return;
  writeTimer(null); paintTimer(); clearInterval(timerTick); timerTick = null; await render();
});


(async () => {
  /* اگر تبی دیگر پایگاه‌داده را ارتقا دهد، این تب باید صریح بگوید، نه ساکت بماند */
  window.addEventListener('arash-db-closed', () => {
   if (window.ARASH_SYS && window.ARASH_SYS.errorScreen) {
    window.ARASH_SYS.errorScreen('نسخهٔ برنامه در تبی دیگر به‌روزرسانی شد و این تب از پایگاه‌داده جدا شد. صفحه را دوباره باز کن تا داده‌هایت تازه شوند.', {
     title: 'اتصال پایگاه‌داده بسته شد'
    });
   }
  });
  try {
   try { await ARASH.ready(); }
   catch (dbErr) {
    /* پیش‌تر فقط یک توست ۲٫۸ ثانیه‌ای می‌آمد و اپ بی‌داده و بی‌پیام می‌ماند */
    if (window.ARASH_SYS && window.ARASH_SYS.errorScreen) {
     window.ARASH_SYS.errorScreen(dbErr && dbErr.message ? dbErr.message : 'دسترسی به پایگاه‌داده ممکن نشد.', { title: 'پایگاه‌داده باز نشد' });
    }
    throw dbErr;
   }
   try {
    const bootSettings = await setting();
    setCalSystem(bootSettings.calendarSystem);
    setFocusGoal(bootSettings.focusGoalMinutes);
    setCapCfg(bootSettings);
    paintCalChoice();
   } catch (e) { setCalSystem('jalali') }
   if (demoMode) await seedDemoData();
   let initialCfg = await setting();
   applyTheme(initialCfg.theme || getSavedTheme() || 'dark');
   let preSlots = (await all('slots')).filter(x => !x.isMakeup);
   if (preSlots.length === 0) {
    for (let slot of buildPresetSlots(setCapCfg(initialCfg))) await put('slots', slot);
    await put('settings', {
     ...initialCfg,
     id: 'main',
     weeklyPresetVersion: 1,
     weeklyPresetAppliedAt: Date.now()
    });
    $('presetScheduleStatus').textContent = 'برنامهٔ هفتگی به‌صورت خودکار اضافه شد.';
   } else if (initialCfg.weeklyPresetVersion) {
    $('presetScheduleStatus').textContent = 'برنامهٔ هفتگی ذخیره‌شدهٔ تو فعال است. برای جایگزینی، دکمهٔ «بارگذاری برنامهٔ آماده» را بزن.';
   } else {
    $('presetScheduleStatus').textContent = 'زنگ‌های فعلی حفظ شده‌اند؛ برنامهٔ جدید فقط با تأیید تو اعمال می‌شود.';
   }
   // عقب‌ماندگی بدون ساخت رکورد عملکرد محاسبه می‌شود.
   let cfg = await setting(),
    rgStart = cfg.startDate || localDate(),
    rgEnd = new Date(rgStart + 'T12:00:00');
   rgEnd.setDate(rgEnd.getDate() + 89);
   if (selectedCalendarDate < rgStart || selectedCalendarDate > localDate(rgEnd)) selectedCalendarDate = rgStart;
   monthCursor = new Date(selectedCalendarDate + 'T12:00:00');
   $('headerDate').textContent = dateLabel(localDate());
   $('toolbarDate').textContent = dateLabel(localDate());
   $('dashboardDate').value = selectedDate;
   $('dashboardDate').addEventListener('change', async e => {
    if (e.target.value) {
     selectedDate = e.target.value;
     await render()
    }
   });
   $('todayText').textContent = dateLabel(selectedDate);
   if ($('dashboardDate')) $('dashboardDate').value = selectedDate;
   $('reportDate').value = weekStart(localDate());
   await render();
   await renderCalendar();
   restoreTimer();
   await checkStorage();
   /* آدرس، منبع حقیقت صفحه است: اگر کاربر با #charts وارد شد، همان صفحه باز شود */
   const startPage = pageFromHash();
   if (startPage && startPage !== 'dashboard') showPage(startPage, { silent: true });
  } catch (e) {
   const fatal = !document.querySelector('.page.active .card');
   if (fatal && window.ARASH_SYS && window.ARASH_SYS.errorScreen) {
    window.ARASH_SYS.errorScreen(e && e.message ? e.message : String(e));
   } else {
    notify('خطا در راه‌اندازی: ' + (e && e.message ? e.message : String(e)), 'danger', 6000);
   }
  }
 })();
})();
