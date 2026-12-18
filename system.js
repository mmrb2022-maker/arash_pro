/*!
 * ARASH Pro — system.js
 * لایهٔ رفتاری: دیالوگ و توست، مرز خطا، ریست اسکرول، لایهٔ نمایش فارسی/شمسی،
 * ویژگی‌های تازهٔ برگرفته از صورت‌جلسهٔ AR-01، و دسترس‌پذیری.
 * این فایل پیش از ui.js بارگذاری می‌شود؛ فقط window.ARASHUI و window.ARASH_SYS
 * را می‌سازد و هیچ داده‌ای را تغییر نمی‌دهد.
 */
(() => {
  'use strict';

  const A = window.ARASH || {};
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const toFa = (s) => String(s).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
  const escHtml = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const faNum = A.faNum || toFa;
  const fmtJ = A.formatJalali || ((iso) => iso);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('arash.sys.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('arash.sys.' + k, JSON.stringify(v)); } catch {} }
  };
  const reduceMotion = () => store.get('motion', 'full') === 'calm' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═══════════════════════════════════════════════════════════════════
     A. آیکن‌ها — یک سیستم، نه گلیف‌های پراکنده (E1, G3)
     ═══════════════════════════════════════════════════════════════════ */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v14H6.5A1.5 1.5 0 0 0 5 18.5z"/><path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H19v4H6.5A1.5 1.5 0 0 1 5 19.5z"/><path d="M9 7h6"/>',
    mistake: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16V11M12.5 16V7M17 16v-4"/>',
    report: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    settings: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2.1" fill="var(--calm-surface)"/><circle cx="15" cy="12" r="2.1" fill="var(--calm-surface)"/><circle cx="8" cy="17" r="2.1" fill="var(--calm-surface)"/>',
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l1.7-1.2-1.9-3.3-1.9.9a7.6 7.6 0 0 0-2.6-1.5L14.4 3h-3.8l-.4 2.4a7.6 7.6 0 0 0-2.6 1.5l-2-.9L3.7 9.3l1.8 1.2a7.6 7.6 0 0 0 0 3l-1.8 1.2 1.9 3.3 2-.9a7.6 7.6 0 0 0 2.6 1.5l.4 2.4h3.8l.4-2.4a7.6 7.6 0 0 0 2.6-1.5l1.9.9 1.9-3.3z"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 1.9-1 1.3-2-.6-1.1.2-2.2 1.4-2.2h1.8a3.4 3.4 0 0 0 3.4-3.4C19.9 7.3 16.4 3.5 12 3.5z"/><circle cx="8.6" cy="9" r="1.1" fill="currentColor" stroke="none"/><circle cx="12" cy="7.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="7.4" cy="13" r="1.1" fill="currentColor" stroke="none"/>',
    backup: '<path d="M12 3v11"/><path d="M8 10.5 12 14l4-3.5"/><path d="M4 16v3.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V16"/>',
    more: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
    check: '<path d="M4.5 12.5 9.5 17.5 20 6.5"/>',
    arrowUp: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
    play: '<path d="M8 5.5v13l10-6.5z"/>',
    back: '<path d="M14 6l6 6-6 6"/><path d="M20 12H4"/>'
  };
  const svg = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  function svgNode(name, cls = 'ico') {
    const NS = 'http://www.w3.org/2000/svg';
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('viewBox', '0 0 24 24');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('class', cls);
    const holder = document.createElementNS(NS, 'g');
    holder.innerHTML = ICONS[name] || '';            /* فقط از ثابت داخلی */
    while (holder.firstChild) el.appendChild(holder.firstChild);
    return el;
  }

  function paintIcons(root = document) {
    // نگاشت گلیف‌های قدیمی به آیکن‌های تازه
    const map = { '←': 'back', '→': 'back', '⌂': 'home', '▦': 'calendar', '◷': 'clock', '▤': 'book', '▥': 'report', '▣': 'book', '◎': 'mistake', '◉': 'chart', '⚙': 'gear', '◇': 'backup', '•••': 'more', '◐': 'moon', '✧': 'palette', '↗': 'arrowUp' };
    $$('.menu-grid button i, .more-grid button span, .bottom-nav button span, .settings-icon', root).forEach((el) => {
      const t = (el.textContent || '').trim();
      const name = map[t];
      if (name && !el.querySelector('svg')) el.innerHTML = svg(name, el.classList.contains('settings-icon') ? 'ico ico-lg' : 'ico');
    });
  }

  /* ═══════════════════════════════════════════════════════════════════
     B. لایهٔ نمایش فارسی — ارقام، ساعت و تاریخ (C4, C5, C6, C7, C8)
     ═══════════════════════════════════════════════════════════════════ */
  const SKIP = 'script,style,input,textarea,select,#focusClock,[data-latin],.keep-latin,.num-echo,.fa-echo,.skeleton,[dir="ltr"],code,pre,.latin-only';
  const welded = new WeakSet();

  function persianize(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!/[0-9]/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const hits = [];
    let n;
    while ((n = walker.nextNode())) hits.push(n);
    hits.forEach((node) => {
      if (welded.has(node) && !/[0-9]/.test(node.nodeValue)) return;
      node.nodeValue = toFa(node.nodeValue);
      welded.add(node);
    });
  }

  // تاریخ: زیر هر فیلد بومی، معادل شمسی خوانا (C4)
  function dateEchoes(root) {
    $$('input[type="date"]', root).forEach((inp) => {
      if (inp.dataset.dateShell !== '1') {
        inp.dataset.dateShell = '1';
        const shell = document.createElement('span');
        shell.className = 'date-shell persian-idle';
        inp.parentElement.insertBefore(shell, inp);
        shell.appendChild(inp);
        const ov = document.createElement('span');
        ov.className = 'date-overlay';
        shell.appendChild(ov);
        const paint = () => {
          if (!inp.value) { ov.textContent = 'انتخاب تاریخ'; return; }
          const j = A.isoJalali ? A.isoJalali(inp.value) : null;
          const months = A.J_MONTHS || [];
          ov.textContent = j ? `${toFa(j.jd)} ${months[j.jm - 1] || ''} ${toFa(j.jy)}` : inp.value;
        };
        inp.addEventListener('focus', () => shell.classList.remove('persian-idle'));
        inp.addEventListener('blur', () => { paint(); shell.classList.add('persian-idle'); });
        inp.addEventListener('change', paint);
        inp.dataset.paintDate = '1';
        inp._paintDate = paint;
        paint();
      }
      if (inp._paintDate) inp._paintDate();
    });
    $$('input[type="time"]', root).forEach((inp) => {
      if (inp.dataset.timeShell === '1') { if (inp._paintTime) inp._paintTime(); return; }
      inp.dataset.timeShell = '1';
      const shell = document.createElement('span');
      shell.className = 'date-shell persian-idle time-shell';
      inp.parentElement.insertBefore(shell, inp);
      shell.appendChild(inp);
      const ov = document.createElement('span');
      ov.className = 'date-overlay';
      shell.appendChild(ov);
      const paint = () => { ov.textContent = inp.value ? toFa(inp.value) : 'ساعت'; };
      inp.addEventListener('focus', () => shell.classList.remove('persian-idle'));
      inp.addEventListener('blur', () => { paint(); shell.classList.add('persian-idle'); });
      inp.addEventListener('change', () => { paint(); });
      inp._paintTime = paint;
      paint();
    });
  }

  // عدد: نمایش فارسی روی فیلد بومی تا وقتی فوکوس نگرفته (C5)
  function numberEchoes(root) {
    $$('input[type="number"]', root).forEach((inp) => {
      if (inp.dataset.numShell) return;
      inp.dataset.numShell = '1';
      const shell = document.createElement('span');
      shell.className = 'num-shell persian-idle';
      inp.parentElement.insertBefore(shell, inp);
      shell.appendChild(inp);
      const echo = document.createElement('span');
      echo.className = 'num-echo';
      echo.textContent = toFa(inp.value || inp.placeholder || '۰');
      shell.appendChild(echo);
      const sync = () => { echo.textContent = toFa(inp.value || inp.placeholder || '۰'); };
      const idle = () => { sync(); shell.classList.add('persian-idle'); };
      inp.addEventListener('focus', () => shell.classList.remove('persian-idle'));
      inp.addEventListener('blur', idle);
      inp.addEventListener('input', sync);
      inp.addEventListener('change', sync);
      idle();
    });
  }

  /* ═══════════════════════════════════════════════════════════════════
     C. بازخورد: توست و دیالوگ به‌جای alert/confirm/prompt (A1–A4)
     ═══════════════════════════════════════════════════════════════════ */
  function toastHost() {
    let h = $('toastHost');
    if (!h) {
      h = document.createElement('div');
      h.id = 'toastHost';
      h.setAttribute('role', 'status');
      h.setAttribute('aria-live', 'polite');
      document.body.appendChild(h);
    }
    return h;
  }

  function notify(msg, type = 'info', ms = 2800) {
    const host = toastHost();
    const el = document.createElement('div');
    const kind = type === 'success' ? 'ok' : type === 'danger' ? 'err' : type === 'warn' ? 'warn' : '';
    el.className = 'toast ' + kind;
    const icon = type === 'success' ? '✓' : type === 'danger' ? '!' : type === 'warn' ? '!' : 'ℹ';
    el.innerHTML = `<i aria-hidden="true">${icon}</i><span></span>`;
    el.querySelector('span').textContent = String(msg == null ? '' : msg);
    host.appendChild(el);
    const kill = () => { el.classList.add('leaving'); setTimeout(() => el.remove(), 240); };
    el.addEventListener('click', kill);
    setTimeout(kill, Math.max(1600, ms));
    return true;
  }

  function dialog({ title = 'ARASH', message = '', body = '', confirm = 'تأیید', cancel = 'لغو', danger = false, validate = null, readValue = null, onMount = null }) {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'sheet';
      dlg.setAttribute('aria-modal', 'true');
      dlg.innerHTML = `
        <form method="dialog" novalidate>
          <div class="dlg-head">
            <p class="dlg-title"></p>
            <p class="dlg-msg"></p>
          </div>
          <div class="dlg-body">${body}</div>
          <div class="dlg-foot">
            <button type="submit" class="btn ${danger ? 'danger' : 'primary'}" data-x="ok"></button>
            <button type="button" class="btn alt" data-x="cancel"></button>
          </div>
        </form>`;
      dlg.querySelector('.dlg-title').textContent = title;
      const msgEl = dlg.querySelector('.dlg-msg');
      msgEl.textContent = message;
      if (!message) msgEl.remove();
      dlg.querySelector('[data-x="cancel"]').textContent = cancel;
      const okBtn = dlg.querySelector('[data-x="ok"]');
      okBtn.textContent = confirm;
      if (!confirm) okBtn.remove();

      document.body.appendChild(dlg);
      const prevFocus = document.activeElement;
      const done = (val) => {
        try { dlg.close(); } catch {}
        dlg.remove();
        if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch {}
        resolve(val);
      };
      /* تلهٔ فوکوس: Tab نباید از دیالوگ بیرون بزند (تست نشان داد به BODY می‌رفت) */
      const focusables = () => $$('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', dlg)
        .filter((el) => !el.disabled && el.offsetParent !== null);
      dlg.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab') return;
        const list = focusables();
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!dlg.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      });
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
      dlg.querySelector('[data-x="cancel"]').addEventListener('click', () => done(null));
      dlg.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const val = readValue ? readValue(dlg) : true;
        if (validate) {
          const err = validate(val, dlg);
          if (err) {
            const box = dlg.querySelector('.dlg-error');
            if (box) box.textContent = err;
            else notify(err, 'warn');
            return;
          }
        }
        done(val === undefined ? true : val);
      });
      dlg.showModal();
      /* دیالوگ بعد از enhance ساخته می‌شود؛ لایهٔ نمایش فارسی باید روی خودش اجرا شود
         تا ساعت بومی «۰۸:۱۵» دیده شود، نه «08:15 AM». */
      try { dateEchoes(dlg); numberEchoes(dlg); } catch {}
      if (onMount) { try { onMount(dlg, done); } catch (e) { console.warn(e); } }
      const first = dlg.querySelector('input,select,textarea');
      if (first) { first.focus(); if (first.select) try { first.select(); } catch {} }
      else {
        /* دیالوگ انتخاب، دکمهٔ تأیید ندارد؛ فوکوس روی اولین گزینه می‌رود */
        const target = dlg.querySelector('[data-choice]') || dlg.querySelector('[data-x="ok"]') || dlg.querySelector('button');
        if (target && target.focus) try { target.focus(); } catch {}
      }
    });
  }

  function confirmDialog(message, opts = {}) {
    return dialog({
      title: opts.title || 'تأیید',
      message,
      confirm: opts.confirm || 'ادامه می‌دهم',
      cancel: opts.cancel || 'لغو',
      danger: !!opts.danger,
      readValue: () => true
    });
  }

  function promptDialog(message, defaultValue = '', opts = {}) {
    const type = opts.type || 'text';
    const inputMode = type === 'number' ? 'numeric' : type === 'time' ? 'text' : 'text';
    const body = `
      <input id="dlgInput" ${opts.dir ? `dir="${opts.dir}"` : ''} inputmode="${inputMode}"
        type="${type === 'number' ? 'text' : 'text'}"
        placeholder="${(opts.placeholder || '').replace(/"/g, '&quot;')}"
        value="${String(defaultValue ?? '').replace(/"/g, '&quot;')}">
      ${opts.hint ? `<p class="field-hint">${opts.hint}</p>` : ''}
      <p class="dlg-error" role="alert"></p>
      ${opts.chips ? `<div class="chips">${opts.chips.map((c) => `<button type="button" data-chip="${c}">${toFa(c)}</button>`).join('')}</div>` : ''}`;
    return dialog({
      title: opts.title || 'ورود مقدار',
      message,
      body,
      confirm: opts.confirm || 'ثبت',
      readValue: (dlg) => dlg.querySelector('#dlgInput').value.trim(),
      validate: (val, dlg) => {
        if (opts.required !== false && val === '') return 'این مقدار نمی‌تواند خالی باشد.';
        if (type === 'number') {
          if (!/^-?\d+$/.test(val)) return 'فقط عدد کامل مجاز است.';
          const n = Number(val);
          if (opts.min != null && n < opts.min) return 'کمتر از حد مجاز است (' + toFa(opts.min) + ').';
          if (opts.max != null && n > opts.max) return 'بیشتر از حد مجاز است (' + toFa(opts.max) + ').';
        }
        if (type === 'time' && !/^\d{1,2}:\d{2}$/.test(val)) return 'قالب ساعت باید «ساعت:دقیقه» باشد، مثل ۰۸:۳۰.';
        return null;
      }
    }).then((v) => {
      // ورودی فارسی → لاتین برای ذخیره‌سازی
      if (v == null) return null;
      return String(v).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    });
  }

  /* انتخاب چندگزینه‌ای با برچسب‌های روشن: «انجام شد / انجام نشد» به‌جای «ادامه می‌دهم» */
  function choiceDialog(message, options, opts = {}) {
    const list = Array.isArray(options) ? options : [];
    const body = `<div class="dlg-choices">${list.map((o, i) =>
      `<button type="button" class="btn ${o.kind === 'danger' ? 'danger' : o.kind === 'primary' ? 'primary' : 'alt'}" data-choice="${i}">${escHtml(o.label)}</button>`).join('')}</div>`;
    return dialog({
      title: opts.title || 'انتخاب',
      message,
      body,
      confirm: '',
      cancel: opts.cancelLabel || 'بی‌خیال',
      onMount: (dlg, done) => {
        $$('[data-choice]', dlg).forEach((btn) => btn.addEventListener('click', () => {
          const choice = list[Number(btn.dataset.choice)];
          done(choice ? choice.value : null);
        }));
        const first = dlg.querySelector('[data-choice]');
        if (first) first.focus();
      }
    });
  }

  /* فرم چندفیلدی در یک شیت — جای زنجیرهٔ ۷ دیالوگ */
  function formDialog(fields, opts = {}) {
    const list = (fields || []).filter(Boolean);
    const body = `<div class="dlg-form">${list.map((f, i) => {
      const id = 'f' + i;
      const common = `id="${id}" name="${escHtml(f.name || id)}" ${f.dir ? `dir="${f.dir}"` : ''} ${f.inputmode ? `inputmode="${f.inputmode}"` : ''}`;
      let control;
      if (f.type === 'select') {
        control = `<select ${common}>${(f.options || []).map((o) =>
          `<option value="${escHtml(o.value)}"${String(o.value) === String(f.value ?? '') ? ' selected' : ''}>${escHtml(o.label)}</option>`).join('')}</select>`;
      } else if (f.type === 'time' || f.type === 'date') {
        control = `<input ${common} type="${f.type}" value="${escHtml(f.value ?? '')}">`;
      } else if (f.type === 'number') {
        control = `<input ${common} type="number" inputmode="numeric" min="${f.min ?? 0}" max="${f.max ?? ''}" step="${f.step ?? 1}" value="${escHtml(f.value ?? 0)}">`;
      } else {
        control = `<input ${common} type="text" autocomplete="off" placeholder="${escHtml(f.placeholder || '')}" value="${escHtml(f.value ?? '')}">`;
      }
      return `<div class="field"><label for="${id}">${escHtml(f.label)}</label>${control}${f.hint ? `<small class="field-hint">${escHtml(f.hint)}</small>` : ''}</div>`;
    }).join('')}<p class="dlg-error" role="alert"></p></div>`;
    return dialog({
      title: opts.title || 'ویرایش',
      message: opts.message || '',
      body,
      confirm: opts.confirm || 'ذخیره',
      cancel: opts.cancel || 'لغو',
      readValue: (dlg) => {
        const out = {};
        list.forEach((f, i) => {
          const el = dlg.querySelector('#f' + i);
          out[f.name || 'f' + i] = el ? String(el.value).trim() : '';
        });
        return out;
      },
      validate: opts.validate || null
    });
  }

  /* صفحهٔ خطای پایدار — وقتی پایگاه‌داده بالا نمی‌آید اپ نباید بی‌پیام بماند */
  function errorScreen(message, opts = {}) {
    if ($('fatalScreen')) return;
    const box = document.createElement('div');
    box.id = 'fatalScreen';
    box.className = 'fatal-screen';
    box.setAttribute('role', 'alert');
    const b = document.createElement('b');
    b.textContent = opts.title || 'برنامه نتوانست پایگاه‌داده را باز کند';
    const p = document.createElement('p');
    p.textContent = message;
    const actions = document.createElement('div');
    actions.className = 'fatal-actions';
    const retry = document.createElement('button');
    retry.className = 'btn primary';
    retry.type = 'button';
    retry.textContent = 'تلاش دوباره';
    retry.addEventListener('click', () => location.reload());
    actions.appendChild(retry);
    if (opts.exportFirst !== false) {
      const exp = document.createElement('button');
      exp.className = 'btn alt';
      exp.type = 'button';
      exp.textContent = 'باز کردن بخش پشتیبان‌گیری';
      exp.addEventListener('click', () => {
        const go = window.__arashShowPage;
        if (go) { box.remove(); go('backup'); }
      });
      actions.appendChild(exp);
    }
    box.append(b, p, actions);
    document.body.appendChild(box);
  }

  const ARASHUI = {
    notify,
    confirm: confirmDialog,
    prompt: promptDialog,
    dialog,
    choice: choiceDialog,
    form: formDialog,
    toast: notify,
    icons: { svg, paint: paintIcons },
    persianize,
    celebrate
  };

  /* ═══════════════════════════════════════════════════════════════════
     D. جشن پایان روز — تنها درخشش مجاز در میز کار (I4, I5)
     ═══════════════════════════════════════════════════════════════════ */
  function celebrate({ title = 'امروز ثبت شد', text = '', stats = [] } = {}) {
    let box = $('celebrate');
    if (!box) {
      box = document.createElement('div');
      box.id = 'celebrate';
      box.innerHTML = '<div class="cel-card"><div class="cel-ico">◆</div><b></b><p></p><button class="btn primary" type="button">باشه</button></div>';
      document.body.appendChild(box);
      box.querySelector('button').addEventListener('click', () => {
        box.classList.remove('show');
        setTimeout(() => box.remove(), 250);
      });
    }
    box.querySelector('b').textContent = title;
    box.querySelector('p').textContent = text || (stats.length ? stats.join(' · ') : '');
    requestAnimationFrame(() => box.classList.add('show'));
    if (!reduceMotion()) {
      for (let i = 0; i < 14; i++) {
        const s = document.createElement('i');
        s.className = 'cel-spark';
        const x = 30 + Math.random() * (window.innerWidth - 60);
        s.style.left = x + 'px';
        s.style.top = window.innerHeight * 0.55 + 'px';
        s.style.background = i % 3 === 0 ? '#f0c987' : i % 3 === 1 ? '#9a78ed' : '#5ec9a3';
        document.body.appendChild(s);
        s.animate(
          [{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: `translateY(${-140 - Math.random() * 160}px) scale(.4) rotate(${Math.random() * 240}deg)`, opacity: 0 }],
          { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.2,.6,.3,1)' }
        ).onfinish = () => s.remove();
      }
    }
    setTimeout(() => { box.classList.remove('show'); setTimeout(() => box.remove(), 260); }, 4600);
  }

  /* ═══════════════════════════════════════════════════════════════════
     E. ناوبری: ریست اسکرول، فهرست درون‌صفحه‌ای، برگشت به بالا (B1,B6,B8)
     ═══════════════════════════════════════════════════════════════════ */
  const TOC = {
    charts: [['chartOverview', 'نمای کلی'], ['chartSubjects', 'درس‌ها'], ['chartTrends', 'روند'], ['chartMistakes', 'اشتباهات'], ['chartHeatmap', 'استمرار'], ['chartPlanned', 'برنامه/عملکرد']],
    settingsRules: [['finalPolicyCard', 'کنترل مرور'], ['makeupDaySettings', 'زنگ جبرانی']],
    plan: [['weeklyList', 'برنامهٔ هفتگی']]
  };

  function buildToc(page) {
    const cfg = TOC[page];
    $$('.page-toc').forEach((n) => n.remove());
    if (!cfg || cfg.length < 3) return;
    const host = $('toastHost');
    const bar = document.createElement('nav');
    bar.className = 'page-toc';
    bar.setAttribute('aria-label', 'فهرست این صفحه');
    bar.innerHTML = cfg.map(([id, label]) => `<a href="#${id}" data-jump="${id}">${label}</a>`).join('');
    const pageEl = $(page);
    pageEl.insertBefore(bar, pageEl.firstChild);
    bar.addEventListener('click', (e) => {
      const a = e.target.closest('[data-jump]');
      if (!a) return;
      e.preventDefault();
      const target = $(a.dataset.jump);
      if (target) {
        const y = target.getBoundingClientRect().top + window.scrollY - 56;
        window.scrollTo(0, Math.max(0, y));
        bar.querySelectorAll('a').forEach((x) => x.classList.toggle('active', x === a));
      }
    });
  }

  function setupToTop() {
    if ($('toTop')) return;
    const b = document.createElement('button');
    b.id = 'toTop';
    b.type = 'button';
    b.setAttribute('aria-label', 'بازگشت به بالای صفحه');
    b.innerHTML = svg('arrowUp', 'ico');
    b.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }));
    document.body.appendChild(b);
    let raf = 0;
    window.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        b.classList.toggle('show', window.scrollY > 520);
      });
    }, { passive: true });
  }

  /* ═══════════════════════════════════════════════════════════════════
     E2. محیط بدون ذخیره‌سازی: پیام روشن، نه خطای مبهم
     ═══════════════════════════════════════════════════════════════════ */
  function storageBlocked() {
    try {
      if (!window.indexedDB) return true;
      // در iframe سندباکس، دسترسی پرتاب می‌کند
      window.indexedDB.open('__arash_probe');
      return false;
    } catch (e) {
      return true;
    }
  }

  function storageNotice() {
    if (document.getElementById('sysStorageNotice')) return;
    const box = document.createElement('div');
    box.id = 'sysStorageNotice';
    box.className = 'notice warn';
    box.style.margin = '14px';
    box.innerHTML = `
      <span class="n-ico" aria-hidden="true">${svg('backup', 'ico ico-lg')}</span>
      <div>
        <b>این محیط اجازهٔ ذخیره‌سازی نمی‌دهد</b>
        <p>در پیش‌نمایش سندباکس، مرورگر IndexedDB را می‌بندد؛ پس برنامه شکلش را نشان می‌دهد ولی داده نمی‌سازد.
        برای استفادهٔ واقعی، همین فایل را دانلود کن و در مرورگر باز کن، یا نسخهٔ محلی را از نشانی پورت باز کن.</p>
      </div>`;
    const main = document.getElementById('mainContent');
    if (main && main.firstElementChild) main.insertBefore(box, main.firstElementChild);
    else document.body.appendChild(box);
    document.body.classList.add('no-storage');
  }

  /* ═══════════════════════════════════════════════════════════════════
     F. مرز خطا (H1) — خطای رندر صفحه را نمی‌بلعد
     ═══════════════════════════════════════════════════════════════════ */
  let crashed = false;
  function errorBoundary(reason, where = 'render') {
    if (crashed) return;
    crashed = true;
    const msg = String((reason && reason.message) || reason || '');
    if (/SecurityError|sandboxed|indexedDB/i.test(msg)) { storageNotice(); return; }
    try { console.error('[ARASH]', where, reason); } catch {}
    const host = $('toastHost') || toastHost();
    const box = document.createElement('div');
    box.className = 'toast err';
    box.style.pointerEvents = 'auto';
    box.innerHTML = `<i aria-hidden="true">!</i><span>یک خطای غیرمنتظره رخ داد. داده‌هایت سالم است. <button class="btn alt sm" type="button" style="min-height:32px">بازسازی صفحه</button></span>`;
    box.querySelector('button').addEventListener('click', () => location.reload());
    host.appendChild(box);
    setTimeout(() => { crashed = false; }, 3000);
  }

  /* ═══════════════════════════════════════════════════════════════════
     G. دسترس‌پذیری نمودارها (H8) + حالت خالی با اقدام (F6)
     ═══════════════════════════════════════════════════════════════════ */
  function chartA11y() {
    $$('.chart-card').forEach((card) => {
      if (card.dataset.a11y === '1') return;
      card.dataset.a11y = '1';
      const title = (card.querySelector('h3') || {}).textContent || 'نمودار';
      const rows = [];
      $$('.chart-bar-row', card).forEach((row) => {
        const l = row.querySelector('.chart-bar-label');
        const v = row.querySelector('.chart-bar-value');
        if (l && v) rows.push([l.textContent.trim(), v.textContent.trim()]);
      });
      const ring = card.querySelector('.chart-ring b');
      if (ring) rows.push(['مقدار', ring.textContent.trim()]);
      const big = card.querySelector('.chart-big');
      if (big) rows.push(['مقدار', big.textContent.trim()]);
      const summary = rows.length ? rows.map((r) => r.join(': ')).join('، ') : (card.querySelector('.chart-sub') || {}).textContent || '';
      card.setAttribute('role', 'group');
      card.setAttribute('aria-label', title + '. ' + summary);
      const real = rows.filter(([, v]) => v && v !== '—' && v !== '۰٪' && v !== '۰');
      if (real.length >= 2 && !card.querySelector('.chart-details')) {
        /* ساخت با گره‌های واقعی: هیچ متنی از دادهٔ کاربر دوباره تجزیه نمی‌شود */
        const det = document.createElement('details');
        det.className = 'chart-details';
        const sum = document.createElement('summary');
        sum.textContent = 'داده‌های این نمودار به‌صورت متنی';
        const table = document.createElement('table'),
          tbody = document.createElement('tbody');
        rows.forEach(([a, b]) => {
          const tr = document.createElement('tr'),
            th = document.createElement('th'),
            td = document.createElement('td');
          th.style.textAlign = 'right';
          th.textContent = a;
          td.textContent = b;
          tr.append(th, td);
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        det.append(sum, table);
        card.appendChild(det);
      }
    });
  }

  function emptyStates() {
    const hints = {
      dashboard: ['هنوز چیزی برای امروز برنامه‌ریزی نشده', 'برنامهٔ هفتگی را بساز تا زنگ‌های امروز ساخته شوند.', 'plan', 'رفتن به برنامهٔ هفتگی'],
      mistakes: ['فهرست اشتباهات خالی است', 'اولین تست اشتباه را ثبت کن تا در زنگ‌های مرور بیاید.', 'mistakes', 'ثبت اشتباه'],
      resources: ['هنوز منبعی ثبت نشده', 'درس و فصل‌ها را اضافه کن تا درصد پیشرفت معنا پیدا کند.', 'resources', 'افزودن منبع'],
      reports: ['برای این هفته گزارشی ساخته نشده', 'تاریخ شروع هفته را انتخاب و گزارش را بساز.', 'reports', 'ساخت گزارش']
    };
    $$('.page.active .empty').forEach((el) => {
      if (el.dataset.enh === '1' || el.closest('.empty-card')) return;
      el.dataset.enh = '1';
      const page = el.closest('.page');
      const cfg = hints[page && page.id];
      if (!cfg) return;
      const wrap = document.createElement('div');
      wrap.className = 'empty-card';
      const ico = document.createElement('span');
      ico.className = 'empty-ico';
      ico.setAttribute('aria-hidden', 'true');
      ico.appendChild(svgNode('arrowUp', 'ico ico-lg'));
      const b = document.createElement('b');
      b.textContent = cfg[0];
      const pEl = document.createElement('p');
      pEl.textContent = el.textContent.trim() || cfg[1];
      const btn = document.createElement('button');
      btn.className = 'btn alt';
      btn.type = 'button';
      btn.dataset.goto = cfg[2];
      btn.textContent = cfg[3];
      wrap.append(ico, b, pEl, btn);
      el.replaceWith(wrap);
    });
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-goto]');
    if (b) {
      const fn = window.__arashShowPage;
      if (fn) fn(b.dataset.goto);
    }
  });

  /* ═══════════════════════════════════════════════════════════════════
     H. تقویم و عقب‌ماندگی: هشدار ۷ روزه (J1) + باز شدن گذشته (J2)
     ═══════════════════════════════════════════════════════════════════ */
  function calPolish() {
    const t = new Date();
    const cutoff = new Date(t.getTime() - 7 * 86400000);
    $$('#monthGrid .daybtn').forEach((btn) => {
      const iso = btn.dataset.date;
      if (!iso) return;
      const old = new Date(iso + 'T12:00:00') < cutoff;
      // نارنجی «ناقص» فقط برای ۷ روز اخیر معنا دارد؛ گذشتهٔ دور خنثی می‌شود
      const bg = btn.style.getPropertyValue('--daybg');
      if (old && (bg === '#e0a13a' || bg === '#8d8f9c')) {
        btn.style.opacity = '.62';
        btn.classList.add('cal-amber-dim');
      }
    });
  }

  /* ═══════════════════════════════════════════════════════════════════
     I. کارت‌های پیشنهاد و هشدار میز کار (I2, I3, I5, K1, K2)
     ═══════════════════════════════════════════════════════════════════ */
  async function dashboardInsights() {
    const page = $('dashboard');
    if (!page || !page.classList.contains('active')) return;
    if (!window.ARASH || !window.ARASH.all || !window.ARASH.ready) return;
    if (page.dataset.insights === 'busy') return;
    page.dataset.insights = 'busy';
    try {
      await window.ARASH.ready;
      const [records, mistakes, slots, resources] = await Promise.all([
        window.ARASH.all('records'), window.ARASH.all('mistakes'),
        window.ARASH.all('slots'), window.ARASH.all('resources')
      ]);
      $$('#dashboard [data-sys-card]').forEach((n) => n.remove());
      const host = $('todaySlots') ? $('todaySlots').parentElement : page;
      const cards = [];

      const lastDate = records.map((r) => r.date).sort().pop();
      const gapDays = lastDate ? Math.floor((new Date(window.ARASH.localDate() + 'T12:00:00') - new Date(lastDate + 'T12:00:00')) / 86400000) : 0;

      // (K2) بازگشت پس از یک هفته غیبت
      if (lastDate && gapDays >= 7) {
        cards.push(`<div class="notice info" data-sys-card="gap">
          <span class="n-ico" aria-hidden="true">${svg('clock','ico ico-lg')}</span>
          <div><b>${toFa(gapDays)} روز از آخرین ثبت فاصله گرفته</b>
          <p>برای برگشتن لازم نیست همهٔ عقب‌ماندگی را جبران کنی. یک روز سبک با دو زنگ ساده، مسیر را دوباره باز می‌کند.</p>
          <div class="n-actions"><button class="btn alt sm" type="button" data-soft-week="1">پیشنهاد روز سبک</button></div></div>
        </div>`);
      }

      // (I2) سقف روزانهٔ عقب‌ماندگی
      const cap = Number(store.get('backlogCap', 4));
      const openMistakes = mistakes.filter((m) => (m.status !== 'fixed')).length;
      const pending = records.filter((r) => r.status !== 'done').length;
      if (pending >= cap * 3) {
        cards.push(`<div class="notice warn" data-sys-card="cap">
          <span class="n-ico" aria-hidden="true">${svg('report','ico ico-lg')}</span>
          <div><b>عقب‌ماندگی از سقف روزانه گذشته</b>
          <p>${toFa(pending)} زنگ ثبت‌نشده روی هم مانده. سقف امروز ${toFa(cap)} کار جبرانی است؛ بیشتر از این، عقب‌ماندگی را عمیق‌تر می‌کند.</p>
          <div class="n-actions"><button class="btn alt sm" type="button" data-open="mistakes">دیدن عقب‌ماندگی</button></div></div>
        </div>`);
      }

      // (I3) پیشنهاد مرور — اجباری نیست، پیشنهاد است
      if (openMistakes > 0) {
        const bySubject = {};
        mistakes.forEach((m) => { if (m.status !== 'fixed') bySubject[m.subject] = (bySubject[m.subject] || 0) + 1; });
        const top = Object.entries(bySubject).sort((a, b) => b[1] - a[1])[0];
        cards.push(`<div class="notice" data-sys-card="review">
          <span class="n-ico" aria-hidden="true">${svg('mistake','ico ico-lg')}</span>
          <div><b>پیشنهاد مرور امروز</b>
          <p>${toFa(openMistakes)} اشتباه باز داری؛ بیشترین‌ها در «${top[0]}» (${toFa(top[1])} مورد). یک زنگ مرور ۲۵ دقیقه‌ای کافی است — اجباری نیست.</p>
          <div class="n-actions"><button class="btn alt sm" type="button" data-open="mistakes">دیدن فهرست</button><button class="btn alt sm" type="button" data-dismiss="review">بعداً</button></div></div>
        </div>`);
      }

      // (I5) بازخورد مثبت هفتگی واقعی
      const week = records.filter((r) => {
        const d = new Date(r.date + 'T12:00:00');
        return Date.now() - d.getTime() < 7 * 86400000 && r.status === 'done';
      });
      if (week.length >= 5) {
        cards.push(`<div class="notice ok" data-sys-card="week">
          <span class="n-ico" aria-hidden="true">${svg('check','ico ico-lg')}</span>
          <div><b>این هفته ${toFa(week.length)} زنگ را کامل کردی</b>
          <p>بیشترین کار در «${(resources[0] && resources[0].subject) || 'درس‌ها'}» ثبت شده است. یک هفتهٔ پیوسته ارزش ثبت دارد؛ نمودار استمرار را ببین.</p>
          <div class="n-actions"><button class="btn alt sm" type="button" data-open="charts">دیدن نمودارها</button></div></div>
        </div>`);
      }

      // (K1) فرض ۹۰ روزه، آشکار و قابل بررسی
      const start = (window.ARASH.setting && null) || ($('sStartDate') && $('sStartDate').value) || '';
      if (start && window.ARASH.isoJalali) {
        const used = Math.floor((new Date(window.ARASH.localDate() + 'T12:00:00') - new Date(start + 'T12:00:00')) / 86400000);
        if (used > 75 && used <= 90) {
          cards.push(`<div class="notice warn" data-sys-card="day90">
            <span class="n-ico" aria-hidden="true">${svg('calendar','ico ico-lg')}</span>
            <div><b>روز ${toFa(Math.max(1, used + 1))} از ۹۰</b>
            <p>برنامهٔ ۹۰ روزه نزدیک پایان است. تصمیم بگیر: تمدید تاریخ شروع، یا بستن دوره و ساختن برنامهٔ تازه — هیچ سابقه‌ای پاک نمی‌شود.</p>
            <div class="n-actions"><button class="btn alt sm" type="button" data-open="settingsRules">تنظیمات برنامه</button></div></div>
          </div>`);
        }
      }

      if (cards.length) {
        const frag = document.createElement('div');
        frag.innerHTML = cards.join('');
        const anchor = $('dashboardProgress');
        const nodes = Array.from(frag.children);
        nodes.forEach((n) => page.insertBefore(n, anchor ? anchor.nextSibling : page.firstChild));
      }
    } catch (e) {
      errorBoundary(e, 'dashboardInsights');
    } finally {
      page.dataset.insights = 'done';
    }
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-dismiss]')) {
      const card = e.target.closest('[data-sys-card]');
      if (card) card.remove();
    }
    const open = e.target.closest('[data-open]');
    if (open && window.__arashShowPage) window.__arashShowPage(open.dataset.open);
    if (e.target.closest('[data-soft-week]')) {
      notify('پیشنهاد روز سبک: دو زنگ ۲۵ دقیقه‌ای از درس‌هایی که آخرین بار خوانده‌ای. زنگ‌ها را در صفحهٔ برنامه با «افزودن زنگ» بساز؛ چیزی خودکار تغییر نمی‌کند.', 'info', 7000);
    }
  });

  /* ═══════════════════════════════════════════════════════════════════
     J. به‌روزرسانی سرویس‌ورکر با اطلاع کاربر (H6)
     ═══════════════════════════════════════════════════════════════════ */
  function watchSW(reg) {
    if (!reg) return;
    const offer = (worker) => {
      if (!worker) return;
      const host = toastHost();
      const el = document.createElement('div');
      el.className = 'toast';
      el.innerHTML = `<i aria-hidden="true">↓</i><span>نسخهٔ تازهٔ آرش آماده است. <button class="btn alt sm" type="button" style="min-height:32px">به‌روزرسانی</button></span>`;
      el.querySelector('button').addEventListener('click', () => {
        const button=el.querySelector('button'); button.disabled=true; button.textContent='در حال به‌روزرسانی…';
        navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
        worker.postMessage({ type: 'SKIP_WAITING' });
      });
      host.appendChild(el);
      setTimeout(() => el.remove(), 20000);
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════
     K. پشتیبان رمزدار (H7)
     ═══════════════════════════════════════════════════════════════════ */
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function encryptBackup(text, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    const aes = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, enc.encode(text));
    return { v: 3, encrypted: true, kdf: 'PBKDF2-SHA256-120k', salt: b64(salt), iv: b64(iv), payload: b64(ct) };
  }

  async function decryptBackup(obj, password) {
    const salt = unb64(obj.salt), iv = unb64(obj.iv);
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    const aes = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aes, unb64(obj.payload));
    return dec.decode(pt);
  }

  /* ═══════════════════════════════════════════════════════════════════
     L. کارت اشتراک هفتگی PNG (J3)
     ═══════════════════════════════════════════════════════════════════ */
  async function shareCard() {
    try {
      const [records, resources] = await Promise.all([window.ARASH.all('records'), window.ARASH.all('resources')]);
      const c = document.createElement('canvas');
      c.width = 1080; c.height = 1350;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 1080, 1350);
      grd.addColorStop(0, '#2b1a4a'); grd.addColorStop(1, '#160f28');
      g.fillStyle = grd; g.fillRect(0, 0, 1080, 1350);
      g.fillStyle = 'rgba(255,255,255,.06)';
      g.beginPath(); g.arc(900, 180, 320, 0, Math.PI * 2); g.fill();

      const done = records.filter((r) => r.status === 'done').length;
      const total = records.length || 1;
      const pct = Math.round((done / total) * 100);
      const pages = records.reduce((s, r) => s + (r.pages || 0) + (r.carriedPages || 0) + (r.makeupCompletedPages || 0), 0);
      const tests = records.reduce((s, r) => s + (r.tests || 0) + (r.carriedTests || 0) + (r.makeupCompletedTests || 0), 0);

      g.textAlign = 'center';
      g.fillStyle = '#fff';
      g.font = '900 96px Arial';
      g.fillText('ARASH', 540, 230);
      g.fillStyle = 'rgba(220,205,255,.85)';
      g.font = '600 30px Tahoma';
      g.fillText('کارنامهٔ هفتگی مطالعه', 540, 300);

      g.fillStyle = 'rgba(255,255,255,.10)';
      g.fillRect(90, 380, 900, 640);
      const cells = [['درصد تکمیل', pct + '٪'], ['زنگ کامل‌شده', String(done)], ['کل زنگ', String(total)], ['صفحه', String(pages)], ['تست', String(tests)], ['درس فعال', String(resources.length)]];
      cells.forEach(([k, v], i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const x = 90 + col * 450 + 225, y = 380 + row * 210 + 110;
        g.fillStyle = '#efe7ff';
        g.font = '800 64px Tahoma';
        g.fillText(toFa(v), x, y);
        g.fillStyle = 'rgba(200,186,230,.8)';
        g.font = '600 26px Tahoma';
        g.fillText(k, x, y + 46);
      });
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.font = '500 24px Tahoma';
      g.fillText('ساخته‌شده در آرش · دادهٔ محلی، بدون ارسال به سرور', 540, 1210);

      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = 'arash-week-card.png';
      a.click();
      notify('کارت هفتگی ساخته شد و دانلود شد.', 'success');
    } catch (e) { errorBoundary(e, 'shareCard'); }
  }

  /* ═══════════════════════════════════════════════════════════════════
     M. تنظیمات تازه: گونهٔ فصلی، حرکت، سقف عقب‌ماندگی، اشتراک، چاپ
     ═══════════════════════════════════════════════════════════════════ */
  const ACCENTS = [['arash', '#6a45b8', 'بنفش'], ['sabz', '#2f7d63', 'سبز'], ['narenj', '#a75f16', 'نارنجی'], ['abi', '#2f5f96', 'آبی']];

  function applyAccent(a) { document.documentElement.dataset.accent = a; store.set('accent', a); }
  function applyMotion(m) { document.documentElement.dataset.motion = m; store.set('motion', m); }

  function injectSettings() {
    const host = $('settingsAppearance');
    if (!host || host.dataset.sys === '1') return;
    host.dataset.sys = '1';
    const cards = $$('.card', host);
    const last = cards[cards.length - 1];
    const block = document.createElement('div');
    block.className = 'card';
    block.innerHTML = `
      <h3>شخصی‌سازی</h3>
      <div class="sys-row"><div><b>گونهٔ رنگی</b><small>رنگ تأکیدی برنامه؛ هویت اصلی بنفش می‌ماند.</small>
        <div class="swatches">${ACCENTS.map(([k, c, n]) => `<button class="swatch" type="button" data-accent="${k}" data-name="${n}" style="background:${c}" aria-label="گونهٔ ${n}" aria-pressed="${(store.get('accent', 'arash') === k)}"></button>`).join('')}</div>
      </div></div>
      <div class="sys-row"><div><b>کاهش حرکت</b><small>انیمیشن‌ها و جشن‌ها کم‌رنگ می‌شوند.</small></div>
        <button class="btn alt sm" type="button" id="sysMotion" aria-pressed="${store.get('motion', 'full') === 'calm'}">${store.get('motion', 'full') === 'calm' ? 'فعال' : 'خاموش'}</button></div>
      <div class="sys-row"><div><b>آستانهٔ هشدار عقب‌ماندگی</b><small>بیشتر از این عدد، هشدار عقب‌ماندگی نشان داده می‌شود.</small></div>
        <button class="btn alt sm" type="button" id="sysCap">${toFa(store.get('backlogCap', 4))} کار</button></div>
      <div class="sys-row"><div><b>کارت اشتراک هفتگی</b><small>تصویر PNG از خلاصهٔ هفته، بدون ارسال داده.</small></div>
        <button class="btn alt sm" type="button" id="sysShare">ساخت تصویر</button></div>
      <div class="sys-row"><div><b>برگهٔ چاپی</b><small>چاپ صفحهٔ فعلی با چیدمان کاغذی.</small></div>
        <button class="btn alt sm" type="button" id="sysPrint">چاپ</button></div>`;
    if (last && last.parentElement) last.insertAdjacentElement('beforebegin', block);
    else host.appendChild(block);

    block.addEventListener('click', (e) => {
      const sw = e.target.closest('[data-accent]');
      if (sw) {
        applyAccent(sw.dataset.accent);
        $$('[data-accent]', block).forEach((b) => b.setAttribute('aria-pressed', String(b === sw)));
        notify('گونهٔ رنگی به «' + sw.dataset.name + '» تغییر کرد.', 'success');
      }
      if (e.target.closest('#sysMotion')) {
        const cur = store.get('motion', 'full');
        const next = cur === 'calm' ? 'full' : 'calm';
        applyMotion(next);
        e.target.textContent = next === 'calm' ? 'فعال' : 'خاموش';
        e.target.setAttribute('aria-pressed', String(next === 'calm'));
      }
      if (e.target.closest('#sysCap')) {
        promptDialog('هشدار پس از چند زنگ عقب‌مانده نمایش داده شود؟', String(store.get('backlogCap', 4)), { type: 'number', min: 1, max: 20, title: 'آستانهٔ هشدار' })
          .then((v) => {
            if (v == null) return;
            store.set('backlogCap', Number(v));
            e.target.textContent = toFa(v) + ' کار';
            notify('آستانهٔ هشدار روی ' + toFa(v) + ' کار تنظیم شد.', 'success');
          });
      }
      if (e.target.closest('#sysShare')) shareCard();
      if (e.target.closest('#sysPrint')) window.print();
    });
  }

  /* ═══════════════════════════════════════════════════════════════════
     N. چرخهٔ عمر: afterPage / enhance
     ═══════════════════════════════════════════════════════════════════ */
  let enhanceQueued = false,
    firstEnhance = true;
  function enhance() {
    if (enhanceQueued) return;
    enhanceQueued = true;
    requestAnimationFrame(() => {
      enhanceQueued = false;
      try {
        paintIcons();
        /* فقط ناحیهٔ فعال + پوستهٔ ثابت؛ پیمایش کل صفحه فقط بار اول
           (پیش‌تر هر رندر کل DOM را می‌گشت: ۱٫۴–۲٫۰ms روی هر تغییر) */
        if (firstEnhance) {
          firstEnhance = false;
          persianize(document.body);
        } else {
          const scope = document.querySelector('.page.active');
          if (scope) persianize(scope);
          const tb = $('toolbarCurrent');
          if (tb) persianize(tb.parentElement);
        }
        dateEchoes(document);
        numberEchoes(document);
        chartA11y();
        emptyStates();
        calPolish();
        document.body.setAttribute('aria-busy', 'false');
      } catch (e) { errorBoundary(e, 'enhance'); }
    });
  }

  function afterPage(page) {
    // (B1) ریست اسکرول: صفحهٔ تازه از بالا باز می‌شود
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    document.body.setAttribute('aria-busy', 'true');
    setTimeout(() => document.body.setAttribute('aria-busy', 'false'), 180);
    buildToc(page);
    enhance();
    if (page === 'dashboard') dashboardInsights();
    if (page === 'settingsAppearance') injectSettings();
    // فوکوس معنایی برای صفحه‌خوان
    try { (document.querySelector('.page.active h1') || document.querySelector('.page.active h2'))?.setAttribute('tabindex', '-1'); } catch {}
  }

  /* ═══════════════════════════════════════════════════════════════════
     O. راه‌اندازی
     ═══════════════════════════════════════════════════════════════════ */
  window.ARASHUI = ARASHUI;
  window.ARASH_SYS = {
    afterPage, enhance, notify, celebrate, errorBoundary, watchSW, errorScreen, escHtml,
    choice: choiceDialog, form: formDialog,
    encryptBackup, decryptBackup, shareCard, toFa, store,
    applyAccent, applyMotion, injectSettings
  };



  /* هر محتوایی که بعد از enhance می‌آید (نمودارها، فهرست‌های async) هم پوشش می‌گیرد */
  /* فارسی‌سازی رویدادی، نه کل‌صفحه‌ای:
     فقط ریشهٔ گره‌هایی که تازه اضافه شده‌اند پیمایش می‌شود. پیش‌تر هر تغییر DOM
     یک پیمایش کامل (~۲٬۲۰۰ گره، ۱٫۴–۲٫۰ms) روی رشتهٔ اصلی می‌انداخت. */
  function watchDom() {
    if (!window.MutationObserver) return;
    let t = 0;
    const roots = new Set();
    const mo = new MutationObserver((muts) => {
      let dirty = false;
      for (const m of muts) {
        if (m.type !== 'childList') continue;
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1 || n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE') continue;
          roots.add(n);
          dirty = true;
        }
      }
      if (!dirty) return;
      clearTimeout(t);
      t = setTimeout(() => {
        const list = Array.from(roots);
        roots.clear();
        for (const el of list) { if (el.isConnected) { try { persianize(el); } catch {} } }
      }, 60);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  document.addEventListener('DOMContentLoaded', () => {
    watchDom();
    if (storageBlocked()) setTimeout(storageNotice, 700);
    setupToTop();
    paintIcons();
    applyAccent(store.get('accent', 'arash'));
    if (store.get('motion', 'full') === 'calm') applyMotion('calm');
    enhance();
    if (navigator.serviceWorker) {
      navigator.serviceWorker.ready.then((reg) => watchSW(reg)).catch(() => {});
    }
  });

  window.addEventListener('error', (e) => errorBoundary(e.error || e.message, 'window'));
  window.addEventListener('unhandledrejection', (e) => errorBoundary(e.reason, 'promise'));
})();
