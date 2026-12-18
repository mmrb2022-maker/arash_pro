/*!
 * ARASH Pro — data.js
 * لایهٔ داده: IndexedDB + منطق دامنه (بدون هیچ وابستگی به DOM)
 * نسخهٔ ۱٫۰
 */
(() => {
 'use strict';

const safeStorage = {
  getItem(key) {
   try {
    return window.localStorage.getItem(key)
   } catch (e) {
    return null
   }
  },
  setItem(key, value) {
   try {
    window.localStorage.setItem(key, String(value));
    return true
   } catch (e) {
    return false
   }
  },
  removeItem(key) {
   try {
    window.localStorage.removeItem(key);
    return true
   } catch (e) {
    return false
   }
  }
 };

const demoMode = (safeStorage.getItem('arash-mode') || 'live') === 'demo';

const DB = demoMode ? 'ARASH_PRO_DEMO_DB' : 'ARASH_PRO_DB',
  VER = 4,
  stores = ['slots', 'resources', 'records', 'mistakes', 'settings', 'allocations', 'finalizations', 'testRuns'];

let db = null;

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)),
  days = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

/* ============================================================
   تقویم جلالی (هجری شمسی) — الگوریتم خیامی/بیرشک، بدون وابستگی
   همهٔ کلیدهای ذخیره‌سازی ISO میلادی می‌مانند؛ این توابع فقط نمایش.
   ============================================================ */
const J_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

function faNum(n) {
  return String(n).replace(/[0-9]/g, c => FA_DIGITS[+c])
 }
function jDiv(a, b) { return ~~(a / b) }
function jMod(a, b) { return a - ~~(a / b) * b }

