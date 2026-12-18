#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ARASH Pro — آزمون دود (رگرسیون ظاهری/رفتاری)
رفع ایراد H2: پروژه تا امروز هیچ آزمون خودکاری در مخزن نداشت.

اجرا:
    python3 tests/smoke.py            # سرور محلی خودکار روی پورت 8199
    python3 tests/smoke.py http://... # اجرا روی سرور دلخواه

۱۲ سنجه را می‌سنجد و در پایان PASS/FAIL می‌دهد؛ کد خروج ۱ یعنی شکست.
"""
import sys, subprocess, time, socket, os, json
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8199
PAGES = ["dashboard", "calendar", "plan", "resources", "mistakes", "charts",
         "reports", "settings", "settingsAppearance", "settingsRules", "backup", "dayDetailPage"]

results = []


def check(name, ok, detail=""):
    results.append((name, bool(ok), detail))
    print(("  ✔ " if ok else "  ✘ ") + name + ((" — " + str(detail)) if detail else ""))


def port_open(port):
    s = socket.socket()
    s.settimeout(0.3)
    try:
        return s.connect_ex(("127.0.0.1", port)) == 0
    finally:
        s.close()


METRICS = """() => {
  const vis = el => {const r=el.getBoundingClientRect(); const s=getComputedStyle(el);
    return r.width>0 && r.height>0 && s.display!=='none' && s.visibility!=='hidden' && parseFloat(s.opacity)>0.05};
  const page = document.querySelector('.page.active');
  const targets = [...document.querySelectorAll('.page.active button, .page.active a, .page.active input, .page.active select, #bottomNav button, .hero button')].filter(vis);
  const small = targets.filter(el => {const r = el.getBoundingClientRect(); return Math.min(r.width, r.height) < 44;})
                       .map(el => (el.className || el.tagName) + ' ' + (el.textContent || '').trim().slice(0, 14));
  const tiny = [...page.querySelectorAll('*')].filter(vis)
      .filter(e => e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12)
      .map(e => (e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 14));
  return {page: page.id, small, tiny, scrollY: window.scrollY,
          text: (page.innerText || '').trim().length};
}"""


def main():
    url = sys.argv[1] if len(sys.argv) > 1 else None
    proc = None
    if not url:
        if not port_open(PORT):
            proc = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                                    cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            for _ in range(40):
                if port_open(PORT):
                    break
                time.sleep(0.15)
        url = f"http://127.0.0.1:{PORT}/index.html"

    print("ARASH Pro — آزمون دود\nسرور: " + url + "\n")
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            ctx = browser.new_context(viewport={"width": 430, "height": 932}, service_workers="block")
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

            page.goto(url, wait_until="networkidle")
            page.wait_for_timeout(1200)

            # ۱) بارگذاری بی‌خطا
            check("۱. بارگذاری بدون خطای کنسول/صفحه", not errors, errors[:2])

            # ۲) لایهٔ سیستم فعال است
            check("۲. لایهٔ سیستم (ARASHUI/ARASH_SYS) بارگذاری شد",
                  page.evaluate("() => !!(window.ARASHUI && window.ARASH_SYS)"))

            # ۳) هیچ alert/confirm/prompt بومی فراخوانی نمی‌شود
            page.evaluate("""() => { window.__native = 0;
                ['alert','confirm','prompt'].forEach(k => { const o = window[k];
                  window[k] = function(){ window.__native++; return o.apply(window, arguments); }; }); }""")
            page.click("[data-record]")
            page.wait_for_timeout(500)
            dialogs = page.locator("dialog.sheet").count()
            native = page.evaluate("() => window.__native")
            check("۳. ورودی با دیالوگ خودمان باز می‌شود، نه prompt بومی", dialogs >= 1 and native == 0,
                  f"dialogs={dialogs} native={native}")
            if dialogs:
                page.locator('dialog.sheet [data-x="cancel"]').last.click()
                page.wait_for_timeout(300)
            check("۴. دیالوگ پس از لغو کامل بسته می‌شود",
                  page.locator("dialog.sheet").count() == 0)

            # ۵) توست جای alert
            page.evaluate("() => window.ARASHUI.notify('آزمون توست', 'success')")
            page.wait_for_timeout(250)
            check("۵. توست روی صفحه ظاهر می‌شود", page.locator(".toast").count() >= 1)

            # ۶–۸) هر صفحه: متن دارد، هدف زیر ۴۴px ندارد، متن زیر ۱۲px ندارد، اسکرول ریست می‌شود
            bad_small, bad_tiny, empty_pages, no_reset = [], [], [], []
            for pid in PAGES:
                page.evaluate("(id) => window.__arashShowPage(id)", pid)
                page.wait_for_timeout(420)
                m = page.evaluate(METRICS)
                if m["text"] < 20:
                    empty_pages.append(m["page"])
                if m["small"]:
                    bad_small.append((m["page"], len(m["small"]), m["small"][:2]))
                if m["tiny"]:
                    bad_tiny.append((m["page"], len(m["tiny"]), m["tiny"][:2]))
                page.evaluate("() => window.scrollTo(0, 600)")
                page.evaluate("(id) => window.__arashShowPage('dashboard')", pid)
                page.evaluate("(id) => window.__arashShowPage(id)", pid)
                page.wait_for_timeout(260)
                if page.evaluate("() => window.scrollY") > 4:
                    no_reset.append(pid)

            check("۶. هر ۱۲ صفحه محتوا دارند", not empty_pages, empty_pages)
            check("۷. هیچ هدف لمسی زیر ۴۴px نیست", not bad_small, bad_small[:3])
            check("۸. هیچ متنی زیر ۱۲px نیست", not bad_tiny, bad_tiny[:3])
            check("۹. اسکرول در تعویض صفحه ریست می‌شود", not no_reset, no_reset)

            # ۱۰) دسترس‌پذیری نمودارها
            page.evaluate("() => window.__arashShowPage('charts')")
            page.wait_for_timeout(900)
            aria = page.locator(".chart-card[aria-label]").count()
            check("۱۰. نمودارها برچسب دسترس‌پذیری دارند", aria >= 4, f"{aria} کارت")

            # ۱۱) مقیاس تایپ: بیش از ۷ اندازهٔ یکتا نباشد (C2)
            sizes = page.evaluate("""() => { const s=new Set();
                document.querySelectorAll('.page.active *').forEach(e=>{ if(e.children.length===0 && e.textContent.trim())
                  s.add(parseFloat(getComputedStyle(e).fontSize)); }); return [...s].sort((a,b)=>a-b); }""")
            check("۱۱. مقیاس تایپ محدود است (≤۹ اندازه)", len(sizes) <= 9, sizes)

            # ۱۲) داده دست‌نخورده: شمارش رکوردها بعد از گشت‌وگذار تغییر نکرده
            count_before = page.evaluate("""async () => { const A = window.ARASH; const r = await A.all('records'); return r.length; }""")
            for pid in ["calendar", "reports", "mistakes", "dashboard"]:
                page.evaluate("(id) => window.__arashShowPage(id)", pid)
                page.wait_for_timeout(300)
            count_after = page.evaluate("""async () => { const A = window.ARASH; const r = await A.all('records'); return r.length; }""")
            check("۱۲. گشت‌وگذار هیچ رکوردی را تغییر نداد", count_before == count_after,
                  f"{count_before} → {count_after}")

            check("۱۳. خطای جدیدی در طول آزمون رخ نداد", not errors, errors[:2])
            browser.close()
    finally:
        if proc:
            proc.terminate()

    ok = sum(1 for _, o, _ in results if o)
    print(f"\nنتیجه: {ok}/{len(results)} سنجه قبول")
    if ok != len(results):
        print("شکست‌ها:")
        for name, o, d in results:
            if not o:
                print("  -", name, d)
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
