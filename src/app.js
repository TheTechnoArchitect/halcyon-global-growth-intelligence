/* =========================================================================
   Application core: state, router, navigation, opportunity drawer, briefing
   ========================================================================= */
(function () {
  const GI = window.GI, D = GI.data, E = GI.engine, U = GI.ui, C = GI.chart;
  const f = U.fmt, esc = f.esc;
  const OPP = D.OPPORTUNITIES, OMAP = {}; OPP.forEach(o => OMAP[o.id] = o);
  const CAT = {}; D.CATEGORY_STATS.forEach(c => CAT[c.id] = c);
  const CTY = {}; D.COUNTRY_STATS.forEach(c => CTY[c.id] = c);
  const BRD = {}; D.BRANDS.forEach(b => BRD[b.id] = b);
  const REG = {}; D.REGIONS.forEach(r => REG[r.id] = r);
  const LM = D.LEVER_META;

  const NAV = [
    { id: 'command', n: '01', label: 'Growth Command Center', sub: 'Where the next billion comes from' },
    { id: 'atlas', n: '02', label: 'Global Opportunity Atlas', sub: 'Markets, demand & distribution gaps' },
    { id: 'demand', n: '03', label: 'Consumer Demand', sub: 'Trends, segments & unmet needs' },
    { id: 'competitive', n: '04', label: 'Competitive Intelligence', sub: 'Share, pricing & vulnerabilities' },
    { id: 'architecture', n: '05', label: 'Revenue Architecture', sub: 'Decomposition & overlap control' },
    { id: 'invest', n: '06', label: 'Investment Optimizer', sub: 'Reallocate the $2.4B commercial budget' },
    { id: 'scenario', n: '07', label: 'Growth Simulator', sub: 'Price, launches, distribution, response' },
    { id: 'activation', n: '08', label: 'Opportunity Activation', sub: 'Governed initiatives & measured outcomes' },
  ];
  const PARENT = { portfolio: 'command', signal: 'activation' };

  const S = {
    view: 'command',
    sel: new Set(),
    opt: null,
    constraints: Object.assign({}, E.DEFAULT_CONSTRAINTS),
    edited: false,
    atlas: { metric: 'headroom', region: 'ALL', country: null, tab: 'overview', cat: null, brand: null },
    demand: { trend: 't1', seg: null },
    comp: { cat: 'beauty', comp: 'solstice' },
    inv: { budget: 2400, floor: 0.7, cap: 1.6, result: null, applied: false },
    scen: { params: { price: 2, marketing: 150, dist: 3, launches: 5, comp: 35, cann: 12, elasticity: 1.55 } },
    act: { sel: null, quarter: 2, initiatives: [], audit: [] },
    sig: { idx: 0, current: null, step: 0, from: null },
    lastOptSig: '',
  };

  /* ------------------------------ helpers ------------------------------ */
  function iso(name) { return name; }
  function toggleSel(id) {
    if (S.sel.has(id)) { S.sel.delete(id); U.toast(`Removed from portfolio — <b>${OMAP[id].name}</b>`); }
    else { S.sel.add(id); U.toast(`Added to portfolio — <b>${OMAP[id].name}</b>`); }
    S.edited = true;
    rerenderSoft();
  }
  function selIds() { return Array.from(S.sel); }
  function portfolio() { return E.metrics(selIds()); }
  function optimized() { return S.opt; }
  function isSel(id) { return S.sel.has(id); }
  function leverName(k) { return LM[k] ? LM[k].label : k; }
  function stageName(i) { return ['Proposed', 'Business case', 'Approved', 'In execution', 'Live & measuring', 'Scaled'][i]; }

  /* ------------------------------ initiatives ------------------------------ */
  const OWNERS = ['A. Okafor', 'L. Marchetti', 'S. Tanaka', 'R. Villanueva', 'K. Andersen', 'N. Haddad', 'J. Whitfield', 'P. Nair', 'M. Duarte', 'E. Lindqvist', 'T. Mensah', 'C. Navarro'];
  const OWNER_ROLES = ['VP Growth', 'Regional GM', 'Brand President', 'Commercial Director', 'CMO Office', 'Supply Chain Lead'];
  const MILESTONES = ['Business case signed off', 'Investment approved by Growth Committee', 'Pilot launch in priority channel', 'Full retail rollout', 'Post-launch review & scale decision'];

  function makeInitiative(o, stage, idx) {
    const qtr = S.act.quarter;
    const inv = o.invest;
    const plan = []; for (let q = 0; q < 12; q++) { let sv = 0; for (let m = q * 3 + 1; m <= q * 3 + 3; m++) sv += o.net * E.rampAt(o, m) / 12; plan.push(+sv.toFixed(2)); }
    const init = {
      id: 'IN-' + String(idx).padStart(2, '0'), oppId: o.id, name: o.name, lever: o.lever, region: o.region, country: o.country,
      category: o.category, invest: inv, net: o.net, prob: o.prob, margin: o.margin, ramp: o.ramp,
      owner: OWNERS[idx % OWNERS.length], role: OWNER_ROLES[idx % OWNER_ROLES.length],
      stage, startQ: stage >= 3 ? Math.max(1, qtr - (stage === 4 ? 2 : 1)) : null,
      plan, actual: new Array(12).fill(null), milestones: [], log: [],
      mo: 0, moName: MILESTONES[0],
    };
    for (let m = 0; m < 5; m++) init.milestones.push({ name: MILESTONES[m], done: m < stage, when: m < stage ? `Q${Math.max(1, qtr - (stage - m))} FY26` : '' });
    init.mo = Math.min(4, stage);
    init.moName = MILESTONES[init.mo];
    // performance factor per initiative (deterministic)
    const h = Math.abs(hash(o.id)) % 100;
    init.perf = 0.88 + (h / 100) * 0.26; // 0.88 – 1.14
    return init;
  }
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  function buildInitiatives() {
    const m = E.metrics(Array.from(S.sel));
    const ids = Array.from(S.sel).sort((a, b) => OMAP[b].pwContrib - OMAP[a].pwContrib);
    const stages = [4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 1, 1, 0, 0];
    S.act.initiatives = ids.slice(0, 14).map((id, i) => makeInitiative(OMAP[id], stages[i] || 0, i + 1));
    // seed actuals for live initiatives (quarters before the clock)
    S.act.initiatives.forEach(it => {
      if (it.stage >= 4 && it.startQ !== null) {
        for (let q = it.startQ; q < S.act.quarter; q++) {
          it.actual[q - 1] = + (it.plan[q - 1] * (it.perf + 0.04 * Math.sin(q * 1.7))).toFixed(2);
        }
      }
    });
  }
  function nextInitId() { return 'IN-' + String(S.act.initiatives.length + 1).padStart(2, '0'); }
  function addInitiative(o) {
    if (S.act.initiatives.some(i => i.oppId === o.id)) return S.act.initiatives.find(i => i.oppId === o.id);
    const it = makeInitiative(o, 1, S.act.initiatives.length + 1); // routed: business case prepared
    S.act.initiatives.unshift(it);
    audit(`Routed to Growth Committee — ${o.name} (${f.usdM(o.invest)} request)`, 'route');
    return it;
  }
  function audit(text, kind) {
    S.act.audit.unshift({ t: new Date().toISOString(), text, kind: kind || 'info', q: S.act.quarter });
    if (S.act.audit.length > 80) S.act.audit.pop();
  }

  /* ------------------------------ routing ------------------------------ */
  function go(view) {
    S.view = view;
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    render();
  }
  function activeNav() { return PARENT[S.view] || S.view; }

  function renderNav() {
    document.getElementById('nav').innerHTML = NAV.map(n => `
      <button class="nav-item ${activeNav() === n.id ? 'on' : ''}" data-act="nav" data-id="${n.id}">
        <span class="n">${n.n}</span><span><span class="t">${n.label}</span></span>
      </button>`).join('');
  }
  function renderTop() {
    const m = portfolio();
    const nav = NAV.find(n => n.id === activeNav());
    let crumb = `<span>Halcyon Consumer Group</span><span class="sep">/</span><b>${nav ? nav.label : ''}</b>`;
    if (S.view === 'portfolio') crumb += `<span class="sep">/</span><b>Build the next billion</b>`;
    if (S.view === 'signal') crumb += `<span class="sep">/</span><b>Signal → Revenue</b>`;
    document.getElementById('crumbs').innerHTML = crumb;
    document.getElementById('topRight').innerHTML = `
      <div class="chip" data-act="open-portfolio" data-tip="<div class='tt'>Current portfolio</div><div class='tr'><span>Run-rate at month 36</span><span>${f.usd(m.net)}</span></div><div class='tr'><span>Risk-adjusted</span><span>${f.usd(m.pw)}</span></div><div class='tr'><span>Initiatives</span><span>${m.n}</span></div><div class='tr'><span>Capital</span><span>${f.usd(m.invest)}</span></div>">
        <span class="dot" style="background:var(--gold)"></span>
        <span>Portfolio <b style="color:var(--ink)">${f.usd(m.net)}</b> <span style="color:var(--ink3)">· ${m.n} initiatives</span></span>
      </div>
      <button class="btn sm" data-act="run-signal">${U.icon('bolt', 13)} Signal</button>
      <button class="btn sm primary" data-act="briefing">${U.icon('chart', 13)} Board briefing</button>`;
  }
  function render() {
    renderTop();
    document.getElementById('nav').innerHTML = NAV.map(n => `
      <button class="nav-item ${activeNav() === n.id ? 'on' : ''}" data-act="nav" data-id="${n.id}">
        <span class="n">${n.n}</span><span><span class="t">${n.label}</span></span>
      </button>`).join('');
    const v = GI.views[S.view];
    const root = document.getElementById('view');
    root.innerHTML = v ? v.render(S) : '<div class="empty">View not found</div>';
    root.scrollTop = 0;
    if (v && v.after) v.after(S, root);
    U.runCountUps(root);
  }
  function rerenderSoft() {
    // re-render current view keeping scroll position
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  }

  /* ------------------------------ opportunity drawer ------------------------------ */
  function oppDrawer(id) {
    const o = OMAP[id]; if (!o) return;
    const cell = D.CELL_MAP[o.country + '|' + o.category];
    const cty = CTY[o.country], cat = CAT[o.category];
    const sel = isSel(o.id);
    const p3 = o.profit3, pwp = o.pwProfit3;
    const funnelSteps = [
      { label: 'Addressable market', value: o.tam, sub: f.usd(o.tam) + ' pool · ' + (o.lever === 'pricing' || o.lever === 'crosssell' || o.lever === 'retention' ? 'cell revenue base' : 'category market'), color: 'rgba(108,140,255,.55)' },
      { label: `Achievable share ${(o.som * 100).toFixed(1)}%`, value: o.gross, sub: f.usd(o.gross) + ' gross revenue potential', color: 'rgba(88,196,176,.6)' },
      { label: `Less cannibalisation ${Math.round(o.cannRate * 100)}%`, value: o.postCann, sub: f.usd(o.postCann) + ' before overlap control', color: 'rgba(217,164,65,.7)' },
      { label: `Less overlap (cell β ${o.overlapFactor.toFixed(2)})`, value: o.net, sub: f.usd(o.net) + ' net incremental run-rate', color: 'rgba(240,195,106,.9)' },
      { label: `Risk-adjusted × ${Math.round(o.prob * 100)}%`, value: o.probWeighted, sub: f.usd(o.probWeighted) + ' probability-weighted', color: 'rgba(224,105,138,.75)' },
    ];
    const headroomPct = cell ? cell.util * 100 : 0;
    const html = `
      <div class="d-head">
        <button class="btn sm ghost d-x" data-act="close">${U.icon('x', 13)}</button>
        <div class="d-eyebrow" style="color:${LM[o.lever].color}">${leverName(o.lever)} · ${esc(o.tactic)}</div>
        <div class="d-title">${esc(o.name)}</div>
        <div class="d-meta">${esc(BRD[o.brand].name)} · ${esc(cat.short)} · ${esc(cty.name)} (${REG[o.region].name}) · ${esc(o.channel === 'ecom' ? 'E-commerce' : o.channel === 'dtc' ? 'DTC' : o.channel === 'trade' ? 'Traditional trade' : o.channel === 'modern' ? 'Modern retail' : 'Multichannel')}</div>
        <div class="row mt12">
          <span class="pill ${o.capture ? 'rose' : 'dim'}">${o.capture ? 'Competitor share capture' : o.lever.toUpperCase()}</span>
          <span class="pill dim">${o.id}</span>
          <span class="pill gold">Confidence ${Math.round(o.prob * 100)}%</span>
        </div>
      </div>
      <div class="d-body">
        <p style="font-size:13px;color:var(--ink2);line-height:1.6;margin-top:0">${esc(o.desc)}</p>
        <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0">
          ${U.kpi('Net incremental run-rate', f.usd(o.net), `range ${f.usd(o.low)} – ${f.usd(o.high)}`)}
          ${U.kpi('Probability-weighted', f.usd(o.probWeighted), `× ${Math.round(o.prob * 100)}% success probability`)}
          ${U.kpi('3-yr contribution profit', f.usd(p3), `risk-adjusted ${f.usd(pwp)}`)}
        </div>
        <div class="card tight" style="background:rgba(255,255,255,.02)">
          <div class="card-h"><div class="card-t">From theoretical pool to capturable revenue</div></div>
          ${C.funnel({ steps: funnelSteps, w: 470, h: 250 })}
        </div>
        <div class="grid mt12" style="grid-template-columns:repeat(2,1fr);gap:10px">
          ${[['Investment required (36 mo)', f.usd(o.invest) + ` <small>· upfront ${f.usd(o.upfront)}</small>`],
            ['Contribution margin', (o.margin * 100).toFixed(1) + '%'],
            ['Time to value', `${o.ttv} mo to 60% · ${o.ramp} mo full ramp`],
            ['Payback', `${o.paybackM} months`],
            ['Cell headroom utilisation', `${Math.round(headroomPct)}%`],
            ['Cell headroom pool', f.usd(o.headroomCell)]].map(([k, v]) => `<div><div class="kv"><div><div class="k">${k}</div><div class="v">${v}</div></div></div></div>`).join('')}
        </div>
        <div class="mt16"><div class="card-t mb8">Supporting evidence</div>${o.evidence.map(e => `<div class="ev"><span class="b">◆</span><span>${esc(e)}</span></div>`).join('')}</div>
        <div class="mt16"><div class="card-t mb8">Execution constraints</div>${o.constraints.map(e => `<div class="ev"><span class="b" style="color:var(--rose)">▲</span><span>${esc(e)}</span></div>`).join('')}</div>
        <div class="note mt16">Model note: gross potential = addressable pool × achievable share; cannibalisation is removed before a pro-rata overlap factor (β ${o.overlapFactor.toFixed(2)}) is applied to the ${esc(cty.name)} ${esc(cat.short)} growth cell, so a dollar of growth is counted once across all levers. Synthetic demonstration data.</div>
        <div class="row mt20" style="gap:8px;flex-wrap:wrap">
          <button class="btn ${sel ? '' : 'primary'}" data-act="toggle-sel" data-id="${o.id}" id="drawerSelBtn">${sel ? '✓ In portfolio — remove' : '+ Add to portfolio'}</button>
          <button class="btn" data-act="route-opp" data-id="${o.id}">${U.icon('arrow', 13)} Route for approval</button>
          <button class="btn ghost" data-act="sim-opp" data-id="${o.id}">Simulate lever</button>
        </div>
      </div>`;
    U.drawer(html);
  }

  /* ------------------------------ board briefing ------------------------------ */
  function briefing() {
    const m = portfolio();
    let mc = null; try { mc = E.monteCarlo(selIds(), 500); } catch (e) { }
    const top = selIds().map(id => OMAP[id]).sort((a, b) => b.pwContrib - a.pwContrib).slice(0, 14);
    const lv = D.LEVER_STATS.map(l => { const x = m.levers[l.id]; return { ...l, sel: x }; }).filter(l => l.sel.n > 0).sort((a, b) => b.sel.rev - a.sel.rev);
    const q = m.quarterly;
    const now = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const html = `
      <button class="btn sm ghost modal-x no-print" data-act="close">${U.icon('x', 13)}</button>
      <div class="brief">
        <div class="d-eyebrow">Board briefing · Growth Committee · ${now}</div>
        <h2>The next billion: where it comes from, what it costs, and how we govern it</h2>
        <p>Halcyon Consumer Group · FY2026–FY2028 growth plan · ${m.n} governed initiatives across ${Object.keys(m.regions).filter(r => m.regions[r].n > 0).length} regions and ${Object.keys(m.cats).length} categories.</p>
        <div class="kpis">
          <div><div class="v">${f.usd(m.net)}</div><div class="l">Run-rate at month 36</div><div class="note">vs $1.0B ambition</div></div>
          <div><div class="v">${f.usd(m.pw)}</div><div class="l">Risk-adjusted</div><div class="note">${mc ? Math.round(mc.hits * 100) + '% confidence of ≥ $1B' : ''}</div></div>
          <div><div class="v">${f.usd(m.invest)}</div><div class="l">Growth capital</div><div class="note">payback ${m.paybackM} months</div></div>
          <div><div class="v">${f.usd(m.profit3)}</div><div class="l">3-yr contribution profit</div><div class="note">${(m.margin * 100).toFixed(1)}% margin · ROI ${m.roi.toFixed(1)}×</div></div>
        </div>

        <h3>1 · The decision requested</h3>
        <p>Approve <b>${f.usd(m.invest)}</b> of growth capital over 36 months to deliver <b>${f.usd(m.net)}</b> of incremental annual revenue by month 36 (<b>${f.usd(m.pw)}</b> probability-weighted), at a <b>${(m.margin * 100).toFixed(1)}%</b> contribution margin on incremental revenue, improving group operating margin from ${D.META.opMargin}% to ${(D.META.opMargin + m.net * m.margin * 0.9 / (D.META.baseRevenue + m.net) * 100 - D.META.opMargin).toFixed(1)}% at run-rate.</p>

        <h3>2 · Where the billion comes from</h3>
        <table><thead><tr><th>Growth lever</th><th class="r">Initiatives</th><th class="r">Net run-rate</th><th class="r">Risk-adj.</th><th class="r">Capital</th><th class="r">Margin</th><th class="r">3-yr profit</th></tr></thead><tbody>
        ${lv.map(l => `<tr><td>${l.label}</td><td class="r">${l.sel.n}</td><td class="r">${f.usd(l.sel.rev)}</td><td class="r">${f.usd(l.sel.pw)}</td><td class="r">${f.usd(l.sel.invest)}</td><td class="r">${l.sel.rev ? ((l.sel.contrib / l.sel.rev) * 100).toFixed(1) : '—'}%</td><td class="r">${f.usd(l.sel.contrib * 2.6 - l.sel.invest)}</td></tr>`).join('')}
        <tr><td><b>Total portfolio</b></td><td class="r"><b>${m.n}</b></td><td class="r"><b>${f.usd(m.net)}</b></td><td class="r"><b>${f.usd(m.pw)}</b></td><td class="r"><b>${f.usd(m.invest)}</b></td><td class="r"><b>${(m.margin * 100).toFixed(1)}%</b></td><td class="r"><b>${f.usd(m.profit3)}</b></td></tr>
        </tbody></table>

        <h3>3 · Regional footprint</h3>
        <table><thead><tr><th>Region</th><th class="r">Initiatives</th><th class="r">Net run-rate</th><th class="r">Share of plan</th><th class="r">Capital</th></tr></thead><tbody>
        ${D.REGIONS.filter(r => m.regions[r.id].n > 0).map(r => `<tr><td>${r.name}</td><td class="r">${m.regions[r.id].n}</td><td class="r">${f.usd(m.regions[r.id].rev)}</td><td class="r">${((m.regions[r.id].rev / m.net) * 100).toFixed(0)}%</td><td class="r">${f.usd(m.regions[r.id].invest)}</td></tr>`).join('')}
        </tbody></table>

        <h3>4 · Quarterly realization (36 months)</h3>
        <table><thead><tr><th>Quarter</th>${q.map(x => `<th class="r">Q${x.q}</th>`).join('')}</tr></thead><tbody>
        <tr><td>Incremental revenue</td>${q.map(x => `<td class="r">${Math.round(x.rev)}</td>`).join('')}</tr>
        <tr><td>Exit run-rate</td>${q.map(x => `<td class="r">${Math.round(x.exitRunRate)}</td>`).join('')}</tr>
        </tbody></table>

        <h3>5 · Priority initiatives</h3>
        <table><thead><tr><th>Initiative</th><th>Market</th><th>Lever</th><th class="r">Net run-rate</th><th class="r">Capital</th><th class="r">Ramp</th></tr></thead><tbody>
        ${top.map(o => `<tr><td>${esc(o.name)}</td><td>${esc(CTY[o.country].name)}</td><td>${leverName(o.lever)}</td><td class="r">${f.usd(o.net)}</td><td class="r">${f.usd(o.invest)}</td><td class="r">${o.ramp} mo</td></tr>`).join('')}
        </tbody></table>

        <h3>6 · Risk, constraints and governance</h3>
        <p>Portfolio failure exposure (capital-weighted) is <b>${(m.risk * 100).toFixed(0)}%</b>; investment-weighted average ramp is <b>${m.avgRamp.toFixed(0)} months</b>; the largest regional concentration is <b>${(m.maxRegionShare * 100).toFixed(0)}%</b> of incremental revenue. ${mc ? `Monte Carlo (500 draws, opportunity-level outcomes) gives a P10–P90 range of <b>${f.usd(mc.p10)} – ${f.usd(mc.p90)}</b> with a <b>${Math.round(mc.hits * 100)}%</b> probability of clearing the $1B ambition.` : ''} Each initiative passes a three-gate governance process: business case, investment approval, post-launch review; outcomes are tracked against the modelled ramp each quarter.</p>

        <h3>7 · What we are asking the Board to do</h3>
        <p>① Approve the ${f.usd(m.invest)} growth capital envelope and the first wave of ${Math.min(8, m.n)} initiatives. ② Endorse the reallocation of commercial investment toward higher-return markets (Commercial Investment Optimizer). ③ Delegate quarterly release of funds to the Growth Committee against milestone evidence. ④ Adopt the overlap-controlled $1B growth pool (gross claims ${f.usd(D.DIAG.grossSum)} → unique ${f.usd(D.DIAG.netSum)}) as the single source of truth for opportunity sizing.</p>
        <p class="note" style="margin-top:26px">Demonstration data: Halcyon Consumer Group is a fictional entity; all figures are synthetic and all execution is simulated. Built with HeartBeatAgents.</p>
      </div>
      <div class="row mt20 no-print"><button class="btn primary" data-act="print">Print / save as PDF</button><button class="btn ghost" data-act="close">Close</button></div>`;
    U.modal(html, true);
  }

  /* ------------------------------ global actions ------------------------------ */
  const GLOBAL = {
    nav(a) { go(a.id); },
    close() { U.closeDrawer(); U.closeModal(); },
    print() { window.print(); },
    briefing() { briefing(); },
    'open-portfolio'() { go('portfolio'); },
    'run-signal'() { GI.signal.start(); },
    'signal-run'(a) { GI.signal.start(+a.id); },
    'open-opp'(a) { oppDrawer(a.id); },
    'toggle-sel'(a) {
      toggleSel(a.id);
      if (U.drawerOpen()) oppDrawer(a.id);
    },
    'route-opp'(a) {
      const o = OMAP[a.id]; const it = addInitiative(o);
      if (!S.sel.has(o.id)) S.sel.add(o.id);
      S.edited = true;
      U.closeDrawer();
      U.toast(`Routed for approval — <b>${esc(o.name)}</b> · initiative ${it.id} created`);
      renderTop();
    },
    'sim-opp'(a) {
      const o = OMAP[a.id]; const p = S.scen.params;
      p.price = o.lever === 'pricing' ? 2.5 : 0; p.dist = o.lever === 'distribution' ? 2 : 0; p.launches = o.lever === 'innovation' ? 1 : 0;
      p.marketing = o.lever === 'innovation' ? 45 : 0; p.comp = 35; p.cann = Math.round(o.cannRate * 100);
      U.closeDrawer(); go('scenario');
      U.toast(`Loaded ${esc(o.name)} as an indicative scenario`);
    },
  };

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const act = t.getAttribute('data-act');
    const a = { id: t.getAttribute('data-id'), act };
    if (t.hasAttribute('data-close')) { U.closeDrawer(); U.closeModal(); return; }
    const v = GI.views[S.view];
    if (v && v.actions && v.actions[act]) { v.actions[act](a, t, e); return; }
    if (GLOBAL[act]) { GLOBAL[act](a, t, e); return; }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { U.closeDrawer(); U.closeModal(); }
  });

  /* ------------------------------ boot ------------------------------ */
  function boot() {
    U.bindTips();
    S.opt = E.optimize(S.constraints);
    S.sel = new Set(S.opt.ids);
    S.lastOptSig = JSON.stringify([S.opt.ids.length, Math.round(S.opt.m.net), Math.round(S.opt.m.pw)]);
    S.inv.result = E.allocate(S.inv.budget, { floor: S.inv.floor, cap: S.inv.cap });
    buildInitiatives();
    audit('FY2026 growth plan loaded — 77 initiatives, $548M envelope, $1.46B base / $1.00B risk-adjusted', 'plan');
    render();
  }

  GI.app = {
    S, NAV, go, render, rerenderSoft, toggleSel, selIds, portfolio, optimized, isSel, OMAP, CAT, CTY, BRD, REG, LM,
    leverName, stageName, oppDrawer, briefing, addInitiative, audit, buildInitiatives, nextInitId, makeInitiative, hash,
    reopt(silent) {
      S.opt = E.optimize(S.constraints);
      if (!silent) { /* leave manual selection; comparison shown in view */ }
      return S.opt;
    },
  };
  window.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();
})();