function jalCal(jy, withoutLeap) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  let bl = breaks.length,
   gy = jy + 621,
   leapJ = -14,
   jp = breaks[0],
   jm, jump, leap, leapG, march, n, i;
  if (jy < jp || jy >= breaks[bl - 1]) throw new Error('سال جلالی نامعتبر: ' + jy);
  for (i = 1; i < bl; i += 1) {
   jm = breaks[i];
   jump = jm - jp;
   if (jy < jm) break;
   leapJ = leapJ + jDiv(jump, 33) * 8 + jDiv(jMod(jump, 33), 4);
   jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + jDiv(n, 33) * 8 + jDiv(jMod(n, 33) + 3, 4);
  if (jMod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  leapG = jDiv(gy, 4) - jDiv((jDiv(gy, 100) + 1) * 3, 4) - 150;
  march = 20 + leapJ - leapG;
  if (!withoutLeap) {
   if (jump - n < 6) n = n - jump + jDiv(jump + 4, 33) * 33;
   leap = jMod(jMod(n + 1, 33) - 1, 4);
   if (leap === -1) leap = 4;
  }
  return { leap: leap, gy: gy, march: march }
 }

function g2d(gy, gm, gd) {
  let d = jDiv((gy + jDiv(gm - 8, 6) + 100100) * 1461, 4) + jDiv(153 * jMod(gm + 9, 12) + 2, 5) + gd - 34840408;
  return d - jDiv(jDiv(gy + 100100 + jDiv(gm - 8, 6), 100) * 3, 4) + 752
 }
function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + jDiv(jDiv(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  let i = jDiv(jMod(j, 1461), 4) * 5 + 308,
   gd = jDiv(jMod(i, 153), 5) + 1,
   gm = jMod(jDiv(i, 153), 12) + 1,
   gy = jDiv(j, 1461) - 100100 + jDiv(8 - gm, 6);
  return { gy: gy, gm: gm, gd: gd }
 }
function j2d(jy, jm, jd) {
  let r = jalCal(jy, true);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - jDiv(jm, 7) * (jm - 7) + jd - 1
 }
function d2j(jdn) {
  let gy = d2g(jdn).gy,
   jy = gy - 621,
   r = jalCal(jy, false),
   jdn1f = g2d(gy, 3, r.march),
   k = jdn - jdn1f,
   jm, jd;
  if (k >= 0) {
   if (k <= 185) {
    jm = 1 + jDiv(k, 31);
    jd = jMod(k, 31) + 1;
    return { jy: jy, jm: jm, jd: jd }
   }
   k -= 186;
  } else {
   jy -= 1;
   k += 179;
   if (r.leap === 1) k += 1;
  }
  jm = 7 + jDiv(k, 30);
  jd = jMod(k, 30) + 1;
  return { jy: jy, jm: jm, jd: jd }
 }

function isLeapJalaliYear(jy) { return jalCal(jy, false).leap === 0 }
function jMonthLength(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isLeapJalaliYear(jy) ? 30 : 29
 }
function isoJalali(iso) {
  let [gy, gm, gd] = String(iso).slice(0, 10).split('-').map(Number);
  return d2j(g2d(gy, gm, gd))
 }
function jalaliISO(jy, jm, jd) {
  let g = d2g(j2d(jy, jm, jd)),
   p = n => String(n).padStart(2, '0');
  return `${g.gy}-${p(g.gm)}-${p(g.gd)}`
 }
function addJalaliMonths(jy, jm, delta) {
  let total = jy * 12 + (jm - 1) + delta;
  return { jy: Math.floor(total / 12), jm: (jMod(total, 12)) + 1 }
 }
/* دامنهٔ کامل یک ماه جلالی به تاریخ ISO */
function jalaliMonthRange(jy, jm) {
  let start = jalaliISO(jy, jm, 1),
   len = jMonthLength(jy, jm),
   end = jalaliISO(jy, jm, len);
  return { start: start, end: end, length: len, offset: dayIndex(start) }
 }

/* ---------- قالب‌بندی نمایشی ---------- */
function formatJalali(iso, opts = {}) {
  let j = isoJalali(iso),
   wd = opts.weekday ? days[dayIndex(iso)] + ' ' : '',
   head = faNum(j.jd) + ' ' + J_MONTHS[j.jm - 1];
  if (opts.style === 'short') return head
  if (opts.style === 'month-year') return J_MONTHS[j.jm - 1] + ' ' + faNum(j.jy)
  if (opts.style === 'numeric') return faNum(j.jy) + '/' + faNum(String(j.jm).padStart(2, '0')) + '/' + faNum(String(j.jd).padStart(2, '0'))
  return wd + head + ' ' + faNum(j.jy)
 }
function formatGregorian(iso, opts = {}) {
  let [gy, gm, gd] = String(iso).slice(0, 10).split('-').map(Number),
   G_MONTHS = ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
   wd = opts.weekday ? days[dayIndex(iso)] + ' ' : '',
   head = faNum(gd) + ' ' + G_MONTHS[gm - 1];
  if (opts.style === 'short') return head
  if (opts.style === 'month-year') return G_MONTHS[gm - 1] + ' ' + faNum(gy)
  if (opts.style === 'numeric') return faNum(gy) + '/' + faNum(String(gm).padStart(2, '0')) + '/' + faNum(String(gd).padStart(2, '0'))
  return wd + head + ' ' + faNum(gy)
 }
function formatDate(iso, system, opts = {}) {
  if (!iso) return '';
  return (system === 'gregorian' ? formatGregorian : formatJalali)(iso, opts)
 }

function localDate(d = new Date()) {
  let x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return x.toISOString().slice(0, 10)
 }

function dayIndex(date) {
  return (new Date(date + 'T12:00:00').getDay() + 1) % 7
 }

function openDB() {
  return new Promise((res, rej) => {
   let r = indexedDB.open(DB, VER);
   r.onupgradeneeded = () => {
    let d = r.result;
    for (let s of stores)
     if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, {
      keyPath: 'id'
     });
   };
   r.onsuccess = () => res(r.result);
   r.onerror = () => rej(r.error)
  })
 }

function tx(store, mode = 'readonly') {
  return db.transaction(store, mode).objectStore(store)
 }

/* (H3) کش خواندن: هر store یک‌بار از IndexedDB خوانده می‌شود و با هر نوشتن
   باطل می‌گردد. هیچ رکوردی تغییر نمی‌کند؛ فقط اسکن تکراری حذف می‌شود. */
const _readCache = new Map();
function invalidateCache(s) {
  if (s) _readCache.delete(s); else _readCache.clear()
 }

function all(s) {
  if (_readCache.has(s)) return Promise.resolve(_readCache.get(s).slice());
  return new Promise((res, rej) => {
   let r = tx(s).getAll();
   r.onsuccess = () => {
    _readCache.set(s, r.result);
    res(r.result.slice())
   };
   r.onerror = () => rej(r.error)
  })
 }

function get(s, id) {
  return new Promise((res, rej) => {
   let r = tx(s).get(id);
   r.onsuccess = () => res(r.result);
   r.onerror = () => rej(r.error)
  })
 }

function put(s, v) {
  return new Promise((res, rej) => {
   let r = tx(s, 'readwrite').put(v);
   r.onsuccess = () => { invalidateCache(s); res(v) };
   r.onerror = () => rej(r.error)
  })
 }

function del(s, id) {
  return new Promise((res, rej) => {
   let r = tx(s, 'readwrite').delete(id);
   r.onsuccess = () => { invalidateCache(s); res() };
   r.onerror = () => rej(r.error)
  })
 }

function clear(s) {
  return new Promise((res, rej) => {
   let r = tx(s, 'readwrite').clear();
   r.onsuccess = () => { invalidateCache(s); res() };
   r.onerror = () => rej(r.error)
  })
 }

async function setting() {
  return await get('settings', 'main') || {
   id: 'main',
   goal: '',
   startDate: localDate(),
   makeupCount: 3,
   priority: 'oldest',
   carry: 'oldFirst',
   change: 'future'
  }
 }

function dayCounts(s) {
  return days.map(() => 3)
 }

function defaultMakeupSlot(day, index) {
  const starts = [
   ['20:00', '21:30', '23:00'],
   ['20:00', '21:30', '23:00'],
   ['20:00', '21:30', '23:00'],
   ['20:00', '21:30', '23:00'],
   ['20:00', '21:30', '23:00'],
   ['20:00', '21:30', '23:00'],
   ['20:00', '21:30', '23:00']
  ];
  const st = starts[day][index],
   mins = clockMinutes(st) + 75,
   end = ((mins % (1440) + 1440) % 1440),
   time = String(Math.floor(end / 60)).padStart(2, '0') + ':' + String(end % 60).padStart(2, '0');
  return {
   subject: '',
   type: 'مطالعه',
   start: st,
   end: time,
   pages: 0,
   tests: 0
  }
 }

function makeupConfig(settings, day, index) {
  return settings.makeupSlotsByDay?.[day]?.[index] || defaultMakeupSlot(day, index)
 }

function checksum(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
   h ^= text.charCodeAt(i);
   h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
 }

function clockMinutes(value) {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
 }

function validTimeRange(start, end) {
  const a = clockMinutes(start),
   b = clockMinutes(end);
  return a !== null && b !== null && a !== b;
 }

function validWholeCount(value) {
  return Number.isFinite(Number(value)) && Number.isInteger(Number(value)) && Number(value) >= 0;
 }

function hasOverlap(list, day, start, end, excludeId = null) {
  const a = clockMinutes(start),
   b = clockMinutes(end);
  if (a === null || b === null || a === b) return true;
  const week = 7 * 1440,
   candidateStart = day * 1440 + a,
   candidateEnd = day * 1440 + (b <= a ? b + 1440 : b),
   today = localDate();
  return list.some(x => {
   if (x.id === excludeId || !slotActiveOn(x, today) || !Number.isInteger(x.day) || x.day < 0 || x.day > 6) return false;
   const xs = clockMinutes(x.start),
    xe = clockMinutes(x.end);
   if (xs === null || xe === null || xs === xe) return false;
   const startAt = x.day * 1440 + xs,
    endAt = x.day * 1440 + (xe <= xs ? xe + 1440 : xe);
   return [-week, 0, week].some(shift => candidateStart < endAt + shift && candidateEnd > startAt + shift);
  });
 }

function slotActiveOn(slot, date) {
  const from = slot.activeFrom || (slot.createdAt ? localDate(new Date(slot.createdAt)) : null),
   until = slot.inactiveFrom || null;
  return (!from || from <= date) && (!until || date < until);
 }

const dailyParts = [
  ['05:15', '06:30'],
  ['06:45', '08:15'],
  ['08:30', '10:00'],
  ['10:30', '11:45'],
  ['12:00', '13:15'],
  ['13:15', '14:30'],
  ['15:30', '16:45'],
  ['17:00', '18:15'],
  ['18:45', '20:00'],
  ['20:15', '21:30'],
  ['21:45', '23:00'],
  ['23:10', '00:30']
 ];

const weeklyPreset = [
  ['فیزیک', 'فیزیک', 'هندسه', 'هندسه', 'سلامت', 'حسابان', 'گسسته', 'شیمی', 'زبان'],
  ['فیزیک#', 'فیزیک#', 'هندسه#', 'هندسه#', 'زبان#', 'هندسه', 'حسابان', 'حسابان', 'عربی'],
  ['حسابان#', 'حسابان#', 'عربی#', 'فیزیک', 'فیزیک', 'هندسه', 'گسسته', 'شیمی', 'فارسی'],
  ['شیمی#', 'شیمی#', 'فارسی#', 'فیزیک#', 'فیزیک#', 'فیزیک', 'فیزیک', 'شیمی', 'شیمی'],
  ['گسسته#', 'گسسته#', 'دینی#', 'فیزیک', 'فیزیک', 'شیمی', 'حسابان', 'حسابان', 'زبان'],
  ['حسابان#', 'حسابان#', 'شیمی#', 'شیمی#', 'شیمی', 'فیزیک', 'هندسه', 'گسسته', 'دینی'],
  ['حسابان', 'حسابان', 'نمازجمعه', 'شیمی', 'شیمی', 'حسابان', 'شیمی', 'فیزیک', 'فارسی']
 ];

/* ---------- ظرفیت پیش‌فرض زنگ‌ها ----------
   قاعدهٔ پایه: هر ۷۵ دقیقه ≈ ۱۰ صفحه و ۳ تست (قابل تغییر در تنظیمات) */
const CAP_DEFAULTS = { pagesPer75: 10, testsPer75: 3 };

function slotMinutes(start, end) {
  const a = clockMinutes(start), b = clockMinutes(end);
  return b > a ? b - a : 0
 }

function presetCapacity(start, end, cfg = {}) {
  const rawPages = cfg.pagesPer75 ?? cfg.presetPagesPer75,
   rawTests = cfg.testsPer75 ?? cfg.presetTestsPer75,
   pagesPer75 = Number(rawPages) > 0 ? Number(rawPages) : CAP_DEFAULTS.pagesPer75,
   testsPer75 = Number.isFinite(Number(rawTests)) && rawTests !== undefined && rawTests !== null && Number(rawTests) >= 0 ? Number(rawTests) : CAP_DEFAULTS.testsPer75,
   minutes = slotMinutes(start, end),
   ratio = minutes / 75,
   /* (I1) هر درس چگالی خودش را دارد: یک درس محاسباتی ۱۰ صفحه در ۷۵ دقیقه نمی‌خواند.
      نگاشت از تنظیمات می‌آید ({درس: ضریب})؛ پیش‌فرض ۱ = رفتار قبلی. */
   densityMap = cfg.density || cfg.subjectDensity || {},
   subject = cfg.subject,
   density = subject && Number.isFinite(Number(densityMap[subject])) && Number(densityMap[subject]) > 0 ? Number(densityMap[subject]) : 1;
  return {
   minutes,
   pages: Math.max(0, Math.round(ratio * pagesPer75 * density)),
   tests: Math.max(0, Math.round(ratio * testsPer75 * (density < 1 ? 1 : density)))
  }
 }

function buildPresetSlots(cfg = {}) {
  let out = [],
   batch = Date.now().toString(36);
  for (let day = 0; day < 7; day++) {
   for (let i = 0; i < 9; i++) {
    let raw = weeklyPreset[day][i],
     isClass = raw.endsWith('#'),
     subject = isClass ? raw.slice(0, -1) : raw,
     part = dailyParts[i + 2],
     type = subject === 'نمازجمعه' ? 'برنامه شخصی' : isClass ? 'کلاس' : 'مطالعه';
    let cap = (type === 'مطالعه' || type === 'تست') ? presetCapacity(part[0], part[1], { ...cfg, subject }) : { pages: 0, tests: 0 };
    out.push({
     id: `arash-weekly-v1-${batch}-${day}-${i+3}`,
     day,
     subject,
     resourceId: null,
     type,
     start: part[0],
     end: part[1],
     pages: type === 'تست' ? 0 : cap.pages,
     tests: cap.tests,
     createdAt: Date.now(),
     updatedAt: Date.now(),
     activeFrom: localDate(),
     preset: true,
     presetPart: i + 3
    });
   }
  }
  return out;
 }

function mistakeStateAt(m, cutoff = Infinity) {
  let errors = 1,
   firstTestEvent = true,
   reviewOpen = false,
   seen = false;
  const activeTestSources = new Set();
  for (const h of (m.history || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0))) {
   if ((h.at || 0) > cutoff) break;
   if (h.kind === 'test-slot-error') {
    seen = true;
    activeTestSources.add(String(h.sourceSlotId || '') + '|' + String(h.sourceDate || ''));
    if (firstTestEvent) firstTestEvent = false;
    else errors++;
   } else if (h.kind === 'test-slot-corrected') {
    seen = true;
    activeTestSources.delete(String(h.sourceSlotId || '') + '|' + String(h.sourceDate || ''));
   } else if (h.kind === 'review-correct') {
    seen = true;
    activeTestSources.clear();
    reviewOpen = false;
   } else if (h.kind === 'review-wrong') {
    seen = true;
    reviewOpen = true;
    errors++;
   }
  }
  const status = seen ? (activeTestSources.size || reviewOpen ? 'open' : 'correct') : (m.status || 'open');
  return {
   status,
   errors
  };
 }

