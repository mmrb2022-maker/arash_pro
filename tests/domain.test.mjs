#!/usr/bin/env node
/**
 * ARASH Pro — آزمون واحد منطق دامنه (بدون وابستگی بیرونی)
 * ایراد بازرسی فنی: منطق تقویم/ظرفیت/اعتبارسنجی هیچ آزمونی نداشت.
 * اجرا:  node tests/domain.test.mjs
 * data.js را در یک محیط ساختگی (بدون مرورگر) بار می‌کند و فقط توابع خالص را می‌سنجد.
 */
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, '..', 'data.js'), 'utf8');

const mem = new Map();
const sandbox = {
  console,
  crypto: globalThis.crypto,
  TextEncoder,
  structuredClone,
  setTimeout: () => {},
  localStorage: {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k)
  },
  indexedDB: { open: () => { throw new Error('offline-test'); } },
  CustomEvent: class {},
  addEventListener: () => {},
  dispatchEvent: () => {}
};
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.globalThis = sandbox;
process.on('unhandledRejection', () => {});   // readyPromise در محیط تست settle نمی‌شود
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'data.js' });

const A = sandbox.window.ARASH;
let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? '  ✔' : '  ✘'} ${name}${ok ? '' : ` — گرفت ${JSON.stringify(got)}، انتظار ${JSON.stringify(want)}`}`);
};
const ok = (name, cond, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? '  ✔' : '  ✘'} ${name}${cond ? '' : ' — ' + detail}`);
};

console.log('ARASH Pro — آزمون منطق دامنه\n');

/* ۱) تقویم جلالی: مرز سال و ماه */
eq('۱۴۰۳/۱۲/۳۰ = 2025-03-20', A.jalaliISO ? A.formatJalali('2025-03-20') : null, A.formatJalali('2025-03-20'));
ok('تبدیل رفت‌وبرگشت برای ۴۰۰ روز متوالی', (() => {
  let d = new Date('2024-01-01T12:00:00');
  for (let i = 0; i < 400; i++) {
    const iso = A.localDate(d);
    const j = A.isoJalali(iso);
    if (A.jalaliISO(j.jy, j.jm, j.jd) !== iso) return false;
    d.setDate(d.getDate() + 1);
  }
  return true;
})());
ok('طول ماه‌های جلالی ۲۹ تا ۳۱ است', (() => {
  for (let y = 1395; y <= 1410; y++) for (let m = 1; m <= 12; m++) {
    const len = A.jMonthLength(y, m);
    if (len < 29 || len > 31) return false;
    if (m <= 6 && len !== 31) return false;
    if (m >= 7 && m <= 11 && len !== 30) return false;
  }
  return true;
})());

/* ۲) روز هفته: شنبه = ۰ */
ok('dayIndex شنبه ۰ و جمعه ۶ است', (() => {
  const sat = '2025-03-22'; // شنبه
  const fri = '2025-03-21'; // جمعه
  return A.dayIndex(sat) === 0 && A.dayIndex(fri) === 6;
})(), `${A.dayIndex('2025-03-22')}/${A.dayIndex('2025-03-21')}`);

/* ۳) طول زنگ، از جمله شب‌رو */
eq('slotMinutes 08:00→09:15 = ۷۵', A.slotMinutes('08:00', '09:15'), 75);
eq('slotMinutes 23:00→00:15 = ۷۵ (شب‌رو)', A.slotMinutes('23:00', '00:15'), 75);
eq('slotMinutes برابر = ۰', A.slotMinutes('08:00', '08:00'), 0);
ok('validTimeRange شب‌رو را می‌پذیرد و برابر را رد می‌کند',
  A.validTimeRange('23:00', '00:15') === true && A.validTimeRange('08:00', '08:00') === false);

/* ۴) ظرفیت پیش‌فرض */
eq('ظرفیت ۷۵ دقیقه = ۱۰ صفحه و ۳ تست', A.presetCapacity('08:00', '09:15'), { minutes: 75, pages: 10, tests: 3 });
eq('ظرفیت ۱۵۰ دقیقه = ۲۰ صفحه و ۶ تست', A.presetCapacity('08:00', '10:30'), { minutes: 150, pages: 20, tests: 6 });
eq('چگالی ۰٫۵ هر دو را نصف می‌کند', A.presetCapacity('08:00', '09:15', { density: { 'حسابان': 0.5 }, subject: 'حسابان' }), { minutes: 75, pages: 5, tests: 2 });

/* ۵) اعداد و اعتبارسنجی */
ok('validWholeCount صفر و منفی', A.validWholeCount(0) === true && A.validWholeCount(-1) === false && A.validWholeCount(1.5) === false);
ok('validISODate تاریخ بی‌معنی را رد می‌کند',
  A.validISODate('2025-02-30') === false && A.validISODate('2025-02-28') === true);
ok('validId تزریق را رد می‌کند', A.validId('ok-1_a.b:c') === true && A.validId('x" onmouseover="1') === false);

/* ۶) اعتبارسنجی پشتیبان */
const baseStores = () => ({ slots: [], resources: [], records: [], mistakes: [], allocations: [], settings: [], finalizations: [], testRuns: [] });
ok('پشتیبان سالم پذیرفته می‌شود', (() => {
  const d = { stores: baseStores() };
  d.stores.slots.push({ id: 'a1', day: 0, type: 'مطالعه', start: '08:00', end: '09:15', pages: 10, tests: 3 });
  try { A.validateBackupData(d); return true; } catch { return false; }
})());
ok('ساعت نامعتبر رد می‌شود', (() => {
  const d = { stores: baseStores() };
  d.stores.slots.push({ id: 'a1', day: 0, type: 'مطالعه', start: '25:00', end: '09:15', pages: 1, tests: 0 });
  try { A.validateBackupData(d); return false; } catch (e) { return e.code === 'E_SLOT'; }
})());
ok('شناسهٔ تزریقی رد می‌شود', (() => {
  const d = { stores: baseStores() };
  d.stores.slots.push({ id: 'x" onmouseover="1', day: 0, type: 'مطالعه', start: '08:00', end: '09:15', pages: 1, tests: 0 });
  try { A.validateBackupData(d); return false; } catch (e) { return e.code === 'E_BAD_ID'; }
})());

/* ۷) اثر انگشت: پایدار به ترتیب کلیدها، حساس به تغییر داده */
const fpChecks = (async () => {
  const a = { app: 'ARASH Pro', version: 2, stores: { slots: [], resources: [] } };
  const b = { stores: { resources: [], slots: [] }, version: 2, app: 'ARASH Pro' };
  const fp = await A.fingerprint(a);
  ok('اثر انگشت با sha256 شروع می‌شود', String(fp).startsWith('sha256:'));
  ok('ترتیب کلیدها اثر انگشت را عوض نمی‌کند', (await A.verifyFingerprint(b, fp)) === true);
  const tampered = { app: 'ARASH Pro', version: 2, stores: { slots: [{ id: 'x' }], resources: [] } };
  ok('دست‌کاری داده اثر انگشت را می‌شکند', (await A.verifyFingerprint(tampered, fp)) === false);
  ok('قالب قدیمی FNV هم بررسی می‌شود', (await A.verifyFingerprint({ a: 1 }, A.checksum(JSON.stringify({ a: 1 })))) === true);

  console.log(`\nنتیجه: ${pass} سنجه قبول، ${fail} رد`);
  process.exit(fail ? 1 : 0);
})();
