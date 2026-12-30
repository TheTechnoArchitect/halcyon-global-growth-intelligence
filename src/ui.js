/* =========================================================================
   UI utilities: formatting, tooltip, drawer, modal, toast, count-up
   ========================================================================= */
(function () {
  const GI = (typeof window !== 'undefined' ? (window.GI = window.GI || {}) : (globalThis.GI = globalThis.GI || {}));

  const fmt = {
    usd(x, d) {
      if (x === null || x === undefined || isNaN(x)) return '—';
      const s = x < 0 ? '−' : ''; x = Math.abs(x);
      if (x >= 1000) return s + '$' + (x / 1000).toFixed(d === undefined ? (x >= 10000 ? 1 : 2) : d) + 'B';
      if (x >= 100) return s + '$' + Math.round(x) + 'M';
      if (x >= 10) return s + '$' + x.toFixed(1) + 'M';
      if (x >= 0.1) return s + '$' + x.toFixed(1) + 'M';
      return s + '$' + (x * 1000).toFixed(0) + 'K';
    },
    usdM(x) { return (x < 0 ? '−' : '') + '$' + Math.abs(Math.round(x)) + 'M'; },
    pct(x, d) { return (x * 100).toFixed(d === undefined ? 1 : d) + '%'; },
    pp(x, d) { return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x * 100).toFixed(d === undefined ? 1 : d) + ' pts'; },
    num(x, d) { return Number(x).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d === undefined ? 0 : d }); },
    sgn(x, d) { return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(d === undefined ? 0 : d); },
    esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); },
  };

  /* --------------------------- tooltip (delegated) --------------------------- */
  let tipEl, tipLock = false;
  function tipShow(html, ev) {
    if (!tipEl) tipEl = document.getElementById('tip');
    tipEl.innerHTML = html; tipEl.classList.add('show');
    tipMove(ev);
  }
  function tipMove(ev) {
    if (!tipEl || !tipEl.classList.contains('show')) return;
    const pad = 14; const r = tipEl.getBoundingClientRect();
    let x = ev.clientX + pad, y = ev.clientY + pad;
    if (x + r.width > innerWidth - 8) x = ev.clientX - r.width - pad;
    if (y + r.height > innerHeight - 8) y = ev.clientY - r.height - pad;
    tipEl.style.left = Math.max(6, x) + 'px'; tipEl.style.top = Math.max(6, y) + 'px';
  }
  function tipHide() { if (tipEl) tipEl.classList.remove('show'); }

  function bindTips() {
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t) { tipShow(t.getAttribute('data-tip'), e); tipLock = true; }
    });
    document.addEventListener('mousemove', (e) => { if (tipLock) tipMove(e); });
    document.addEventListener('mouseout', (e) => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) { tipHide(); tipLock = false; }
    });
    document.addEventListener('scroll', () => { if (tipLock) { tipHide(); tipLock = false; } }, true);
  }

  /* ------------------------------- drawer ------------------------------- */
  function drawer(html) {
    const root = document.getElementById('drawerRoot');
    root.innerHTML = `<div class="drawer-bg" data-close="1"></div><aside class="drawer" id="drawer">${html}</aside>`;
    requestAnimationFrame(() => { root.querySelector('.drawer-bg').classList.add('show'); root.querySelector('.drawer').classList.add('show'); });
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    const root = document.getElementById('drawerRoot');
    const d = root.querySelector('.drawer'); if (!d) return;
    d.classList.remove('show'); root.querySelector('.drawer-bg').classList.remove('show');
    document.body.style.overflow = '';
    setTimeout(() => { if (root.querySelector('.drawer') === d) root.innerHTML = ''; }, 240);
  }
  function drawerOpen() { return !!document.querySelector('#drawerRoot .drawer'); }

  /* -------------------------------- modal -------------------------------- */
  function modal(html, wide) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-bg" data-close="1"><div class="modal ${wide ? 'wide' : ''}" id="modalBox">${html}</div></div>`;
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    const root = document.getElementById('modalRoot');
    root.innerHTML = ''; document.body.style.overflow = '';
  }

  /* -------------------------------- toast -------------------------------- */
  let toastT;
  function toast(msg, ms) {
    const el = document.getElementById('toast');
    el.innerHTML = `<span style="color:var(--gold2)">◆</span> ${msg}`;
    el.classList.add('show'); clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), ms || 2600);
  }

  /* ------------------------------ count-up ------------------------------ */
  function countUp(el) {
    const to = parseFloat(el.getAttribute('data-to')); const kind = el.getAttribute('data-fmt') || 'usd';
    const dur = 700; const t0 = performance.now(); const dec = el.getAttribute('data-dec');
    function frame(t) {
      const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3);
      const v = to * e;
      if (kind === 'usd') el.textContent = fmt.usd(v, dec === null ? undefined : parseFloat(dec));
      else if (kind === 'pct') el.textContent = fmt.pct(v / 100, 1);
      else if (kind === 'int') el.textContent = Math.round(v).toLocaleString('en-US');
      else if (kind === 'x') el.textContent = v.toFixed(2) + '×';
      if (k < 1) requestAnimationFrame(frame);
      else el.setAttribute('data-done', '1');
    }
    requestAnimationFrame(frame);
  }
  function runCountUps(root) { (root || document).querySelectorAll('[data-to]:not([data-done])').forEach(countUp); }

  /* -------------------------------- icons -------------------------------- */
  const ICONS = {
    plus: '<path d="M8 3v10M3 8h10"/>',
    check: '<path d="M3 8.5l3.2 3.2L13 4.5"/>',
    arrow: '<path d="M3 8h10M9 4l4 4-4 4"/>',
    trend: '<path d="M2 12l4-4 3 2 5-6M10 4h4v4"/>',
    globe: '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2 2 2 10 0 12M8 2c-2 2-2 10 0 12"/>',
    bolt: '<path d="M9 1L3 9h4l-1 6 6-8H8z"/>',
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
    shield: '<path d="M8 1.5l5 2v4c0 3.5-2.2 5.7-5 7-2.8-1.3-5-3.5-5-7v-4z"/>',
    clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
    chart: '<path d="M2 13V3M2 13h12M5 10V7M8 10V4M11 10V6"/>',
  };
  function icon(name, size) {
    return `<svg width="${size || 14}" height="${size || 14}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto">${ICONS[name] || ''}</svg>`;
  }

  /* ------------------------- number animation helper ------------------------- */
  function kpi(label, value, sub, opts) {
    opts = opts || {};
    return `<div class="kpi ${opts.cls || ''}" ${opts.tip ? `data-tip="${fmt.esc(opts.tip)}"` : ''}>
      <div class="l">${label}</div>
      <div class="v">${value}</div>
      ${sub ? `<div class="s">${sub}</div>` : ''}
    </div>`;
  }

  GI.ui = { fmt, tipShow, tipHide, bindTips, drawer, closeDrawer, drawerOpen, modal, closeModal, toast, countUp, runCountUps, icon, kpi };
})();