async function autoAllocateBacklog(targetDate) {
  const allSlots = await all('slots'),
   allRecords = await all('records'),
   allAlloc = await all('allocations');
  const makeups = allSlots.filter(s => s.isMakeup && s.day === dayIndex(targetDate) && slotActiveOn(s, targetDate)).sort((a, b) => a.start.localeCompare(b.start));
  for (const mk of makeups) {
   const already = allAlloc.filter(a => a.makeupSlotId === mk.id && a.date === targetDate);
   let capP = Math.max(0, (mk.pages || 0) - already.reduce((n, a) => n + (a.pages || 0), 0));
   let capT = Math.max(0, (mk.tests || 0) - already.reduce((n, a) => n + (a.tests || 0), 0));
   if (!capP && !capT) continue;
   const sources = allRecords.filter(r => r.date < targetDate && !r.isMakeup && r.subject === mk.subject && !['کلاس', 'نهایی', 'برنامه شخصی'].includes(r.type)).sort((a, b) => a.date.localeCompare(b.date) || String(a.slotSnapshot?.start || '').localeCompare(String(b.slotSnapshot?.start || '')));
   for (const r of sources) {
    if (!capP && !capT) break;
    const rel = allAlloc.filter(a => a.sourceRecordId === r.id);
    const doneP = rel.reduce((n, a) => n + (a.completedPages || 0), 0),
     doneT = rel.reduce((n, a) => n + (a.completedTests || 0), 0);
    const reserved = rel.filter(a => a.date >= targetDate),
     resP = reserved.reduce((n, a) => n + Math.max(0, (a.pages || 0) - (a.completedPages || 0)), 0),
     resT = reserved.reduce((n, a) => n + Math.max(0, (a.tests || 0) - (a.completedTests || 0)), 0);
    const debtP = Math.max(0, (r.plannedPages ?? r.slotSnapshot?.pages ?? 0) - (r.pages || 0) - doneP - resP);
    const debtT = Math.max(0, (r.plannedTests ?? r.slotSnapshot?.tests ?? 0) - (r.tests || 0) - doneT - resT);
    const takeP = Math.min(capP, debtP),
     takeT = Math.min(capT, debtT);
    if (takeP || takeT) {
     const a = {
      id: uid(),
      sourceRecordId: r.id,
      makeupSlotId: mk.id,
      date: targetDate,
      subject: mk.subject,
      sourceDate: r.date,
      pages: takeP,
      tests: takeT,
      completedPages: 0,
      completedTests: 0,
      createdAt: Date.now(),
      autoCarry: true
     };
     await put('allocations', a);
     allAlloc.push(a);
     capP -= takeP;
     capT -= takeT;
    }
   }
  }
 }

