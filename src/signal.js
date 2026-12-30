/* =========================================================================
   From signal to revenue — autonomous commercial intelligence pipeline
   detect → connect → quantify → alternatives → recommend → route → activate
   ========================================================================= */
(function () {
  const GI = window.GI, D = GI.data, E = GI.engine, U = GI.ui, C = GI.chart, A = GI.app;
  const f = U.fmt, esc = f.esc;
  const CTY = {}; D.COUNTRY_STATS.forEach(c => CTY[c.id] = c);
  const CAT = {}; D.CATEGORY_STATS.forEach(c => c.id && (CAT[c.id] = c));
  const LM = D.LEVER_META;

  const SIGNALS = [
    { id: 'S1', type: 'Competitor withdrawal', color: '#e0698a', icon: 'x', tone: 'Opportunity',
      headline: 'Nordlys notifies distributors it will exit pet care in Poland by Q2 FY26',
      detail: 'The #2 pet-care player in Poland has told key distributors it will wind down its pet portfolio. Its share is up for grabs and retailers are actively seeking replacement listings.',
      source: 'Distributor notice + trade press', when: '2 hours ago', magnitude: '9.4% share in play',
      country: 'POL', category: 'pet', lever: 'penetration', capture: true },
    { id: 'S2', type: 'Retailer expansion', color: '#6c8cff', icon: 'trend', tone: 'Opportunity',
      headline: 'Mercado Azul confirms 240 new stores across 12 Mexican cities',
      detail: 'Mexico’s #2 grocer will open 240 doors over four quarters (+18% footprint), concentrated in Mexico City, Monterrey and Guadalajara. Buyers are refreshing category plans now.',
      source: 'Retailer investor day + store pipeline', when: '5 hours ago', magnitude: '+240 doors',
      country: 'MEX', category: 'snacks', lever: 'distribution' },
    { id: 'S3', type: 'Emerging demand', color: '#d9a441', icon: 'bolt', tone: 'Opportunity',
      headline: 'Protein-forward snack searches up 34% year on year in Brazil',
      detail: 'Search interest and scanner data show high-protein snacking accelerating: 41% of 18–34s bought a protein snack last month. Modern-trade buyers are asking for listings ahead of the season.',
      source: 'Search index + panel + retailer conversations', when: 'Today, 07:40', magnitude: '+34% YoY',
      country: 'BRA', category: 'snacks', lever: 'innovation', trend: 't1' },
    { id: 'S4', type: 'Urbanisation', color: '#f0a35e', icon: 'globe', tone: 'Opportunity',
      headline: 'India tier-2 cities: modern-trade footprint expands 18% in two quarters',
      detail: 'Organised retail is spreading beyond the metros; distributors report new store openings in Pune, Jaipur, Lucknow and Kochi. Beauty shelves are under-indexed for premium brands.',
      source: 'Retail census + distributor reporting', when: 'Yesterday', magnitude: '+18% modern trade',
      country: 'IND', category: 'beauty', lever: 'expansion' },
    { id: 'S5', type: 'Regulatory shift', color: '#58c4b0', icon: 'shield', tone: 'Opportunity',
      headline: 'Vietnam drafts clean-label disclosure rules for home care, effective FY27',
      detail: 'The draft decree would require “free-from” claims to be substantiated on-pack. Retailers are pre-emptively resetting shelves toward compliant, clean-label brands.',
      source: 'Ministry draft + retailer circulars', when: 'Yesterday', magnitude: 'FY27 effective date',
      country: 'VNM', category: 'home', lever: 'innovation', trend: 't2' },
    { id: 'S6', type: 'Pricing move', color: '#e0698a', icon: 'chart', tone: 'Watch',
      headline: 'UK grocers cut private-label home care prices 6% in a new price war',
      detail: 'Two of the big four grocers have cut private-label detergent and surface-care prices by 6%. Promotional depth is rising — our price architecture is now 4% above the competitive set.',
      source: 'Price scraping + shopper panel', when: 'Today, 06:15', magnitude: '−6% competitor prices',
      country: 'GBR', category: 'home', lever: 'pricing' },
    { id: 'S7', type: 'Channel shift', color: '#7dd3fc', icon: 'globe', tone: 'Opportunity',
      headline: 'Saudi e-commerce crosses 25% of beauty sales for the first time',
      detail: 'Marketplace and quick-commerce now represent more than a quarter of beauty value. Our e-commerce distribution in the Kingdom lags the benchmark by nine points.',
      source: 'Marketplace data + trade estimates', when: 'Yesterday', magnitude: '25% e-commerce share',
      country: 'SAU', category: 'beauty', lever: 'distribution' },
    { id: 'S8', type: 'Channel economics', color: '#a78bfa', icon: 'trend', tone: 'Watch',
      headline: 'US club channel rebalances shelf toward value-size packs',
      detail: 'Club retailers are resetting health & nutrition shelves toward larger pack sizes and higher-velocity SKUs. Our multipack range is not listed in 1,900 of the top club doors.',
      source: 'Retailer category review + shelf audits', when: '2 days ago', magnitude: '−11% facing on our core line',
      country: 'USA', category: 'health', lever: 'distribution' },
    { id: 'S9', type: 'Competitor move', color: '#e0698a', icon: 'x', tone: 'Opportunity',
      headline: 'Aster & Mercer opens 40 travel-retail doors in Hainan',
      detail: 'The prestige challenger is pushing further into Hainan duty-free. Its skincare range overlaps our premium tiers — but its price index in the channel is 34 points above ours.',
      source: 'Travel-retail operator + store counts', when: '2 days ago', magnitude: '40 doors',
      country: 'CHN', category: 'beauty', lever: 'penetration', capture: true },
    { id: 'S10', type: 'Emerging demand', color: '#d9a441', icon: 'bolt', tone: 'Opportunity',
      headline: 'Functional energy demand doubles in Indonesia as young professionals adopt it',
      detail: 'Scanner data shows functional energy drinks doubling year on year in Jakarta and Surabaya. Convenience and e-commerce are the fastest channels; our range is under-priced for the functional tier.',
      source: 'Scanner data + social listening', when: '3 days ago', magnitude: '2.1× YoY demand',
      country: 'IDN', category: 'bev', lever: 'innovation', trend: 't7' },
  ];

  let timer = null, lastIdx = -1;

  function link(s) {
    const O = D.OPPORTUNITIES;
    let c = O.filter(o => o.country === s.country && o.category === s.category && o.lever === s.lever);
    if (s.trend && c.length) { const t = c.filter(o => o.trend === s.trend); if (t.length) c = t; }
    if (!c.length) c = O.filter(o => o.country === s.country && o.category === s.category);
    if (!c.length) c = O.filter(o => o.category === s.category && o.lever === s.lever);
    if (!c.length) c = O.filter(o => o.lever === s.lever);
    c.sort((a, b) => b.pwContrib - a.pwContrib);
    return c[0] || O[0];
  }

  function avgRampOf(ramp) { let s = 0; for (let m = 1; m <= 36; m++) s += E.rampAt({ ramp }, m); return s / 36; }
  function alternatives(o) {
    const mk = (name, nr, ir, pd, rd, note) => {
      const net = o.net * nr, invest = Math.max(2, o.invest * ir), prob = Math.max(0.2, Math.min(0.9, o.prob + pd)), ramp = Math.max(4, o.ramp + rd);
      const contrib3 = net * o.margin * 3 * avgRampOf(ramp);
      return { name, net, invest, prob, ramp, contrib3, pwProfit: contrib3 * prob - invest, note };
    };
    return [
      mk('Full-scale launch', 1.0, 1.0, 0, 0, 'Commit the full budget and roll out nationally in one wave.'),
      mk('Priority-channel pilot', 0.45, 0.40, 0.10, -5, 'Test in the top channel and 3–5 cities; scale only if gates are met.'),
      mk('Distributor / partner-led', 0.62, 0.30, -0.06, 3, 'Appoint a local partner; lower capital, lower control and slower ramp.'),
    ].sort((a, b) => b.pwProfit - a.pwProfit);
  }

  function start(idx) {
    clearTimeout(timer);
    if (idx === undefined || idx === null) idx = (lastIdx + 1) % SIGNALS.length;
    else idx = ((idx % SIGNALS.length) + SIGNALS.length) % SIGNALS.length;
    lastIdx = idx;
    const s = SIGNALS[idx]; const opp = link(s);
    A.S.sig = { idx, current: s, oppId: opp.id, step: 0 };
    A.go('signal');
    let step = 0;
    const cur = s;
    const tick = () => {
      if (A.S.view !== 'signal' || A.S.sig.current !== cur) return;
      step++;
      A.S.sig.step = step;
      A.render();
      if (step < 7) timer = setTimeout(tick, 600); else complete(s, opp);
    };
    timer = setTimeout(tick, 600);
  }

  function complete(s, opp) {
    if (history.some(h => h.sigId === s.id && h.oppId === opp.id)) return;
    const init = A.S.act.initiatives.find(i => i.oppId === opp.id);
    history.unshift({ sigId: s.id, headline: s.headline, type: s.type, country: s.country, net: opp.net, pw: opp.probWeighted, oppId: opp.id, color: s.color, initId: init ? init.id : null });
    A.audit(`Signal processed — ${s.headline} → ${opp.id} quantified at ${f.usdM(opp.net)}`, 'signal');
  }

  const history = [];

  function feedHtml(n) {
    const out = []; const L = SIGNALS.length;
    for (let k = 0; k < n; k++) {
      const i = ((lastIdx < 0 ? L - 1 : lastIdx) - k + L * 2) % L;
      const s = SIGNALS[i]; const opp = link(s);
      out.push(`<div class="feed-item" data-act="signal-run" data-id="${i}">
        <div class="ico" style="background:${s.color}22;color:${s.color}">${U.icon(s.icon, 13)}</div>
        <div class="grow"><div class="h">${esc(s.headline)}</div><div class="d">${esc(s.type)} · ${esc(CTY[s.country].name)} · ${esc(s.when)} · ${esc(s.magnitude)}</div></div>
        <div class="v">${f.usd(opp.net)}</div>
      </div>`);
    }
    return out.join('');
  }

  function render(S) {
    const sg = S.sig; const sig = sg.current;
    if (!sig) {
      return `<div class="view-head"><div><div class="eyebrow">From signal to revenue · HeartBeatAgents</div><h1>Continuous commercial intelligence.</h1>
        <p class="lede">HeartBeatAgents continuously scans demand, competitor, retailer and channel signals — then connects evidence, quantifies the opportunity, evaluates alternative interventions, routes the investment decision for approval and measures the outcome.</p></div>
        <div class="head-actions"><button class="btn primary" data-act="run-signal">${U.icon('bolt', 13)} Run a signal</button></div></div>
        <div class="card"><div class="card-h"><div class="card-t">Signal stream</div></div><div class="feed">${feedHtml(6)}</div></div>`;
    }
    const opp = A.OMAP[sg.oppId]; const cty = CTY[opp.country]; const cell = D.CELL_MAP[opp.country + '|' + opp.category];
    const alts = alternatives(opp); const rec = alts[0];
    const init = S.act.initiatives.find(i => i.oppId === opp.id);
    const step = sg.step;
    const on = (i) => (step >= i ? 'on' : '');
    const revealed = (i, html) => (step >= i ? html : '');

    const quant = `<div class="grid" style="grid-template-columns:repeat(4,1fr);gap:8px;margin-top:6px">
      ${[['Addressable pool', f.usd(opp.tam)], ['Achievable share', (opp.som * 100).toFixed(1) + '%'], ['Gross potential', f.usd(opp.gross)], ['Net run-rate', f.usd(opp.net)]].map(([k, v]) => `<div><div class="k">${k}</div><div class="v" style="font-size:14px">${v}</div></div>`).join('')}
      ${[['Risk-adjusted', f.usd(opp.probWeighted)], ['Investment', f.usd(opp.invest)], ['Contribution margin', (opp.margin * 100).toFixed(1) + '%'], ['3-yr contribution profit', f.usd(opp.profit3)]].map(([k, v]) => `<div><div class="k">${k}</div><div class="v" style="font-size:14px">${v}</div></div>`).join('')}
    </div>`;

    const altTable = `<table class="table" style="margin-top:6px"><thead><tr><th>Activation strategy</th><th class="r">Net run-rate</th><th class="r">Capital</th><th class="r">Success</th><th class="r">3-yr PW profit</th></tr></thead><tbody>
      ${alts.map((a, i) => `<tr><td>${i === 0 ? '<span class="pill gold" style="font-size:9px;margin-right:5px">RECOMMENDED</span>' : ''}<span class="name">${a.name}</span><div class="s">${a.note}</div></td>
        <td class="r">${f.usd(a.net)}</td><td class="r">${f.usd(a.invest)}</td><td class="r">${Math.round(a.prob * 100)}%</td>
        <td class="r" style="font-weight:700;color:${i === 0 ? 'var(--gold2)' : 'var(--ink2)'}">${f.usd(a.pwProfit)}</td></tr>`).join('')}</tbody></table>`;

    const steps = [
      { t: 'Detect', d: `<b>${esc(sig.headline)}</b><div class="note" style="margin-top:3px">${esc(sig.detail)}</div><div class="row mt8" style="gap:6px;flex-wrap:wrap"><span class="pill dim">${esc(sig.source)}</span><span class="pill dim">${esc(sig.when)}</span><span class="pill gold">${esc(sig.magnitude)}</span></div>` },
      { t: 'Connect the evidence', d: `<div class="note" style="margin-bottom:4px">Connected to opportunity <b style="color:var(--gold2)">${opp.id}</b> · ${esc(cty.name)} · ${esc(CAT[opp.category].short)} · cell headroom ${f.usd(opp.headroomCell)}</div>${opp.evidence.slice(0, 3).map(e => `<div class="ev"><span class="b">◆</span><span>${esc(e)}</span></div>`).join('')}` },
      { t: 'Quantify the financial potential', d: quant },
      { t: 'Evaluate alternative activation strategies', d: altTable },
      { t: 'Recommend the optimal intervention', d: `<div class="callout"><b>${rec.name}</b> — highest probability-weighted 36-month contribution profit: <b>${f.usd(rec.pwProfit)}</b> on <b>${f.usd(rec.invest)}</b> of capital, at <b>${Math.round(rec.prob * 100)}%</b> confidence and a <b>${rec.ramp}-month</b> ramp. ${rec.note}</div>` },
      { t: 'Route the investment decision for approval', d: init
          ? `<div class="callout teal">Routed ✓ — initiative <b>${init.id}</b> is <b>${A.stageName(init.stage)}</b> in the Activation Center · ${f.usd(init.invest)} request · owner ${esc(init.owner)}.</div>`
          : `<div class="note">Investment request of <b>${f.usd(opp.invest)}</b> prepared for the Growth Committee (owner: Commercial Director, ${esc(cty.name)}).</div><button class="btn primary sm mt8" data-act="sig-route" data-id="${opp.id}">${U.icon('arrow', 12)} Route for approval</button>` },
      { t: 'Simulate activation and measure performance', d: init
          ? `<div class="note">Activation plan: ${esc(init.name)} · capital ${f.usd(init.invest)} · quarterly plan ${[0, 1, 2, 3].map(q => f.usdM(init.plan[q])).join(' → ')}. Current stage: <b style="color:var(--ink2)">${A.stageName(init.stage)}</b>.</div><button class="btn sm mt8" data-act="go-activation">Open Activation Center →</button>`
          : `<div class="note">Pending routing. Once approved, the initiative is launched, tracked against its ramp every quarter and measured against the business case in the Activation Center.</div>` },
    ];

    return `
    <div class="view-head">
      <div>
        <div class="eyebrow">From signal to revenue · HeartBeatAgents</div>
        <h1>A signal arrived. Watch it become revenue.</h1>
        <p class="lede">Seven observable steps from detection to a measured commercial outcome — every step computed from the underlying evidence and logged for audit.</p>
      </div>
      <div class="head-actions">
        <span class="pill ${sig.tone === 'Opportunity' ? 'gold' : 'rose'}">${esc(sig.type)} · ${esc(sig.tone)}</span>
        <button class="btn" data-act="run-signal">Next signal ${U.icon('arrow', 12)}</button>
      </div>
    </div>

    <div class="grid g12">
      <div class="card c7">
        <div class="card-h"><div class="card-t">Pipeline <span class="m">step ${Math.min(step, 7)} of 7</span></div>
          <div class="bar" style="width:180px"><i style="width:${Math.min(100, step / 7 * 100)}%"></i></div></div>
        <div class="steps">
          ${steps.map((s, i) => `<div class="step ${on(i + 1)}">
            <div class="num">${step > i + 1 ? '✓' : i + 1}</div>
            <div class="body"><div class="t">${s.t}</div><div class="d">${revealed(i + 1, s.d)}</div></div>
          </div>`).join('')}
        </div>
      </div>
      <div class="c5">
        <div class="card glow">
          <div class="card-h"><div class="card-t">Quantified opportunity</div><span class="pill gold">${opp.id}</span></div>
          <div class="d-title" style="font-size:22px">${esc(opp.name)}</div>
          <div class="d-meta">${esc(cty.name)} · ${esc(CAT[opp.category].short)} · ${LM[opp.lever].label} · ${Math.round(opp.prob * 100)}% confidence</div>
          <div class="grid mt12" style="grid-template-columns:repeat(2,1fr);gap:10px">
            <div><div class="k">Net incremental run-rate</div><div class="v" style="font-size:22px;color:var(--gold2)">${f.usd(opp.net)}</div></div>
            <div><div class="k">Risk-adjusted</div><div class="v" style="font-size:22px">${f.usd(opp.probWeighted)}</div></div>
            <div><div class="k">Capital required</div><div class="v">${f.usd(opp.invest)}</div></div>
            <div><div class="k">3-yr contribution profit</div><div class="v">${f.usd(opp.profit3)}</div></div>
          </div>
          <div class="hr"></div>
          <div class="row between" style="font-size:12px"><span class="sub">Time to value</span><b>${opp.ttv} mo to 60% · ${opp.ramp} mo full ramp</b></div>
          <div class="row between mt8" style="font-size:12px"><span class="sub">Payback</span><b>${opp.paybackM} months</b></div>
          <div class="row between mt8" style="font-size:12px"><span class="sub">Cell headroom utilisation</span><b>${Math.round((cell ? cell.util : 0) * 100)}%</b></div>
          <div class="row between mt8" style="font-size:12px"><span class="sub">Overlap factor β</span><b>${opp.overlapFactor.toFixed(2)}</b></div>
          <div class="row mt12" style="gap:8px;flex-wrap:wrap">
            <button class="btn sm ${A.isSel(opp.id) ? '' : 'primary'}" data-act="toggle-sel" data-id="${opp.id}">${A.isSel(opp.id) ? '✓ In portfolio' : '+ Add to portfolio'}</button>
            <button class="btn sm ghost" data-act="open-opp" data-id="${opp.id}">Full evidence →</button>
          </div>
        </div>
        <div class="card mt12">
          <div class="card-h"><div class="card-t">Signal stream</div><span class="pill dim">${SIGNALS.length} live</span></div>
          <div class="feed" style="max-height:290px;overflow:auto">${feedHtml(6)}</div>
        </div>
      </div>
    </div>
    <div class="note mt16">Simulated signal stream · all detection, quantification, recommendation and activation steps are computed locally from the opportunity ledger · Built with HeartBeatAgents.</div>`;
  }

  const actions = {
    'sig-route': (a) => {
      const o = A.OMAP[a.id]; if (!o) return;
      A.S.sel.add(o.id); A.S.edited = true;
      const it = A.addInitiative(o);
      A.audit(`Signal routed — ${o.name} → ${it.id} (${f.usdM(o.invest)})`, 'route');
      U.toast(`Routed for approval — initiative <b>${it.id}</b> created`);
      complete(A.S.sig.current, o);
      A.render();
    },
    'go-activation': () => A.go('activation'),
    'run-signal': () => start(),
    'signal-run': (a) => start(+a.id),
    'open-opp': (a) => A.oppDrawer(a.id),
    'toggle-sel': (a) => { A.toggleSel(a.id); },
  };

  GI.signal = { SIGNALS, start, link, alternatives, history, feedHtml, render, actions };
  GI.views = GI.views || {};
  GI.views.signal = { title: 'Signal → Revenue', render: (S) => GI.signal.render(S), actions };
})();
