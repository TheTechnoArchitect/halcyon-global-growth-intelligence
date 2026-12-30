/* =========================================================================
   Views: Competitive Intelligence · Revenue Architecture · Investment Optimizer
   ========================================================================= */
(function () {
  const GI = window.GI, D = GI.data, E = GI.engine, U = GI.ui, C = GI.chart, A = GI.app;
  const f = U.fmt, esc = f.esc;
  const CTY = {}; D.COUNTRY_STATS.forEach(c => CTY[c.id] = c);
  const CAT = {}; D.CATEGORY_STATS.forEach(c => CAT[c.id] = c);
  const LM = D.LEVER_META;

  /* ========================= COMPETITIVE INTELLIGENCE ========================= */
  function renderCompetitive(S) {
    const st = S.comp; const cat = st.cat; const cs = CAT[cat];
    const comp = D.COMPETITORS.find(x => x.id === st.comp) || D.COMPETITORS[0];
    const hist = D.SHARE_HISTORY[cat];
    const hcgBrands = D.BRANDS.filter(b => b.category === cat);
    const hcgPrice = hcgBrands.reduce((a, b) => a + b.priceIdx * b.revenue, 0) / hcgBrands.reduce((a, b) => a + b.revenue, 0);
    const hcgInnov = hcgBrands.reduce((a, b) => a + b.innov * b.revenue, 0) / hcgBrands.reduce((a, b) => a + b.revenue, 0);

    const series = [{ name: 'Halcyon', color: '#f0c36a', width: 2.8, pts: hist.years.map((y, i) => [y, hist.hcg[i]]), endLabel: hist.hcg[4].toFixed(1) + '%', dots: true }];
    D.COMPETITORS.forEach(k => series.push({ name: k.name, color: k.id === st.comp ? '#e0698a' : '#4d586b', width: k.id === st.comp ? 2.4 : 1.4, pts: hist.years.map((y, i) => [y, hist.comp[k.id][i]]), endLabel: k.id === st.comp ? hist.comp[k.id][4].toFixed(1) + '%' : undefined }));

    const deltas = [{ label: 'Halcyon', value: (hist.hcg[4] - hist.hcg[0]) / 4, color: '#f0c36a', tip: 'Annualised share change' }]
      .concat(D.COMPETITORS.map(k => ({ label: k.name.replace(' & Mercer', ' & M.').replace(' Champions', ''), value: (hist.comp[k.id][4] - hist.comp[k.id][0]) / 4, color: k.id === st.comp ? '#e0698a' : (hist.comp[k.id][4] - hist.comp[k.id][0] >= 0 ? '#58c4b0' : '#8a4a5d'), tip: `${k.name}: ${((hist.comp[k.id][4] - hist.comp[k.id][0]) / 4).toFixed(2)} pp p.a.` })));

    // positioning matrix: price index vs innovation, bubble = share of category
    const pts = D.COMPETITORS.map(k => ({
      id: null, x: k.priceIdx, y: k.innov, r: 6 + Math.sqrt(k.revenueByCat[cat] / cs.market) * 42, color: k.id === st.comp ? '#e0698a' : '#5d6b82',
      tip: `<div class='tt'>${k.name}</div><div class='tr'><span>Category revenue</span><span>${f.usd(k.revenueByCat[cat])}</span></div><div class='tr'><span>Share</span><span>${f.pct(k.shareByCat[cat], 1)}</span></div><div class='tr'><span>Price index</span><span>${k.priceIdx.toFixed(2)}</span></div><div class='tr'><span>Innovation score</span><span>${k.innov}/100</span></div><div class='tr'><span>Share trend</span><span>${((hist.comp[k.id][4] - hist.comp[k.id][0]) / 4).toFixed(2)} pp/yr</span></div>`,
      act: 'comp-pick', sel: k.id === st.comp,
    }));
    pts.push({ id: null, x: hcgPrice, y: hcgInnov, r: 6 + Math.sqrt(cs.share) * 42, color: '#f0c36a', strokeW: 2,
      tip: `<div class='tt'>Halcyon</div><div class='tr'><span>Category revenue</span><span>${f.usd(cs.revenue)}</span></div><div class='tr'><span>Share</span><span>${f.pct(cs.share, 1)}</span></div><div class="tr"><span>Price index</span><span>${hcgPrice.toFixed(2)}</span></div><div class="tr"><span>Innovation score</span><span>${hcgInnov.toFixed(0)}/100</span></div>`, sel: false });

    const capture = D.OPPORTUNITIES.filter(o => o.capture && o.category === cat).sort((a, b) => b.pwContrib - a.pwContrib);
    const compCapture = capture.filter(o => o.competitor === comp.id).slice(0, 6);
    const anyCapture = capture.slice(0, 8);
    const vuln = Math.round(Math.max(0, Math.min(100, (comp.priceIdx > 1 ? (comp.priceIdx - 1) * 260 : 0) + (75 - comp.innov) * 1.1 + (comp.shareDelta < 0 ? -comp.shareDelta * 60 : 0) + (comp.id === 'regional' ? 22 : 0) + 18)));

    const compRows = D.COMPETITORS.map(k => {
      const dl = (hist.comp[k.id][4] - hist.comp[k.id][0]) / 4;
      const v = Math.round(Math.max(0, Math.min(100, (k.priceIdx > 1 ? (k.priceIdx - 1) * 260 : 0) + (75 - k.innov) * 1.1 + (dl < 0 ? -dl * 60 : 0) + (k.id === 'regional' ? 22 : 0) + 18)));
      return `<tr class="click" data-act="comp-pick" data-id="${k.id}" style="${k.id === comp.id ? 'background:rgba(224,105,138,.08)' : ''}">
        <td><span class="name">${esc(k.name)}</span><div class="s">${esc(k.hq)}</div></td>
        <td class="r">${f.usd(k.revenueByCat[cat])}</td>
        <td class="r">${f.pct(k.shareByCat[cat], 1)}</td>
        <td class="r" style="color:${dl >= 0 ? 'var(--teal)' : 'var(--rose)'}">${dl >= 0 ? '+' : '−'}${Math.abs(dl).toFixed(2)}</td>
        <td class="r">${Math.round(k.priceIdx * 100)}</td>
        <td class="r">${k.innov}</td>
        <td class="r"><span class="pill ${v >= 60 ? 'rose' : v >= 45 ? 'gold' : 'dim'}" style="font-size:10px">${v}</span></td></tr>`;
    }).join('');

    return `
    <div class="view-head">
      <div>
        <div class="eyebrow">04 · Competitive Intelligence</div>
        <h1>Where competitors are exposed.</h1>
        <p class="lede">Share movements, price gaps, innovation lag and portfolio weakness — mapped to the specific markets where share can be captured, with the revenue attached.</p>
      </div>
      <div class="head-actions"><div class="seg">${['beauty', 'home', 'snacks', 'bev', 'health', 'pet'].map(k => `<button class="${cat === k ? 'on' : ''}" data-act="comp-cat" data-id="${k}">${CAT[k].short}</button>`).join('')}</div></div>
    </div>

    <div class="grid g12">
      <div class="card c7">
        <div class="card-h"><div class="card-t">Share movement 2021 → 2025 <span class="m">${cs.short} · share of category value</span></div>
          <span class="pill ${hist.hcg[4] >= hist.hcg[0] ? 'teal' : 'rose'}">Halcyon ${hist.hcg[4] >= hist.hcg[0] ? '+' : '−'}${Math.abs(hist.hcg[4] - hist.hcg[0]).toFixed(1)} pts</span></div>
        ${C.line({ series, w: 700, h: 250, xMin: 2021, xMax: 2025, yMin: 0, yMax: Math.ceil(Math.max(...hist.hcg, ...D.COMPETITORS.map(k => hist.comp[k.id][4])) * 1.25 / 5) * 5, xTicks: 4, xFmt: v => v.toFixed(0), yFmt: v => v.toFixed(0) + '%', legend: false })}
        <div class="legend">${[{ n: 'Halcyon', c: '#f0c36a' }].concat(D.COMPETITORS.map(k => ({ n: k.name, c: k.id === st.comp ? '#e0698a' : '#4d586b' }))).map(x => `<span><i style="background:${x.c}"></i>${x.n}</span>`).join('')}</div>
      </div>
      <div class="card c5">
        <div class="card-h"><div class="card-t">Annualised share change <span class="m">pp per year</span></div></div>
        ${C.diverging({ data: deltas, w: 430 })}
        <div class="note mt8">Fragmented regional champions and Nordlys are losing share; Aster & Mercer and Brightwell are gaining. Share capture opportunities are sized against the weakest positions.</div>
      </div>
    </div>

    <div class="grid g12 mt16">
      <div class="card c7">
        <div class="card-h"><div class="card-t">Competitive positioning matrix <span class="m">${cs.short} · price index vs innovation score</span></div></div>
        ${C.bubble({ points: pts, w: 700, h: 360, xMin: 0.8, xMax: 1.4, yMin: 40, yMax: 100, xFmt: v => v.toFixed(2), yFmt: v => v.toFixed(0), xLabel: 'Price index (category average = 1.00)', yLabel: 'Innovation score (0–100)', quadrants: { x: 1.0, y: 70, tr: 'Premium · innovative', tl: 'Premium · lagging', br: 'Value · innovative', bl: 'Value · lagging' } })}
        <div class="note">Bubble size = share of category. Click a competitor to focus the vulnerability analysis.</div>
      </div>
      <div class="card c5">
        <div class="card-h"><div class="card-t">Vulnerability profile · ${esc(comp.name)}</div><span class="pill ${vuln >= 60 ? 'rose' : vuln >= 45 ? 'gold' : 'teal'}">vulnerability ${vuln}/100</span></div>
        <div class="note mb12">${esc(comp.note)}</div>
        <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px">
          <div><div class="k">Revenue</div><div class="v">${f.usd(comp.revenueByCat[cat])}</div></div>
          <div><div class="k">Share</div><div class="v">${f.pct(comp.shareByCat[cat], 1)}</div></div>
          <div><div class="k">Price idx</div><div class="v">${Math.round(comp.priceIdx * 100)}</div></div>
          <div><div class="k">Innovation</div><div class="v">${comp.innov}</div></div>
        </div>
        <div class="card-t mb8">Share-capture opportunities vs ${esc(comp.name)}</div>
        ${compCapture.length ? compCapture.map(o => `
          <div class="opp-row" data-act="open-opp" data-id="${o.id}" style="grid-template-columns:1fr auto auto">
            <div><div class="nm">${esc(o.name)}</div><div class="mt">${Math.round(o.prob * 100)}% confidence · ${f.usd(o.invest)} capital · ${esc(CTY[o.country].name)}</div></div>
            <div class="num" style="color:var(--gold2)">${f.usd(o.net)}</div>
            <button class="btn sm ${A.isSel(o.id) ? '' : 'primary'}" data-act="comp-add" data-id="${o.id}">${A.isSel(o.id) ? '✓' : '+ Add'}</button>
          </div>`).join('') : `<div class="note">No modelled capture opportunities against ${esc(comp.name)} in ${cs.short}. ${anyCapture.length ? 'See adjacent capture opportunities below.' : ''}</div>`}
      </div>
    </div>

    <div class="grid g12 mt16">
      <div class="card c7">
        <div class="card-h"><div class="card-t">Competitor scorecard <span class="m">${cs.short}</span></div></div>
        <table class="table">
          <thead><tr><th>Competitor</th><th class="r">Revenue</th><th class="r">Share</th><th class="r">Δ pp/yr</th><th class="r">Price idx</th><th class="r">Innov.</th><th class="r">Vuln.</th></tr></thead>
          <tbody>${compRows}</tbody>
        </table>
      </div>
      <div class="card c5">
        <div class="card-h"><div class="card-t">Share-capture pool <span class="m">all capture-tagged opportunities</span></div>
          <span class="pill gold">${f.usd(capture.reduce((a, o) => a + o.net, 0))}</span></div>
        ${anyCapture.map(o => `
          <div class="opp-row" data-act="open-opp" data-id="${o.id}" style="grid-template-columns:1fr auto">
            <div><div class="nm" style="font-size:12px">${esc(o.name)}</div><div class="mt">${Math.round(o.prob * 100)}% · ${f.usd(o.invest)} cap.</div></div>
            <div class="num">${f.usd(o.net)}</div>
          </div>`).join('')}
        <div class="note mt8">Capture opportunities are sized as achievable share of the contested category pool, capped by cell headroom so they cannot be double-counted with other levers.</div>
      </div>
    </div>
    <div class="note mt16">Synthetic demonstration data · competitor shares reconcile to the non-Halcyon remainder of each category market.</div>`;
  }
  const compActions = {
    'comp-cat': (a) => { A.S.comp.cat = a.id; A.render(); },
    'comp-pick': (a) => { A.S.comp.comp = a.id; A.render(); },
    'comp-add': (a) => { A.S.sel.add(a.id); A.S.edited = true; U.toast('Added to portfolio — <b>' + esc(A.OMAP[a.id].name) + '</b>'); A.render(); },
    'open-opp': (a) => A.oppDrawer(a.id),
  };

  /* ========================= REVENUE ARCHITECTURE ========================= */
  function renderArchitecture(S) {
    const sum = E.dataSummary();
    const st = S.arch || (S.arch = { lever: 'all', region: 'ALL', onlySel: false });
    // decomposition waterfall
    const wf = [
      { label: 'Gross claims', value: sum.gross, type: 'base', color: '#4b5566' },
      { label: 'Cannibalisation', value: -sum.cann, type: 'delta', color: '#e0698a' },
      { label: 'Overlap double-count', value: -sum.overlap, type: 'delta', color: '#e0698a' },
      { label: 'Unique net run-rate', value: sum.net, type: 'total', color: '#f0c36a' },
      { label: 'Probability discount', value: -(sum.net - sum.pw), type: 'delta', color: '#e0698a' },
      { label: 'Risk-adjusted pipeline', value: sum.pw, type: 'total', color: '#58c4b0' },
    ];
    const leverRows = D.LEVER_STATS.slice().sort((a, b) => b.net - a.net).map(l => ({ label: `${l.label} (${l.count})`, value: l.net, color: l.color, label2: f.usd(l.net) }));

    // landscape filter
    let lands = D.OPPORTUNITIES.filter(o => (st.lever === 'all' || o.lever === st.lever) && (st.region === 'ALL' || o.region === st.region));
    if (st.onlySel) lands = lands.filter(o => A.isSel(o.id));
    const lSum = lands.reduce((a, o) => ({ net: a.net + o.net, pw: a.pw + o.probWeighted, inv: a.inv + o.invest }), { net: 0, pw: 0, inv: 0 });
    const pts = lands.map(o => ({
      id: o.id, act: 'open-opp', x: o.prob * 100, y: o.net, r: 4 + Math.sqrt(o.invest) * 1.75, color: LM[o.lever].color, sel: A.isSel(o.id),
      tip: `<div class='tt'>${esc(o.name)}</div><div class='tr'><span>Lever</span><span>${LM[o.lever].label}</span></div><div class='tr'><span>Net run-rate</span><span>${f.usd(o.net)}</span></div><div class='tr'><span>Success probability</span><span>${Math.round(o.prob * 100)}%</span></div><div class='tr'><span>Investment</span><span>${f.usd(o.invest)}</span></div><div class='tr'><span>Contribution margin</span><span>${(o.margin * 100).toFixed(0)}%</span></div><div class='tr'><span>Time to value</span><span>${o.ttv} mo to 60%</span></div><div class='tr'><span>3-yr profit</span><span>${f.usd(o.profit3)}</span></div>${A.isSel(o.id) ? '<div style="margin-top:4px;color:var(--gold2)">● In portfolio</div>' : ''}`,
    }));
    const maxNet = Math.max(...pts.map(p => p.y), 50);
    const leverChips = `<button class="chip ${st.lever === 'all' ? 'on' : ''}" data-act="arch-lever" data-id="all">All levers</button>` +
      D.LEVER_KEYS.map(k => `<button class="chip ${st.lever === k ? 'on' : ''}" data-act="arch-lever" data-id="${k}"><i class="dot" style="background:${LM[k].color}"></i>${LM[k].label}</button>`).join('');
    const regionSel = `<select id="archRegion" data-act="arch-region">${['ALL'].concat(D.REGIONS.map(r => r.id)).map(r => `<option value="${r}" ${st.region === r ? 'selected' : ''}>${r === 'ALL' ? 'All regions' : D.REGIONS.find(x => x.id === r).name}</option>`).join('')}</select>`;

    // overlap heatmap: lever × category
    const levKeys = D.LEVER_KEYS, catKeys = D.CATEGORIES.map(c => c.id);
    const ov = {}; levKeys.forEach(l => catKeys.forEach(c => ov[l + '|' + c] = { gross: 0, overlap: 0, net: 0, n: 0 }));
    D.OPPORTUNITIES.forEach(o => { const k = o.lever + '|' + o.category; ov[k].gross += o.gross; ov[k].overlap += o.overlapCut; ov[k].net += o.net; ov[k].n++; });
    const maxOv = Math.max(...Object.values(ov).map(x => x.overlap), 1);
    const hm = C.heatmap({
      rows: levKeys.map(l => ({ id: l, label: LM[l].label })), cols: catKeys.map(c => ({ id: c, label: CAT[c].short })),
      cw: 84, ch: 40, lw: 120,
      get: (l, c) => {
        const x = ov[l + '|' + c]; const t = x.overlap / maxOv;
        return { fill: x.overlap > 0.5 ? `rgba(224,105,138,${0.12 + t * 0.62})` : 'rgba(255,255,255,.03)', label: x.overlap >= 15 ? Math.round(x.overlap) : '', textColor: t > 0.55 ? '#fff' : '#cfd5df',
          tip: `<div class='tt'>${LM[l].label} · ${CAT[c].short}</div><div class='tr'><span>Gross claims</span><span>${f.usd(x.gross)}</span></div><div class='tr'><span>Overlap removed</span><span>−${f.usd(x.overlap)}</span></div><div class='tr'><span>Unique net</span><span>${f.usd(x.net)}</span></div><div class='tr'><span>Opportunities</span><span>${x.n}</span></div>` };
      }
    });

    const contested = D.CELLS.slice().sort((a, b) => (b.claimed - b.headroom) - (a.claimed - a.headroom)).slice(0, 8);
    return `
    <div class="view-head">
      <div>
        <div class="eyebrow">05 · Revenue Architecture · Discover hidden growth</div>
        <h1>Seven levers. One pool. No double counting.</h1>
        <p class="lede">${D.OPPORTUNITIES.length} opportunities decompose the growth pool into market expansion, penetration, pricing, distribution, innovation, cross-selling and retention. Every claim is capped by the headroom of its country × category growth cell, so nothing is counted twice.</p>
      </div>
      <div class="head-actions"><span class="pill gold">${D.OPPORTUNITIES.length} opportunities</span><span class="pill dim">${D.CELLS.length} growth cells</span></div>
    </div>

    <div class="grid g12">
      <div class="card c7">
        <div class="card-h"><div class="card-t">Growth pool decomposition <span class="m">gross → unique → risk-adjusted</span></div></div>
        ${C.waterfall({ items: wf, w: 760, h: 280, yFmt: v => '$' + (v / 1000).toFixed(1) + 'B' })}
        <div class="note">Cannibalisation is the share of gross potential that would displace existing products. Overlap is removed pro-rata where total claims exceed a cell's realistic 36-month headroom (${f.usd(sum.headroom)} across all cells; ${(sum.util * 100).toFixed(0)}% claimed).</div>
      </div>
      <div class="card c5">
        <div class="card-h"><div class="card-t">Unique net pipeline by lever <span class="m">after de-duplication</span></div></div>
        ${C.hbars({ data: leverRows, w: 480, rowH: 32, labelW: 160, valW: 66 })}
        <div class="hr"></div>
        <div class="row between" style="font-size:12px"><span class="sub">Largest lever</span><b>${leverRows[0].label} · ${f.usd(leverRows[0].value)}</b></div>
        <div class="row between mt8" style="font-size:12px"><span class="sub">Gross claims vs unique</span><b>${(sum.gross / sum.net).toFixed(1)}× claims per unique dollar</b></div>
        <div class="row between mt8" style="font-size:12px"><span class="sub">Average success probability</span><b>${(D.OPPORTUNITIES.reduce((a, o) => a + o.prob * o.net, 0) / sum.net * 100).toFixed(0)}%</b></div>
      </div>
    </div>

    <div class="card mt16">
      <div class="card-h">
        <div><div class="card-t">Opportunity landscape <span class="m">each bubble is an opportunity · size = investment · colour = lever</span></div>
          <div class="row mt8" style="gap:10px;flex-wrap:wrap"><span class="pill dim">${lands.length} shown · ${f.usd(lSum.net)} net · ${f.usd(lSum.pw)} risk-adjusted · ${f.usd(lSum.inv)} capital</span></div></div>
        <div class="row" style="gap:8px">${regionSel}<label class="chip ${st.onlySel ? 'on' : ''}" data-act="arch-onlysel">${st.onlySel ? '● ' : ''}Portfolio only</label></div>
      </div>
      <div class="chips mb12">${leverChips}</div>
      ${C.bubble({ points: pts, w: 1250, h: 420, xMin: 20, xMax: 92, yMin: 0, yMax: Math.max(120, Math.ceil(maxNet * 1.08 / 20) * 20), xFmt: v => v.toFixed(0) + '%', yFmt: v => '$' + Math.round(v) + 'M', xLabel: 'Probability of success (%)', yLabel: 'Net incremental run-rate ($M)', opacity: 0.6 })}
      <div class="legend">${D.LEVER_KEYS.map(k => `<span><i style="background:${LM[k].color}"></i>${LM[k].label}</span>`).join('')}<span><i style="background:transparent;border:1.5px solid #f0c36a"></i>In portfolio</span></div>
      <div class="row mt12" style="gap:8px;flex-wrap:wrap">
        <button class="btn sm primary" data-act="arch-addtop">+ Add top 8 capital-efficient to portfolio</button>
        <button class="btn sm ghost" data-act="arch-clearFilter">Reset filters</button>
        <span class="note" style="margin-left:auto">Click any bubble for its evidence, economics and constraints.</span>
      </div>
    </div>

    <div class="grid g12 mt16">
      <div class="card c7">
        <div class="card-h"><div class="card-t">Overlap removed by lever × category <span class="m">$M of claims not counted twice</span></div></div>
        ${hm}
        <div class="note">Read across: the deeper the cell, the more claims compete for the same growth headroom. Pro-rata allocation (β = headroom ÷ total claims) protects the portfolio from double counting while preserving every lever's presence.</div>
      </div>
      <div class="card c5">
        <div class="card-h"><div class="card-t">Most contested growth cells</div></div>
        <table class="table">
          <thead><tr><th>Market · Category</th><th class="r">Claims</th><th class="r">Headroom</th><th class="r">β</th><th class="r">Unique</th></tr></thead>
          <tbody>${contested.map(c => `<tr class="click" data-act="arch-cell" data-id="${c.country}|${c.category}">
            <td><span class="name">${esc(CTY[c.country].name)}</span> <span class="s">· ${CAT[c.category].short}</span></td>
            <td class="r">${c.claims.length}</td><td class="r">${f.usdM(c.headroom)}</td>
            <td class="r" style="color:${c.beta < 0.7 ? 'var(--rose)' : 'var(--ink2)'}">${c.beta.toFixed(2)}</td>
            <td class="r">${f.usdM(c.alloc)}</td></tr>`).join('')}</tbody>
        </table>
        <div class="note mt8">Unclaimed headroom across all cells: <b>${f.usd(sum.headroom - sum.net)}</b> — the whitespace no current opportunity addresses (concentrated in Europe and mature Asia).</div>
      </div>
    </div>
    <div class="note mt16">Synthetic demonstration data · every figure reconciles: gross claims − cannibalisation − overlap = unique net run-rate; unique × probability = risk-adjusted pipeline.</div>`;
  }
  const archActions = {
    'arch-lever': (a) => { A.S.arch.lever = a.id; A.render(); },
    'arch-onlysel': () => { A.S.arch.onlySel = !A.S.arch.onlySel; A.render(); },
    'arch-clearFilter': () => { A.S.arch = { lever: 'all', region: 'ALL', onlySel: false }; A.render(); },
    'arch-addtop': () => {
      const st = A.S.arch;
      const cands = D.OPPORTUNITIES.filter(o => (st.lever === 'all' || o.lever === st.lever) && (st.region === 'ALL' || o.region === st.region))
        .sort((a, b) => (b.pwProfit3 / b.invest) - (a.pwProfit3 / a.invest)).slice(0, 8);
      cands.forEach(o => A.S.sel.add(o.id)); A.S.edited = true;
      U.toast(`Added ${cands.length} opportunities to the portfolio`); A.render();
    },
    'arch-cell': (a) => {
      const [cid, cat] = a.id.split('|');
      const o = D.OPPORTUNITIES.filter(x => x.country === cid && x.category === cat).sort((x, y) => y.pwContrib - x.pwContrib)[0];
      if (o) A.oppDrawer(o.id);
    },
    'open-opp': (a) => A.oppDrawer(a.id),
  };
  document.addEventListener('change', (e) => { if (e.target && e.target.id === 'archRegion') { A.S.arch.region = e.target.value; A.render(); } });

  /* ========================= INVESTMENT OPTIMIZER ========================= */
  function renderInvest(S) {
    const st = S.inv; const r = st.result || E.allocate(st.budget, { floor: st.floor, cap: st.cap });
    const cur = r.current, rec = r.recommended;
    const gainers = r.rows.filter(x => x.delta > 0.5).slice(0, 7);
    const cutters = r.rows.filter(x => x.delta < -0.5).slice(-6);
    const divData = gainers.concat(cutters.slice().reverse()).map(x => ({ label: `${CAT[x.category].short} · ${x.region}`, value: x.delta, color: x.delta >= 0 ? '#58c4b0' : '#e0698a', tip: `<div class='tt'>${CAT[x.category].short} · ${D.REGIONS.find(y => y.id === x.region).name}</div><div class='tr'><span>Current spend</span><span>${f.usdM(x.spend0)}</span></div><div class='tr'><span>Recommended</span><span>${f.usdM(x.spend1)}</span></div><div class='tr'><span>ROAS now → rec.</span><span>${x.roas0.toFixed(1)}× → ${x.roas1.toFixed(1)}×</span></div>` }));
    const fr = r.frontier;
    const frSeries = [{ name: 'Optimized portfolio profit', color: '#d9a441', area: true, pts: fr.map(x => [x.budget, x.profit]) },
      { name: 'Current allocation profit', color: '#5d6b82', dash: '4 4', pts: [[fr[0].budget, cur.profit], [fr[fr.length - 1].budget, cur.profit]] },
      { name: 'Selected budget', color: '#58c4b0', dots: true, pts: [[st.budget, rec.profit]], width: 0.01 }];

    return `
    <div class="view-head">
      <div>
        <div class="eyebrow">06 · Commercial Investment Optimizer</div>
        <h1>The $2.4B is already spent. Reallocate it.</h1>
        <p class="lede">Commercial and marketing investment allocated across 36 category × region pools on diminishing-return curves. Find the allocation that maximises incremental contribution profit — inside guard-rails that protect the base business.</p>
      </div>
      <div class="head-actions"><span class="pill gold">${f.usd(rec.rev, 2)} attributed revenue · ${f.usd(rec.profit, 2)} profit</span></div>
    </div>

    <div class="grid" style="grid-template-columns:322px 1fr;gap:14px;align-items:start">
      <div class="card" style="position:sticky;top:74px">
        <div class="card-h"><div class="card-t">Reallocation controls</div><span class="pill dim">local model</span></div>
        <div class="ctl mb12"><div class="ctl-top"><span>Total commercial budget</span><span class="ctl-val" id="iv-budget">${f.usdM(st.budget)}</span></div>
          <input type="range" min="1800" max="3000" step="50" value="${st.budget}" data-inv="budget"/></div>
        <div class="ctl mb12"><div class="ctl-top"><span>Protect current spend per pool</span><span class="ctl-val" id="iv-floor">${Math.round(st.floor * 100)}%</span></div>
          <input type="range" min="0.5" max="0.9" step="0.05" value="${st.floor}" data-inv="floor"/></div>
        <div class="ctl mb12"><div class="ctl-top"><span>Maximum shift per pool</span><span class="ctl-val" id="iv-cap">+${Math.round((st.cap - 1) * 100)}%</span></div>
          <input type="range" min="1.2" max="2.2" step="0.1" value="${st.cap}" data-inv="cap"/></div>
        <div class="hr"></div>
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
          <div><div class="k">Current profit</div><div class="v">${f.usd(cur.profit, 2)}</div></div>
          <div><div class="k">Optimized profit</div><div class="v" style="color:var(--teal)">${f.usd(rec.profit, 2)}</div></div>
          <div><div class="k">Lift</div><div class="v" style="color:var(--gold2)">+${f.usdM(r.lift)}</div></div>
          <div><div class="k">Reallocated</div><div class="v">${f.usdM(r.reallocated)}</div></div>
        </div>
        <button class="btn primary mt12" data-act="inv-apply" style="width:100%;justify-content:center">${st.applied ? '✓ Applied to commercial plan' : 'Apply reallocation'}</button>
        <div class="note mt8">Applying re-bases the FY2026 commercial plan. Freed capital of <b>${f.usdM(Math.max(0, r.reallocated - r.lift * 0.5))}</b> can part-fund the growth capital envelope.</div>
      </div>

      <div>
        <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:12px">
          <div class="card tight"><div class="kpi sm"><div class="l">Current allocation</div><div class="v">${f.usd(cur.rev, 2)}</div><div class="s">attributed revenue · ${f.usd(cur.profit, 2)} profit</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Optimized allocation</div><div class="v">${f.usd(rec.rev, 2)}</div><div class="s">attributed revenue · ${f.usd(rec.profit, 2)} profit</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Contribution profit lift</div><div class="v" style="color:var(--teal)">+${f.usdM(r.lift)}</div><div class="s">${(r.lift / cur.profit * 100).toFixed(1)}% improvement, no new capital</div></div></div>
          <div class="card tight"><div class="kpi sm"><div class="l">Capital reallocated</div><div class="v">${f.usdM(r.reallocated)}</div><div class="s">${(r.reallocated / st.budget * 100).toFixed(0)}% of the budget moves pools</div></div></div>
        </div>

        <div class="grid mt12" style="grid-template-columns:1.15fr 1fr;gap:12px">
          <div class="card">
            <div class="card-h"><div class="card-t">Where the money moves <span class="m">change in spend by pool ($M)</span></div></div>
            ${C.diverging({ data: divData, w: 560 })}
            <div class="note mt8">Money leaves the lowest marginal-return pools (diminishing returns on over-saturated media and trade spend) and moves to pools with the highest marginal contribution profit.</div>
          </div>
          <div class="card">
            <div class="card-h"><div class="card-t">Investment efficiency frontier <span class="m">profit vs budget</span></div></div>
            ${C.line({ series: frSeries, w: 520, h: 250, xMin: 1600, xMax: 3000, xTicks: 4, xFmt: v => '$' + (v / 1000).toFixed(1) + 'B', yFmt: v => '$' + (v / 1000).toFixed(2) + 'B', yTicks: 4, legend: false })}
            <div class="legend"><span><i style="background:#d9a441"></i>Optimized</span><span><i style="background:#5d6b82"></i>Current allocation</span><span><i style="background:#58c4b0"></i>Selected budget</span></div>
            <div class="note mt8">At ${f.usdM(st.budget)} the optimized allocation yields ${f.usd(rec.profit, 2)} contribution profit vs ${f.usd(cur.profit, 2)} today.</div>
          </div>
        </div>

        <div class="card mt12">
          <div class="card-h"><div class="card-t">Allocation by category × region <span class="m">36 pools · ROAS = attributed revenue per $1</span></div>
            <span class="pill dim">diminishing returns · α ≈ 0.63</span></div>
          <div class="tbl-wrap" style="max-height:360px">
          <table class="table">
            <thead><tr><th>Pool</th><th class="r">Spend now</th><th class="r">Recommended</th><th class="r">Δ</th><th class="r">ROAS now</th><th class="r">ROAS rec.</th><th class="r">Profit now</th><th class="r">Profit rec.</th></tr></thead>
            <tbody>${[...r.rows].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).map(x => `<tr>
              <td><i class="dot" style="background:${CAT[x.category].color};margin-right:6px"></i><span class="name">${CAT[x.category].short}</span> <span class="s">· ${D.REGIONS.find(y => y.id === x.region).name}</span></td>
              <td class="r">${f.usdM(x.spend0)}</td><td class="r">${f.usdM(x.spend1)}</td>
              <td class="r" style="color:${x.delta > 0.5 ? 'var(--teal)' : x.delta < -0.5 ? 'var(--rose)' : 'var(--ink3)'}">${x.delta > 0 ? '+' : x.delta < 0 ? '−' : ''}${f.usdM(Math.abs(x.delta)).replace('$', '$')}</td>
              <td class="r">${x.roas0.toFixed(1)}×</td><td class="r">${x.roas1.toFixed(1)}×</td>
              <td class="r">${f.usdM(x.profit0)}</td><td class="r">${f.usdM(x.profit1)}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>
      </div>
    </div>
    <div class="note mt16">Scope note: this optimizer reallocates the existing $2.4B annual commercial & marketing investment and its modelled productivity lift is <b>not</b> additive to the $1B opportunity ledger. Synthetic demonstration data · response curves are illustrative.</div>`;
  }
  const investActions = {
    'inv-apply': () => { A.S.inv.applied = true; U.toast('Commercial investment reallocation applied to the FY2026 plan'); A.render(); },
  };
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t.matches || !t.matches('input[data-inv]')) return;
    const k = t.getAttribute('data-inv'); A.S.inv[k] = +t.value;
    const lab = document.getElementById('iv-' + k);
    if (lab) lab.textContent = k === 'budget' ? f.usdM(+t.value) : k === 'floor' ? Math.round(+t.value * 100) + '%' : '+' + Math.round((+t.value - 1) * 100) + '%';
    A.S.inv.applied = false;
    clearTimeout(A._ivT);
    A._ivT = setTimeout(() => {
      A.S.inv.result = E.allocate(A.S.inv.budget, { floor: A.S.inv.floor, cap: A.S.inv.cap });
      if (A.S.view === 'invest') { const y = window.scrollY; document.getElementById('view').innerHTML = GI.views.invest.render(A.S); window.scrollTo(0, y); }
    }, 120);
  });

  GI.views.competitive = { title: 'Competitive Intelligence', render: renderCompetitive, actions: compActions };
  GI.views.architecture = { title: 'Revenue Architecture', render: renderArchitecture, actions: archActions };
  GI.views.invest = { title: 'Commercial Investment Optimizer', render: renderInvest, actions: investActions };
})();