function chartActivityTotals(rows) {
  return rows.reduce((a, r) => ({
   pages: a.pages + (Number(r.pages) || 0) + (Number(r.carriedPages) || 0) + (Number(r.makeupCompletedPages) || 0),
   tests: a.tests + (Number(r.tests) || 0) + (Number(r.carriedTests) || 0) + (Number(r.makeupCompletedTests) || 0)
  }), {
   pages: 0,
   tests: 0
  })
 }

function chartHeatmapActivity(rows) {
  return rows.reduce((n, r) => n + (Number(r.pages) || 0) + (Number(r.tests) || 0) + (Number(r.carriedPages) || 0) + (Number(r.carriedTests) || 0) + (Number(r.makeupCompletedPages) || 0) + (Number(r.makeupCompletedTests) || 0) + (r.checked ? 1 : 0), 0)
 }

function reportRecordHasProgress(r) {
  return !!r && (r.status === 'done' || !!r.checked || (Number(r.pages) || 0) > 0 || (Number(r.tests) || 0) > 0 || (Number(r.carriedPages) || 0) > 0 || (Number(r.carriedTests) || 0) > 0 || (Number(r.makeupCompletedPages) || 0) > 0 || (Number(r.makeupCompletedTests) || 0) > 0)
 }

function resourceProgressTotals(resource, records, allocations) {
  const rr = records.filter(x => x.resourceId === resource.id || (!x.resourceId && x.subject === resource.subject && x.chapter === resource.name));
  const ids = new Set(rr.map(x => x.id));
  return {
   pages: rr.reduce((n, x) => n + (Number(x.pages) || 0), 0) + allocations.filter(a => ids.has(a.sourceRecordId)).reduce((n, a) => n + (Number(a.completedPages) || 0), 0),
   tests: rr.reduce((n, x) => n + (Number(x.tests) || 0), 0) + allocations.filter(a => ids.has(a.sourceRecordId)).reduce((n, a) => n + (Number(a.completedTests) || 0), 0)
  }
 }

