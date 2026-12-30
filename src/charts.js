/* =========================================================================
   SVG chart primitives (pure string builders — no dependencies)
   ========================================================================= */
(function () {
  const GI = (typeof window !== 'undefined' ? (window.GI = window.GI || {}) : (globalThis.GI = globalThis.GI || {}));
  const U = GI.ui; const fmt = U.fmt;
  const esc = fmt.esc;

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))); const n = v / p;
    const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return m * p;
  }
  function ticks(min, max, n) {
    const out = []; const step = (max - min) / n;
    for (let i = 0; i <= n; i++) out.push(min + step * i);
    return out;
  }
  function svg(w, h, inner) {
    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img">${inner}</svg>`;
  }

  /* ------------------------------- line chart ------------------------------- */
  function line(o) {
    const w = o.w || 720, h = o.h || 260;
    const m = Object.assign({ t: 16, r: 18, b: 30, l: 52 }, o.margin || {});
    const series = o.series || [];
    let xs = [], ys = [];
    series.forEach(s => s.pts.forEach(p => { xs.push(p[0]); ys.push(p[1]); }));
    if (o.target !== undefined) ys.push(o.target);
    let xMin = o.xMin !== undefined ? o.xMin : Math.min(...xs), xMax = o.xMax !== undefined ? o.xMax : Math.max(...xs);
    let yMin = o.yMin !== undefined ? o.yMin : Math.min(0, ...ys), yMax = o.yMax !== undefined ? o.yMax : niceMax(Math.max(...ys) * 1.08);
    if (xMax === xMin) xMax = xMin + 1;
    const X = v => m.l + (v - xMin) / (xMax - xMin) * (w - m.l - m.r);
    const Y = v => h - m.b - (v - yMin) / (yMax - yMin) * (h - m.t - m.b);
    const yf = o.yFmt || (v => fmt.usd(v, v >= 10000 ? 1 : 2));
    let s = '';
    // gridlines
    ticks(yMin, yMax, o.yTicks || 4).forEach(t => {
      s += `<line class="grid-l" x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}"/>`;
      s += `<text class="tick" x="${m.l - 8}" y="${Y(t) + 3}" text-anchor="end">${yf(t)}</text>`;
    });
    // x ticks
    const xt = o.xTicks || 6;
    for (let i = 0; i <= xt; i++) {
      const v = xMin + (xMax - xMin) * i / xt; const x = X(v);
      const lab = o.xFmt ? o.xFmt(v) : (o.xLabels ? (o.xLabels[Math.round(v)] || '') : v);
      s += `<text class="tick" x="${x}" y="${h - 9}" text-anchor="middle">${lab}</text>`;
    }
    if (o.bands) o.bands.forEach(b => {
      s += `<rect x="${m.l}" y="${Y(b.to)}" width="${w - m.l - m.r}" height="${Math.max(0, Y(b.from) - Y(b.to))}" fill="${b.color || 'rgba(255,255,255,.03)'}"/>`;
    });
    if (o.target !== undefined) {
      s += `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(o.target)}" y2="${Y(o.target)}" stroke="${o.targetColor || '#d9a441'}" stroke-width="1.2" stroke-dasharray="5 4"/>`;
      s += `<text class="tick" x="${w - m.r}" y="${Y(o.target) - 6}" text-anchor="end" style="fill:${o.targetColor || '#e8b75a'}">${o.targetLabel || ''}</text>`;
    }
    series.forEach(se => {
      const pts = se.pts.map(p => [X(p[0]), Y(p[1])]);
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
      if (se.area) {
        const dA = d + `L${pts[pts.length - 1][0].toFixed(1)},${Y(Math.max(yMin, 0))}L${pts[0][0].toFixed(1)},${Y(Math.max(yMin, 0))}Z`;
        s += `<path d="${dA}" fill="${se.color}" opacity="${se.areaOpacity || .12}"/>`;
      }
      s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="${se.width || 2.2}" stroke-linejoin="round" stroke-linecap="round" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''}/>`;
      if (se.dots) se.pts.forEach(p => { s += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="${se.color}"/>`; });
      if (se.endLabel) {
        const lp = se.pts[se.pts.length - 1];
        s += `<text class="val" x="${X(lp[0]) + 6}" y="${Y(lp[1]) + 4}" style="fill:${se.color};font-size:11px">${se.endLabel}</text>`;
      }
    });
    if (o.legend !== false && series.filter(x => x.name).length) {
      s += legendHtml(series.filter(x => x.name).map(x => ({ label: x.name, color: x.color })), m.l, h - 2, true);
    }
    return svg(w, h, s);
  }
  function legendHtml(items, x, y, inside) {
    let s = ''; let cx = x;
    items.forEach(it => {
      s += `<rect x="${cx}" y="${y - 8}" width="8" height="8" rx="2" fill="${it.color}"/>`;
      s += `<text x="${cx + 12}" y="${y}" style="font-size:10.5px;fill:#a7aebb">${esc(it.label)}</text>`;
      cx += 12 + it.label.length * 5.6 + 14;
    });
    return s;
  }

  /* ------------------------------- bar chart ------------------------------- */
  function bars(o) {
    const w = o.w || 720, h = o.h || 240;
    const m = Object.assign({ t: 18, r: 12, b: 46, l: 52 }, o.margin || {});
    const data = o.data || [];
    const vals = data.map(d => d.value);
    const yMin = o.yMin !== undefined ? o.yMin : Math.min(0, ...vals);
    const yMax = o.yMax !== undefined ? o.yMax : niceMax(Math.max(0, ...vals) * 1.1);
    const Y = v => h - m.b - (v - yMin) / (yMax - yMin) * (h - m.t - m.b);
    const bw = (w - m.l - m.r) / data.length;
    let s = '';
    ticks(yMin, yMax, o.yTicks || 4).forEach(t => {
      s += `<line class="grid-l" x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text class="tick" x="${m.l - 8}" y="${Y(t) + 3}" text-anchor="end">${(o.yFmt || (v => fmt.usd(v, 2)))(t)}</text>`;
    });
    data.forEach((d, i) => {
      const x = m.l + i * bw + bw * (o.gap || 0.2) / 2, bwid = bw * (1 - (o.gap || 0.2));
      const y0 = Y(Math.max(0, yMin)), y1 = Y(d.value);
      const top = Math.min(y0, y1), hh = Math.max(1, Math.abs(y1 - y0));
      s += `<rect x="${x}" y="${top}" width="${bwid}" height="${hh}" rx="3" fill="${d.color || '#d9a441'}" opacity="${d.alpha || .9}"/>`;
      if (d.valueLabel !== false && o.valueLabels !== false) s += `<text class="val" x="${x + bwid / 2}" y="${top - 5}" text-anchor="middle" style="font-size:10.5px">${d.label2 || (o.vFmt || (v => fmt.usd(v, 2)))(d.value)}</text>`;
      const lines = String(d.label).split('|');
      lines.forEach((ln, k) => { s += `<text class="tick" x="${x + bwid / 2}" y="${h - m.b + 15 + k * 11}" text-anchor="middle">${esc(ln)}</text>`; });
    });
    if (o.target !== undefined) {
      s += `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(o.target)}" y2="${Y(o.target)}" stroke="${o.targetColor || '#58c4b0'}" stroke-width="1.2" stroke-dasharray="5 4"/>`;
      s += `<text class="tick" x="${w - m.r}" y="${Y(o.target) - 5}" text-anchor="end" style="fill:${o.targetColor || '#58c4b0'}">${o.targetLabel || ''}</text>`;
    }
    return svg(w, h, s);
  }

  /* ------------------------------ horizontal bars ------------------------------ */
  function hbars(o) {
    const rows = o.data || []; const rowH = o.rowH || 26; const w = o.w || 620; const h = rows.length * rowH + 10;
    const max = o.max || Math.max(...rows.map(r => Math.abs(r.value)), 1);
    const labelW = o.labelW || 150; const valW = o.valW || 72;
    let s = '';
    rows.forEach((r, i) => {
      const y = i * rowH + 5; const bw = Math.max(1, Math.abs(r.value) / max * (w - labelW - valW));
      s += `<text class="lbl" x="0" y="${y + rowH / 2 + 3}" style="font-size:11px">${esc(r.label)}</text>`;
      s += `<rect x="${labelW}" y="${y + 5}" width="${w - labelW - valW}" height="${rowH - 14}" rx="4" fill="rgba(255,255,255,.04)"/>`;
      s += `<rect x="${labelW}" y="${y + 5}" width="${bw.toFixed(1)}" height="${rowH - 14}" rx="4" fill="${r.color || '#d9a441'}" class="animate-w" style="animation-delay:${i * 40}ms"/>`;
      s += `<text class="val" x="${w}" y="${y + rowH / 2 + 3}" text-anchor="end" style="font-size:11px">${r.label2 || fmt.usd(r.value, 2)}</text>`;
    });
    return svg(w, h, s);
  }

  /* ------------------------------- waterfall ------------------------------- */
  // items: [{label, value, type:'base'|'delta'|'neg'|'total'}]
  function waterfall(o) {
    const w = o.w || 760, h = o.h || 300;
    const m = Object.assign({ t: 24, r: 14, b: 52, l: 54 }, o.margin || {});
    const items = o.items || [];
    let cum = 0, lo = 0, hi = 0; const bars = [];
    items.forEach(it => {
      if (it.type === 'base' || it.type === 'total') { bars.push({ ...it, from: 0, to: it.value, level: 0 }); cum = it.value; lo = Math.min(lo, 0); hi = Math.max(hi, it.value); }
      else { const from = cum, to = cum + it.value; bars.push({ ...it, from, to }); cum = to; lo = Math.min(lo, from, to); hi = Math.max(hi, from, to); }
    });
    const yMin = o.yMin !== undefined ? o.yMin : Math.min(0, lo);
    const yMax = o.yMax !== undefined ? o.yMax : niceMax(hi * 1.06);
    const Y = v => h - m.b - (v - yMin) / (yMax - yMin) * (h - m.t - m.b);
    const bw = (w - m.l - m.r) / bars.length;
    const yf = o.yFmt || (v => fmt.usd(v, 2));
    let s = '';
    ticks(yMin, yMax, 4).forEach(t => {
      s += `<line class="grid-l" x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text class="tick" x="${m.l - 8}" y="${Y(t) + 3}" text-anchor="end">${yf(t)}</text>`;
    });
    bars.forEach((b, i) => {
      const x = m.l + i * bw + bw * 0.16, bwid = bw * 0.68;
      const top = Math.min(Y(b.from), Y(b.to)), hh = Math.max(1.5, Math.abs(Y(b.from) - Y(b.to)));
      const col = b.color || (b.type === 'base' ? '#5a6475' : b.type === 'total' ? '#f0c36a' : b.value >= 0 ? '#58c4b0' : '#e0698a');
      s += `<rect x="${x}" y="${top}" width="${bwid}" height="${hh}" rx="3" fill="${col}" opacity="${b.type === 'base' ? .85 : .95}" class="animate-bar" style="animation-delay:${i * 55}ms"/>`;
      const lab = b.valueLabel || (b.type === 'base' || b.type === 'total' ? yf(b.value) : (b.value >= 0 ? '+' : '−') + yf(Math.abs(b.value)).replace('$', '$'));
      s += `<text class="val" x="${x + bwid / 2}" y="${top - 6}" text-anchor="middle" style="font-size:10.5px;fill:${b.type === 'delta' ? (b.value >= 0 ? '#8fe0cf' : '#f39ab2') : '#ece8df'}">${lab}</text>`;
      if (i < bars.length - 1) {
        const yy = Y(b.type === 'base' || b.type === 'total' ? b.to : b.to);
        s += `<line x1="${x + bwid}" x2="${x + bw + bw * 0.16}" y1="${yy}" y2="${yy}" stroke="rgba(255,255,255,.16)" stroke-dasharray="2 3"/>`;
      }
      String(b.label).split('|').forEach((ln, k) => {
        s += `<text class="tick" x="${x + bwid / 2}" y="${h - m.b + 15 + k * 11}" text-anchor="middle" style="${b.type === 'total' ? 'fill:#f0c36a;font-weight:700' : ''}">${esc(ln)}</text>`;
      });
    });
    return svg(w, h, s);
  }

  /* --------------------------------- bubble --------------------------------- */
  // points: [{id,x,y,r,color,label,tip}]
  function bubble(o) {
    const w = o.w || 760, h = o.h || 420;
    const m = Object.assign({ t: 20, r: 24, b: 42, l: 56 }, o.margin || {});
    const pts = o.points || [];
    let xMin = o.xMin !== undefined ? o.xMin : Math.min(...pts.map(p => p.x)), xMax = o.xMax !== undefined ? o.xMax : Math.max(...pts.map(p => p.x));
    let yMin = o.yMin !== undefined ? o.yMin : Math.min(...pts.map(p => p.y)), yMax = o.yMax !== undefined ? o.yMax : Math.max(...pts.map(p => p.y));
    // pad domains 6%
    const px = (xMax - xMin) * 0.07; xMin -= px; xMax += px;
    const py = (yMax - yMin) * 0.08; yMin -= py; yMax += py;
    const X = v => m.l + (v - xMin) / (xMax - xMin) * (w - m.l - m.r);
    const Y = v => h - m.b - (v - yMin) / (yMax - yMin) * (h - m.t - m.b);
    const xf = o.xFmt || (v => v.toFixed(1)), yf = o.yFmt || (v => v.toFixed(1));
    let s = '';
    ticks(yMin, yMax, 4).forEach(t => { s += `<line class="grid-l" x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text class="tick" x="${m.l - 8}" y="${Y(t) + 3}" text-anchor="end">${yf(t)}</text>`; });
    ticks(xMin, xMax, 6).forEach(t => { s += `<line class="grid-l" x1="${X(t)}" x2="${X(t)}" y1="${m.t}" y2="${h - m.b}"/><text class="tick" x="${X(t)}" y="${h - m.b + 16}" text-anchor="middle">${xf(t)}</text>`; });
    if (o.quadrants) {
      const q = o.quadrants;
      s += `<line x1="${X(q.x)}" x2="${X(q.x)}" y1="${m.t}" y2="${h - m.b}" stroke="rgba(217,164,65,.35)" stroke-dasharray="4 5"/>`;
      s += `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(q.y)}" y2="${Y(q.y)}" stroke="rgba(217,164,65,.35)" stroke-dasharray="4 5"/>`;
      [[q.tr, w - m.r - 8, m.t + 14, 'end'], [q.tl, m.l + 8, m.t + 14, 'start'], [q.br, w - m.r - 8, h - m.b - 8, 'end'], [q.bl, m.l + 8, h - m.b - 8, 'start']].forEach(([t, x, y, a]) => {
        if (t) s += `<text x="${x}" y="${y}" text-anchor="${a}" style="font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;fill:rgba(167,174,187,.6);font-weight:700">${t}</text>`;
      });
    }
    // draw largest first
    const sorted = [...pts].sort((a, b) => b.r - a.r);
    sorted.forEach((p, i) => {
      s += `<g class="hoverable" data-tip="${esc(p.tip || p.label || '')}" ${p.id ? `data-opp="${p.id}"` : ''} ${p.act ? `data-act="${p.act}"` : ''}>`;
      if (p.sel) s += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${p.r + 3.5}" fill="none" stroke="#f0c36a" stroke-width="1.6" opacity=".9"/>`;
      s += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${p.r}" fill="${p.color}" opacity="${p.dim ? 0.14 : (p.sel ? 0.85 : (o.opacity || .62))}" stroke="${p.color}" stroke-width="${p.strokeW || 1}" ${p.dim ? '' : 'stroke-opacity=".85"'}/>`;
      s += `</g>`;
    });
    if (o.xLabel) s += `<text class="lbl" x="${(m.l + w - m.r) / 2}" y="${h - 4}" text-anchor="middle" style="font-size:10.5px;fill:#8a93a3">${esc(o.xLabel)}</text>`;
    if (o.yLabel) s += `<text class="lbl" transform="translate(13,${(m.t + h - m.b) / 2}) rotate(-90)" text-anchor="middle" style="font-size:10.5px;fill:#8a93a3">${esc(o.yLabel)}</text>`;
    return svg(w, h, s);
  }

  /* -------------------------------- heatmap -------------------------------- */
  // rows:[{id,label}], cols:[{id,label}], get(rowId,colId) => {v, tip, label}
  function heatmap(o) {
    const rows = o.rows, cols = o.cols; const cw = o.cw || 74, ch = o.ch || 44; const lw = o.lw || 96, th = 30;
    const w = lw + cols.length * cw + 6, h = th + rows.length * ch + 6;
    let s = '';
    cols.forEach((c, j) => { s += `<text class="tick" x="${lw + j * cw + cw / 2}" y="${18}" text-anchor="middle" style="fill:#a7aebb;font-weight:600">${esc(c.label)}</text>`; });
    rows.forEach((r, i) => {
      s += `<text class="tick" x="${lw - 10}" y="${th + i * ch + ch / 2 + 4}" text-anchor="end" style="fill:#cfd5df">${esc(r.label)}</text>`;
      cols.forEach((c, j) => {
        const d = o.get(r.id, c.id);
        const x = lw + j * cw, y = th + i * ch;
        s += `<rect class="hm-cell ${d.act ? 'hoverable' : ''}" x="${x + 1.5}" y="${y + 1.5}" width="${cw - 3}" height="${ch - 3}" rx="6" fill="${d.fill}" ${d.tip ? `data-tip="${esc(d.tip)}"` : ''} ${d.act ? `data-act="${d.act}" data-id="${d.actId || (r.id + '|' + c.id)}"` : ''}/>`;
        s += `<text x="${x + cw / 2}" y="${y + ch / 2 + 4}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:${d.textColor || '#ece8df'};pointer-events:none">${d.label}</text>`;
      });
    });
    return svg(w, h, s);
  }

  /* ---------------------------------- donut ---------------------------------- */
  function donut(o) {
    const size = o.size || 180, th = o.thickness || 18; const r = size / 2 - th / 2 - 2; const cx = size / 2, cy = size / 2;
    const segs = (o.segments || []).filter(s => s.value > 0); const total = segs.reduce((a, s) => a + s.value, 0) || 1;
    let a0 = -Math.PI / 2; let s = '';
    segs.forEach(sg => {
      const a1 = a0 + sg.value / total * Math.PI * 2;
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      if (segs.length === 1) s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${sg.color}" stroke-width="${th}"/>`;
      else s += `<path d="M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}" fill="none" stroke="${sg.color}" stroke-width="${th}" ${sg.tip ? `data-tip="${esc(sg.tip)}" class="hoverable"` : ''}/>`;
      a0 = a1;
    });
    if (o.center) {
      s += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="serif" style="font-size:${o.center.bigSize || 30}px;fill:#ece8df">${o.center.big}</text>`;
      if (o.center.small) s += `<text x="${cx}" y="${cy + 16}" text-anchor="middle" style="font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;fill:#8a93a3;font-weight:700">${esc(o.center.small)}</text>`;
    }
    return `<svg viewBox="0 0 ${size} ${size + (o.foot ? 26 : 0)}" style="width:100%;max-width:${o.maxW || size}px;height:auto;display:block;margin:0 auto">${s}${o.foot ? `<text x="${cx}" y="${size + 14}" text-anchor="middle" style="font-size:10.5px;fill:#8a93a3">${esc(o.foot)}</text>` : ''}</svg>`;
  }

  /* ------------------------------- stacked bars ------------------------------- */
  // cats:[label], series:[{name,color,values:[]}]
  function stackBars(o) {
    const w = o.w || 720, h = o.h || 250;
    const m = Object.assign({ t: 20, r: 12, b: 34, l: 52 }, o.margin || {});
    const cats = o.cats, series = o.series;
    const totals = cats.map((_, i) => series.reduce((a, s) => a + (s.values[i] || 0), 0));
    const yMax = o.yMax || niceMax(Math.max(...totals, o.target || 0) * 1.08);
    const Y = v => h - m.b - v / yMax * (h - m.t - m.b);
    const bw = (w - m.l - m.r) / cats.length;
    let s = '';
    ticks(0, yMax, 4).forEach(t => { s += `<line class="grid-l" x1="${m.l}" x2="${w - m.r}" y1="${Y(t)}" y2="${Y(t)}"/><text class="tick" x="${m.l - 8}" y="${Y(t) + 3}" text-anchor="end">${(o.yFmt || (v => fmt.usd(v, 2)))(t)}</text>`; });
    cats.forEach((c, i) => {
      let acc = 0; const x = m.l + i * bw + bw * 0.22, wid = bw * 0.56;
      series.forEach((se, k) => {
        const v = se.values[i] || 0; if (v <= 0) return;
        const y1 = Y(acc + v), y0 = Y(acc);
        s += `<rect x="${x}" y="${y1}" width="${wid}" height="${Math.max(0.5, y0 - y1)}" fill="${se.color}" opacity=".92" data-tip="${esc(`${c} · ${se.name}: ${fmt.usd(v, 2)}`)}" class="hoverable"/>`;
        acc += v;
      });
      if (o.showTotals !== false) s += `<text class="val" x="${x + wid / 2}" y="${Y(acc) - 5}" text-anchor="middle" style="font-size:10px">${fmt.usd(acc, 2)}</text>`;
      s += `<text class="tick" x="${x + wid / 2}" y="${h - m.b + 15}" text-anchor="middle">${esc(c)}</text>`;
    });
    if (o.target) {
      s += `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(o.target)}" y2="${Y(o.target)}" stroke="#f0c36a" stroke-width="1.2" stroke-dasharray="5 4"/>`;
      s += `<text class="tick" x="${w - m.r}" y="${Y(o.target) - 5}" text-anchor="end" style="fill:#f0c36a">${o.targetLabel || ''}</text>`;
    }
    if (series.length > 1) {
      let cx = m.l; series.forEach(se => {
        s += `<rect x="${cx}" y="${h - 9}" width="8" height="8" rx="2" fill="${se.color}"/><text x="${cx + 12}" y="${h - 1}" style="font-size:10px;fill:#a7aebb">${esc(se.name)}</text>`;
        cx += 12 + se.name.length * 5.4 + 14;
      });
    }
    return svg(w, h, s);
  }

  /* --------------------------------- funnel --------------------------------- */
  function funnel(o) {
    const steps = o.steps || []; const w = o.w || 420, h = o.h || steps.length * 52;
    const max = Math.max(...steps.map(s => s.value), 1);
    let s = '';
    steps.forEach((st, i) => {
      const bw = Math.max(40, st.value / max * (w - 130)); const y = i * (h / steps.length);
      const col = st.color || `rgba(217,164,65,${0.85 - i * 0.15})`;
      s += `<rect x="0" y="${y + 6}" width="${bw}" height="${h / steps.length - 14}" rx="5" fill="${col}" data-tip="${esc((st.tip || '') + '')}" class="${st.tip ? 'hoverable' : ''}"/>`;
      s += `<text x="${bw + 10}" y="${y + h / steps.length / 2 + 1}" style="font-size:12.5px;font-weight:700;fill:#ece8df">${esc(st.label)}</text>`;
      s += `<text x="${bw + 10}" y="${y + h / steps.length / 2 + 15}" style="font-size:10.5px;fill:#8a93a3">${esc(st.sub || '')}</text>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto">${s}</svg>`;
  }

  /* ------------------------------- sparkline ------------------------------- */
  function spark(pts, color, w, h, area) {
    w = w || 120; h = h || 30; const mn = Math.min(...pts), mx = Math.max(...pts); const sp = mx - mn || 1;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1) * w).toFixed(1)},${(h - 2 - (p - mn) / sp * (h - 4)).toFixed(1)}`).join('');
    return `<svg viewBox="0 0 ${w} ${h}" style="width:${w}px;height:${h}px;display:block"><path d="${d}" fill="none" stroke="${color || '#d9a441'}" stroke-width="1.6" stroke-linecap="round"/>${area ? `<path d="${d}L${w},${h}L0,${h}Z" fill="${color || '#d9a441'}" opacity=".12"/>` : ''}</svg>`;
  }

  /* --------------------------------- gauge --------------------------------- */
  function ring(o) {
    const size = o.size || 200, th = o.thickness || 14; const r = size / 2 - th / 2 - 2; const cx = size / 2, cy = size / 2;
    const pct = Math.max(0, Math.min(1, o.value / o.max)); const C = 2 * Math.PI * r; const arc = C * 0.78; // 280° arc
    const rot = -0.39 * 360; // start angle
    let s = '';
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="${th}" stroke-dasharray="${arc} ${C}" transform="rotate(${rot} ${cx} ${cy})" stroke-linecap="round"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${o.color || '#d9a441'}" stroke-width="${th}" stroke-dasharray="${arc * pct} ${C}" transform="rotate(${rot} ${cx} ${cy})" stroke-linecap="round"/>`;
    if (o.inner) s += `<circle cx="${cx}" cy="${cy}" r="${r - th}" fill="none" stroke="${o.inner.color}" stroke-width="3" stroke-dasharray="${arc * Math.min(1, o.inner.value / o.inner.max)} ${C}" transform="rotate(${rot} ${cx} ${cy})" stroke-linecap="round" opacity=".8"/>`;
    if (o.center) {
      s += `<text x="${cx}" y="${cy + (o.center.sub ? 2 : 10)}" text-anchor="middle" class="serif" style="font-size:${o.center.bigSize || 40}px;fill:${o.centerColor || '#ece8df'}">${o.center.big}</text>`;
      if (o.center.sub) s += `<text x="${cx}" y="${cy + 24}" text-anchor="middle" style="font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;fill:#8a93a3;font-weight:700">${esc(o.center.sub)}</text>`;
    }
    return `<svg viewBox="0 0 ${size} ${size}" style="width:100%;max-width:${size}px;height:auto;display:block;margin:0 auto">${s}</svg>`;
  }

  /* ------------------------------ diverging bars ------------------------------ */
  function diverging(o) {
    const data = o.data || []; const rowH = 30; const w = o.w || 520; const h = data.length * rowH + 22;
    const max = Math.max(...data.map(d => Math.abs(d.value)), 0.01); const mid = w * 0.42;
    let s = '';
    s += `<line x1="${mid}" x2="${mid}" y1="0" y2="${h - 18}" stroke="rgba(255,255,255,.12)"/>`;
    data.forEach((d, i) => {
      const y = i * rowH + 6; const bw = Math.abs(d.value) / max * (w - mid - 70);
      const x = d.value >= 0 ? mid : mid - bw;
      s += `<rect x="${d.value >= 0 ? mid : mid - bw}" y="${y + 3}" width="${Math.max(1.5, bw)}" height="${rowH - 14}" rx="4" fill="${d.color || (d.value >= 0 ? '#58c4b0' : '#e0698a')}" opacity=".9" data-tip="${esc(d.tip || '')}" class="hoverable"/>`;
      s += `<text class="lbl" x="${d.value >= 0 ? mid + bw + 8 : mid - bw - 8}" y="${y + rowH / 2 - 1}" text-anchor="${d.value >= 0 ? 'start' : 'end'}" style="font-size:11px;font-weight:700;fill:${d.value >= 0 ? '#8fe0cf' : '#f39ab2'}">${(d.value >= 0 ? '+' : '−') + Math.abs(d.value).toFixed(2)}</text>`;
      s += `<text class="tick" x="${mid}" y="${y + rowH - 4}" text-anchor="middle" style="fill:#a7aebb">${esc(d.label)}</text>`;
    });
    return svg(w, h, s);
  }

  GI.chart = { line, bars, hbars, waterfall, bubble, heatmap, donut, stackBars, funnel, spark, ring, diverging, niceMax, ticks };
})();
