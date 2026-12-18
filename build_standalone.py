#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ساخت نسخهٔ تک‌فایلی آفلاین ARASH.

اجرا از ریشهٔ مخزن:
    python3 build_standalone.py                      # → docs/arash-single-file.html
    python3 build_standalone.py out.html             # مسیر دلخواه

همهٔ CSS/JS و تصاویر برند به data-URI تبدیل و در یک HTML جای می‌گیرند؛
فایل خروجی با file:// هم کامل کار می‌کند.
"""
import base64, re, pathlib, sys

root = pathlib.Path(__file__).resolve().parent
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'docs' / 'arash-single-file.html'
out.parent.mkdir(parents=True, exist_ok=True)

def b64(p):
    return 'data:image/png;base64,' + base64.b64encode((root / p).read_bytes()).decode()

css = (root / 'system.css').read_text(encoding='utf-8')
for name in ('icon-dark-160', 'icon-light-160', 'wordmark-dark', 'wordmark-light'):
    css = css.replace(f'url(brand/{name}.png)', f'url({b64(f"brand/{name}.png")})')
app_css = (root / 'app.css').read_text(encoding='utf-8')

scripts = []
for f in ('data.js', 'system.js', 'ui.js'):
    scripts.append(f'<script>\n/* ==== {f} ==== */\n{(root / f).read_text(encoding="utf-8")}\n</script>')

html = (root / 'index.html').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="system.css">',
                    f'<style>\n{app_css}\n</style>\n<style>\n{css}\n</style>')
html = re.sub(r'<script src="data\.js"></script>\s*<script src="system\.js"></script>\s*<script src="ui\.js"></script>\s*<script src="boot\.js"></script>',
              lambda _m: '\n'.join(scripts), html)
html = html.replace('<link rel="manifest" href="manifest.webmanifest">', '')
html = html.replace('<link rel="icon" href="brand/icon-dark-192.png" type="image/png" sizes="192x192">',
                    f'<link rel="icon" type="image/png" href="{b64("brand/icon-dark-192.png")}">')
html = html.replace('<link rel="apple-touch-icon" href="brand/icon-dark.png">',
                    f'<link rel="apple-touch-icon" href="{b64("brand/icon-dark.png")}">')
html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>',
              '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: blob:; '
              'script-src \'unsafe-inline\' \'self\'; style-src \'unsafe-inline\' \'self\'; '
              'img-src data: blob: \'self\'; object-src \'none\'; base-uri \'none\'">', html)
# سرویس‌ورکر روی file:// معنا ندارد
html = re.sub(r'<script src="boot\.js"></script>', '', html)

out.write_text(html, encoding='utf-8')
print(f'{out} — {len(html) / 1024:.0f} KB')