async function ensurePastRecords() {
  // Freeze only dates on which this exact plan version was active.
  const cfg = await setting(),
   start = cfg.startDate || localDate(),
   today = localDate(),
   slots = await all('slots'),
   existing = await all('records'),
   known = new Set(existing.map(r => r.id));
  for (const slot of slots) {
   const from = slot.activeFrom || (slot.createdAt ? localDate(new Date(slot.createdAt)) : start);
   const first = from > start ? from : start;
   let d = new Date(first + 'T12:00:00');
   while (localDate(d) < today) {
    const date = localDate(d),
     id = slot.id + '_' + date;
    if (dayIndex(date) === slot.day && slotActiveOn(slot, date) && !known.has(id)) {
     const rec = {
      id,
      date,
      slotId: slot.id,
      subject: slot.subject,
      resourceId: slot.resourceId || null,
      type: slot.type,
      isMakeup: !!slot.isMakeup,
      plannedPages: slot.pages || 0,
      plannedTests: slot.tests || 0,
      pages: 0,
      tests: 0,
      checked: false,
      status: 'missed',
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
      createdAt: Date.now(),
      updatedAt: Date.now(),
      autoMissedSnapshot: true
     };
     await put('records', rec);
     known.add(id);
    }
    d.setDate(d.getDate() + 1);
   }
  }
 }

