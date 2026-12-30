/* =========================================================================
   Views: Global Opportunity Atlas · Consumer Demand Intelligence
   ========================================================================= */
(function () {
  const GI = window.GI, D = GI.data, E = GI.engine, U = GI.ui, C = GI.chart, A = GI.app;
  const f = U.fmt, esc = f.esc;
  const GEO = window.WORLD_GEO || {}, CEN = window.WORLD_CENTROID || {};
  const CTY = {}; D.COUNTRY_STATS.forEach(c => CTY[c.id] = c);
  const CAT = {}; D.CATEGORY_STATS.forEach(c => CAT[c.id] = c);
  const BRD = {}; D.BRANDS.forEach(b => BRD[b.id] = b);
  const LM = D.LEVER_META;

  /* ------------------------------ projection ------------------------------ */
  const PV = { w: 1000, h: 470, lon0: -170, lon1: 180, lat0: -56, lat1: 79 };
  function my(lat) { lat = Math.max(-85, Math.min(85, lat)); return 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * Math.PI / 180)); }
  const Y0 = my(PV.lat0), Y1 = my(PV.lat1), SX = PV.w / (PV.lon1 - PV.lon0), SY = PV.h / (Y1 - Y0);
  function proj(lon, lat) { return [(lon - PV.lon0) * SX, (Y1 - my(lat)) * SY]; }

  const METRICS = {
    headroom: { label: 'Growth headroom', get: c => c.headroom, fmt: v => f.usd(v), tip: 'Capturable headroom over 36 months' },
    growth: { label: 'Market growth', get: c => c.growth, fmt: v => v.toFixed(1) + '%', tip: 'Category-weighted market CAGR' },
    share: { label: 'HCG share', get: c => c.share, fmt: v => f.pct(v, 1), tip: 'Revenue share of country market' },
    gap: { label: 'Distribution gap', get: c => Math.max(0, 82 - c.coverage), fmt: v => v.toFixed(0) + ' pts', tip: 'Points below 82% weighted-distribution benchmark' },
    revenue: { label: 'Revenue', get: c => c.revenue, fmt: v => f.usd(v), tip: 'FY2025 revenue' },
  };
  function ramp(t) {
    const stops = [[0, 20, 27, 40], [0.3, 36, 45, 62], [0.55, 84, 66, 32], [0.78, 180, 130, 40], [1, 240, 197, 108]];
    t = Math.max(0, Math.min(1, t));
    let a = stops[0], b = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) { if (t >= stops[i][0] && t <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; } }
    const k = (t - a[0]) / ((b[0] - a[0]) || 1);
    return `rgb(${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)},${Math.round(a[3] + (b[3] - a[3]) * k)})`;
  }

  function mapSvg(S) {
    const st = S.atlas; const M = METRICS[st.metric];
    const cs = D.COUNTRY_STATS.filter(c => st.region === 'ALL' || c.region === st.region);
    const vals = cs.map(M.get); const mn = Math.min(...vals), mx = Math.max(...vals); const sp = (mx - mn) || 1;
    const norm = v => Math.pow((v - mn) / sp, st.metric === 'revenue' ? 0.55 : 0.8);
    let paths = '';
    D.COUNTRY_STATS.forEach(c => {
      const d = GEO[c.id]; if (!d) return;
      const inReg = st.region === 'ALL' || c.region === st.region;
      const fill = inReg ? ramp(norm(M.get(c))) : '#10151f';
      const tip = `<div class='tt'>${esc(c.name)}</div><div class='tr'><span>Revenue</span><span>${f.usd(c.revenue)}</span></div><div class='tr'><span>Market</span><span>${f.usd(c.market)}</span></div><div class='tr'><span>HCG share</span><span>${f.pct(c.share, 1)}</span></div><div class='tr'><span>Market growth</span><span>${c.growth.toFixed(1)}%</span></div><div class='tr'><span>Distribution</span><span>${Math.round(c.coverage)}%</span></div><div class='tr'><span>Growth headroom</span><span>${f.usd(c.headroom)}</span></div><div style='margin-top:4px;color:var(--gold2)'>Click to drill down →</div>`;
      paths += `<path class="cty ${st.country === c.id ? 'sel' : ''}" d="${d}" fill="${fill}" data-tip="${esc(tip)}" data-act="atlas-country" data-id="${c.id}"/>`;
    });
    // graticule
    let grat = '';
    for (let lon = -150; lon <= 180; lon += 30) {
      let d = ''; for (let lat = -54; lat <= 78; lat += 4) { const p = proj(lon, lat); d += (d ? 'L' : 'M') + p[0].toFixed(0) + ',' + p[1].toFixed(0); }
      grat += `<path class="graticule" d="${d}"/>`;
    }
    for (let lat = -30; lat <= 60; lat += 30) {
      const a = proj(-170, lat), b = proj(180, lat);
      grat += `<path class="graticule" d="M${a[0].toFixed(0)},${a[1].toFixed(0)}L${b[0].toFixed(0)},${b[1].toFixed(0)}"/>`;
    }
    // markers for city-states
    let marks = '';
    ['SGP', 'HKG', 'MAC'].forEach(id => {
      const c = CTY[id], p = CEN[id]; if (!p) return;
      const inReg = st.region === 'ALL' || c.region === st.region;
      const fill = inReg ? ramp(norm(M.get(c))) : '#10151f';
      const tip = `<div class='tt'>${esc(c.name)}</div><div class='tr'><span>Revenue</span><span>${f.usd(c.revenue)}</span></div><div class='tr'><span>Growth headroom</span><span>${f.usd(c.headroom)}</span></div><div style='color:var(--gold2)'>Click to drill down →</div>`;
      marks += `<g class="mk" data-tip="${esc(tip)}" data-act="atlas-country" data-id="${id}"><circle cx="${p[0]}" cy="${p[1]}" r="6" fill="none" stroke="${fill}" stroke-width="1.2" opacity=".6" class="halo"/><circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="${fill}" stroke="#0a0e15" stroke-width="1"/></g>`;
    });
    // labels for the largest markets
    let labels = '';
    if (st.metric === 'revenue' || st.metric === 'headroom') {
      D.COUNTRY_STATS.slice().sort((a, b) => b.revenue - a.revenue).slice(0, 12).forEach(c => {
        const p = CEN[c.id]; if (!p || !GEO[c.id]) return;
        labels += `<text class="maplabels" x="${p[0]}" y="${p[1] + 2}" style="opacity:.72">${esc(c.name.length > 13 ? c.name.slice(0, 12) + '…' : c.name)}</text>`;
      });
    }
    return `<svg viewBox="0 0 ${PV.w} ${PV.h}" class="map-svg" preserveAspectRatio="xMidYMid meet">${grat}<g>${paths}</g>${marks}${labels}</svg>`;
  }

  /* ------------------------------ atlas view ------------------------------ */
  function renderAtlas(S) {
    const st = S.atlas; const M = METRICS[st.metric];
    const c = st.country ? CTY[st.country] : null;
    const regionChips = `<button class="chip ${st.region === 'ALL' ? 'on' : ''}" data-act="atlas-region" data-id="ALL">World</button>` +
      D.REGIONS.map(r => `<button class="chip ${st.region === r.id ? 'on' : ''}" data-act="atlas-region" data-id="${r.id}">${r.name}</button>`).join('');
    const metricSeg = `<div class="seg">${Object.keys(METRICS).map(k => `<button class="${st.metric === k ? 'on' : ''}" data-act="atlas-metric" data-id="${k}">${METRICS[k].label}</button>`).join('')}</div>`;

    // top markets ranking
    const ranked = D.COUNTRY_STATS.filter(x => st.region === 'ALL' || x.region === st.region).slice().sort((a, b) => M.get(b) - M.get(a));
    const maxV = M.get(ranked[0]);
    const rankList = ranked.slice(0, 9).map((x, i) => `
      <div class="opp-row" data-act="atlas-country" data-id="${x.id}" style="grid-template-columns:18px 1fr 90px auto">
        <span class="rk">${String(i + 1).padStart(2, '0')}</span>
        <div><div class="nm">${esc(x.name)}</div><div class="mt">${D.REGIONS.find(r => r.id === x.region).name} · ${f.usd(x.revenue)} revenue</div></div>
        <div class="bar" style="height:5px"><i style="width:${(M.get(x) / maxV * 100).toFixed(0)}%"></i></div>
        <div class="num">${M.fmt(M.get(x))}</div>
      </div>`).join('');

    let detail = '';
    if (!c) {
      detail = `<div class="card" style="padding:16px 18px">
        <div class="card-t mb8">${M.tip} — top markets</div>
        ${rankList}
        <div class="note mt12">Select any market on the atlas — or from this list — to drill from country to category, brand, product line and channel.</div>
      </div>`;
    } else {
      const tab = st.tab;
      const opps = D.OPPORTUNITIES.filter(o => o.country === c.id).sort((a, b) => b.pwContrib - a.pwContrib);
      const topOpp = opps[0];
      let body = '';
      if (tab === 'overview') {
        body = `
          <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:12px">
            <div class="kpi sm"><div class="l">Revenue</div><div class="v">${f.usd(c.revenue)}</div><div class="s">${f.pct(c.share, 1)} of ${f.usd(c.market)} market</div></div>
            <div class="kpi sm"><div class="l">Market growth</div><div class="v">${c.growth.toFixed(1)}%</div><div class="s">category-weighted CAGR</div></div>
            <div class="kpi sm"><div class="l">Growth headroom</div><div class="v" style="color:var(--gold2)">${f.usd(c.headroom)}</div><div class="s">${(c.util * 100).toFixed(0)}% claimed · ${f.usd(c.headroom - c.oppNet)} unclaimed</div></div>
          </div>
          <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:12px">
            <div class="kpi sm"><div class="l">Distribution</div><div class="v">${Math.round(c.coverage)}%</div><div class="s">weighted numeric</div></div>
            <div class="kpi sm"><div class="l">Price index</div><div class="v">${Math.round(c.priceIdx * 100)}</div><div class="s">index vs category avg</div></div>
            <div class="kpi sm"><div class="l">Premium / e-com</div><div class="v">${Math.round(c.prem)}% · ${Math.round(c.ecom)}%</div><div class="s">share of category value</div></div>
          </div>
          <div class="card-t mb8">Category position <span class="m">share vs top-quartile cell</span></div>
          ${c.cats.slice().sort((a, b) => b.headroom - a.headroom).map(x => {
            const cs = CAT[x.id]; const ratio = Math.min(1, x.share / Math.max(0.001, x.headroom ? cs.benchShare : 0.01));
            return `<div style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,.05)">
              <div class="row between" style="font-size:12px"><span><i class="dot" style="background:${cs.color};margin-right:6px"></i><b>${cs.short}</b> <span class="sub">· ${f.usd(x.rev)} rev · ${f.pct(x.share, 1)} share vs ${f.pct(cs.benchShare, 1)} bench</span></span><span class="mono" style="color:var(--gold2)">${f.usd(x.headroom)}</span></div>
              <div class="bar" style="height:4px;margin-top:4px"><i style="width:${(ratio * 100).toFixed(0)}%;background:${cs.color}"></i></div>
            </div>`;
          }).join('')}
          ${topOpp ? `<div class="mt12"><div class="card-t mb8">Top opportunity here</div>
            <div class="opp-row" data-act="open-opp" data-id="${topOpp.id}" style="grid-template-columns:1fr auto;border:1px solid rgba(217,164,65,.3);border-radius:10px">
              <div><div class="nm">${esc(topOpp.name)}</div><div class="mt">${LM[topOpp.lever].label} · ${Math.round(topOpp.prob * 100)}% confidence · ${f.usd(topOpp.invest)} capital</div></div>
              <div class="num" style="color:var(--gold2)">${f.usd(topOpp.net)}</div>
            </div>
            <div class="row mt8" style="gap:8px"><button class="btn sm primary" data-act="atlas-add" data-id="${topOpp.id}">${A.isSel(topOpp.id) ? '✓ In portfolio' : '+ Add to portfolio'}</button>
            <button class="btn sm ghost" data-act="open-opp" data-id="${topOpp.id}">View evidence →</button></div></div>` : ''}`;
      } else if (tab === 'drill') {
        const catId = st.cat || c.cats.slice().sort((a, b) => b.headroom - a.headroom)[0].id;
        const cat = c.cats.find(x => x.id === catId) || c.cats[0];
        const brandsIn = D.BRANDS.filter(b => b.category === catId).map(b => ({ b, rev: D.BRAND_COUNTRY[b.id][c.id] })).sort((x, y) => y.rev - x.rev);
        const brandId = st.brand || brandsIn[0].b.id;
        const brand = BRD[brandId];
        const linesIn = D.LINES.filter(l => l.brand === brandId).map(l => ({ l, rev: l.revenue * (D.BRAND_COUNTRY[brandId][c.id] / brand.revenue), cshare: D.BRAND_COUNTRY[brandId][c.id] / brand.revenue }));
        body = `
          <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">
            ${c.cats.map(x => `<button class="chip ${x.id === catId ? 'on' : ''}" data-act="atlas-cat" data-id="${x.id}">${CAT[x.id].short}</button>`).join('')}
          </div>
          <div class="note mb8">${esc(c.name)} <span style="color:var(--gold2)">›</span> <b style="color:var(--ink2)">${CAT[catId].short}</b> <span class="sub">· ${f.usd(cat.rev)} revenue · ${f.pct(cat.share, 1)} share · ${f.usd(cat.headroom)} headroom</span></div>
          <div class="tbl-wrap nofix" style="max-height:230px"><table class="table">
            <thead><tr><th>Brand</th><th class="r">Revenue</th><th class="r">Price idx</th><th class="r">Lines</th></tr></thead>
            <tbody>${brandsIn.map(({ b, rev }) => `<tr class="click" data-act="atlas-brand" data-id="${b.id}" style="${b.id === brandId ? 'background:rgba(217,164,65,.10)' : ''}">
              <td><span class="name">${esc(b.name)}</span> <span class="pill dim" style="font-size:9px">${b.tier}</span></td>
              <td class="r">${f.usd(rev)}</td><td class="r">${Math.round(b.priceIdx * 100)}</td><td class="r">${b.lineCount}</td></tr>`).join('')}</tbody>
          </table></div>
          <div class="hr"></div>
          <div class="card-t mb8">${esc(brand.name)} product lines in ${esc(c.name)} <span class="m">${linesIn.length} of ${brand.lineCount} lines · allocated by country share</span></div>
          <div class="tbl-wrap nofix" style="max-height:260px"><table class="table">
            <thead><tr><th>Product line</th><th class="r">Revenue</th><th class="r">Growth</th><th class="r">Margin</th><th class="r">Launched</th></tr></thead>
            <tbody>${linesIn.sort((a, b) => b.rev - a.rev).map(({ l, rev }) => `<tr>
              <td><span class="name" style="font-weight:600">${esc(l.name)}</span> <span class="sub">${esc(l.pack)}</span>${l.innovation ? ' <span class="pill gold" style="font-size:8.5px">NEW</span>' : ''}</td>
              <td class="r">${f.usd(rev)}</td><td class="r" style="color:${l.growth >= 5 ? 'var(--teal)' : l.growth < 2 ? 'var(--rose)' : 'var(--ink2)'}">${l.growth > 0 ? '+' : ''}${l.growth.toFixed(1)}%</td>
              <td class="r">${(l.margin * 100).toFixed(0)}%</td><td class="r sub">${l.launched}</td></tr>`).join('')}</tbody>
          </table></div>
          <div class="note mt8">Line revenue within a country is allocated from brand-country revenue in proportion to global line mix — so country totals reconcile to the ${f.usd(c.revenue)} country P&L.</div>`;
      } else {
        const ch = c.channels;
        body = `
          <div class="card-t mb8">Channel mix & economics <span class="m">${esc(c.name)} · ${f.usd(c.revenue)} revenue</span></div>
          <table class="table">
            <thead><tr><th>Channel</th><th class="r">Share</th><th class="r">Revenue</th><th class="r">Growth</th><th class="r">Margin</th></tr></thead>
            <tbody>${D.CHANNELS.map(x => `<tr>
              <td><i class="dot" style="background:${x.color};margin-right:6px"></i>${x.name}</td>
              <td class="r">${ch[x.id].toFixed(1)}%</td>
              <td class="r">${f.usd(c.revenue * ch[x.id] / 100)}</td>
              <td class="r" style="color:${x.growth >= 10 ? 'var(--teal)' : x.growth < 3 ? 'var(--rose)' : 'var(--ink2)'}">${x.growth > 0 ? '+' : ''}${x.growth.toFixed(1)}%</td>
              <td class="r">${(x.cm * 100).toFixed(0)}%</td></tr>`).join('')}</tbody>
          </table>
          <div class="mt12">${C.bars({
            w: 340, h: 170, margin: { t: 16, r: 6, b: 44, l: 40 }, gap: 0.22,
            data: D.CHANNELS.map(x => ({ label: x.name.split(' ')[0], value: ch[x.id], color: x.color })), yMin: 0, yMax: 60, yFmt: v => v.toFixed(0) + '%', vFmt: v => v.toFixed(0) + '%'
          })}</div>
          <div class="note">Channel margins are contribution margins after channel-specific costs (trade terms, fulfilment, fees). E-commerce and DTC grow 3–5× faster than traditional trade but carry lower margin today.</div>`;
      }
      detail = `<div class="card" style="padding:16px 18px">
        <div class="row between">
          <div><div class="d-eyebrow">${D.REGIONS.find(r => r.id === c.region).name}</div><h2 class="sec" style="margin-top:3px">${esc(c.name)}</h2></div>
          <div class="row" style="gap:6px"><span class="pill dim">${c.oppCount} opportunities</span><button class="btn sm ghost" data-act="atlas-clear">${U.icon('x', 12)}</button></div>
        </div>
        <div class="seg mt12 mb12">
          <button class="${tab === 'overview' ? 'on' : ''}" data-act="atlas-tab" data-id="overview">Overview</button>
          <button class="${tab === 'drill' ? 'on' : ''}" data-act="atlas-tab" data-id="drill">Category → Brand → Product</button>
          <button class="${tab === 'channels' ? 'on' : ''}" data-act="atlas-tab" data-id="channels">Channels</button>
        </div>
        ${body}
      </div>`;
    }

    const selCountry = c ? `<select id="atlasSelect" data-act="atlas-select" style="max-width:170px"><option value="">Jump to market…</option>${D.COUNTRY_STATS.slice().sort((a, b) => b.revenue - a.revenue).map(x => `<option value="${x.id}" ${st.country === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : `<select id="atlasSelect" data-act="atlas-select" style="max-width:170px"><option value="">Jump to market…</option>${D.COUNTRY_STATS.slice().sort((a, b) => b.revenue - a.revenue).map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>`;

    return `
    <div class="view-head">
      <div>
        <div class="eyebrow">02 · Global Opportunity Atlas</div>
        <h1>The world, repriced by growth headroom.</h1>
        <p class="lede">Every market, category and channel on one surface. Shade the world by the economic lens you choose, then drill from a country to its categories, brands, product lines and channel economics.</p>
      </div>
      <div class="head-actions">${metricSeg}</div>
    </div>
    <div class="row between mb12" style="gap:10px;flex-wrap:wrap">
      <div class="chips">${regionChips}</div>
      <div class="row" style="gap:8px">${selCountry}<span class="pill gold">${M.tip}</span></div>
    </div>
    <div class="atlas-wrap">
      <div class="card map-card">
        <div class="map-top">
          <div class="card-t" style="background:rgba(8,11,16,.6);padding:5px 9px;border-radius:8px">${M.label} <span class="m">75 markets · 6 regions</span></div>
          <div class="row" style="gap:6px"><span class="pill dim">● click a country</span></div>
        </div>
        ${mapSvg(S)}
        <div class="map-legend"><span>low</span><span class="grad"></span><span>high</span><span style="margin-left:8px;color:var(--ink2)">${M.fmt(Math.min(...D.COUNTRY_STATS.map(M.get)))} – ${M.fmt(Math.max(...D.COUNTRY_STATS.map(M.get)))}</span></div>
      </div>
      <div>${detail}</div>
    </div>
    <div class="grid mt16" style="grid-template-columns:repeat(3,1fr);gap:12px">
      ${['headroom', 'growth', 'gap'].map(k => {
        const arr = D.COUNTRY_STATS.slice().sort((a, b) => METRICS[k].get(b) - METRICS[k].get(a)).slice(0, 6);
        return `<div class="card tight"><div class="card-t mb8">${METRICS[k].tip} · top 6</div>
          ${arr.map(x => `<div class="row between" style="font-size:12px;padding:3px 0;cursor:pointer" data-act="atlas-country" data-id="${x.id}"><span>${esc(x.name)}</span><span class="mono" style="color:var(--gold2)">${METRICS[k].fmt(METRICS[k].get(x))}</span></div>`).join('')}</div>`;
      }).join('')}
    </div>
    <div class="note mt16">Synthetic demonstration data · market sizes, shares and headroom are modelled from the enterprise data model and reconcile to the $36.0B FY2025 revenue base.</div>`;
  }

  const atlasActions = {
    'atlas-metric': (a) => { A.S.atlas.metric = a.id; A.render(); },
    'atlas-region': (a) => { A.S.atlas.region = a.id; A.S.atlas.country = null; A.render(); },
    'atlas-country': (a) => { A.S.atlas.country = a.id; A.S.atlas.tab = 'overview'; A.S.atlas.cat = null; A.S.atlas.brand = null; A.render(); },
    'atlas-clear': () => { A.S.atlas.country = null; A.render(); },
    'atlas-tab': (a) => { A.S.atlas.tab = a.id; A.render(); },
    'atlas-cat': (a) => { A.S.atlas.cat = a.id; A.S.atlas.brand = null; A.render(); },
    'atlas-brand': (a) => { A.S.atlas.brand = a.id; A.S.atlas.tab = 'drill'; A.render(); },
    'atlas-add': (a) => { A.S.sel.add(a.id); A.S.edited = true; U.toast('Added to portfolio — <b>' + esc(A.OMAP[a.id].name) + '</b>'); A.render(); },
  };
  document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'atlasSelect' && e.target.value) {
      A.S.atlas.country = e.target.value; A.S.atlas.tab = 'overview'; A.S.atlas.cat = null; A.S.atlas.brand = null; A.render();
    }
    if (e.target && e.target.id === 'compSel') { A.S.comp.comp = e.target.value; A.render(); }
    if (e.target && e.target.id === 'compCatSel') { A.S.comp.cat = e.target.value; A.render(); }
  });

  /* ============================ CONSUMER DEMAND ============================ */
  function renderDemand(S) {
    const st = S.demand; const trend = D.TRENDS.find(t => t.id === st.trend) || D.TRENDS[0];
    const segs = D.SEGMENTS;
    const poolTotal = segs.reduce((a, s) => a + s.pop * s.spendIdx, 0);
    const segRows = segs.map(s => ({
      ...s, pool: D.TOTALS.market * (s.pop * s.spendIdx / poolTotal),
      unmetUsd: D.TOTALS.market * (s.pop * s.spendIdx / poolTotal) * (s.unmet / 100) * 0.22,
    })).sort((a, b) => b.unmetUsd - a.unmetUsd);

    // trend cells: where the trend is emerging
    const trendCells = [];
    D.COUNTRY_STATS.forEach(c => { c.cats.forEach(x => { if (x.id === trend.cat) trendCells.push({ c, cell: x, fit: x.market * trend.affinity * (0.55 + (c.prem / 100) * 1.5) * (0.6 + c.ecom / 30) * (0.7 + c.growth / 12) }); }); });
    trendCells.sort((a, b) => b.fit - a.fit);
    const topCells = trendCells.slice(0, 6);
    const linked = D.OPPORTUNITIES.filter(o => o.trend === trend.id).sort((a, b) => b.pwContrib - a.pwContrib);
    const linkedSel = linked.filter(o => A.isSel(o.id)).length;
    const trendTam = linked.reduce((a, o) => a + o.tam, 0), trendGross = linked.reduce((a, o) => a + o.gross, 0), trendNet = linked.reduce((a, o) => a + o.net, 0), trendPw = linked.reduce((a, o) => a + o.probWeighted, 0), trendInv = linked.reduce((a, o) => a + o.invest, 0);
    const sparkPts = [38, 46, 57, 68, 82, 100].map((x, i) => (i === 5 ? trend.momentum : Math.round((trend.momentum + 20) * x / 100)));

    return `
    <div class="view-head">
      <div>
        <div class="eyebrow">03 · Consumer Demand Intelligence</div>
        <h1>Demand is already moving. Find it first.</h1>
        <p class="lede">Eight consumption trends, seven consumer segments and the unmet needs between them — quantified into addressable demand and linked to the product opportunities that can capture it.</p>
      </div>
      <div class="head-actions"><span class="pill gold">8 trends · 7 segments · ${D.OPPORTUNITIES.filter(o => o.trend).length} innovation opportunities</span></div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:10px">
      ${D.TRENDS.map(t => `<div class="trend-card ${t.id === trend.id ? 'on' : ''}" data-act="demand-trend" data-id="${t.id}">
        <div class="row between"><span class="pill dim" style="font-size:9.5px">${CAT[t.cat].short}</span><span class="mm">+${t.cagr}% CAGR</span></div>
        <div class="nm">${esc(t.name)}</div>
        <div class="row between" style="align-items:flex-end"><span class="sc" style="color:${t.momentum >= 85 ? 'var(--gold2)' : 'var(--ink)'}">${t.momentum}</span><span class="mm">momentum / 100</span></div>
        <div class="bar" style="height:4px"><i style="width:${t.momentum}%;background:${t.color}"></i></div>
      </div>`).join('')}
    </div>

    <div class="grid g12 mt16">
      <div class="card c7">
        <div class="card-h">
          <div><div class="card-t">Trend deep-dive</div><h2 class="sec" style="margin-top:4px">${esc(trend.name)}</h2></div>
          <div class="row" style="gap:10px">${C.spark(sparkPts, trend.color, 120, 34, true)}<div style="text-align:right"><div class="big serif" style="color:${trend.color}">${trend.momentum}</div><div class="note">signal index</div></div></div>
        </div>
        <p style="color:var(--ink2);font-size:13px;line-height:1.6;margin:4px 0 12px">${esc(trend.signal)}</p>
        <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px">
          <div><div class="kpi sm"><div class="l">Global trend pool</div><div class="v">${f.usd(trend.pool)}</div><div class="s">36-mo addressable</div></div></div>
          <div><div class="kpi sm"><div class="l">Momentum</div><div class="v">${trend.momentum}<small>/100</small></div><div class="s">+${trend.cagr}% CAGR</div></div></div>
          <div><div class="kpi sm"><div class="l">Linked opportunities</div><div class="v">${linked.length}</div><div class="s">${linkedSel} already in portfolio</div></div></div>
          <div><div class="kpi sm"><div class="l">Capturable (net)</div><div class="v" style="color:var(--gold2)">${f.usd(trendNet)}</div><div class="s">risk-adj. ${f.usd(trendPw)} · ${f.usd(trendInv)} capital</div></div></div>
        </div>
        <div class="grid" style="grid-template-columns:1fr 1.1fr;gap:16px">
          <div>
            <div class="card-t mb8">Where it is emerging</div>
            ${topCells.map(({ c, cell, fit }) => `<div class="row between" style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,.05);font-size:12px">
              <span>${esc(c.name)} <span class="sub">· ${f.usd(cell.market)} category · ${c.growth.toFixed(1)}% growth</span></span>
              <span class="mono" style="font-weight:700">${f.usd(cell.market * trend.affinity)}</span></div>`).join('')}
            <div class="note mt8">Trend-relevant pool = category market × ${Math.round(trend.affinity * 100)}% affinity.</div>
          </div>
          <div>
            <div class="card-t mb8">Addressable demand funnel</div>
            ${C.funnel({ steps: [
              { label: 'Trend pool', value: trend.pool, sub: f.usd(trend.pool) + ' 36-mo pool', color: 'rgba(108,140,255,.5)' },
              { label: 'Linked TAM', value: trendTam, sub: f.usd(trendTam) + ' across ' + linked.length + ' markets', color: 'rgba(88,196,176,.55)' },
              { label: 'Gross potential', value: trendGross, sub: f.usd(trendGross) + ' at achievable share', color: 'rgba(217,164,65,.7)' },
              { label: 'Net incremental', value: trendNet, sub: f.usd(trendNet) + ' after cann. & overlap', color: 'rgba(240,195,106,.9)' },
              { label: 'Risk-adjusted', value: trendPw, sub: f.usd(trendPw) + ' probability-weighted', color: 'rgba(224,105,138,.75)' },
            ], w: 330, h: 190 })}
          </div>
        </div>
        <div class="hr"></div>
        <div class="card-t mb8">Linked product opportunities <span class="m">click to inspect · add to the plan</span></div>
        ${linked.slice(0, 5).map(o => `
          <div class="opp-row" data-act="open-opp" data-id="${o.id}" style="grid-template-columns:1fr auto auto">
            <div><div class="nm">${esc(o.name)}</div><div class="mt">${esc(CAT[o.category].short)} · ${Math.round(o.prob * 100)}% confidence · ${o.ramp} mo ramp · ${f.usd(o.invest)} capital</div></div>
            <div class="num" style="color:var(--gold2)">${f.usd(o.net)}<small>net run-rate</small></div>
            <button class="btn sm ${A.isSel(o.id) ? '' : 'primary'}" data-act="demand-add" data-id="${o.id}">${A.isSel(o.id) ? '✓ In plan' : '+ Add'}</button>
          </div>`).join('')}
      </div>

      <div class="c5">
        <div class="card">
          <div class="card-h"><div class="card-t">Underserved consumer segments <span class="m">modelled unmet demand</span></div></div>
          <div class="tbl-wrap nofix">
          <table class="table">
            <thead><tr><th>Segment</th><th class="r">Pop.</th><th class="r">Unmet</th><th class="r">Unmet demand</th></tr></thead>
            <tbody>${segRows.map(s => `<tr class="click" data-act="demand-seg" data-id="${s.id}">
              <td><span class="name">${esc(s.name)}</span><div class="s">${esc(s.need)}</div></td>
              <td class="r">${s.pop}%</td>
              <td class="r"><span class="pill ${s.unmet >= 70 ? 'rose' : s.unmet >= 55 ? 'gold' : 'dim'}" style="font-size:10px">${s.unmet}</span></td>
              <td class="r"><b>${f.usd(s.unmetUsd)}</b></td></tr>`).join('')}</tbody>
          </table></div>
          <div class="note mt8">Unmet demand = segment spend pool × unmet-need index × 22% 36-month conversion factor. Segment pools sum to the ${f.usd(D.TOTALS.market)} total market. Click a segment for its profile.</div>
        </div>
        ${st.seg ? (() => {
          const s = segRows.find(x => x.id === st.seg); if (!s) return '';
          return `<div class="card mt12 glow">
            <div class="card-h"><div class="card-t">Segment profile</div><span class="pill gold">${s.unmet} unmet need</span></div>
            <h3 class="serif" style="font-size:24px;margin-bottom:2px">${esc(s.name)}</h3>
            <div class="note mb12">${esc(s.need)}</div>
            <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
              <div><div class="k">Population share</div><div class="v">${s.pop}%</div></div>
              <div><div class="k">Spend index</div><div class="v">${s.spendIdx.toFixed(2)}×</div></div>
              <div><div class="k">Category penetration</div><div class="v">${s.penetration}%</div></div>
              <div><div class="k">Spend pool</div><div class="v">${f.usd(s.pool)}</div></div>
            </div>
            <div class="mt12" style="font-size:12px;color:var(--ink2)"><b style="color:var(--ink)">Winning propositions:</b> ${esc(s.affinity)}</div>
            <div class="mt12">${C.hbars({ data: [
              { label: 'Penetrated', value: s.penetration, color: '#4b5566', label2: s.penetration + '%' },
              { label: 'Unmet need index', value: s.unmet, color: '#d9a441', label2: s.unmet + '/100' },
              { label: 'Spend index (×100)', value: s.spendIdx * 100, color: '#58c4b0', label2: s.spendIdx.toFixed(2) + '×' },
            ], w: 420, max: 160, rowH: 26, labelW: 140, valW: 60 })}</div>
          </div>`;
        })() : `<div class="card mt12"><div class="card-t mb8">Segment profile</div><div class="note">Select a segment in the table to see its profile, spend pool and the propositions that win with it.</div></div>`}
      </div>
    </div>

    <div class="grid mt16" style="grid-template-columns:repeat(4,1fr);gap:12px">
      ${D.TRENDS.slice(0, 4).map((t, i) => {
        const o = D.OPPORTUNITIES.filter(x => x.trend === t.id).sort((a, b) => b.pwContrib - a.pwContrib)[0];
        if (!o) return '';
        return `<div class="card tight">
          <div class="card-t" style="color:${t.color}">Innovation brief · ${esc(t.name)}</div>
          <div class="nm" style="font-size:13px;font-weight:700;margin:6px 0 2px">${esc(o.name)}</div>
          <div class="note">${esc(o.evidence[1] || '')}</div>
          <div class="row between mt8"><div><div class="k">Net run-rate</div><div class="v" style="font-size:17px;font-weight:700">${f.usd(o.net)}</div></div>
          <button class="btn sm ${A.isSel(o.id) ? '' : 'primary'}" data-act="demand-add" data-id="${o.id}">${A.isSel(o.id) ? '✓ In plan' : '+ Add'}</button></div>
        </div>`;
      }).join('')}
    </div>
    <div class="note mt16">Synthetic demonstration data · demand signals, segments and trend pools are modelled for illustration and reconcile to the enterprise market model.</div>`;
  }

  const demandActions = {
    'demand-trend': (a) => { A.S.demand.trend = a.id; A.render(); },
    'demand-seg': (a) => { A.S.demand.seg = a.id; A.render(); },
    'demand-add': (a) => { A.S.sel.add(a.id); A.S.edited = true; U.toast('Added to portfolio — <b>' + esc(A.OMAP[a.id].name) + '</b>'); A.render(); },
    'open-opp': (a) => A.oppDrawer(a.id),
  };

  GI.views.atlas = { title: 'Global Opportunity Atlas', render: renderAtlas, actions: atlasActions };
  GI.views.demand = { title: 'Consumer Demand Intelligence', render: renderDemand, actions: demandActions };
})();
