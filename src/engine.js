/* =========================================================================
   Growth Intelligence — calculation engine
   Portfolio metrics, constrained optimizer, feasibility diagnostics,
   commercial investment re-allocation, scenario model, Monte Carlo.
   ========================================================================= */
(function () {
  const GI = (typeof window !== 'undefined' ? (window.GI = window.GI || {}) : (globalThis.GI = globalThis.GI || {}));
  const D = GI.data;
  const OPP = D.OPPORTUNITIES;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ------------------------- ramp & 3-year value ------------------------- */
  function rampAt(o, m) {
    if (m <= 0) return 0;
    if (m >= o.ramp) return 1;
    const t = m / o.ramp; return t * t * (3 - 2 * t);
  }
  OPP.forEach(o => {
    let sum = 0; for (let m = 1; m <= 36; m++) sum += rampAt(o, m);
    o.avgRamp3 = sum / 36;
    o.rev3 = o.net * 3 * o.avgRamp3;                 // 36-month cumulative revenue
    o.contrib3 = o.rev3 * o.margin;                  // 36-month contribution
    o.profit3 = o.contrib3 - o.invest;               // 36-month contribution profit
    o.pwProfit3 = o.contrib3 * o.prob - o.invest;    // probability-weighted
    o.paybackM = (() => {                            // months to recover investment
      let cum = 0;
      for (let m = 1; m <= 48; m++) { cum += o.net * rampAt(o, m) / 12 * o.margin; if (cum >= o.invest) return m; }
      return 48;
    })();
  });

  const DEFAULT_CONSTRAINTS = {
    capital: 550, target: 1000, minMargin: 28, maxRisk: 34,
    maxRegionShare: 45, maxRamp: 26, capacity: 2400, maxPerRegion: 20, minRenewal: 18,
  };

  /* --------------------------- portfolio metrics --------------------------- */
  function metrics(ids) {
    const sel = (ids && ids.length ? ids.map(id => OPP.find(o => o.id === id)).filter(Boolean) : []);
    const M = {
      n: sel.length, invest: 0, upfront: 0, net: 0, pw: 0, contrib: 0, pwContrib: 0,
      rev3: 0, contrib3: 0, profit3: 0, pwProfit3: 0, margin: 0, risk: 0, avgRamp: 0,
      paybackM: 0, roi: 0, quarterly: [], monthly: new Array(36).fill(0), renew: 0, renewShare: 0,
      regions: {}, levers: {}, countries: {}, cats: {},
    };
    D.REGIONS.forEach(r => M.regions[r.id] = { rev: 0, invest: 0, n: 0, pw: 0 });
    D.LEVER_KEYS.forEach(k => M.levers[k] = { rev: 0, invest: 0, n: 0, pw: 0, contrib: 0 });
    sel.forEach(o => {
      M.invest += o.invest; M.upfront += o.upfront; M.net += o.net; M.pw += o.probWeighted;
      M.contrib += o.contrib; M.pwContrib += o.pwContrib; M.rev3 += o.rev3; M.contrib3 += o.contrib3;
      M.profit3 += o.profit3; M.pwProfit3 += o.pwProfit3;
      M.regions[o.region].rev += o.net; M.regions[o.region].invest += o.invest; M.regions[o.region].n++; M.regions[o.region].pw += o.probWeighted;
      M.levers[o.lever].rev += o.net; M.levers[o.lever].invest += o.invest; M.levers[o.lever].n++; M.levers[o.lever].pw += o.probWeighted; M.levers[o.lever].contrib += o.contrib;
      M.countries[o.country] = (M.countries[o.country] || 0) + o.net;
      if (isRenewal(o)) M.renew += o.net;
      M.cats[o.category] = (M.cats[o.category] || 0) + o.net;
    });
    if (!M.n) return M;
    M.margin = M.contrib / M.net;
    M.risk = sel.reduce((a, o) => a + o.invest * (1 - o.prob), 0) / M.invest;
    M.avgRamp = sel.reduce((a, o) => a + o.net * o.ramp, 0) / M.net;
    M.maxRegionShare = Math.max(...D.REGIONS.map(r => M.regions[r.id].rev / M.net));
    M.renewShare = M.renew / M.net;
    M.roi = M.profit3 / M.invest;
    // monthly revenue & quarterly aggregation
    for (let m = 1; m <= 36; m++) {
      let rev = 0; sel.forEach(o => { rev += o.net * rampAt(o, m) / 12; });
      M.monthly[m - 1] = rev;
    }
    M.paybackM = (() => { let cum = 0; for (let m = 1; m <= 72; m++) { cum += (m <= 36 ? M.monthly[m - 1] : M.net / 12) * M.margin; if (cum >= M.invest) return m; } return 72; })();
    for (let q = 0; q < 12; q++) {
      let rev = 0; for (let m = q * 3; m < q * 3 + 3; m++) rev += M.monthly[m];
      let exit = 0; sel.forEach(o => { exit += o.net * rampAt(o, q * 3 + 3); });
      M.quarterly.push({ q: q + 1, rev, exitRunRate: exit, contrib: rev * M.margin });
    }
    return M;
  }

  /* ------------------------------ optimizer ------------------------------ */
  // constraints in the same units as DEFAULT_CONSTRAINTS
  function baseAcc() { return { invest: 0, net: 0, pw: 0, contrib: 0, riskSum: 0, rampSum: 0, supply: 0, regRev: {}, regN: {}, renew: 0 }; }
  const isRenewal = (o) => o.lever === 'innovation' || o.lever === 'expansion';
  // ratio guards that never dead-end the greedy: while a guard is breached, an addition is allowed
  // only if it moves the portfolio strictly toward compliance.
  function maxOk(accNum, accDen, addNum, addDen, lim) {
    if (accDen <= 1e-9) return addNum / addDen <= lim + 1e-9;
    const before = accNum / accDen, after = (accNum + addNum) / (accDen + addDen);
    return before <= lim + 1e-9 ? after <= lim + 1e-9 : after < before - 1e-12;
  }
  function minOk(accNum, accDen, addNum, addDen, lim) {
    if (accDen <= 1e-9) return addNum / addDen >= lim - 1e-9;
    const before = accNum / accDen, after = (accNum + addNum) / (accDen + addDen);
    return before >= lim - 1e-9 ? after >= lim - 1e-9 : after > before + 1e-12;
  }
  function feasible(acc, o, c, skipRatios) {
    if (acc.invest + o.invest > c.capital + 1e-6) return false;
    if (acc.supply + o.supply > c.capacity + 1e-6) return false;
    if ((acc.regN[o.region] || 0) + 1 > c.maxPerRegion) return false;
    if (skipRatios) return true;                      // first pick seeds the portfolio; guards apply thereafter
    if (!minOk(acc.contrib, acc.net, o.contrib, o.net, c.minMargin / 100)) return false;
    if (!maxOk(acc.riskSum, acc.invest, o.invest * (1 - o.prob), o.invest, c.maxRisk / 100)) return false;
    if (!maxOk(acc.rampSum, acc.net, o.net * o.ramp, o.net, c.maxRamp)) return false;
    // renewal guardrail: innovation + market expansion must be at least minRenewal% of incremental revenue
    if (c.minRenewal > 0) {
      const addR = isRenewal(o) ? o.net : 0, tgt = c.minRenewal / 100;
      if (!minOk(acc.renew, acc.net, addR, o.net, tgt)) return false;
    }
    // geographic concentration: no region above cap; while breached, only diluting additions pass
    const N = acc.net, lim = c.maxRegionShare / 100;
    let domV = 0; for (const r of D.REGIONS) { const v = acc.regRev[r.id] || 0; if (v > domV) domV = v; }
    if (N <= 1e-9) return true;
    const before = domV / N;
    const after = Math.max((acc.regRev[o.region] || 0) + o.net, domV) / (N + o.net);
    return before <= lim + 1e-9 ? after <= lim + 1e-9 : after < before - 1e-9;
  }
  function addAcc(acc, o) {
    acc.invest += o.invest; acc.net += o.net; acc.pw += o.probWeighted; acc.contrib += o.contrib; acc.riskSum += o.invest * (1 - o.prob);
    acc.rampSum += o.net * o.ramp; acc.supply += o.supply;
    acc.regRev[o.region] = (acc.regRev[o.region] || 0) + o.net; acc.regN[o.region] = (acc.regN[o.region] || 0) + 1;
    if (isRenewal(o)) acc.renew += o.net;
  }

  function greedy(cands, c, scoreFn, seed) {
    const acc = baseAcc(); const chosen = [];
    if (seed) seed.forEach(o => { addAcc(acc, o); chosen.push(o); });
    const pool = cands.filter(o => !seed || !seed.includes(o));
    // priority queue via repeated scan (n is small)
    while (true) {
      let best = null, bestScore = -Infinity;
      for (let i = 0; i < pool.length; i++) {
        const o = pool[i]; if (o._taken) continue;
        if (!feasible(acc, o, c, chosen.length === 0)) continue;
        const s = scoreFn(o);
        if (s > bestScore) { bestScore = s; best = o; }
      }
      if (!best) break;
      best._taken = true; addAcc(acc, best); chosen.push(best);
    }
    pool.forEach(o => { o._taken = false; });
    return { chosen, acc };
  }

  /**
   * Optimize a portfolio.
   * mode 'profit'  : maximise probability-weighted 36-month contribution profit, then top up to the revenue target.
   * mode 'revenue' : maximise run-rate revenue (used for feasibility diagnostics).
   */
  function optimize(c, mode) {
    c = Object.assign({}, DEFAULT_CONSTRAINTS, c || {});
    const cands = OPP.filter(o => o.active && o.net > 0);
    const dens = (o) => o.pwProfit3 / Math.max(1, o.invest);
    const densRev = (o) => o.probWeighted / Math.max(1, o.invest);
    const abs = (o) => o.pwProfit3;
    const pwAbs = (o) => o.probWeighted;
    let best = null;
    const scorers = mode === 'revenue' ? [densRev, pwAbs] : [dens, densRev, abs];
    scorers.forEach(fn => {
      const r = greedy(cands, c, fn, null);
      let p3 = 0; r.chosen.forEach(o => { p3 += o.pwProfit3; });
      const obj = mode === 'revenue' ? r.acc.pw : p3;
      if (!best || obj > best.obj) best = { chosen: r.chosen.slice(), acc: r.acc, obj };
    });
    let chosen = best.chosen; let acc = best.acc;

    if (mode !== 'revenue') {
      // top up toward the target if the profit-optimal portfolio falls short (risk-adjusted basis)
      if (acc.pw < c.target) {
        while (acc.pw < c.target) {
          let bi = null, bs = -Infinity;
          for (const o of cands) { if (chosen.includes(o)) continue; if (!feasible(acc, o, c)) continue;
            const s = densRev(o) * (1 + 0.15 * (o.net / 100)); if (s > bs) { bs = s; bi = o; } }
          if (!bi) break; addAcc(acc, bi); chosen.push(bi);
        }
      }
      // local improvement: drop lowest-density pick and refill with best feasible alternatives
      for (let iter = 0; iter < 60; iter++) {
        const selSet = new Set(chosen);
        let improved = false;
        const ordered = chosen.slice().sort((a, b) => (a.pwProfit3 / Math.max(1, a.invest)) - (b.pwProfit3 / Math.max(1, b.invest))).slice(0, 25);
        for (const drop of ordered) {
          const acc2 = baseAcc(); const ch2 = chosen.filter(o => o !== drop);
          ch2.forEach(o => addAcc(acc2, o));
          let p0 = 0; chosen.forEach(o => p0 += o.pwProfit3);
          let p1 = 0; ch2.forEach(o => p1 += o.pwProfit3);
          // refill greedily with density until nothing fits
          const r = greedy(cands, c, dens, ch2);
          let p2 = 0; r.chosen.forEach(o => p2 += o.pwProfit3);
          if (p2 > p0 + 0.01 && r.acc.pw >= Math.min(c.target, acc.pw)) { chosen = r.chosen; acc = r.acc; improved = true; break; }
        }
        if (!improved) break;
      }
    }
    const M = metrics(chosen.map(o => o.id));
    const result = { ids: chosen.map(o => o.id), m: M, feasible: M.pw >= c.target - 1e-6, shortfall: Math.max(0, c.target - M.pw), constraints: c };
    if (!result.feasible && mode !== 'revenue') {
      // maximum probability-weighted revenue reachable under these constraints
      const rMax = optimize(c, 'revenue');
      result.maxRevenue = Math.max(rMax.m.pw, M.pw);
      result.shortfall = Math.max(0, c.target - result.maxRevenue);
      result.binding = bindingConstraints(c);
    }
    return result;
  }

  function bindingConstraints(c) {
    const base = optimize(c, 'revenue').m.pw;
    const tests = [
      { key: 'capital', label: 'Investment capital', relax: { capital: c.capital * 1.25 }, txt: 'capital ceiling' },
      { key: 'minMargin', label: 'Minimum contribution margin', relax: { minMargin: Math.max(5, c.minMargin - 4) }, txt: 'margin floor' },
      { key: 'maxRisk', label: 'Maximum risk', relax: { maxRisk: Math.min(90, c.maxRisk + 8) }, txt: 'risk ceiling' },
      { key: 'maxRegionShare', label: 'Geographic concentration', relax: { maxRegionShare: Math.min(100, c.maxRegionShare + 12) }, txt: 'regional concentration cap' },
      { key: 'maxRamp', label: 'Time-to-value', relax: { maxRamp: c.maxRamp + 5 }, txt: 'time-to-value ceiling' },
      { key: 'capacity', label: 'Manufacturing & distribution capacity', relax: { capacity: c.capacity * 1.25 }, txt: 'supply capacity ceiling' },
      { key: 'maxPerRegion', label: 'Initiatives per region', relax: { maxPerRegion: c.maxPerRegion + 3 }, txt: 'execution bandwidth cap' },
    ];
    const out = tests.map(t => {
      const rc = Object.assign({}, c, t.relax);
      const m = optimize(rc, 'revenue').m.pw;
      return { key: t.key, label: t.label, gain: Math.max(0, m - base), potential: m };
    }).sort((a, b) => b.gain - a.gain);
    return out.filter(x => x.gain > 1).slice(0, 3);
  }

  /* ------------------------ Monte Carlo (portfolio) ------------------------ */
  function monteCarlo(ids, draws) {
    const sel = (ids || []).map(id => OPP.find(o => o.id === id)).filter(Boolean);
    const rng = D.helpers.mulberry32(77123);
    const runs = [];
    for (let k = 0; k < (draws || 400); k++) {
      let rev = 0;
      for (const o of sel) {
        const hit = rng() < o.prob;
        const mult = hit ? (0.85 + rng() * 0.30) : (rng() * 0.12);   // calibrated: E[mult] = prob
        rev += o.net * mult;
      }
      runs.push(rev);
    }
    runs.sort((a, b) => a - b);
    const pct = (p) => runs[Math.min(runs.length - 1, Math.floor(p * runs.length))];
    return { p10: pct(0.1), p50: pct(0.5), p90: pct(0.9), p25: pct(0.25), p75: pct(0.75), hits: runs.filter(r => r >= D.META.ambition).length / runs.length, runs };
  }

  /* ---------------- commercial investment re-allocation ---------------- */
  // Response: attributed revenue r_i(x) = k_i * x^alpha_i, calibrated so r_i(m0) = m0 * roas_i.
  // Contribution profit = r_i(x) * margin_i - x. Maximise under total budget + guard-rails.
  function bucketResponse(b, x) {
    const k = b.roas * Math.pow(b.spend, 1 - b.alpha);
    return k * Math.pow(Math.max(1e-6, x), b.alpha);
  }
  function allocate(budget, opts) {
    opts = opts || {}; const floorPct = opts.floor === undefined ? 0.7 : opts.floor; const capPct = opts.cap === undefined ? 1.6 : opts.cap;
    const bs = D.INVEST_BUCKETS;
    const alloc = bs.map(b => ({ ...b, x: b.spend, lo: b.spend * floorPct, hi: b.spend * capPct }));
    // start from lower bounds scaled to budget, then water-fill by marginal profit
    const cur = bs.map(b => ({ ...b, x: b.spend }));
    const rev0 = cur.reduce((a, b) => a + bucketResponse(b, b.x), 0);
    const prof0 = cur.reduce((a, b) => a + bucketResponse(b, b.x) * b.margin - b.x, 0);

    function solve(budgetAmt) {
      const xs = alloc.map(b => ({ ...b, x: b.lo }));
      let used = xs.reduce((a, b) => a + b.x, 0);
      // scale up if minimums exceed the budget (proportionally toward floor)
      if (used > budgetAmt) { const k = budgetAmt / used; xs.forEach(b => { b.x = b.x * k; }); used = budgetAmt; }
      const step = 2; // $2M increments
      const marg = (b) => b.margin * b.alpha * bucketResponse(b, b.x) / b.x - 1; // d(profit)/d(x)
      let guard = 0;
      while (used < budgetAmt - 1e-6 && guard++ < 5000) {
        let bi = -1, bs2 = -Infinity;
        for (let i = 0; i < xs.length; i++) { if (xs[i].x >= xs[i].hi - 1e-6) continue; const s = marg(xs[i]); if (s > bs2) { bs2 = s; bi = i; } }
        if (bi < 0) break;
        const inc = Math.min(step, budgetAmt - used, xs[bi].hi - xs[bi].x);
        xs[bi].x += inc; used += inc;
      }
      const rev = xs.reduce((a, b) => a + bucketResponse(b, b.x), 0);
      const prof = xs.reduce((a, b) => a + bucketResponse(b, b.x) * b.margin - b.x, 0);
      return { xs, rev, prof, used };
    }
    const sol = solve(budget);
    const rows = sol.xs.map(b => {
      const oldRev = bucketResponse(b, b.spend), newRev = bucketResponse(b, b.x);
      return {
        id: b.id, category: b.category, region: b.region, spend0: b.spend, spend1: b.x, delta: b.x - b.spend,
        roas0: b.roas, roas1: newRev / Math.max(1e-6, b.x), margin: b.margin,
        rev0: oldRev, rev1: newRev, profit0: oldRev * b.margin - b.spend, profit1: newRev * b.margin - b.x,
        lo: b.lo, hi: b.hi,
      };
    }).sort((a, b) => b.delta - a.delta);
    const frontier = [];
    for (let bd = 1600; bd <= 3000; bd += 100) { const s2 = solve(bd); frontier.push({ budget: bd, profit: s2.prof, rev: s2.rev }); }
    return {
      budget, rows, frontier,
      current: { rev: rev0, profit: prof0 },
      recommended: { rev: sol.rev, profit: sol.prof },
      reallocated: rows.reduce((a, r) => a + Math.max(0, r.delta), 0),
      lift: sol.prof - prof0, liftRev: sol.rev - rev0,
    };
  }

  /* ------------------------- growth scenario model ------------------------- */
  // Indicative macro model, independent of the opportunity ledger (stated on the view).
  function scenario(p) {
    p = Object.assign({ price: 0, marketing: 0, dist: 0, launches: 0, comp: 35, cann: 12, elasticity: 1.55 }, p);
    const base = D.META.baseRevenue;
    const cm = 0.322;                  // group contribution margin after variable cost (weighted)
    const opProfit = D.META.opProfit;  // FY25 operating profit
    const cr = p.comp / 100;
    const price = p.price / 100;
    const realized = price * (1 - 0.55 * cr);
    const elas = -p.elasticity * (1 + 0.30 * cr);
    const volD = elas * realized;
    const priceRev = base * ((1 + realized) * (1 + volD) - 1);
    const priceContrib = base * realized * (1 + volD) * 0.9 + base * volD * cm * 0.5;

    const distRevFull = base * (p.dist / 100) * 0.55 * (1 - 0.30 * cr);
    const distInvest = Math.abs(p.dist) * 55; // $55M per point of numeric distribution
    const launchRevFull = p.launches * 24;    // $24M run-rate per launch
    const launchInvest = p.launches * 34;
    const mktRev = p.marketing >= 0 ? (2.55 * p.marketing - 0.0022 * p.marketing * p.marketing) : 2.55 * p.marketing * 0.9;
    const mktRevR = Math.max(0.1, mktRev);
    const cannBase = clamp((p.cann + (p.launches > 0 ? 10 : 0)) / 100, 0, 0.45);
    const growthRevFull = distRevFull + launchRevFull + mktRevR;
    const cannLoss = growthRevFull * cannBase;
    const compErosion = -base * 0.0035 * cr * (price > 0 ? 1 : 0.4);

    const rampY = (y, o) => y === 0 ? (0.45 + o) : y === 1 ? 1 : 1.02;
    const years = [];
    let cumContrib = 0, payback = null;
    const totalInvest = (p.marketing > 0 ? p.marketing : 0) + distInvest + launchInvest;
    for (let y = 0; y < 3; y++) {
      const f = rampY(y, 0.1);
      const rev = priceRev * (y === 0 ? 0.85 : 1) + (distRevFull + launchRevFull + mktRevR - cannLoss) * f + compErosion;
      const contrib = priceContrib * (y === 0 ? 0.85 : 1)
        + (distRevFull * 0.97 + launchRevFull * 0.94 + mktRevR * 0.96 - cannLoss * 0.95) * f * cm
        + (y === 0 ? 0 : mktRevR) * (cm - 0.75) * (y === 0 ? 0 : 1) // marketing cost flows through contribution
        + compErosion * cm * 0.6;
      // simpler: deduct marketing spend from contribution, spread over 3 years
      const mktCost = (p.marketing > 0 ? p.marketing : 0) * (y === 0 ? 0.5 : 0.25);
      const netContrib = contrib - (p.marketing > 0 ? mktCost : 0);
      cumContrib += netContrib;
      if (payback === null && cumContrib >= totalInvest && totalInvest > 0) payback = Math.round((y + 0.5) * 12);
      years.push({
        year: 'Y' + (y + 1), revenue: base + rev, incremental: rev, contribution: netContrib,
        opProfit: opProfit + netContrib, opMargin: (opProfit + netContrib) / (base + rev) * 100,
      });
    }
    const y3 = years[2];
    const totalRev3 = years.reduce((a, y) => a + y.incremental, 0);
    const totalContrib3 = years.reduce((a, y) => a + y.contribution, 0);
    if (payback === null) { const monthly = y3.contribution / 12; payback = monthly > 0 ? Math.min(60, Math.round(36 + Math.max(0, (totalInvest - cumContrib)) / monthly)) : 60; }
    // driver decomposition (year-3 run-rate)
    const drivers = [
      { label: 'Pricing', value: priceRev * 0.85 + priceRev * 0.15 },
      { label: 'Distribution', value: distRevFull * 1.1 },
      { label: 'Innovation', value: launchRevFull * 1.1 },
      { label: 'Marketing', value: mktRevR * 1.1 },
      { label: 'Cannibalisation', value: -cannLoss * 1.1 },
      { label: 'Competitive erosion', value: compErosion },
    ];
    return {
      params: p, years, drivers, payback, totalInvest, totalRev3, totalContrib3,
      exit: { incremental: y3.incremental, revenue: y3.revenue, opMargin: y3.opMargin, contribution: y3.contribution },
      priceRevenue: priceRev, distRevenue: distRevFull, launchRevenue: launchRevFull, mktRevenue: mktRevR, cannLoss, compErosion,
    };
  }

  /* -------------------- quick single-lever price curve -------------------- */
  function priceCurve(p) {
    const out = []; for (let d = -5; d <= 8; d += 0.5) { const s = scenario(Object.assign({}, p, { price: d })); out.push({ d, rev: s.years[2].incremental, contrib: s.years[2].contribution }); }
    return out;
  }

  /* --------------------------- summary roll-ups --------------------------- */
  function dataSummary() {
    const t = D.DIAG;
    return {
      gross: t.grossSum, cann: t.cannSum, postCann: t.grossSum - t.cannSum, overlap: t.overlapSum, net: t.netSum, pw: t.pwSum,
      headroom: t.headroomSum, util: t.netSum / t.headroomSum, overlapPct: t.overlapSum / (t.grossSum - t.cannSum),
      invest: OPP.filter(o => o.active).reduce((a, o) => a + o.invest, 0),
      active: OPP.filter(o => o.active).length, total: OPP.length,
    };
  }

  GI.engine = {
    rampAt, metrics, optimize, bindingConstraints, monteCarlo, allocate, scenario, priceCurve,
    dataSummary, DEFAULT_CONSTRAINTS, bucketResponse,
  };
  if (typeof module !== 'undefined') module.exports = GI;
})();