function slotsForDate(slots, records, date) {
  let arr = slots.filter(s => s.day === dayIndex(date) && slotActiveOn(s, date)).map(s => ({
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
  return arr.sort((a, b) => a.start.localeCompare(b.start))
 }

function validISODate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  let d = new Date(v + 'T12:00:00');
  return !Number.isNaN(d.getTime()) && localDate(d) === v
 }

function weekStart(date) {
  let d = new Date(date + 'T12:00:00');
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  return localDate(d)
 }

function normalizeBackupStores(data) {
  if (!data || !data.stores) throw Error('Backup stores are missing.');
  for (const name of stores) {
   if (!Array.isArray(data.stores[name])) {
    if (['allocations', 'finalizations', 'testRuns'].includes(name)) data.stores[name] = [];
    else throw Error('Required backup section is missing: ' + name)
   }
  }
  return data
 }

function validateBackupData(data) {
  const dateOK = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(v + 'T12:00:00').getTime()) && localDate(new Date(v + 'T12:00:00')) === v,
   clockOK = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
   qtyOK = v => Number.isFinite(Number(v ?? 0)) && Number.isInteger(Number(v ?? 0)) && Number(v ?? 0) >= 0;
  for (const x of data.stores.slots) {
   if (!Number.isInteger(x.day) || x.day < 0 || x.day > 6 || !['مطالعه', 'تست', 'مرور', 'نهایی', 'کلاس', 'برنامه شخصی'].includes(x.type) || !clockOK(x.start) || !clockOK(x.end) || x.start === x.end || !qtyOK(x.pages) || !qtyOK(x.tests)) throw Error('A scheduled session has an invalid day, time, activity type or amount.')
  }
  for (const x of data.stores.resources) {
   if (typeof x.subject !== 'string' || !x.subject.trim() || typeof x.name !== 'string' || !x.name.trim() || !qtyOK(x.pages) || !qtyOK(x.tests)) throw Error('A resource or its page/test totals are invalid.')
  }
  for (const x of data.stores.records) {
   if (!dateOK(x.date) || typeof x.slotId !== 'string' || !x.slotId || !['done', 'partial', 'missed'].includes(x.status) || !qtyOK(x.pages) || !qtyOK(x.tests) || !qtyOK(x.carriedPages) || !qtyOK(x.carriedTests) || !qtyOK(x.makeupCompletedPages) || !qtyOK(x.makeupCompletedTests)) throw Error('An activity record has an invalid structure.')
  }
  for (const x of data.stores.mistakes) {
   if (typeof x.subject !== 'string' || !x.subject.trim() || typeof x.chapter !== 'string' || !x.chapter.trim() || !Number.isFinite(Number(x.number)) || Number(x.number) < 1 || !['open', 'correct'].includes(x.status)) throw Error('A mistake entry has invalid information.')
  }
  const recIds = new Set(data.stores.records.map(x => x.id)),
   slotMap = new Map(data.stores.slots.map(x => [x.id, x])),
   allocationTotals = new Map();
  for (const x of data.stores.allocations) {
   const target = slotMap.get(x.makeupSlotId);
   if (typeof x.sourceRecordId !== 'string' || !recIds.has(x.sourceRecordId) || typeof x.makeupSlotId !== 'string' || !target || !target.isMakeup || !dateOK(x.date) || dayIndex(x.date) !== target.day || !qtyOK(x.pages) || !qtyOK(x.tests) || !qtyOK(x.completedPages) || !qtyOK(x.completedTests) || Number(x.completedPages) > Number(x.pages) || Number(x.completedTests) > Number(x.tests)) throw Error('A make-up allocation is linked to an invalid record/session or exceeds its assigned amount.');
   const key = x.makeupSlotId + '|' + x.date,
    tot = allocationTotals.get(key) || {
     pages: 0,
     tests: 0
    };
   tot.pages += Number(x.pages) || 0;
   tot.tests += Number(x.tests) || 0;
   allocationTotals.set(key, tot)
  }
  for (const [key, tot] of allocationTotals) {
   const slotId = key.split('|')[0],
    target = slotMap.get(slotId);
   if (tot.pages > Number(target.pages || 0) || tot.tests > Number(target.tests || 0)) throw Error('Make-up allocations exceed the session capacity.')
  }
  return true
 }

async function seedDemoData() {
  const existing = await all('resources');
  if (existing.length) return;
  const chapters = [
   ['حسابان', 'تابع و نمودار', 537, 3300, 120, 480],
   ['حسابان', 'حد و پیوستگی', 0, 0, 0, 0],
   ['هندسه', 'ماتریس و تبدیل‌ها', 249, 1764, 80, 300],
   ['گسسته', 'شمارش و احتمال', 176, 1803, 60, 240],
   ['فیزیک', 'حرکت‌شناسی', 600, 4400, 210, 1050],
   ['شیمی', 'ساختار اتم و پیوند', 660, 3000, 190, 750]
  ];
  const bySubject = {};
  for (const [subject, name, pages, tests, doneP, doneT] of chapters) {
   if (!pages && !tests) continue;
   const r = {
    id: 'demo-res-' + Object.keys(bySubject).length,
    subject,
    name,
    pages,
    tests,
    createdAt: Date.now()
   };
   await put('resources', r);
   bySubject[subject] = r;
  }
  const start = new Date();
  start.setDate(start.getDate() - 13);
  const startDate = localDate(start);
  let slots = await all('slots');
  if (!slots.length) slots = buildPresetSlots();
  slots = slots.map((s, i) => {
   const r = bySubject[s.subject];
   let type = s.type,
    pages = 0,
    tests = 0;
   if (type !== 'کلاس' && type !== 'برنامه شخصی') {
    const core = ['حسابان', 'هندسه', 'گسسته', 'فیزیک', 'شیمی'].indexOf(s.subject);
    const n = core >= 0 ? (s.day + core) % 4 : (s.day + i) % 5;
    if (n === 0) {
     type = 'مطالعه';
     pages = 14;
    } else if (n === 1) {
     type = 'تست';
     tests = 70;
    } else if (n === 2) {
     type = 'مطالعه';
     pages = 18;
    } else if (n === 3) {
     type = 'تست';
     tests = 55;
    } else {
     type = 'مرور';
     tests = 18;
    }
   }
   return {
    ...s,
    id: 'demo-slot-' + s.day + '-' + i,
    resourceId: r?.id || null,
    type,
    pages,
    tests,
    activeFrom: startDate,
    updatedAt: Date.now()
   };
  });
  for (const s of slots) await put('slots', s);
  const dayP = [8, 12, 0, 15, 18, 10, 6, 14, 9, 0, 16, 11, 13, 19],
   dayT = [42, 60, 0, 75, 90, 48, 30, 68, 54, 0, 82, 51, 73, 96];
  for (let d = 0; d < 14; d++) {
   const dt = new Date(start);
   dt.setDate(start.getDate() + d);
   const date = localDate(dt);
   const day = dayIndex(date);
   const daySlots = slots.filter(s => s.day === day && !s.isMakeup).sort((a, b) => a.start.localeCompare(b.start));
   for (let j = 0; j < daySlots.length; j++) {
    const s = daySlots[j];
    const isClass = s.type === 'کلاس' || s.type === 'برنامه شخصی';
    let pages = 0,
     tests = 0,
     checked = false,
     status = 'done';
    if (isClass) {
     checked = ((d + j) % 5 !== 0);
     status = checked ? 'done' : 'missed';
    } else if (s.type === 'مطالعه') {
     pages = Math.max(0, Math.min(s.pages, Math.round((dayP[d % 14] + j * 2) * s.pages / 20)));
     status = pages >= s.pages ? 'done' : pages ? 'partial' : 'missed';
    } else if (s.type === 'تست') {
     tests = Math.max(0, Math.min(s.tests, Math.round((dayT[d % 14] + j * 5) * s.tests / 100)));
     status = tests >= s.tests ? 'done' : tests ? 'partial' : 'missed';
    } else {
     status = 'missed';
    }
    if (s.type === 'مرور') continue;
    const r = bySubject[s.subject];
    await put('records', {
     id: s.id + '_' + date,
     date,
     slotId: s.id,
     subject: s.subject,
     resourceId: r?.id || null,
     chapter: r?.name || '',
     type: s.type,
     isMakeup: false,
     plannedPages: s.pages || 0,
     plannedTests: s.tests || 0,
     pages,
     tests,
     carriedPages: 0,
     carriedTests: 0,
     checked,
     status,
     slotSnapshot: {
      id: s.id,
      day: s.day,
      subject: s.subject,
      type: s.type,
      start: s.start,
      end: s.end,
      pages: s.pages || 0,
      tests: s.tests || 0,
      isMakeup: false,
      resourceId: r?.id || null
     },
     createdAt: Date.now() - ((13 - d) * 86400000),
     updatedAt: Date.now() - ((13 - d) * 86400000)
    });
   }
  }
  // Seed a realistic mistake history; repeated errors and corrections feed the same review and analytics logic.
  const phys = bySubject['فیزیک'],
   calc = bySubject['حسابان'],
   geom = bySubject['هندسه'];
  const mistakeRows = [
   ['فیزیک', phys, 'حرکت‌شناسی', 128, 3, 'open'],
   ['فیزیک', phys, 'حرکت‌شناسی', 146, 2, 'correct'],
   ['فیزیک', phys, 'حرکت‌شناسی', 173, 1, 'open'],
   ['حسابان', calc, 'تابع و نمودار', 82, 2, 'open'],
   ['حسابان', calc, 'تابع و نمودار', 96, 1, 'correct'],
   ['هندسه', geom, 'ماتریس و تبدیل‌ها', 44, 3, 'open'],
   ['گسسته', bySubject['گسسته'], 'شمارش و احتمال', 215, 2, 'open'],
   ['شیمی', bySubject['شیمی'], 'ساختار اتم و پیوند', 307, 1, 'correct']
  ];
  for (let i = 0; i < mistakeRows.length; i++) {
   const [subject, res, chapter, number, errors, status] = mistakeRows[i];
   const history = [];
   for (let k = 0; k < errors; k++) history.push({
    at: Date.now() - (12 - k) * 86400000,
    kind: 'test-slot-error',
    sourceDate: localDate(new Date(Date.now() - (12 - k) * 86400000))
   });
   if (status === 'correct') history.push({
    at: Date.now() - 86400000,
    kind: 'review-correct',
    reviewDate: localDate(new Date(Date.now() - 86400000)),
    reviewSlotId: null
   });
   await put('mistakes', {
    id: 'demo-mistake-' + i,
    subject,
    chapter,
    number,
    status,
    errors,
    sourceSlotId: null,
    sourceDate: localDate(new Date(Date.now() - 86400000)),
    history,
    createdAt: history[0].at,
    updatedAt: Date.now()
   });
  }
  await put('settings', {
   id: 'main',
   goal: 'Demo study workspace',
   startDate: startDate,
   makeupCount: 3,
   priority: 'oldest',
   carry: 'oldFirst',
   change: 'future',
   makeupByDay: {
    0: 3,
    1: 3,
    2: 3,
    3: 3,
    4: 3,
    5: 3,
    6: 3
   },
   theme: 'dark',
   weeklyPresetVersion: 1
  });
 }

/* ---------- نگهداری اتصال پایگاه داده و در دسترس گذاشتن آن ---------- */
const readyPromise = openDB().then(d => { db = d; return d; });
const ready = () => readyPromise;
function currentDB() { return db; }

/* ---------- جایگزینی کامل داده‌ها (برای بازیابی پشتیبان) ---------- */
async function replaceAll(data) {
  invalidateCache();
  const txAll = db.transaction(stores, 'readwrite');
  for (const s of stores) {
    const os = txAll.objectStore(s);
    os.clear();
    for (const x of data.stores[s]) os.put(x);
  }
  await new Promise((res, rej) => {
    txAll.oncomplete = res;
    txAll.onerror = () => rej(txAll.error);
    txAll.onabort = () => rej(txAll.error || new Error('aborted'));
  });
}


 /* ---------- API عمومی ---------- */
 window.ARASH = Object.freeze({
  /* وضعیت */
  get demoMode() { return demoMode; }, safeStorage, stores, days, uid,
  /* پایگاه داده */
  ready, openDB, all, get, put, del, clear, replaceAll,
  /* تنظیمات */
  setting,
  /* ابزار تاریخ و زمان */
  localDate, dayIndex, clockMinutes, validTimeRange, validWholeCount, validISODate, weekStart,
  /* تقویم جلالی */
  J_MONTHS, faNum, isoJalali, jalaliISO, jMonthLength, addJalaliMonths, jalaliMonthRange,
  isLeapJalaliYear, formatJalali, formatGregorian, formatDate,
  /* منطق برنامه */
  slotActiveOn, hasOverlap, defaultMakeupSlot, makeupConfig, dayCounts,
  dailyParts, weeklyPreset, buildPresetSlots, presetCapacity, slotMinutes, CAP_DEFAULTS, slotsForDate,
  /* محاسبات */
  mistakeStateAt, resourceProgressTotals, chartActivityTotals, chartHeatmapActivity,
  reportRecordHasProgress, autoAllocateBacklog, ensurePastRecords,
  /* پشتیبان */
  checksum, normalizeBackupStores, validateBackupData,
  /* دادهٔ نمونه */
  seedDemoData
 });
})();
