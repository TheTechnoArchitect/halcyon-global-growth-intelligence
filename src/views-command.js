/* =========================================================================
   Views: Growth Command Center · Build the next billion (portfolio studio)
   ========================================================================= */
(function () {
  const GI = window.GI, D = GI.data, E = GI.engine, U = GI.ui, C = GI.chart, A = GI.app;
  const f = U.fmt, esc = f.esc;
  const OMAP = {}; D.OPPORTUNITIES.forEach(o => OMAP[o.id] = o);

  const mcCache = {};
  function getMC(ids) {
    const key = ids.length + ':' + ids.slice().sort().join(',');
    if (!mcCache[key]) { const c = {}; mcCache[key] = E.monteCarlo(ids, 400); }
    return mcCache[key];
  }
  function quarterlyByLever(ids) {
    const sel = ids.map(id => OMAP[id]).filter(Boolean);
    const q = []; for (let i = 0; i < 12; i++) q.push({});
    sel.forEach(o => {
      for (let i = 0; i < 12; i++) {
        let rev = 0; for (let m = i * 3 + 1; m <= i * 3 + 3; m++) rev += o.net * E.rampAt(o, m) / 12;
        q[i][o.lever] = (q[i][o.lever] || 0) + rev;
      }
    });
    return q;
  }

  /* ============================ COMMAND CENTER ============================ */
  function renderCommand(S) {
    const m = E.metrics(A.selIds());
    const mc = getMC(A.selIds());
    const sum = E.dataSummary();
    const sel = A.selIds().map(id => OMAP[id]);
    const q = quarterlyByLever(A.selIds());
    const leverKeys = D.LEVER_KEYS.slice().sort((a, b) => (m.levers[b].rev || 0) - (m.levers[a].rev || 0));

    // revenue bridge
    const bridge = [{ label: 'FY2025|baseline', value: D.META.baseRevenue, type: 'base', color: '#4b5566' }];
    leverKeys.forEach(k => { if (m.levers[k].rev > 1) bridge.push({ label: `${D.LEVER_META[k].label}|${f.usd(m.levers[k].rev)}`, value: m.levers[k].rev, type: 'delta', color: D.LEVER_META[k].color }); });
    bridge.push({ label: 'FY2028|run-rate', value: D.META.baseRevenue + m.net, type: 'total', color: '#f0c36a' });

    // quarterly stack
    const qSeries = leverKeys.filter(k => m.levers[k].rev > 1).map(k => ({ name: D.LEVER_META[k].label, color: D.LEVER_META[k].color, values: q.map(x => x[k] || 0) }));
    const qCats = q.map((_, i) => 'Q' + (i + 1));

    const top = sel.slice().sort((a, b) => b.pwContrib - a.pwContrib).slice(0, 8);
    const regionRows = D.REGIONS.map(r => ({ label: r.name, value: m.regions[r.id].rev, color: r.color, label2: f.usd(m.regions[r.id].rev) })).sort((a, b) => b.value - a.value);

    const heroRing = C.ring({
      value: Math.min(m.pw, 1000), max: 1000, size: 210, thickness: 15, color: m.pw >= 1000 ? '#d9a441' : '#e0698a',
      inner: { value: m.net, max: 1600, color: 'rgba(88,196,176,.55)' },
      center: { big: f.usd(m.pw), sub: 'risk-adjusted run-rate', bigSize: 34 },
    });

    const progressNote = m.pw >= 1000
      ? `<span class="up">Clears the ambition on a risk-adjusted basis</span>`
      : `<span class="down">${f.usd(1000 - m.pw)} short of the ambition on a risk-adjusted basis</span>`;

    return `
    <div class="hero">
      <div class="hero-grid">
        <div>
          <div class="eyebrow">FY2026–28 growth plan · Board review</div>
          <h1>Where the next <em>billion</em><br/>comes from.</h1>
          <p class="lede">A live, de-duplicated view of every growth opportunity across 75 markets, 28 brands and 320 product lines — then an optimized, financeable plan to capture $1B of incremental annual revenue within 36 months.</p>
          <div class="row mt16" style="gap:8px">
            <button class="btn primary" data-act="open-portfolio">${U.icon('arrow', 13)} Build the next billion</button>
            <button class="btn" data-act="go-arch">${U.icon('search', 13)} Discover hidden growth</button>
          </div>
        </div>
        <div style="text-align:center">
          ${heroRing}
          <div class="note" style="text-align:center;margin-top:-4px">Outer: risk-adjusted vs $1.0B target · Inner: base case vs $1.6B</div>
        </div>
        <div>
          <div class="kpi"><div class="l">Selected portfolio · base case</div>
            <div class="v"><span data-to="${m.net}" data-fmt="usd" data-dec="2">${f.usd(m.net)}</span></div>
            <div class="s">${progressNote}</div></div>
          <div class="hr"></div>
          <div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
            <div class="kpi sm"><div class="l">Growth capital</div><div class="v">${f.usd(m.invest)}</div><div class="s">payback <b>${m.paybackM} months</b></div></div>
            <div class="kpi sm"><div class="l">3-yr contrib. profit</div><div class="v">${f.usd(m.profit3)}</div><div class="s">ROI <b>${m.roi.toFixed(1)}×</b> · margin <b>${(m.margin * 100).toFixed(1)}%</b></div></div>
          </div>
          <div class="hr"></div>
          <div class="row between" style="font-size:12px;color:var(--ink2)">
            <span>Confidence of ≥ $1B</span><span class="pill ${mc.hits >= 0.5 ? 'teal' : 'rose'}">${Math.round(mc.hits * 100)}%</span>
          </div>
          <div class="row between mt8" style="font-size:12px;color:var(--ink2)">
            <span>Initiatives in plan</span><span><b>${m.n}</b> across ${D.REGIONS.filter(r => m.regions[r.id].n > 0).length} regions</span>
          </div>
        </div>
      </div>
      <div class="stat-strip">
        <div><div class="l">Growth pool (capturable)</div><div class="v">${f.usd(sum.headroom)}</div><div class="note">${(sum.util * 100).toFixed(0)}% claimed by unique opportunities</div></div>
        <div><div class="l">Gross claims</div><div class="v">${f.usd(sum.gross)}</div><div class="note">${D.OPPORTUNITIES.length} opportunities before de-dup</div></div>
        <div><div class="l">Overlap removed</div><div class="v" style="color:var(--rose)">−${f.usd(sum.overlap)}</div><div class="note">pro-rata by growth cell</div></div>
        <div><div class="l">Unique pipeline</div><div class="v">${f.usd(sum.net)}</div><div class="note">risk-adjusted <b style="color:var(--ink)">${f.usd(sum.pw)}</b></div></div>
      </div>
    </div>

    <div class="grid g12 mt16">
      <div class="card c8">
        <div class="card-h"><div class="card-t">Revenue bridge · FY2025 → FY2028 run-rate <span class="m">selected portfolio, base case</span></div>
          <span class="pill gold">+${f.usd(m.net)}</span></div>
        ${C.waterfall({ items: bridge, w: 860, h: 290, yMin: 34000, yMax: 38000, yFmt: v => '$' + (v / 1000).toFixed(1) + 'B' })}
        <div class="note">Bridge is the sum of unique, overlap-controlled opportunity run-rates at month 36. Base business held at FY2025 level — no organic growth is claimed inside the $1B.</div>
      </div>
      <div class="card c4">
        <div class="card-h"><div class="card-t">Probability-weighted outcomes <span class="m">400 draws</span></div></div>
        <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:8px">
          <div class="kpi sm"><div class="l">Downside P10</div><div class="v" style="color:var(--rose)">${f.usd(mc.p10)}</div><div class="s">${mc.p10 >= 1000 ? 'above target' : (1000 - mc.p10).toFixed(0) + 'M below'}</div></div>
          <div class="kpi sm"><div class="l">Expected P50</div><div class="v">${f.usd(mc.p50)}</div><div class="s">median outcome</div></div>
          <div class="kpi sm"><div class="l">Upside P90</div><div class="v" style="color:var(--teal)">${f.usd(mc.p90)}</div><div class="s">full delivery</div></div>
        </div>
        <div class="mt12">${C.bars({
          w: 330, h: 120, margin: { t: 14, r: 8, b: 26, l: 44 },
          data: [{ label: 'P10', value: mc.p10, color: '#8a4a5d' }, { label: 'P50', value: mc.p50, color: '#b98a35' }, { label: 'P90', value: mc.p90, color: '#3d8a7d' }],
          yMin: 0, yMax: 1800, target: 1000, targetLabel: '$1.0B ambition', targetColor: '#f0c36a', vFmt: v => '$' + Math.round(v) + 'M', yFmt: v => '$' + (v / 1000).toFixed(1) + 'B', valueLabels: false
        })}</div>
        <div class="note mt8">Each opportunity modelled as a binary outcome calibrated to its success probability. <b>${Math.round(mc.hits * 100)}%</b> of draws clear $1.0B.</div>
      </div>
    </div>

    <div class="grid g12 mt16">
      <div class="card c8">
        <div class="card-h"><div class="card-t">Quarterly revenue realization <span class="m">36 months · by growth lever</span></div>
          <span class="card-sub">exit run-rate <b style="color:var(--gold2)">${f.usd(m.net)}</b></span></div>
        ${C.stackBars({ cats: qCats, series: qSeries, w: 860, h: 250, target: m.net / 4, targetLabel: '$1.0B annualised = $250M / quarter', yFmt: v => '$' + Math.round(v) + 'M' })}
        <div class="note">Quarterly incremental revenue recognised as each initiative ramps (S-curve from month 1 to full run-rate). Q12 revenue run-rate equals the base case of ${f.usd(m.net)}.</div>
      </div>
      <div class="card c4">
        <div class="card-h"><div class="card-t">Signal stream <span class="m">live commercial intelligence</span></div>
          <button class="btn sm" data-act="run-signal">${U.icon('bolt', 12)} Simulate signal</button></div>
        <div class="feed" id="cmdFeed">${GI.signal.feedHtml(4)}</div>
        <button class="btn sm ghost mt12" data-act="go-activation" style="width:100%;justify-content:center">Open signal → revenue pipeline</button>
      </div>
    </div>

    <div class="grid g12 mt16">
      <div class="card c7">
        <div class="card-h"><div class="card-t">Priority opportunities in the plan <span class="m">ranked by probability-weighted profit</span></div>
          <button class="btn sm ghost" data-act="go-arch">Open landscape →</button></div>
        ${top.map((o, i) => `
          <div class="opp-row" data-act="open-opp" data-id="${o.id}">
            <span class="rk">${String(i + 1).padStart(2, '0')}</span>
            <div><div class="nm">${esc(o.name)}</div><div class="mt">${esc(D.LEVER_META[o.lever].label)} · ${esc(D.COUNTRY_STATS.find(c => c.id === o.country).name)} · ${Math.round(o.prob * 100)}% confidence · ${o.ramp} mo ramp</div></div>
            <div class="num">${f.usd(o.net)}<small>run-rate</small></div>
            <div class="num" style="color:var(--gold2)">${(o.margin * 100).toFixed(0)}%<small>margin</small></div>
            <div class="num">${f.usd(o.invest)}<small>capital</small></div>
          </div>`).join('')}
      </div>
      <div class="card c5">
        <div class="card-h"><div class="card-t">Regional contribution <span class="m">selected plan</span></div></div>
        ${C.hbars({ data: regionRows, w: 480, rowH: 28, labelW: 150, valW: 64 })}
        <div class="hr"></div>
        <div class="card-t mb8">Lever mix</div>
        ${leverKeys.filter(k => m.levers[k].rev > 1).slice(0, 5).map(k => `
          <div class="row between" style="font-size:12px;padding:3px 0">
            <span><i class="dot" style="background:${D.LEVER_META[k].color};margin-right:7px"></i>${D.LEVER_META[k].label}</span>
            <span class="mono" style="font-weight:700">${f.usd(m.levers[k].rev)}</span>
          </div>`).join('')}
      </div>
    </div>
    <div class="note mt16">Synthetic demonstration data · Halcyon Consumer Group is a fictional enterprise · all execution and outcomes are simulated · calculations run entirely in the browser · Built with HeartBeatAgents.</div>`;
  }

  const cmdActions = {
    'go-arch': () => A.go('architecture'),
    'go-activation': () => A.go('activation'),
    'run-signal': () => GI.signal.start(),
    'open-opp': (a) => A.oppDrawer(a.id),
  };

  /* ============================ PORTFOLIO STUDIO ============================ */
  const CONTROLS = [
    { key: 'capital', label: 'Investment capital', min: 200, max: 1200, step: 25, fmt: v => f.usdM(v), hint: 'Total growth capital envelope over 36 months' },
    { key: 'target', label: 'Target incremental revenue', min: 600, max: 1600, step: 50, fmt: v => f.usdM(v), hint: 'Run-rate at month 36 (probability-weighted test)' },
    { key: 'minMargin', label: 'Minimum contribution margin', min: 22, max: 42, step: 1, fmt: v => v + '%', hint: 'Floor on contribution margin of incremental revenue' },
    { key: 'maxRisk', label: 'Maximum acceptable risk', min: 20, max: 50, step: 1, fmt: v => v + '%', hint: 'Capital-weighted failure exposure' },
    { key: 'maxRegionShare', label: 'Geographic concentration cap', min: 30, max: 70, step: 1, fmt: v => v + '%', hint: 'Maximum share of incremental revenue from one region' },
    { key: 'maxRamp', label: 'Time-to-value ceiling', min: 12, max: 30, step: 1, fmt: v => v + ' mo', hint: 'Revenue-weighted average ramp to full run-rate' },
    { key: 'capacity', label: 'Manufacturing & distribution capacity', min: 1000, max: 3600, step: 100, fmt: v => f.usdM(v), hint: 'Incremental revenue the supply chain can support' },
    { key: 'maxPerRegion', label: 'Initiatives per region', min: 6, max: 30, step: 1, fmt: v => v + ' max', hint: 'Execution bandwidth — concurrent initiatives per region' },
    { key: 'minRenewal', label: 'Renewal guardrail (innovation + expansion)', min: 0, max: 35, step: 1, fmt: v => v + '%', hint: 'Minimum share of incremental revenue from new propositions & new markets' },
  ];

  function verdictHtml(S, opt) {
    const m = opt.m; const c = opt.constraints;
    if (opt.feasible) {
      const over = m.pw - c.target;
      return `<div class="callout teal"><b style="color:var(--teal)">Feasible.</b> The optimized portfolio reaches <b>${f.usd(m.pw)}</b> risk-adjusted run-rate (${f.usd(m.net)} base case) against a ${f.usdM(c.target)} ambition — ${over >= 0 ? 'clearing' : 'missing'} it by <b>${f.usd(Math.abs(over))}</b> with <b>${f.usd(m.invest)}</b> of the ${f.usdM(c.capital)} capital envelope.
      <span style="color:var(--ink3)"> The plan runs at ${(m.margin * 100).toFixed(1)}% contribution margin, ${(m.risk * 100).toFixed(0)}% risk, ${m.avgRamp.toFixed(0)}-month average ramp and ${(m.maxRegionShare * 100).toFixed(0)}% maximum regional concentration.</span></div>`;
    }
    const b = (opt.binding || []).map(x => `<li><b>${x.label}</b> — relaxing it would add <b>${f.usd(x.gain)}</b> of risk-adjusted revenue under the other constraints</li>`).join('');
    return `<div class="callout rose"><b style="color:var(--rose)">Infeasible under these constraints — shortfall ${f.usd(opt.shortfall)}.</b> The maximum risk-adjusted run-rate achievable is <b>${f.usd(opt.maxRevenue)}</b> against the ${f.usdM(c.target)} ambition. Binding constraints:
      <ul style="margin:6px 0 0 16px;padding:0">${b || '<li>The opportunity pool is exhausted before the target is reached</li>'}</ul></div>`;
  }

  function renderPortfolio(S) {
    const opt = S.opt, c = opt.constraints, m = opt.m;
    const man = E.metrics(A.selIds());
    const mc = getMC(opt.ids);
    const q = quarterlyByLever(opt.ids);
    const leverKeys = D.LEVER_KEYS.slice().sort((a, b) => (m.levers[b].rev || 0) - (m.levers[a].rev || 0));
    const selSet = new Set(opt.ids);

    // bridge for optimized portfolio
    const bridge = [{ label: 'FY2025|baseline', value: D.META.baseRevenue, type: 'base', color: '#4b5566' }];
    leverKeys.forEach(k => { if (m.levers[k].rev > 1) bridge.push({ label: `${D.LEVER_META[k].label}|${f.usd(m.levers[k].rev)}`, value: m.levers[k].rev, type: 'delta', color: D.LEVER_META[k].color }); });
    bridge.push({ label: 'FY2028|run-rate', value: D.META.baseRevenue + m.net, type: 'total', color: '#f0c36a' });
    const qSeries = leverKeys.filter(k => m.levers[k].rev > 1).map(k => ({ name: D.LEVER_META[k].label, color: D.LEVER_META[k].color, values: q.map(x => x[k] || 0) }));

    // manual vs optimized
    const gapRows = [
      ['Risk-adjusted run-rate', man.pw, m.pw, 'usd'],
      ['Base-case run-rate', man.net, m.net, 'usd'],
      ['Growth capital', man.invest, m.invest, 'usd'],
      ['3-yr contribution profit', man.profit3, m.profit3, 'usd'],
      ['Contribution margin', man.margin * 100, m.margin * 100, 'pct'],
      ['Failure exposure (risk)', man.risk * 100, m.risk * 100, 'pct'],
      ['Avg. time-to-value', man.avgRamp, m.avgRamp, 'mo'],
      ['Initiatives', man.n, m.n, 'int'],
    ];
    const edited = S.edited || Math.abs(man.net - m.net) > 1;
    const gapProfit = m.profit3 - man.profit3, gapPw = m.pw - man.pw;

    // dependencies / overlap clusters among optimized selection
    const cellSel = {};
    opt.ids.forEach(id => { const o = OMAP[id]; const k = o.country + '|' + o.category; (cellSel[k] = cellSel[k] || { n: 0, net: 0, claims: 0, beta: o.overlapFactor, cann: 0, items: [] }); cellSel[k].n++; cellSel[k].net += o.net; cellSel[k].claims += o.cannRate; cellSel[k].items.push(o); });
    const clusters = Object.values(cellSel).filter(x => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 6);
    const cannTotal = opt.ids.reduce((a, id) => a + (OMAP[id].gross - OMAP[id].postCann), 0);
    const overlapTotal = opt.ids.reduce((a, id) => a + OMAP[id].overlapCut, 0);

    const topSel = opt.ids.map(id => OMAP[id]).sort((a, b) => b.pwContrib - a.pwContrib).slice(0, 12);

    const ctlHtml = CONTROLS.map(ct => {
      const v = c[ct.key];
      return `<div class="ctl" style="margin-bottom:11px" data-tip="${esc(ct.hint)}">
        <div class="ctl-top"><span>${ct.label}</span><span class="ctl-val" id="cv-${ct.key}">${ct.fmt(v)}</span></div>
        <input type="range" min="${ct.min}" max="${ct.max}" step="${ct.step}" value="${v}" data-ctl="${ct.key}" data-fmtv="${ct.key}"/>
      </div>`;
    }).join('');

    const capUsed = m.invest / c.capital;
    return `
    <div class="view-head" style="margin-bottom:14px">
      <div>
        <div class="eyebrow">Signature experience · Portfolio construction</div>
        <h1>Build the next billion.</h1>
        <p class="lede">Set the constraints the business must live within. The engine solves the highest contribution-profit portfolio from ${D.OPPORTUNITIES.length} opportunities — and tells you plainly when the $1B ambition cannot be reached.</p>
      </div>
      <div class="head-actions">
        <button class="btn" data-act="pf-apply">${U.icon('check', 13)} Adopt optimized plan</button>
        <button class="btn ghost" data-act="pf-reset">Reset constraints</button>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:322px 1fr;gap:14px;align-items:start">
      <div class="card" style="position:sticky;top:74px">
        <div class="card-h"><div class="card-t">Constraints</div><span class="pill dim">live</span></div>
        ${ctlHtml}
        <div class="hr"></div>
        <div class="row between" style="font-size:11.5px;color:var(--ink2)"><span>Capital envelope used</span><b>${(capUsed * 100).toFixed(0)}%</b></div>
        <div class="bar mt8"><i style="width:${Math.min(100, capUsed * 100)}%"></i></div>
        <div class="note mt8">The optimizer maximises probability-weighted 36-month contribution profit subject to every constraint. When revenue is short of target it adds the most capital-efficient revenue; when the target is unreachable it reports the shortfall and the binding constraints.</div>
      </div>

      <div>
        ${verdictHtml(S, opt)}
        <div class="grid mt12" style="grid-template-columns:repeat(5,1fr);gap:12px">
          <div class="card tight"><div class="kpi sm"><div class="l">Optimized run-rate</div><div class="v">${f.usd(m.net)}</div><div class="s">base case at month 36</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Risk-adjusted</div><div class="v" style="color:var(--gold2)">${f.usd(m.pw)}</div><div class="s">${(m.pw / c.target * 100).toFixed(0)}% of target</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Capital used</div><div class="v">${f.usd(m.invest)}</div><div class="s">of ${f.usdM(c.capital)} · ${m.n} initiatives</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">3-yr contrib. profit</div><div class="v">${f.usd(m.profit3)}</div><div class="s">annualised ${(m.contrib / 1000).toFixed(0)}B×3 · ROI ${m.roi.toFixed(1)}×</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Confidence ≥ target</div><div class="v">${Math.round(mc.hits * 100)}%</div><div class="s">P10 ${f.usd(mc.p10)} · P90 ${f.usd(mc.p90)}</div></div></div>
        </div>

        <div class="grid mt12" style="grid-template-columns:1.35fr 1fr;gap:12px">
          <div class="card">
            <div class="card-h"><div class="card-t">Revenue bridge · FY2025 → FY2028 <span class="m">optimized portfolio</span></div><span class="pill gold">+${f.usd(m.net)}</span></div>
            ${C.waterfall({ items: bridge, w: 640, h: 280, yMin: 34000, yMax: 38000, yFmt: v => '$' + (v / 1000).toFixed(1) + 'B' })}
          </div>
          <div class="card">
            <div class="card-h"><div class="card-t">Downside / expected / upside</div></div>
            ${['p10', 'p50', 'p90'].map((k, i) => {
              const labels = ['Downside (P10)', 'Expected (P50)', 'Upside (P90)']; const cols = ['var(--rose)', 'var(--ink)', 'var(--teal)'];
              return `<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,.05)">
                <div class="row between"><span class="sub">${labels[i]}</span><span class="mono" style="font-size:19px;font-weight:700;color:${cols[i]}">${f.usd(mc[k])}</span></div>
                <div class="bar mt8"><i style="width:${Math.min(100, mc[k] / 1800 * 100)}%;background:${cols[i]}"></i></div></div>`;
            }).join('')}
            <div class="note mt12">Monte Carlo over ${opt.ids.length} initiative outcomes. ${mc.hits >= 0.5 ? `The plan clears the ${f.usdM(c.target)} target in <b>${Math.round(mc.hits * 100)}%</b> of draws.` : `The plan clears the ${f.usdM(c.target)} target in only <b>${Math.round(mc.hits * 100)}%</b> of draws — raise capital or lower the risk ceiling to increase confidence.`}</div>
            <div class="hr"></div>
            <div class="row between" style="font-size:12px"><span class="sub">Contribution margin</span><b>${(m.margin * 100).toFixed(1)}%</b></div>
            <div class="row between mt8" style="font-size:12px"><span class="sub">Failure exposure</span><b>${(m.risk * 100).toFixed(0)}%</b></div>
            <div class="row between mt8" style="font-size:12px"><span class="sub">Average ramp</span><b>${m.avgRamp.toFixed(0)} months</b></div>
            <div class="row between mt8" style="font-size:12px"><span class="sub">Max regional share</span><b>${(m.maxRegionShare * 100).toFixed(0)}%</b></div>
            <div class="row between mt8" style="font-size:12px"><span class="sub">Renewal share</span><b>${(m.renewShare * 100).toFixed(0)}%</b></div>
            <div class="row between mt8" style="font-size:12px"><span class="sub">Payback</span><b>${m.paybackM} months</b></div>
          </div>
        </div>

        <div class="card mt12">
          <div class="card-h"><div class="card-t">Quarterly revenue realization <span class="m">36 months · optimized portfolio by lever</span></div>
            <span class="card-sub">exit run-rate <b style="color:var(--gold2)">${f.usd(m.net)}</b></span></div>
          ${C.stackBars({ cats: q.map((_, i) => 'Q' + (i + 1)), series: qSeries, w: 900, h: 240, target: c.target / 4, targetLabel: `target ${f.usdM(c.target)} = ${f.usdM(c.target / 4)} / qtr`, yFmt: v => '$' + Math.round(v) + 'M' })}
        </div>

        <div class="card mt12">
          <div class="card-h"><div class="card-t">Your portfolio vs the optimized portfolio</div>
            ${edited ? `<span class="pill ${gapProfit > 1 ? 'rose' : 'teal'}">${gapProfit > 1 ? 'Optimized plan is ahead by ' + f.usd(gapProfit) : 'At parity with the optimizer'}</span>` : `<span class="pill teal">Currently showing the optimized plan</span>`}</div>
          <div class="grid" style="grid-template-columns:1.2fr 1fr;gap:20px">
            <table class="table">
              <thead><tr><th></th><th class="r">Your selection</th><th class="r">Optimized</th><th class="r">Gap</th></tr></thead>
              <tbody>${gapRows.map(([l, a, b, kind]) => {
                const d = b - a; const fmtv = kind === 'usd' ? f.usd : kind === 'pct' ? v => v.toFixed(1) + '%' : kind === 'mo' ? v => Math.round(v) + ' mo' : v => Math.round(v);
                const better = (kind === 'pct' && l.includes('risk')) || l.includes('time-to-value') || l.includes('capital') ? d < 0 : d > 0;
                return `<tr><td>${l}</td><td class="r">${fmtv(a)}</td><td class="r"><b>${fmtv(b)}</b></td><td class="r" style="color:${Math.abs(d) < 0.5 ? 'var(--ink3)' : better ? 'var(--teal)' : 'var(--rose)'}">${Math.abs(d) < 0.5 ? '—' : (d > 0 ? '+' : '−') + fmtv(Math.abs(d)).replace('−', '')}</td></tr>`;
              }).join('')}</tbody>
            </table>
            <div>
              <div class="note" style="margin-bottom:8px">Select opportunities in the <span class="link" data-act="pf-discover">opportunity landscape</span> to build your own portfolio, or adopt the optimizer's answer.</div>
              <div class="callout ${gapProfit > 1 ? '' : 'teal'}" style="margin-bottom:10px">
                ${gapProfit > 1 ? `The optimized portfolio would add <b>${f.usd(gapProfit)}</b> of 3-yr contribution profit and <b>${f.usd(Math.abs(gapPw))}</b> ${gapPw >= 0 ? 'more' : 'less'} risk-adjusted revenue than your current selection.` : `Your selection is within ${f.usd(Math.abs(gapProfit))} of the optimized portfolio${Math.abs(gapProfit) < 1 ? '' : ''}.`}
              </div>
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <button class="btn primary sm" data-act="pf-apply">${U.icon('check', 12)} Adopt optimized plan</button>
                <button class="btn sm" data-act="pf-discover">Open landscape</button>
              </div>
            </div>
          </div>
        </div>

        <div class="grid mt12" style="grid-template-columns:1fr 1fr;gap:12px">
          <div class="card">
            <div class="card-h"><div class="card-t">Dependencies & overlap clusters <span class="m">optimized portfolio</span></div></div>
            <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:10px">
              <div class="kpi sm"><div class="l">Cannibalisation removed</div><div class="v" style="font-size:20px">−${f.usd(cannTotal)}</div></div>
              <div class="kpi sm"><div class="l">Overlap removed</div><div class="v" style="font-size:20px;color:var(--rose)">−${f.usd(overlapTotal)}</div></div>
              <div class="kpi sm"><div class="l">Shared growth cells</div><div class="v" style="font-size:20px">${clusters.length ? Object.values(cellSel).filter(x => x.n > 1).length : 0}</div></div>
            </div>
            ${clusters.length ? clusters.map(cl => {
              const [cid, cat] = Object.keys(cellSel).find(k => cellSel[k] === cl).split('|');
              return `<div class="row between" style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,.05);font-size:12px">
                <span>${esc(D.COUNTRY_STATS.find(c => c.id === cid).name)} · ${esc(D.CATEGORY_STATS.find(c => c.id === cat).short)} <span class="sub">· ${cl.n} initiatives share headroom (β ${cl.beta.toFixed(2)})</span></span>
                <span class="mono" style="font-weight:700">${f.usd(cl.net)}</span></div>`;
            }).join('') : '<div class="note">The optimized portfolio spreads across cells with no contested headroom.</div>'}
            <div class="note mt8">Where several initiatives claim the same country × category growth cell, the cell's headroom is shared pro-rata (β = headroom ÷ total claims); no dollar of growth is counted twice.</div>
          </div>
          <div class="card">
            <div class="card-h"><div class="card-t">Included initiatives <span class="m">top 12 by probability-weighted profit</span></div></div>
            ${topSel.map((o, i) => `
              <div class="opp-row" data-act="open-opp" data-id="${o.id}" style="grid-template-columns:20px 1fr auto auto">
                <span class="rk">${String(i + 1).padStart(2, '0')}</span>
                <div><div class="nm" style="font-size:12px">${esc(o.name)}</div><div class="mt">${D.LEVER_META[o.lever].label} · ${Math.round(o.prob * 100)}% · ramp ${o.ramp} mo</div></div>
                <div class="num">${f.usd(o.net)}</div>
                <div class="num" style="color:var(--gold2)">${(o.margin * 100).toFixed(0)}%</div>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>
    <div class="note mt16">Synthetic demonstration data · all figures simulated · optimizer runs locally in the browser.</div>`;
  }

  const pfActions = {
    'open-opp': (a) => A.oppDrawer(a.id),
    'pf-apply': () => {
      const opt = A.optimized();
      A.S.sel = new Set(opt.ids); A.S.edited = false;
      A.buildInitiatives && A.buildInitiatives();
      U.toast(`Optimized plan adopted — ${opt.m.n} initiatives, ${f.usd(opt.m.net)} run-rate`);
      A.render();
    },
    'pf-reset': () => {
      A.S.constraints = Object.assign({}, E.DEFAULT_CONSTRAINTS); A.reopt(); A.render();
      U.toast('Constraints reset to the board base case');
    },
    'pf-discover': () => A.go('architecture'),
    'pf-invest': (a) => { A.S.inv.budget = +a.id; A.S.inv.result = E.allocate(A.S.inv.budget, { floor: A.S.inv.floor, cap: A.S.inv.cap }); A.rerenderSoft(); },
  };

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.matches && t.matches('input[data-ctl]')) {
      const key = t.getAttribute('data-ctl'); if (!(key in A.S.constraints)) return;
      A.S.constraints[key] = +t.value;
      const lab = document.getElementById('cv-' + key); const ct = CONTROLS.find(c => c.key === key);
      if (lab && ct) lab.textContent = ct.fmt(+t.value);
      clearTimeout(A._pfT);
      A._pfT = setTimeout(() => {
        if (A.S.view === 'portfolio') {
          A.reopt();
          const y = window.scrollY;
          const root = document.getElementById('view');
          root.innerHTML = GI.views.portfolio.render(A.S);
          window.scrollTo(0, y);
        }
      }, 90);
    }
  });

  GI.views = GI.views || {};
  GI.views.command = { title: 'Growth Command Center', render: renderCommand, actions: cmdActions };
  GI.views.portfolio = { title: 'Build the next billion', render: renderPortfolio, actions: pfActions };
  GI.cmdUtil = { getMC, quarterlyByLever };
})();
