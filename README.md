<div dir="rtl">

# ARASH Pro

برنامه‌ریز آفلاین مطالعه، آزمون و پیگیری پیشرفت — تک‌فایل HTML، بدون سرور، بدون بک‌اند.

- **فایل اصلی:** `index.html` (کل برنامه در یک فایل: HTML + CSS + JS)
- **ذخیره‌سازی:** IndexedDB در مرورگر (۸ فروشگاه داده) + تفکیک «فضای واقعی» و «فضای آزمایشی»
- **پشتیبان‌گیری:** خروجی/ورودی JSON از بخش «پشتیبان‌گیری»

## اجرا

```bash
# ساده‌ترین راه: باز کردن فایل
open index.html        # macOS
start index.html       # Windows
xdg-open index.html    # Linux
```

برای IndexedDB پایدار، بهتر است از یک سرور محلی استفاده کنی:

```bash
python3 -m http.server 8080
# سپس http://localhost:8080
```

> توجه: در حالت `file://` بعضی مرورگرها (از جمله Chrome) IndexedDB را محدود می‌کنند و ممکن است داده ذخیره نشود.

## ساختار داده (IndexedDB)

`slots` · `resources` · `records` · `mistakes` · `settings` · `allocations` · `finalizations` · `testRuns`

## قابلیت‌ها

- برنامهٔ هفتگی ۱۲ بازه‌ای با برنامهٔ آماده
- زنگ‌های جبرانی و انتقال عقب‌ماندگی
- ثبت صفحات/تست‌ها، ثبت تک‌تک تست‌ها و فهرست اشتباهات
- تقویم، نمودارهای پیشرفت، گزارش هفتگی چاپی
- پشتیبان‌گیری و بازیابی JSON

## نشر روی GitHub Pages

پس از push، در **Settings → Pages** گزینهٔ `Deploy from a branch` → branch: `main` → folder: `/ (root)` را انتخاب کن.
آدرس نهایی: `https://<username>.github.io/arash124/`

</div>
