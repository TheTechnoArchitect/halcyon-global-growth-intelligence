/* =========================================================================
   Views: Growth Scenario Simulator · Opportunity Activation Center
   ========================================================================= */
(function () {
  const GI = window.GI, D = GI.data, E = GI.engine, U = GI.ui, C = GI.chart, A = GI.app;
  const f = U.fmt, esc = f.esc;
  const CTY = {}; D.COUNTRY_STATS.forEach(c => CTY[c.id] = c);
  const CAT = {}; D.CATEGORY_STATS.forEach(c => CAT[c.id] = c);
  const LM = D.LEVER_META;

  const SCEN = [
    { key: 'price', label: 'Price change', min: -5, max: 8, step: 0.25, fmt: v => (v > 0 ? '+' : '') + v.toFixed(2) + '%', hint: 'List-price change across the portfolio' },
    { key: 'marketing', label: 'Marketing investment change', min: -300, max: 500, step: 25, fmt: v => (v > 0 ? '+' : '') + '$' + v + 'M', hint: 'Incremental (or reduced) annual marketing spend' },
    { key: 'dist', label: 'Distribution expansion', min: -3, max: 8, step: 0.5, fmt: v => (v > 0 ? '+' : '') + v + ' pts', hint: 'Change in weighted numeric distribution' },
    { key: 'launches', label: 'New product launches', min: 0, max: 10, step: 1, fmt: v => v + ' launches', hint: 'Number of new propositions launched in year 1' },
    { key: 'comp', label: 'Competitor response intensity', min: 0, max: 100, step: 5, fmt: v => v + '%', hint: 'How hard competitors match price and distribution moves' },
    { key: 'cann', label: 'Cannibalisation of own portfolio', min: 0, max: 30, step: 1, fmt: v => v + '%', hint: 'Share of new revenue that displaces existing products' },
    { key: 'elasticity', label: 'Price elasticity (magnitude)', min: 0.8, max: 2.4, step: 0.05, fmt: v => '−' + v.toFixed(2), hint: 'Volume response to a 1% price change' },
  ];

  function renderScenario(S) {
    const p = S.scen.params; const r = E.scenario(p);
    const y3 = r.years[2];
    const curve = E.priceCurve(p);
    const man = E.metrics(A.selIds());

    // trajectory
    const years = [0, 1, 2, 3];
    const scenPts = [[0, D.META.baseRevenue], [1, r.years[0].revenue], [2, r.years[1].revenue], [3, r.years[2].revenue]];
    const basePts = [[0, D.META.baseRevenue], [3, D.META.baseRevenue]];
    const maxAbs = Math.max(...r.drivers.map(d => Math.abs(d.value)), 1);
    const drv = r.drivers.map(d => ({ label: d.label, value: Math.abs(d.value), color: d.value >= 0 ? '#58c4b0' : '#e0698a', label2: (d.value >= 0 ? '+' : '−') + f.usdM(Math.abs(d.value)) }));

    return `
    <div class="view-head">
      <div>
        <div class="eyebrow">07 · Growth Scenario Simulator</div>
        <h1>Stress-test the plan before the market does.</h1>
        <p class="lede">Move price, marketing, distribution, innovation and competitor response. Demand, revenue, margin, cannibalisation and payback recompute instantly — including when competitors hit back.</p>
      </div>
      <div class="head-actions">
        <button class="btn" data-act="sc-load">${U.icon('chart', 13)} Load selected portfolio</button>
        <button class="btn ghost" data-act="sc-reset">Reset</button>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:322px 1fr;gap:14px;align-items:start">
      <div class="card" style="position:sticky;top:74px">
        <div class="card-h"><div class="card-t">Scenario levers</div><span class="pill dim">instant</span></div>
        ${SCEN.map(sc => `<div class="ctl" style="margin-bottom:11px" data-tip="${esc(sc.hint)}">
          <div class="ctl-top"><span>${sc.label}</span><span class="ctl-val" id="scv-${sc.key}">${sc.fmt(p[sc.key])}</span></div>
          <input type="range" min="${sc.min}" max="${sc.max}" step="${sc.step}" value="${p[sc.key]}" data-sc="${sc.key}"/>
        </div>`).join('')}
        <div class="hr"></div>
        <div class="note">Scenario investment: <b>${f.usd(r.totalInvest)}</b> (launch & distribution capital + incremental marketing). Payback <b>${r.payback} months</b>.</div>
      </div>

      <div>
        <div class="grid" style="grid-template-columns:repeat(5,1fr);gap:12px">
          <div class="card tight"><div class="kpi sm"><div class="l">Incremental revenue · Y3</div><div class="v">${f.usd(y3.incremental)}</div><div class="s">${(y3.incremental / D.META.baseRevenue * 100).toFixed(1)}% of FY25 base</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Operating margin · Y3</div><div class="v" style="color:${y3.opMargin >= D.META.opMargin ? 'var(--teal)' : 'var(--rose)'}">${y3.opMargin.toFixed(1)}%</div><div class="s">vs ${D.META.opMargin}% FY25</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">3-yr incremental contribution</div><div class="v">${f.usd(r.totalContrib3)}</div><div class="s">after marketing cost</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Payback</div><div class="v">${r.payback}<small> mo</small></div><div class="s">on ${f.usd(r.totalInvest)} investment</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Market share · Y3</div><div class="v">${(D.TOTALS.share * (1 + y3.incremental / D.META.baseRevenue) * 100).toFixed(1)}%</div><div class="s">from ${(D.TOTALS.share * 100).toFixed(1)}% today</div></div></div>
        </div>

        <div class="grid mt12" style="grid-template-columns:1.1fr 1fr;gap:12px">
          <div class="card">
            <div class="card-h"><div class="card-t">Revenue trajectory <span class="m">FY2025 → FY2028</span></div>
              <span class="pill ${y3.incremental >= 1000 ? 'teal' : 'gold'}">${y3.incremental >= 1000 ? 'Clears $1B' : f.usdM(1000 - y3.incremental) + ' short of $1B'}</span></div>
            ${C.line({ series: [
              { name: 'Scenario', color: '#f0c36a', area: true, pts: scenPts, dots: true, width: 2.6 },
              { name: 'FY2025 baseline', color: '#5d6b82', dash: '5 4', pts: basePts },
            ], w: 560, h: 250, xMin: 0, xMax: 3, xTicks: 3, xFmt: v => ['FY25', 'FY26', 'FY27', 'FY28'][Math.round(v)], yMin: Math.floor(D.META.baseRevenue / 1000) * 1000 - 500, yMax: Math.ceil((D.META.baseRevenue + Math.max(y3.incremental, 1100)) * 1.02 / 500) * 500, yFmt: v => '$' + (v / 1000).toFixed(1) + 'B', legend: false })}
            <div class="legend"><span><i style="background:#f0c36a"></i>Scenario</span><span><i style="background:#5d6b82"></i>FY2025 baseline</span></div>
          </div>
          <div class="card">
            <div class="card-h"><div class="card-t">Year-3 revenue drivers <span class="m">vs FY2025 baseline</span></div></div>
            ${C.hbars({ data: drv, w: 470, max: maxAbs, rowH: 30, labelW: 130, valW: 72 })}
            <div class="note mt8">${p.comp > 50 ? 'High competitor response erodes price realisation and distribution gains.' : 'Moderate competitor response assumed — competitors match part of the price and distribution move.'} Cannibalisation of ${p.cann}% is deducted from new revenue.</div>
          </div>
        </div>

        <div class="grid mt12" style="grid-template-columns:1fr 1fr;gap:12px">
          <div class="card">
            <div class="card-h"><div class="card-t">Price elasticity curve <span class="m">3-yr contribution profit vs price change</span></div></div>
            ${C.line({ series: [
              { name: 'Contribution', color: '#58c4b0', area: true, pts: curve.map(x => [x.d, x.contrib]), width: 2.4 },
              { name: 'Selected price', color: '#f0c36a', dots: true, pts: [[p.price, y3.contribution]], width: 0.01 },
            ], w: 520, h: 220, xMin: -5, xMax: 8, xTicks: 6, xFmt: v => (v > 0 ? '+' : '') + v.toFixed(0) + '%', yFmt: v => '$' + Math.round(v) + 'M', legend: false })}
            <div class="note">Peak of the curve at ${curve.reduce((a, b) => b.contrib > a.contrib ? b : a).d > 0 ? '+' : ''}${curve.reduce((a, b) => b.contrib > a.contrib ? b : a).d.toFixed(1)}% price. Beyond it, volume loss outweighs price realisation — and more so when competitors respond.</div>
          </div>
          <div class="card">
            <div class="card-h"><div class="card-t">Margin bridge <span class="m">FY2025 → FY2028 operating margin</span></div></div>
            ${C.bars({ w: 520, h: 220, margin: { t: 22, r: 10, b: 34, l: 46 }, data: [
              { label: 'FY2025', value: D.META.opMargin, color: '#4b5566', label2: D.META.opMargin + '%' },
              { label: 'FY2026', value: r.years[0].opMargin, color: '#a07a2c', label2: r.years[0].opMargin.toFixed(1) + '%' },
              { label: 'FY2027', value: r.years[1].opMargin, color: '#c8952f', label2: r.years[1].opMargin.toFixed(1) + '%' },
              { label: 'FY2028', value: y3.opMargin, color: '#f0c36a', label2: y3.opMargin.toFixed(1) + '%' },
            ], yMin: 16, yMax: 24, yTicks: 4, yFmt: v => v.toFixed(0) + '%', vFmt: v => v.toFixed(1) + '%' })}
            <div class="note">Operating margin = (FY25 operating profit + incremental contribution) ÷ revenue. The ${f.usd(r.exit.incremental)} of Y3 incremental revenue lifts operating profit to ${f.usd(r.exit.opProfit)}.</div>
          </div>
        </div>

        <div class="card mt12">
          <div class="card-h"><div class="card-t">Scenario vs. the bottom-up plan</div></div>
          <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:14px">
            <div><div class="k">Top-down scenario · Y3 incremental</div><div class="v" style="font-size:22px;font-weight:700">${f.usd(y3.incremental)}</div></div>
            <div><div class="k">Bottom-up portfolio (Build the next billion)</div><div class="v" style="font-size:22px;font-weight:700">${f.usd(man.net)}</div><div class="note">${man.n} initiatives · ${f.usd(man.invest)} capital</div></div>
            <div><div class="k">Difference</div><div class="v" style="font-size:22px;font-weight:700;color:var(--gold2)">${y3.incremental >= man.net ? '+' : '−'}${f.usd(Math.abs(y3.incremental - man.net))}</div><div class="note">two independent models; difference is expected</div></div>
          </div>
          <div class="note mt8">The simulator is an independent macro model (portfolio-level price, distribution, launch and media effects). The bottom-up portfolio sums initiative-level business cases. CFOs should read the simulator as a sanity check on ambition, not a re-forecast.</div>
        </div>
      </div>
    </div>
    <div class="note mt16">Synthetic demonstration data · scenario outputs are simulated, not forecasts · demand elasticity and competitor response are modelled assumptions.</div>`;
  }
  const scenActions = {
    'sc-load': () => {
      const m = A.portfolio();
      A.S.scen.params = { price: 1.75, marketing: Math.max(50, Math.round(m.invest * 0.3 / 25) * 25), dist: 3.5, launches: 6, comp: 35, cann: 13, elasticity: 1.55 };
      U.toast('Selected portfolio loaded as an indicative top-down scenario'); A.render();
    },
    'sc-reset': () => { A.S.scen.params = { price: 2, marketing: 150, dist: 3, launches: 5, comp: 35, cann: 12, elasticity: 1.55 }; A.render(); },
  };
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t.matches || !t.matches('input[data-sc]')) return;
    const k = t.getAttribute('data-sc'); A.S.scen.params[k] = +t.value;
    const sc = SCEN.find(x => x.key === k); const lab = document.getElementById('scv-' + k);
    if (lab && sc) lab.textContent = sc.fmt(+t.value);
    clearTimeout(A._scT);
    A._scT = setTimeout(() => { if (A.S.view === 'scenario') { const y = window.scrollY; document.getElementById('view').innerHTML = GI.views.scenario.render(A.S); window.scrollTo(0, y); } }, 70);
  });

  /* ========================= OPPORTUNITY ACTIVATION CENTER ========================= */
  const STAGE_LABELS = ['Proposed', 'Business case', 'Approved', 'In execution', 'Live & measuring', 'Scaled'];
  const STAGE_COLORS = ['#5d6b82', '#7c8aa3', '#6c8cff', '#d9a441', '#58c4b0', '#f0c36a'];

  function renderActivation(S) {
    const st = S.act; const inits = st.initiatives;
    const sel = inits.find(i => i.id === st.sel) || null;
    const committed = inits.reduce((a, i) => a + i.invest, 0);
    const approved = inits.filter(i => i.stage >= 2).reduce((a, i) => a + i.invest, 0);
    const live = inits.filter(i => i.stage >= 3);
    let planToDate = 0, actToDate = 0, nAct = 0;
    live.forEach(i => { for (let q = 1; q < st.quarter; q++) { if (i.actual[q - 1] !== null && i.actual[q - 1] !== undefined) { planToDate += i.plan[q - 1]; actToDate += i.actual[q - 1]; nAct++; } } });
    const variance = planToDate > 0 ? actToDate / planToDate : null;

    const cols = [0, 1, 2, 3, 4].map(s => ({ s, items: inits.filter(i => i.stage === s) }));
    const board = cols.map(c => `
      <div class="card tight" style="background:rgba(255,255,255,.018);min-height:150px">
        <div class="row between" style="margin-bottom:8px">
          <div class="card-t" style="color:${STAGE_COLORS[c.s]}">${STAGE_LABELS[c.s]}</div>
          <span class="pill dim" style="font-size:10px">${c.items.length}</span>
        </div>
        <div class="note" style="margin-bottom:8px">${c.items.length ? f.usd(c.items.reduce((a, i) => a + i.invest, 0)) + ' capital' : '—'}</div>
        ${c.items.map(i => `
          <div class="card tight" data-act="act-sel" data-id="${i.id}" style="padding:9px 10px;margin-bottom:7px;cursor:pointer;border-color:${sel && sel.id === i.id ? 'rgba(217,164,65,.6)' : 'var(--line)'};background:${sel && sel.id === i.id ? 'rgba(217,164,65,.08)' : 'rgba(255,255,255,.025)'}">
            <div style="font-size:11.5px;font-weight:700;line-height:1.3">${esc(i.name)}</div>
            <div class="note" style="margin-top:3px">${esc(CTY[i.country].name)} · ${f.usdM(i.invest)} · ${esc(i.owner)}</div>
          </div>`).join('')}
      </div>`).join('');

    let detail = `<div class="card mt12"><div class="empty">Select an initiative on the board to review its business case, milestones and measured outcomes.</div></div>`;
    if (sel) {
      const actPts = []; let planSum = 0, actSum = 0;
      for (let q = 0; q < 12; q++) { planSum += sel.plan[q]; if (sel.actual[q] !== null && sel.actual[q] !== undefined) actSum += sel.actual[q]; }
      const canApprove = sel.stage === 1, canLaunch = sel.stage === 2, canCase = sel.stage === 0;
      detail = `
      <div class="card mt12">
        <div class="grid" style="grid-template-columns:1.15fr 1fr;gap:22px">
          <div>
            <div class="row between">
              <div><div class="d-eyebrow" style="color:${LM[sel.lever].color}">${sel.id} · ${LM[sel.lever].label}</div>
                <h2 class="sec" style="margin-top:4px">${esc(sel.name)}</h2></div>
              <span class="pill gold" style="align-self:flex-start">${STAGE_LABELS[sel.stage]}</span>
            </div>
            <div class="grid mt12" style="grid-template-columns:repeat(4,1fr);gap:12px">
              <div><div class="k">Owner</div><div class="v" style="font-size:13px">${esc(sel.owner)}<div class="note">${esc(sel.role)}</div></div></div>
              <div><div class="k">Investment</div><div class="v" style="font-size:15px">${f.usd(sel.invest)}</div></div>
              <div><div class="k">Run-rate target</div><div class="v" style="font-size:15px">${f.usd(sel.net)}</div></div>
              <div><div class="k">Confidence</div><div class="v" style="font-size:15px">${Math.round(sel.prob * 100)}%</div></div>
            </div>
            <div class="hr"></div>
            <div class="card-t mb8">Milestones</div>
            ${sel.milestones.map((ms, k) => `<div class="row" style="gap:9px;padding:5px 0;font-size:12px">
              <span class="dot" style="background:${ms.done ? 'var(--teal)' : 'rgba(255,255,255,.15)'}"></span>
              <span style="color:${ms.done ? 'var(--ink)' : 'var(--ink3)'};${k === sel.mo ? 'font-weight:700' : ''}">${esc(ms.name)}</span>
              <span class="sub" style="margin-left:auto">${ms.done ? '✓ ' + ms.when : k === sel.mo ? 'next' : ''}</span>
            </div>`).join('')}
            <div class="row mt12" style="gap:8px;flex-wrap:wrap">
              ${canCase ? `<button class="btn primary sm" data-act="act-advance" data-id="${sel.id}">${U.icon('arrow', 12)} Prepare business case</button>` : ''}
              ${canApprove ? `<button class="btn primary sm" data-act="act-approve" data-id="${sel.id}">${U.icon('check', 12)} Approve investment · ${f.usdM(sel.invest)}</button><button class="btn danger sm" data-act="act-reject" data-id="${sel.id}">Reject</button>` : ''}
              ${canLaunch ? `<button class="btn primary sm" data-act="act-launch" data-id="${sel.id}">${U.icon('bolt', 12)} Launch initiative</button>` : ''}
              ${sel.stage === 3 ? `<button class="btn sm" data-act="act-quarter">Record this quarter's results →</button>` : ''}
              ${sel.stage === 4 ? `<button class="btn sm" data-act="act-scale" data-id="${sel.id}">Scale to full rollout</button>` : ''}
              <button class="btn ghost sm" data-act="open-opp" data-id="${sel.oppId}">Evidence & business case →</button>
            </div>
          </div>
          <div>
            <div class="card-t mb8">Plan vs measured revenue <span class="m">quarterly, $M · clock Q${st.quarter} FY26</span></div>
            ${[0, 1, 2, 3, 4, 5, 6, 7].map(q => {
              const pv = sel.plan[q]; const av = sel.actual[q]; const started = sel.startQ !== null && q + 1 >= sel.startQ;
              const pw = Math.min(100, pv / Math.max(1, Math.max(...sel.plan)) * 100);
              const aw = av !== null && av !== undefined ? Math.min(100, av / Math.max(1, Math.max(...sel.plan)) * 100) : 0;
              const varPct = av !== null && av !== undefined && pv > 0 ? (av / pv - 1) * 100 : null;
              return `<div style="padding:4px 0">
                <div class="row between" style="font-size:10.5px;color:var(--ink3)"><span>Q${q + 1} FY26${q >= 4 ? '' : ''}</span><span>${av !== null && av !== undefined ? `<b style="color:${varPct >= 0 ? 'var(--teal)' : 'var(--rose)'}">${varPct >= 0 ? '+' : ''}${varPct.toFixed(0)}%</b> vs ${f.usdM(pv)}` : started ? 'planned ' + f.usdM(pv) : (q + 1 < st.quarter ? 'not live yet' : 'forecast ' + f.usdM(pv))}</span></div>
                <div class="bar" style="height:5px;margin-top:3px"><i style="width:${pw}%;background:${started ? 'rgba(217,164,65,.45)' : 'rgba(255,255,255,.10)'}"></i></div>
                ${av !== null && av !== undefined ? `<div class="bar" style="height:5px;margin-top:2px"><i style="width:${aw}%;background:${varPct >= 0 ? 'var(--teal)' : 'var(--rose)'}"></i></div>` : ''}
              </div>`;
            }).join('')}
            <div class="note mt8">Gold = plan, colour = measured. ${actSum > 0 ? `Recognised to date: <b>${f.usdM(actSum)}</b> vs plan ${f.usdM(planSum ? sel.plan.slice(0, st.quarter - 1).reduce((a, b) => a + b, 0) : 0)}.` : 'No results recorded yet — advance the quarter clock to measure.'}</div>
            <div class="hr"></div>
            <div class="card-t mb8">Decision log</div>
            ${(sel.log || []).slice(0, 5).map(l => `<div class="ev"><span class="b">◆</span><span>${esc(l)}</span></div>`).join('') || '<div class="note">No decisions recorded yet.</div>'}
          </div>
        </div>
      </div>`;
    }

    return `
    <div class="view-head">
      <div>
        <div class="eyebrow">08 · Opportunity Activation Center</div>
        <h1>From approved business case to measured outcome.</h1>
        <p class="lede">Selected opportunities become governed initiatives: investment approvals, milestone gates, quarterly measurement and an auditable decision history.</p>
      </div>
      <div class="head-actions">
        <button class="btn" data-act="run-signal">${U.icon('bolt', 13)} Run a signal</button>
        <button class="btn primary" data-act="act-quarter">Advance quarter → Q${Math.min(12, st.quarter + 1)} FY26</button>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(5,1fr);gap:12px">
      <div class="card tight"><div class="kpi sm"><div class="l">Governed initiatives</div><div class="v">${inits.length}</div><div class="s">from a ${A.portfolio().n}-initiative portfolio</div></div></div>
      <div class="card tight"><div class="kpi sm"><div class="l">Capital committed</div><div class="v">${f.usd(committed)}</div><div class="s">approved ${f.usd(approved)} · pending ${f.usd(committed - approved)}</div></div></div>
      <div class="card tight"><div class="kpi sm"><div class="l">Live & measuring</div><div class="v">${live.length}</div><div class="s">${inits.filter(i => i.stage === 3).length} in execution</div></div></div>
      <div class="card tight"><div class="kpi sm"><div class="l">Measured vs plan</div><div class="v" style="color:${variance === null ? 'var(--ink)' : variance >= 1 ? 'var(--teal)' : 'var(--rose)'}">${variance === null ? '—' : (variance * 100).toFixed(0) + '%'}</div><div class="s">${nAct} initiative-quarters recorded</div></div></div>
      <div class="card tight"><div class="kpi sm"><div class="l">Clock</div><div class="v">Q${st.quarter} <small>FY26</small></div><div class="s">${12 - st.quarter + 1} quarters to month 36</div></div></div>
    </div>

    <div class="grid mt16" style="grid-template-columns:repeat(5,1fr);gap:10px">${board}</div>
    ${detail}

    <div class="grid mt16" style="grid-template-columns:1fr 1fr;gap:12px">
      <div class="card">
        <div class="card-h"><div class="card-t">Auditable decision history <span class="m">${st.audit.length} events</span></div></div>
        <div class="tbl-wrap" style="max-height:300px">
          ${st.audit.map(e => `<div class="ev"><span class="b" style="color:${e.kind === 'approve' ? 'var(--teal)' : e.kind === 'quarter' ? 'var(--gold2)' : e.kind === 'route' ? 'var(--blue)' : 'var(--ink3)'}">●</span>
            <span><b style="color:var(--ink2)">Q${e.q} FY26</b> · ${esc(e.text)}</span></div>`).join('')}
        </div>
      </div>
      <div class="card">
        <div class="card-h"><div class="card-t">Signal → revenue history <span class="m">HeartBeatAgents pipeline</span></div>
          <button class="btn sm" data-act="run-signal">${U.icon('bolt', 12)} Run signal</button></div>
        ${(GI.signal.history || []).length ? GI.signal.history.slice(0, 5).map(h => `
          <div class="feed-item" data-act="open-opp" data-id="${h.oppId}">
            <div class="ico" style="background:rgba(217,164,65,.14);color:${h.color}">${U.icon('bolt', 13)}</div>
            <div class="grow"><div class="h">${esc(h.headline)}</div><div class="d">${esc(h.type)} · ${esc(CTY[h.country].name)} · quantified ${f.usd(h.net)} · routed as ${esc(h.initId || '—')}</div></div>
            <div class="v">${f.usd(h.net)}</div>
          </div>`).join('') : '<div class="note">No signals processed yet. Run a signal to watch detection → evidence → quantification → alternatives → recommendation → approval routing → activation.</div>'}
        <div class="note mt12">Signals are simulated commercial intelligence events. Each one is connected to a real opportunity in the ledger, quantified, compared against alternative activation strategies and routed for approval.</div>
      </div>
    </div>
    <div class="note mt16">Synthetic demonstration data · simulated execution: outcomes are generated from each initiative's modelled ramp and performance factor, not real market results.</div>`;
  }

  function actAdvanceQuarter() {
    const st = A.S.act;
    if (st.quarter >= 12) { U.toast('36-month horizon complete — no further quarters'); return; }
    st.quarter++;
    const q = st.quarter - 1; let n = 0;
    st.initiatives.forEach(it => {
      if (it.stage >= 3 && it.startQ !== null && q >= it.startQ) {
        if (it.actual[q - 1] === null || it.actual[q - 1] === undefined) {
          const noise = 0.95 + ((A.hash(it.id + 'q' + q) % 100) / 100) * 0.13;
          const v = it.plan[q - 1] * it.perf * noise * (it.stage === 3 ? 0.88 : 1);
          it.actual[q - 1] = +v.toFixed(2); n++;
        }
      }
    });
    A.audit(`Q${q} FY26 results recorded for ${n} live initiatives`, 'quarter');
    U.toast(`Q${q} FY26 closed — results recorded for ${n} initiatives`);
    A.render();
  }

  const actActions = {
    'act-sel': (a) => { A.S.act.sel = a.id; A.render(); },
    'act-quarter': () => actAdvanceQuarter(),
    'act-advance': (a) => {
      const it = A.S.act.initiatives.find(i => i.id === a.id); if (!it) return;
      it.stage = 1; it.milestones[0].done = true; it.milestones[0].when = `Q${A.S.act.quarter} FY26`; it.mo = 1;
      it.log.unshift(`Business case prepared by ${it.owner} — ${f.usdM(it.invest)} request submitted to Growth Committee`);
      A.audit(`Business case prepared — ${it.name}`, 'route'); U.toast('Business case prepared — ready for investment approval'); A.render();
    },
    'act-approve': (a) => {
      const it = A.S.act.initiatives.find(i => i.id === a.id); if (!it) return;
      it.stage = 2; it.milestones[1].done = true; it.milestones[1].when = `Q${A.S.act.quarter} FY26`; it.mo = 2;
      it.log.unshift(`Investment of ${f.usdM(it.invest)} approved by the Growth Committee (Q${A.S.act.quarter} FY26)`);
      A.audit(`Investment approved — ${it.name} (${f.usdM(it.invest)})`, 'approve'); U.toast(`Approved — <b>${esc(it.name)}</b> · ${f.usdM(it.invest)} released`); A.render();
    },
    'act-reject': (a) => {
      const it = A.S.act.initiatives.find(i => i.id === a.id); if (!it) return;
      A.audit(`Investment declined — ${it.name}`, 'reject');
      A.S.act.initiatives = A.S.act.initiatives.filter(x => x.id !== it.id);
      A.S.act.sel = null; U.toast(`Declined — <b>${esc(it.name)}</b> removed from the pipeline`); A.render();
    },
    'act-launch': (a) => {
      const it = A.S.act.initiatives.find(i => i.id === a.id); if (!it) return;
      it.stage = 3; it.startQ = A.S.act.quarter + 1; it.mo = Math.min(4, it.mo + 1);
      it.milestones[2].done = true; it.milestones[2].when = `Q${it.startQ} FY26`;
      it.log.unshift(`Launched in Q${it.startQ} FY26 — pilot in priority channel, ${it.owner} accountable`);
      A.audit(`Launched — ${it.name}`, 'launch'); U.toast(`Launched — <b>${esc(it.name)}</b> begins Q${it.startQ} FY26`); A.render();
    },
    'act-scale': (a) => {
      const it = A.S.act.initiatives.find(i => i.id === a.id); if (!it) return;
      it.stage = 5; it.milestones[4].done = true; it.milestones[4].when = `Q${A.S.act.quarter} FY26`;
      it.log.unshift('Post-launch review passed — scaled to full rollout');
      A.audit(`Scaled — ${it.name}`, 'approve'); U.toast('Scaled to full rollout'); A.render();
    },
    'open-opp': (a) => A.oppDrawer(a.id),
    'run-signal': () => GI.signal.start(),
  };

  GI.views.scenario = { title: 'Growth Scenario Simulator', render: renderScenario, actions: scenActions };
  GI.views.activation = { title: 'Opportunity Activation Center', render: renderActivation, actions: actActions };
  GI.actUtil = { actAdvanceQuarter };
})();
