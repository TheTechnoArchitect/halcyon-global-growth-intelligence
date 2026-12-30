require('./src/data.js'); require('./src/engine.js');
const GI=globalThis.GI, E=GI.engine, D=GI.data;
const fmt=(x)=> (x/1000).toFixed(2)+'B';
console.log('SUMMARY', JSON.stringify(Object.fromEntries(Object.entries(E.dataSummary()).map(([k,v])=>[k, Math.round(v*100)/100]))));
for (const cap of [600,800,1000,1200,1500]) {
  const t0=Date.now();
  const r = E.optimize(Object.assign({}, E.DEFAULT_CONSTRAINTS, {capital:cap}));
  const m=r.m;
  console.log(`cap=${cap} n=${m.n} invest=${fmt(m.invest)} net=${fmt(m.net)} pw=${fmt(m.pw)} margin=${(m.margin*100).toFixed(1)}% risk=${(m.risk*100).toFixed(1)}% ramp=${m.avgRamp.toFixed(1)} maxReg=${(m.maxRegionShare*100).toFixed(1)}% profit3=${fmt(m.profit3)} pwProfit3=${fmt(m.pwProfit3)} payback=${m.paybackM} feasible=${r.feasible} shortfall=${r.shortfall.toFixed(0)} ms=${Date.now()-t0}`);
}
const def = E.optimize(E.DEFAULT_CONSTRAINTS);
console.log('\nDEFAULT PORTFOLIO levers:'); GI.data.LEVER_KEYS.forEach(k=>{const l=def.m.levers[k]; if(l.n) console.log('  ',k.padEnd(13), l.n, fmt(l.rev), 'inv', fmt(l.invest));});
console.log('regions:', GI.data.REGIONS.map(r=>r.id+':'+fmt(def.m.regions[r.id].rev)).join(' '));
const mc = E.monteCarlo(def.ids, 400); console.log('MC', 'p10',fmt(mc.p10),'p50',fmt(mc.p50),'p90',fmt(mc.p90),'hit',(mc.hits*100).toFixed(0)+'%');
// infeasible test
const inf = E.optimize(Object.assign({}, E.DEFAULT_CONSTRAINTS, {capital:300, target:1000}));
console.log('\nINFEASIBLE test cap=300 target=1000:', 'feasible',inf.feasible,'maxRev',inf.maxRevenue&&fmt(inf.maxRevenue),'shortfall',inf.shortfall.toFixed(0), 'binding', JSON.stringify(inf.binding&&inf.binding.map(b=>[b.key, Math.round(b.gain)])));
const t1=Date.now(); const al=E.allocate(2400,{}); console.log('\nALLOCATE ms',Date.now()-t1,'current',fmt(al.current.rev),fmt(al.current.profit),'rec',fmt(al.recommended.rev),fmt(al.recommended.profit),'lift',(al.lift).toFixed(0),'realloc',al.reallocated.toFixed(0));
console.log(' top shifts:', al.rows.slice(0,5).map(r=>r.id+' '+r.delta.toFixed(0)+' roas '+r.roas0+'->'+r.roas1.toFixed(2)).join(' | '));
console.log(' bottom:', al.rows.slice(-4).map(r=>r.id+' '+r.delta.toFixed(0)+' roas '+r.roas0+'->'+r.roas1.toFixed(2)).join(' | '));
const sc=E.scenario({price:2, marketing:150, dist:3, launches:5, comp:35, cann:12});
console.log('\nSCENARIO', sc.years.map(y=>`${y.year} rev ${fmt(y.revenue)} inc ${y.incremental.toFixed(0)} opM ${y.opMargin.toFixed(1)}`).join(' | '), 'payback', sc.payback);
