/* =========================================================================
   Growth Intelligence — synthetic enterprise data model
   Halcyon Consumer Group (HCG) · FY2025 baseline · all figures in US$ millions
   Deterministic (seeded) so every session reconciles identically.
   ========================================================================= */
(function () {
  const GI = (typeof window !== 'undefined' ? (window.GI = window.GI || {}) : (globalThis.GI = globalThis.GI || {}));
  if (GI.data) return;

  /* ------------------------------ RNG ------------------------------ */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let _r = mulberry32(20261130);
  const rnd = () => _r();
  const rr = (a, b) => a + (b - a) * _r();
  const ri = (a, b) => Math.floor(rr(a, b + 1));
  const pick = (arr) => arr[Math.floor(_r() * arr.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const gauss = () => (_r() + _r() + _r() - 1.5) / 0.5; // ~N(0, ~0.7)
  const round = (x, d) => { const p = Math.pow(10, d === undefined ? 1 : d); return Math.round(x * p) / p; };
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(_r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
  function normalizeTo(obj, total) { // scale values so they sum to total; fix residual on the largest
    const keys = Object.keys(obj); const s = keys.reduce((a, k) => a + obj[k], 0);
    const out = {}; keys.forEach(k => { out[k] = obj[k] / s * total; });
    return out;
  }

  /* ---------------------------- CONSTANTS ---------------------------- */
  const BASE_REVENUE = 36000;   // $M
  const AMBITION = 1000;        // $M incremental annual revenue by month 36
  const COMM_INVEST = 2400;     // $M annual commercial & marketing investment
  const META = {
    company: 'Halcyon Consumer Group', short: 'Halcyon', ticker: 'HCG', fy: 'FY2025', currency: 'USD',
    baseRevenue: BASE_REVENUE, ambition: AMBITION, commInvest: COMM_INVEST,
    brands: 28, categories: 6, countries: 75, productLines: 320, retailPartners: 18000,
    opMargin: 18.4, opProfit: round(BASE_REVENUE * 0.184, 0),
    marginTarget: 18.4,
    horizonMonths: 36, horizonQuarters: 12,
    generated: '2026-12-30',
  };

  const REGIONS = [
    { id: 'NA', name: 'North America', share: 32.0, growth: 3.1, cov: 84, prem: 38, ecom: 22, shareIdx: 0.188, color: '#6C8CFF' },
    { id: 'EUR', name: 'Europe', share: 24.0, growth: 2.7, cov: 79, prem: 34, ecom: 17, shareIdx: 0.150, color: '#58C4B0' },
    { id: 'APAC', name: 'Asia-Pacific', share: 16.0, growth: 6.3, cov: 62, prem: 27, ecom: 21, shareIdx: 0.096, color: '#D9A441' },
    { id: 'GC', name: 'Greater China', share: 12.0, growth: 5.2, cov: 57, prem: 42, ecom: 34, shareIdx: 0.066, color: '#E0698A' },
    { id: 'LATAM', name: 'Latin America', share: 9.0, growth: 5.9, cov: 54, prem: 19, ecom: 12, shareIdx: 0.106, color: '#A78BFA' },
    { id: 'AME', name: 'Africa & Middle East', share: 7.0, growth: 6.7, cov: 47, prem: 17, ecom: 7, shareIdx: 0.086, color: '#7DD3FC' },
  ];

  // [ISO, name, region, weight within region, marketGrowthAdj, coverageAdj, priceIndexAdj]
  const COUNTRY_DEF = [
    ['USA', 'United States', 'NA', 93.9], ['CAN', 'Canada', 'NA', 5.65], ['PRI', 'Puerto Rico', 'NA', 0.45],
    ['MEX', 'Mexico', 'LATAM', 32.2], ['BRA', 'Brazil', 'LATAM', 31.4], ['COL', 'Colombia', 'LATAM', 7.4],
    ['CHL', 'Chile', 'LATAM', 5.9], ['PER', 'Peru', 'LATAM', 5.2], ['ARG', 'Argentina', 'LATAM', 4.6],
    ['ECU', 'Ecuador', 'LATAM', 2.5], ['GTM', 'Guatemala', 'LATAM', 2.2], ['DOM', 'Dominican Republic', 'LATAM', 1.9],
    ['CRI', 'Costa Rica', 'LATAM', 1.5], ['PAN', 'Panama', 'LATAM', 1.2], ['URY', 'Uruguay', 'LATAM', 1.1],
    ['PRY', 'Paraguay', 'LATAM', 0.9], ['BOL', 'Bolivia', 'LATAM', 0.8], ['HND', 'Honduras', 'LATAM', 0.9],
    ['GBR', 'United Kingdom', 'EUR', 16.0], ['DEU', 'Germany', 'EUR', 15.6], ['FRA', 'France', 'EUR', 12.4],
    ['ITA', 'Italy', 'EUR', 8.8], ['ESP', 'Spain', 'EUR', 7.0], ['NLD', 'Netherlands', 'EUR', 4.8],
    ['BEL', 'Belgium', 'EUR', 3.8], ['POL', 'Poland', 'EUR', 4.1], ['SWE', 'Sweden', 'EUR', 3.1],
    ['NOR', 'Norway', 'EUR', 2.1], ['DNK', 'Denmark', 'EUR', 2.4], ['FIN', 'Finland', 'EUR', 1.7],
    ['AUT', 'Austria', 'EUR', 2.7], ['CHE', 'Switzerland', 'EUR', 3.4], ['PRT', 'Portugal', 'EUR', 2.2],
    ['IRL', 'Ireland', 'EUR', 1.9], ['CZE', 'Czech Republic', 'EUR', 2.3], ['GRC', 'Greece', 'EUR', 1.6],
    ['ROU', 'Romania', 'EUR', 1.9], ['HUN', 'Hungary', 'EUR', 1.4], ['UKR', 'Ukraine', 'EUR', 1.2],
    ['BGR', 'Bulgaria', 'EUR', 0.9],
    ['JPN', 'Japan', 'APAC', 27.0], ['KOR', 'South Korea', 'APAC', 11.3], ['AUS', 'Australia', 'APAC', 10.3],
    ['IND', 'India', 'APAC', 15.8], ['IDN', 'Indonesia', 'APAC', 6.4], ['PHL', 'Philippines', 'APAC', 4.9],
    ['THA', 'Thailand', 'APAC', 5.4], ['VNM', 'Vietnam', 'APAC', 4.4], ['MYS', 'Malaysia', 'APAC', 3.3],
    ['SGP', 'Singapore', 'APAC', 2.2], ['NZL', 'New Zealand', 'APAC', 2.0], ['BGD', 'Bangladesh', 'APAC', 3.1],
    ['LKA', 'Sri Lanka', 'APAC', 2.1],
    ['CHN', 'China', 'GC', 86.5], ['TWN', 'Taiwan', 'GC', 9.5], ['HKG', 'Hong Kong', 'GC', 3.0], ['MAC', 'Macau', 'GC', 1.0],
    ['ZAF', 'South Africa', 'AME', 18.6], ['NGA', 'Nigeria', 'AME', 13.2], ['EGY', 'Egypt', 'AME', 11.7],
    ['SAU', 'Saudi Arabia', 'AME', 13.7], ['ARE', 'United Arab Emirates', 'AME', 8.8], ['TUR', 'Turkey', 'AME', 9.8],
    ['ISR', 'Israel', 'AME', 2.9], ['MAR', 'Morocco', 'AME', 4.4], ['KEN', 'Kenya', 'AME', 2.7],
    ['DZA', 'Algeria', 'AME', 2.4], ['GHA', 'Ghana', 'AME', 1.8], ['JOR', 'Jordan', 'AME', 1.4],
    ['KWT', 'Kuwait', 'AME', 2.4], ['QAT', 'Qatar', 'AME', 1.6], ['OMN', 'Oman', 'AME', 1.4],
    ['TUN', 'Tunisia', 'AME', 1.1], ['ETH', 'Ethiopia', 'AME', 1.2], ['CIV', 'Ivory Coast', 'AME', 1.3],
  ];

  const CITIES = {
    IND: ['Mumbai', 'Delhi NCR', 'Bengaluru', 'Hyderabad', 'Pune', 'Tier-2 cities'],
    IDN: ['Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Tier-2 cities'],
    VNM: ['Ho Chi Minh City', 'Hanoi', 'Da Nang', 'Tier-2 cities'],
    PHL: ['Metro Manila', 'Cebu', 'Davao', 'Tier-2 cities'],
    THA: ['Bangkok', 'Chiang Mai', 'Tier-2 cities'],
    CHN: ['Shanghai', 'Beijing', 'Shenzhen', 'Chengdu', 'Lower-tier cities'],
    BRA: ['São Paulo', 'Rio de Janeiro', 'Belo Horizonte', 'Recife', 'Tier-2 cities'],
    MEX: ['Mexico City', 'Monterrey', 'Guadalajara', 'Puebla', 'Tier-2 cities'],
    COL: ['Bogotá', 'Medellín', 'Cali', 'Barranquilla'],
    PER: ['Lima', 'Arequipa', 'Trujillo'],
    CHL: ['Santiago', 'Valparaíso', 'Concepción'],
    ARG: ['Buenos Aires', 'Córdoba', 'Rosario'],
    NGA: ['Lagos', 'Abuja', 'Kano', 'Port Harcourt'],
    KEN: ['Nairobi', 'Mombasa', 'Kisumu'],
    EGY: ['Cairo', 'Alexandria', 'Giza'],
    SAU: ['Riyadh', 'Jeddah', 'Dammam'],
    ARE: ['Dubai', 'Abu Dhabi', 'Sharjah'],
    ZAF: ['Johannesburg', 'Cape Town', 'Durban'],
    TUR: ['Istanbul', 'Ankara', 'Izmir'],
    MAR: ['Casablanca', 'Rabat', 'Marrakesh'],
    GHA: ['Accra', 'Kumasi'],
    POL: ['Warsaw', 'Kraków', 'Wrocław'],
    ROU: ['Bucharest', 'Cluj-Napoca'],
    UKR: ['Kyiv', 'Lviv', 'Odesa'],
    GBR: ['London', 'Manchester', 'Birmingham', 'Leeds'],
    DEU: ['Berlin', 'Munich', 'Hamburg', 'Frankfurt'],
    FRA: ['Paris', 'Lyon', 'Marseille'],
    JPN: ['Tokyo', 'Osaka', 'Nagoya', 'Fukuoka'],
    KOR: ['Seoul', 'Busan', 'Incheon'],
    AUS: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'],
    USA: ['New York', 'Los Angeles', 'Chicago', 'Dallas', 'Atlanta'],
  };

  const CATEGORIES = [
    { id: 'beauty', name: 'Beauty & Personal Care', short: 'Beauty', w: 22, gm: 0.62, cm: 0.37, spendW: 20, color: '#E0698A' },
    { id: 'home', name: 'Home & Fabric Care', short: 'Home Care', w: 19, gm: 0.44, cm: 0.27, spendW: 15, color: '#58C4B0' },
    { id: 'snacks', name: 'Snacks & Confectionery', short: 'Snacks', w: 18, gm: 0.47, cm: 0.30, spendW: 18, color: '#D9A441' },
    { id: 'bev', name: 'Beverages', short: 'Beverages', w: 16, gm: 0.53, cm: 0.34, spendW: 19, color: '#6C8CFF' },
    { id: 'health', name: 'Health & Nutrition', short: 'Health', w: 14, gm: 0.55, cm: 0.36, spendW: 13, color: '#A78BFA' },
    { id: 'pet', name: 'Pet Care', short: 'Pet Care', w: 11, gm: 0.45, cm: 0.28, spendW: 15, color: '#7DD3FC' },
  ];

  // name, category, tier, weight in category, priceIndex, innovIndex, affinity {NA,EUR,APAC,GC,LATAM,AME}
  const BRAND_DEF = [
    ['Lumière', 'beauty', 'Premium', 28, 1.22, 82, { NA: 1.25, EUR: 1.25, APAC: 1.15, GC: 1.35, LATAM: 0.75, AME: 0.60 }],
    ['Velour', 'beauty', 'Core', 24, 1.00, 64, { NA: 1.00, EUR: 1.05, APAC: 1.00, GC: 0.90, LATAM: 1.05, AME: 1.00 }],
    ['Aria', 'beauty', 'Premium', 16, 1.30, 58, { NA: 1.10, EUR: 1.25, APAC: 0.90, GC: 0.85, LATAM: 0.95, AME: 1.10 }],
    ['Dermalis', 'beauty', 'Clinical', 18, 1.18, 88, { NA: 1.30, EUR: 1.25, APAC: 0.95, GC: 1.45, LATAM: 0.55, AME: 0.45 }],
    ['Ivory Bloom', 'beauty', 'Value', 14, 0.82, 42, { NA: 0.70, EUR: 0.70, APAC: 1.30, GC: 0.80, LATAM: 1.35, AME: 1.40 }],
    ['Brightwash', 'home', 'Core', 30, 0.98, 66, { NA: 1.00, EUR: 1.00, APAC: 1.05, GC: 0.95, LATAM: 1.05, AME: 1.05 }],
    ['ClearRinse', 'home', 'Core', 18, 1.00, 60, { NA: 1.00, EUR: 1.00, APAC: 1.00, GC: 1.00, LATAM: 1.00, AME: 1.00 }],
    ['PureHome', 'home', 'Core', 20, 1.02, 62, { NA: 1.10, EUR: 1.05, APAC: 0.95, GC: 1.05, LATAM: 0.90, AME: 0.85 }],
    ['Softlinen', 'home', 'Core', 17, 1.05, 55, { NA: 1.05, EUR: 1.10, APAC: 0.85, GC: 0.90, LATAM: 0.95, AME: 0.95 }],
    ['EcoNest', 'home', 'Premium', 15, 1.16, 84, { NA: 1.15, EUR: 1.35, APAC: 0.85, GC: 0.75, LATAM: 0.55, AME: 0.50 }],
    ['Kracq', 'snacks', 'Core', 26, 0.96, 64, { NA: 1.00, EUR: 1.05, APAC: 1.05, GC: 0.95, LATAM: 1.05, AME: 1.00 }],
    ['Cocoa Vale', 'snacks', 'Premium', 22, 1.20, 78, { NA: 1.15, EUR: 1.20, APAC: 0.95, GC: 1.20, LATAM: 0.80, AME: 0.70 }],
    ['Crunch & Co', 'snacks', 'Core', 18, 1.04, 72, { NA: 1.20, EUR: 1.05, APAC: 0.90, GC: 0.85, LATAM: 0.85, AME: 0.75 }],
    ['Brix', 'snacks', 'Value', 20, 0.84, 48, { NA: 0.80, EUR: 0.85, APAC: 1.20, GC: 0.90, LATAM: 1.30, AME: 1.35 }],
    ['Zesty', 'snacks', 'Core', 14, 0.95, 68, { NA: 0.70, EUR: 0.75, APAC: 1.30, GC: 0.95, LATAM: 1.20, AME: 1.25 }],
    ['Volt', 'bev', 'Core', 24, 1.05, 80, { NA: 1.20, EUR: 1.05, APAC: 1.05, GC: 0.85, LATAM: 1.00, AME: 0.85 }],
    ['AquaPura', 'bev', 'Value', 22, 0.86, 45, { NA: 0.90, EUR: 0.95, APAC: 1.15, GC: 0.95, LATAM: 1.20, AME: 1.30 }],
    ['Kaffe & Co', 'bev', 'Premium', 20, 1.18, 74, { NA: 1.15, EUR: 1.25, APAC: 0.95, GC: 1.05, LATAM: 0.85, AME: 0.80 }],
    ['Tropico', 'bev', 'Core', 18, 0.98, 58, { NA: 0.85, EUR: 0.85, APAC: 1.15, GC: 0.90, LATAM: 1.30, AME: 1.25 }],
    ['Ember', 'bev', 'Core', 16, 1.06, 66, { NA: 0.95, EUR: 1.10, APAC: 1.10, GC: 1.15, LATAM: 0.90, AME: 1.05 }],
    ['Vitalis', 'health', 'Core', 34, 1.02, 68, { NA: 1.10, EUR: 1.05, APAC: 0.95, GC: 1.10, LATAM: 0.95, AME: 0.90 }],
    ['Nova Nutrition', 'health', 'Premium', 22, 1.14, 86, { NA: 1.20, EUR: 1.15, APAC: 0.95, GC: 0.90, LATAM: 0.75, AME: 0.65 }],
    ['GrowWell', 'health', 'Core', 20, 0.98, 60, { NA: 1.00, EUR: 1.00, APAC: 1.10, GC: 0.95, LATAM: 1.10, AME: 1.15 }],
    ['Calm', 'health', 'Premium', 24, 1.16, 90, { NA: 1.15, EUR: 1.15, APAC: 1.00, GC: 0.90, LATAM: 0.70, AME: 0.65 }],
    ['FetchWell', 'pet', 'Core', 42, 1.00, 70, { NA: 1.10, EUR: 1.10, APAC: 0.95, GC: 0.80, LATAM: 1.00, AME: 0.90 }],
    ['Purr', 'pet', 'Core', 34, 0.98, 66, { NA: 1.05, EUR: 1.05, APAC: 0.95, GC: 0.85, LATAM: 1.05, AME: 0.95 }],
    ['Tailwag', 'pet', 'Value', 14, 0.88, 54, { NA: 0.85, EUR: 0.85, APAC: 1.10, GC: 1.00, LATAM: 1.20, AME: 1.30 }],
    ['PetSpa', 'pet', 'Premium', 10, 1.24, 82, { NA: 1.20, EUR: 1.20, APAC: 0.80, GC: 1.10, LATAM: 0.55, AME: 0.55 }],
  ];

  // competitor share of the *non-HCG* remainder of each category (weights, normalized later)
  const COMPETITORS = [
    { id: 'solstice', name: 'Solstice Group', hq: 'Cincinnati, US', priceIdx: 1.04, innov: 74, note: 'Scale leader in home & beverages; slow in premium beauty.' },
    { id: 'kerrigan', name: 'Kerrigan & Vale', hq: 'London, UK', priceIdx: 1.12, innov: 81, note: 'Premium portfolio; heavy exposure to European modern retail.' },
    { id: 'nordlys', name: 'Nordlys', hq: 'Copenhagen, DK', priceIdx: 1.08, innov: 69, note: 'Pet and health specialist; retreating from marginal markets.' },
    { id: 'brightwell', name: 'Brightwell Foods', hq: 'Toronto, CA', priceIdx: 0.93, innov: 58, note: 'Value player in snacks and beverages; thin innovation pipeline.' },
    { id: 'aster', name: 'Aster & Mercer', hq: 'New York, US', priceIdx: 1.28, innov: 86, note: 'Prestige beauty challenger; strong in China travel retail.' },
    { id: 'regional', name: 'Regional Champions', hq: 'Various', priceIdx: 0.90, innov: 52, note: 'Fragmented local players; strongest in traditional trade.' },
  ];
  const COMPETITOR_WEIGHTS = { // weight of remainder by category
    beauty: { solstice: 25.2, kerrigan: 19.2, nordlys: 13.0, brightwell: 9.1, aster: 16.0, regional: 17.5 },
    home: { solstice: 24.5, kerrigan: 18.7, nordlys: 11.9, brightwell: 11.8, aster: 7.7, regional: 25.4 },
    snacks: { solstice: 22.0, kerrigan: 17.7, nordlys: 10.2, brightwell: 19.8, aster: 9.2, regional: 21.1 },
    bev: { solstice: 27.5, kerrigan: 16.1, nordlys: 9.9, brightwell: 15.7, aster: 11.4, regional: 19.4 },
    health: { solstice: 17.9, kerrigan: 21.7, nordlys: 12.3, brightwell: 13.2, aster: 12.0, regional: 22.9 },
    pet: { solstice: 22.1, kerrigan: 15.1, nordlys: 19.9, brightwell: 10.4, aster: 7.5, regional: 25.0 },
  };
  // share trajectory (2021 -> 2025) direction in pp per year (HCG share in category)
  const COMP_TRAJECTORY = { // annual share change incl. HCG
    beauty: { hcg: 0.35, solstice: -0.20, kerrigan: -0.15, nordlys: -0.10, brightwell: -0.15, aster: 0.45, regional: -0.20 },
    home: { hcg: 0.15, solstice: 0.10, kerrigan: -0.10, nordlys: -0.25, brightwell: -0.05, aster: 0.05, regional: 0.10 },
    snacks: { hcg: 0.25, solstice: -0.10, kerrigan: -0.05, nordlys: -0.10, brightwell: 0.30, aster: 0.10, regional: -0.40 },
    bev: { hcg: 0.10, solstice: 0.20, kerrigan: -0.10, nordlys: -0.20, brightwell: 0.15, aster: 0.25, regional: -0.40 },
    health: { hcg: 0.55, solstice: -0.15, kerrigan: 0.10, nordlys: -0.20, brightwell: -0.10, aster: 0.20, regional: -0.40 },
    pet: { hcg: 0.40, solstice: 0.15, kerrigan: -0.05, nordlys: -0.55, brightwell: -0.10, aster: -0.05, regional: 0.20 },
  };

  const CHANNELS = [
    { id: 'modern', name: 'Modern Retail', share: 27, cm: 0.26, growth: 3.2, color: '#6C8CFF' },
    { id: 'trade', name: 'Traditional Trade', share: 18, cm: 0.22, growth: 1.4, color: '#8B93A1' },
    { id: 'ecom', name: 'E-commerce', share: 15, cm: 0.17, growth: 14.5, color: '#D9A441' },
    { id: 'discount', name: 'Discounters & Club', share: 12, cm: 0.19, growth: 7.0, color: '#E0698A' },
    { id: 'pharm', name: 'Pharmacy & Drug', share: 10, cm: 0.31, growth: 4.2, color: '#58C4B0' },
    { id: 'dtc', name: 'Direct-to-Consumer', share: 6, cm: 0.38, growth: 18.0, color: '#A78BFA' },
    { id: 'conv', name: 'Convenience', share: 12, cm: 0.24, growth: 2.1, color: '#7DD3FC' },
  ];
  const CHANNEL_MIX = { // region × channel weights
    NA: { modern: 30, trade: 5, ecom: 22, discount: 20, pharm: 9, dtc: 7, conv: 7 },
    EUR: { modern: 34, trade: 9, ecom: 17, discount: 18, pharm: 11, dtc: 5, conv: 6 },
    APAC: { modern: 27, trade: 33, ecom: 19, discount: 5, pharm: 8, dtc: 3, conv: 5 },
    GC: { modern: 30, trade: 30, ecom: 29, discount: 4, pharm: 3, dtc: 1, conv: 3 },
    LATAM: { modern: 30, trade: 41, ecom: 12, discount: 5, pharm: 8, dtc: 1, conv: 3 },
    AME: { modern: 22, trade: 47, ecom: 8, discount: 3, pharm: 9, dtc: 1, conv: 10 },
  };

  const TRENDS = [
    { id: 't1', name: 'Protein-forward snacking', cat: 'snacks', momentum: 92, cagr: 18.4, pool: 3600, affinity: 0.55, signal: 'Search interest +34% YoY; 41% of 18–34s bought a high-protein snack last month.', color: '#D9A441' },
    { id: 't2', name: 'Clean-label home care', cat: 'home', momentum: 78, cagr: 12.1, pool: 2900, affinity: 0.42, signal: '68% of buyers say "free-from" claims influence purchase; refill adoption up 19%.', color: '#58C4B0' },
    { id: 't3', name: 'Pet humanisation & fresh food', cat: 'pet', momentum: 85, cagr: 15.6, pool: 2200, affinity: 0.48, signal: 'Fresh & raw pet food growing 3× the category; vet-channel recommendations rising.', color: '#7DD3FC' },
    { id: 't4', name: 'Sleep, calm & mood nutrition', cat: 'health', momentum: 81, cagr: 14.2, pool: 1900, affinity: 0.40, signal: 'Magnesium & sleep supplements +47% online; 1 in 3 adults report poor sleep.', color: '#A78BFA' },
    { id: 't5', name: 'Value & small-format packs', cat: 'snacks', momentum: 74, cagr: 9.4, pool: 5600, affinity: 0.50, signal: 'Unit-dose & ₹5/$1 price points outgrowing packs by 2.4× in emerging markets.', color: '#E0698A' },
    { id: 't6', name: 'Sustainable & refill formats', cat: 'beauty', momentum: 69, cagr: 11.8, pool: 2400, affinity: 0.38, signal: 'Refill stations in 22% of European beauty doors; 57% of Gen Z prefer refillable.', color: '#6C8CFF' },
    { id: 't7', name: 'Functional energy & focus', cat: 'bev', momentum: 88, cagr: 16.2, pool: 3100, affinity: 0.52, signal: 'Functional energy launches +38%; 25–40 age cohort the fastest-growing buyer group.', color: '#D9A441' },
    { id: 't8', name: 'Derma-led clinical skincare', cat: 'beauty', momentum: 76, cagr: 13.3, pool: 2700, affinity: 0.45, signal: 'Dermatologist-recommended brands growing 2.1× mass skincare in Asia.', color: '#E0698A' },
  ];

  const SEGMENTS = [
    { id: 's1', name: 'Premium Urban Families', pop: 13, spendIdx: 1.55, penetration: 34, unmet: 62, need: 'Convenience without compromising on quality', affinity: 'premium, e-commerce, subscription' },
    { id: 's2', name: 'Health-Conscious Professionals', pop: 11, spendIdx: 1.42, penetration: 28, unmet: 71, need: 'Functional nutrition that fits a desk-bound day', affinity: 'functional, protein, clean-label' },
    { id: 's3', name: 'Value-Driven Households', pop: 24, spendIdx: 0.72, penetration: 58, unmet: 44, need: 'Reliable quality at opening price points', affinity: 'small formats, traditional trade' },
    { id: 's4', name: 'Gen Z Digital Natives', pop: 16, spendIdx: 0.95, penetration: 22, unmet: 68, need: 'Discovery-led brands with values and social proof', affinity: 'derma, refill, DTC' },
    { id: 's5', name: 'Eco-Conscious Shoppers', pop: 9, spendIdx: 1.18, penetration: 17, unmet: 74, need: 'Circular packaging and transparent sourcing', affinity: 'refill, clean-label, home care' },
    { id: 's6', name: 'Aging Wellness Seekers', pop: 14, spendIdx: 1.10, penetration: 31, unmet: 66, need: 'Accessible nutrition for mobility, sleep and immunity', affinity: 'calm, vitamins, pharmacy' },
    { id: 's7', name: 'Emerging-Market Aspirers', pop: 13, spendIdx: 0.68, penetration: 19, unmet: 77, need: 'Premium badges in affordable formats', affinity: 'sachets, e-commerce, affordability' },
  ];

  /* ------------------------- BUILD COUNTRIES ------------------------- */
  const regionRev = {}; REGIONS.forEach(r => regionRev[r.id] = BASE_REVENUE * r.share / 100);
  const regionMeta = {}; REGIONS.forEach(r => regionMeta[r.id] = r);

  const countryWeightsByRegion = {};
  COUNTRY_DEF.forEach(c => { (countryWeightsByRegion[c[2]] = countryWeightsByRegion[c[2]] || {})[c[0]] = c[3]; });

  const countries = COUNTRY_DEF.map(([iso, name, reg, w], idx) => {
    const R = regionMeta[reg];
    const scale = regionRev[reg] / Object.values(countryWeightsByRegion[reg]).reduce((a, b) => a + b, 0);
    const revenue = w * scale;
    const isBig = w / Object.values(countryWeightsByRegion[reg]).reduce((a, b) => a + b, 0) > 0.03;
    const growth = clamp(R.growth + gauss() * 0.55 + (isBig ? 0 : 0.4), 1.2, 11.5);
    const coverage = clamp(R.cov + gauss() * 7, 26, 95);
    const priceIdx = clamp(0.97 + gauss() * 0.055 + (['CHE', 'NOR', 'DNK', 'JPN', 'AUS', 'USA', 'GBR'].includes(iso) ? 0.05 : 0) - (['IND', 'VNM', 'IDN', 'NGA', 'KEN', 'EGY', 'PHL', 'BGD'].includes(iso) ? 0.05 : 0), 0.84, 1.16);
    const prem = clamp(R.prem + gauss() * 6, 9, 55);
    const ecom = clamp(R.ecom + gauss() * 4 + (isBig ? 1.5 : -1), 3, 42);
    const urban = clamp((reg === 'NA' || reg === 'EUR' ? 78 : reg === 'GC' ? 66 : reg === 'LATAM' ? 79 : reg === 'AME' ? 55 : 48) + gauss() * 6, 30, 94);
    const channels = normalizeTo(CHANNEL_MIX[reg], 100);
    return {
      id: iso, name, region: reg, revenue, growth, coverage, cov: coverage / 100, priceIdx, prem, ecom, urban,
      channels, cities: CITIES[iso] || [],
      households: round(revenue * 1000 / (900 + rr(0, 700)), 1), // indicative, '000s households
      retailPartners: Math.max(12, Math.round(revenue * rr(7, 12))),
    };
  });
  // fix country revenue rounding: rescale within region so each region sums exactly to regionRev
  REGIONS.forEach(R => {
    const cs = countries.filter(c => c.region === R.id);
    const s = cs.reduce((a, c) => a + c.revenue, 0); const k = regionRev[R.id] / s;
    cs.forEach(c => { c.revenue *= k; });
  });

  /* --------------------- BRANDS & BRAND×COUNTRY --------------------- */
  const brands = BRAND_DEF.map(([name, cat, tier, w, priceIdx, innov, aff], i) => {
    const C = CATEGORIES.find(c => c.id === cat);
    const catBrands = BRAND_DEF.filter(b => b[1] === cat);
    const wsum = catBrands.reduce((a, b) => a + b[3], 0);
    const tierAdj = tier === 'Premium' || tier === 'Clinical' ? 0.035 : tier === 'Value' ? -0.045 : 0;
    return {
      id: 'b' + (i + 1), name, category: cat, tier, weight: w / wsum,
      revenue: (BASE_REVENUE * C.w / 100) * (w / wsum),
      priceIdx, innov, affinity: aff,
      margin: clamp(C.cm + tierAdj + gauss() * 0.012, 0.16, 0.48),
      gm: clamp(C.gm + tierAdj + gauss() * 0.015, 0.34, 0.72),
    };
  });
  // exact category totals for brands
  CATEGORIES.forEach(C => {
    const bs = brands.filter(b => b.category === C.id); const target = BASE_REVENUE * C.w / 100;
    const s = bs.reduce((a, b) => a + b.revenue, 0);
    bs.forEach(b => { b.revenue *= target / s; });
    C.revenue = target;
    C.brandIds = bs.map(b => b.id);
  });

  // IPF: brand × country matrix matching brand totals and country totals
  const brandCountry = {}; // bc[brandId][countryId] = revenue
  brands.forEach(b => { brandCountry[b.id] = {}; });
  const M = brands.map(b => countries.map(c => Math.max(0.01, b.weight * b.affinity[c.region] * (1 + 0.35 * gauss()))));
  const bR = brands.map(b => b.revenue), cR = countries.map(c => c.revenue);
  for (let it = 0; it < 60; it++) {
    // rows
    for (let i = 0; i < brands.length; i++) {
      let s = 0; for (let j = 0; j < countries.length; j++) s += M[i][j];
      const k = bR[i] / s; for (let j = 0; j < countries.length; j++) M[i][j] *= k;
    }
    // cols
    for (let j = 0; j < countries.length; j++) {
      let s = 0; for (let i = 0; i < brands.length; i++) s += M[i][j];
      const k = cR[j] / s; for (let i = 0; i < brands.length; i++) M[i][j] *= k;
    }
  }
  brands.forEach((b, i) => countries.forEach((c, j) => { brandCountry[b.id][c.id] = M[i][j]; }));

  // country × category matrix from brands
  const countryCategory = {}; // cc[countryId][catId]
  countries.forEach(c => {
    countryCategory[c.id] = {};
    CATEGORIES.forEach(C => {
      countryCategory[c.id][C.id] = brands.filter(b => b.category === C.id).reduce((a, b) => a + brandCountry[b.id][c.id], 0);
    });
  });

  // Market size per country × category: share model -> market = revenue / share
  const catShareStats = {};
  countries.forEach(c => {
    CATEGORIES.forEach(C => {
      const base = regionMeta[c.region].shareIdx * (C.id === 'beauty' ? 0.86 : C.id === 'home' ? 1.14 : C.id === 'snacks' ? 0.95 : C.id === 'bev' ? 0.78 : C.id === 'health' ? 1.05 : 1.10);
      const cf = clamp(1 + 0.30 * gauss(), 0.55, 1.75);
      let sh = clamp(base * cf, 0.022, 0.40);
      if (c.id === 'USA') sh = clamp(sh * 1.18, 0.03, 0.42);
      if (c.id === 'CHN') sh = clamp(sh * 0.78, 0.02, 0.3);
      countryCategory[c.id][C.id] = { rev: countryCategory[c.id][C.id], share: sh, market: countryCategory[c.id][C.id] / sh };
    });
  });

  // Category market, share, growth, margins, 75th-pct-share benchmark (from cells)
  const benchShare = {};
  CATEGORIES.forEach(C => {
    const shares = countries.map(c => countryCategory[c.id][C.id].share).sort((a, b) => a - b);
    benchShare[C.id] = shares[Math.floor(shares.length * 0.78)];
  });

  const benchRC = {}; // top-quartile share within region x category
  REGIONS.forEach(R => CATEGORIES.forEach(C => {
    const sh = countries.filter(c => c.region === R.id).map(c => countryCategory[c.id][C.id].share).sort((a, b) => a - b);
    benchRC[R.id + '|' + C.id] = sh[Math.floor(sh.length * 0.75)] || 0.1;
  }));

  const categoryStats = CATEGORIES.map(C => {
    let rev = 0, market = 0, cagr = 0;
    countries.forEach(c => { const cell = countryCategory[c.id][C.id]; rev += cell.rev; market += cell.market; cagr += cell.market * c.growth; });
    return { id: C.id, name: C.name, short: C.short, revenue: rev, market, share: rev / market, growth: cagr / market, gm: C.gm, cm: C.cm, benchShare: benchShare[C.id], color: C.color, topBrand: brands.filter(b => b.category === C.id).sort((a, b) => b.revenue - a.revenue)[0].id };
  });
  const totalMarket = categoryStats.reduce((a, c) => a + c.market, 0);
  const totalRevenue = categoryStats.reduce((a, c) => a + c.revenue, 0);
  const overallShare = totalRevenue / totalMarket;

  // Competitor structure reconciled to the non-HCG remainder of each category
  const competitors = COMPETITORS.map(k => ({ ...k, shareByCat: {}, revenueByCat: {}, share: 0, revenue: 0, shareDelta: 0 }));
  CATEGORIES.forEach(C => {
    const cs = categoryStats.find(x => x.id === C.id);
    const rem = 1 - cs.share;
    const ws = COMPETITOR_WEIGHTS[C.id]; const wsum = Object.values(ws).reduce((a, b) => a + b, 0);
    competitors.forEach(k => {
      const sh = rem * ws[k.id] / wsum;
      k.shareByCat[C.id] = sh; k.revenueByCat[C.id] = sh * cs.market; k.revenue += sh * cs.market;
    });
  });
  competitors.forEach(k => {
    k.share = k.revenue / totalMarket;
    let d = 0; CATEGORIES.forEach(C => { d += (COMP_TRAJECTORY[C.id][k.id] || 0) * (k.revenueByCat[C.id] / k.revenue); });
    k.shareDelta = d; // pp per year
  });
  // HCG history & 5-year share movement
  const history = [
    { year: 'FY2021', revenue: 30820, opMargin: 17.3 },
    { year: 'FY2022', revenue: 32410, opMargin: 17.6 },
    { year: 'FY2023', revenue: 33920, opMargin: 18.0 },
    { year: 'FY2024', revenue: 35110, opMargin: 18.2 },
    { year: 'FY2025', revenue: 36000, opMargin: 18.4 },
  ];
  const shareHistory = {}; // per category, 2021..2025 for hcg + competitors (pp)
  CATEGORIES.forEach(C => {
    const cs = categoryStats.find(x => x.id === C.id);
    shareHistory[C.id] = { years: [2021, 2022, 2023, 2024, 2025], hcg: [], comp: {} };
    competitors.forEach(k => shareHistory[C.id].comp[k.id] = []);
    for (let y = 0; y < 5; y++) {
      const back = 4 - y;
      const h = (cs.share - (COMP_TRAJECTORY[C.id].hcg * back) / 100) * 100;
      shareHistory[C.id].hcg.push(h);
    }
    competitors.forEach(k => {
      const cur = k.shareByCat[C.id] * 100; const tr = COMP_TRAJECTORY[C.id][k.id] || 0;
      for (let y = 0; y < 5; y++) { shareHistory[C.id].comp[k.id].push(Math.max(0.5, cur - tr * (4 - y))); }
    });
  });

  /* --------------------------- PRODUCT LINES --------------------------- */
  const LINE_VOCAB = {
    beauty: ['Vitamin C Brightening Serum', 'Hydrating Day Moisturiser', 'Repair Shampoo', 'Silk Conditioner', 'Nourishing Body Lotion', 'Eau de Parfum', 'Night Recovery Cream', 'Micellar Cleanser', 'Hair Mask', 'Eye Contour Cream', 'Derma Repair Cream', 'Mineral Sunscreen SPF50', 'Cleansing Balm', 'Scalp Tonic'],
    home: ['Laundry Detergent Liquid', 'Laundry Pods', 'Fabric Conditioner', 'Dishwash Liquid', 'Dishwasher Tablets', 'Multi-Surface Cleaner', 'Bathroom Spray', 'Bleach Gel', 'Floor Cleaner', 'Kitchen Degreaser', 'Wool & Delicates Wash', 'Refill Pouch', 'Stain Remover', 'Glass Cleaner'],
    snacks: ['Sea Salt Kettle Chips', 'Protein Bar', 'Dark Chocolate 70%', 'Milk Chocolate Bar', 'Oat Cereal Bar', 'Salted Crackers', 'Cheese Biscuits', 'Tortilla Chips', 'Mixed Nuts', 'Fruit Gummies', 'Rice Cakes', 'Pretzel Sticks', 'Chocolate Pralines', 'Savory Sticks'],
    bev: ['Energy Drink 250ml', 'Sparkling Water', 'Still Water 1.5L', 'Cold Brew Coffee', 'Instant Coffee', 'Ground Coffee', 'Orange Juice', 'Tropical Juice', 'Green Tea', 'Black Tea', 'Flavoured Water', 'Ready-to-Drink Latte', 'Sports Drink', 'Herbal Infusion'],
    health: ['Daily Multivitamin', 'Vitamin D3 1000 IU', 'Magnesium Complex', 'Sleep Support Gummies', 'Protein Powder', 'Electrolyte Hydration', 'Kids Multivitamin Gummies', 'Omega-3 Fish Oil', 'Probiotic Capsules', 'Collagen Powder', 'Iron + B12', 'Meal Replacement Shake', 'Immunity Booster', 'Calm Focus Blend'],
    pet: ['Adult Dry Dog Food', 'Puppy Dry Food', 'Adult Cat Food Dry', 'Kitten Food', 'Wet Dog Food Pouches', 'Cat Treats', 'Dog Chews', 'Fresh Dog Food Roll', 'Sensitive Stomach Formula', 'Grain-Free Recipe', 'Pet Shampoo', 'Dental Sticks', 'Cat Litter', 'Senior Dog Formula'],
  };
  const PACKS = ['200ml', '400ml', '750ml', '1kg', '2× pack', 'Refill pouch', 'Value pack', 'Family size', 'Travel size', 'Single serve'];
  const lines = [];
  // 320 lines: base 11 per brand = 308; 12 extra to the 12 largest brands
  const brandSorted = [...brands].sort((a, b) => b.revenue - a.revenue);
  const extraIdx = new Set(Array.from({ length: 320 - 28 * 11 }, (_, i) => i));
  brandSorted.forEach((b, bi) => {
    const n = 11 + (extraIdx.has(bi) ? 1 : 0);
    const vocab = LINE_VOCAB[b.category]; const off = brands.indexOf(b) % vocab.length;
    const ws = Array.from({ length: n }, () => rr(0.5, 1.9));
    const wsum = ws.reduce((a, x) => a + x, 0);
    const isDerma = b.category === 'beauty' && (b.tier === 'Clinical' || b.tier === 'Premium');
    for (let i = 0; i < n; i++) {
      const nm = vocab[(off + i * 3) % vocab.length];
      const pack = PACKS[(bi + i * 2) % PACKS.length];
      const premium = (b.tier === 'Premium' || b.tier === 'Clinical');
      lines.push({
        id: 'L' + String(lines.length + 1).padStart(3, '0'),
        brand: b.id, brandName: b.name, category: b.category, name: nm, pack,
        revenue: b.revenue * ws[i] / wsum,
        priceIdx: clamp(b.priceIdx * rr(0.86, 1.16) * (premium ? 1.04 : 0.98), 0.68, 1.55),
        margin: clamp(b.margin + rr(-0.035, 0.035), 0.12, 0.52),
        growth: round(clamp(trendFor(b.category) + gauss() * 4.5 + (premium ? 1.5 : 0), -4.5, 16.5), 1),
        launched: ri(2014, 2025),
        innovation: rnd() < (premium ? 0.45 : 0.25) ? 1 : 0,
        countries: countries.filter(c => brandCountry[b.id][c.id] > b.revenue * 0.004).length,
      });
    }
  });
  function trendFor(cat) { return { beauty: 5.4, home: 3.3, snacks: 4.6, bev: 4.2, health: 6.1, pet: 6.8 }[cat]; }
  // brand lookup + per-brand lines
  brands.forEach(b => { b.lines = lines.filter(l => l.brand === b.id).map(l => l.id); b.lineCount = b.lines.length; });

  /* -------------------- COMMERCIAL INVESTMENT 6×6 -------------------- */
  const spendCat = CATEGORIES.map(C => BASE_REVENUE * 0 + COMM_INVEST * C.spendW / 100);
  const spendReg = REGIONS.map(R => COMM_INVEST * ({ NA: 33, EUR: 22, APAC: 16, GC: 16, LATAM: 6, AME: 7 }[R.id]) / 100);
  const SM = CATEGORIES.map(() => REGIONS.map(() => rr(0.7, 1.4)));
  for (let it = 0; it < 50; it++) {
    for (let i = 0; i < 6; i++) { let s = 0; for (let j = 0; j < 6; j++) s += SM[i][j]; const k = spendCat[i] / s; for (let j = 0; j < 6; j++) SM[i][j] *= k; }
    for (let j = 0; j < 6; j++) { let s = 0; for (let i = 0; i < 6; i++) s += SM[i][j]; const k = spendReg[j] / s; for (let i = 0; i < 6; i++) SM[i][j] *= k; }
  }
  const ROAS_REG = { NA: 1.06, EUR: 1.0, APAC: 1.04, GC: 1.12, LATAM: 0.94, AME: 0.88 };
  const ROAS_CAT = { beauty: 5.3, home: 4.1, snacks: 4.5, bev: 4.6, health: 4.4, pet: 4.2 };
  const investBuckets = [];
  CATEGORIES.forEach((C, i) => REGIONS.forEach((R, j) => {
    let rev = 0; countries.filter(c => c.region === R.id).forEach(c => rev += countryCategory[c.id][C.id].rev);
    const spend = SM[i][j];
    investBuckets.push({
      id: C.id + '_' + R.id, category: C.id, region: R.id, spend, categoryRevenue: rev,
      roas: round(clamp(ROAS_CAT[C.id] * ROAS_REG[R.id] * (1 + 0.18 * gauss()), 1.9, 8.5), 2),
      margin: C.cm, alpha: round(clamp(0.63 + rr(-0.06, 0.06), 0.5, 0.74), 3),
    });
  }));
  // normalise spend exactly
  { const s = investBuckets.reduce((a, b) => a + b.spend, 0); investBuckets.forEach(b => b.spend *= COMM_INVEST / s); }

  /* ------------------------------ TREND POOLS ------------------------------ */
  TRENDS.forEach(t => {
    const C = categoryStats.find(x => x.id === t.cat);
    t.catMarket = C.market; t.catShare = C.share;
    t.affectedCountries = 6;
  });

  /* ------------------------------ OPPORTUNITIES ------------------------------ */
  const OPP = [];
  let oppSeq = 0;
  const ELAST = { beauty: -1.42, home: -1.75, snacks: -1.62, bev: -1.35, health: -1.28, pet: -1.30 };
  const LEVER_META = {
    distribution: { label: 'Distribution', color: '#6C8CFF', prob: 0.60, cmAdj: -0.02, invRate: [0.16, 0.28], ramp: [12, 22], supply: 1.0 },
    pricing: { label: 'Pricing', color: '#D9A441', prob: 0.78, cmAdj: 0.055, invRate: [0.05, 0.10], ramp: [5, 10], supply: 0.25 },
    penetration: { label: 'Penetration', color: '#58C4B0', prob: 0.57, cmAdj: 0.0, invRate: [0.22, 0.36], ramp: [12, 24], supply: 1.0 },
    innovation: { label: 'Innovation', color: '#E0698A', prob: 0.44, cmAdj: -0.035, invRate: [0.44, 0.72], ramp: [18, 32], supply: 1.25 },
    crosssell: { label: 'Cross-sell', color: '#A78BFA', prob: 0.65, cmAdj: -0.01, invRate: [0.16, 0.26], ramp: [9, 18], supply: 0.7 },
    retention: { label: 'Retention', color: '#7DD3FC', prob: 0.70, cmAdj: 0.015, invRate: [0.11, 0.20], ramp: [7, 15], supply: 0.4 },
    expansion: { label: 'Market expansion', color: '#F0A35E', prob: 0.50, cmAdj: -0.01, invRate: [0.36, 0.58], ramp: [20, 34], supply: 1.15 },
  };
  const LEVER_KEYS = Object.keys(LEVER_META);

  // cell headroom (36-month incremental revenues realistically capturable in a country × category)
  const cells = {}; // key country|category
  countries.forEach(c => CATEGORIES.forEach(C => {
    const x = countryCategory[c.id][C.id];
    const cs = categoryStats.find(s => s.id === C.id);
    const cellGrowth = clamp(c.growth + (trendFor(C.id) - 4.8), 0.6, 13.5);
    const bench = benchRC[c.region + '|' + C.id];
    const headPct = clamp(0.105 + 0.018 * (cellGrowth - 3) + 0.55 * Math.max(0, bench - x.share) + 0.18 * Math.max(0, 0.78 - c.cov) + 0.06 * Math.max(0, c.prem / 100 - 0.30), 0.07, 0.44);
    cells[c.id + '|' + C.id] = { country: c.id, category: C.id, region: c.region, rev: x.rev, market: x.market, share: x.share, bench, growth: cellGrowth, coverage: c.coverage, cov: c.cov, priceIdx: c.priceIdx, prem: c.prem, ecom: c.ecom, headroom: x.rev * headPct, headPct, claims: [], alloc: 0 };
  }));
  const cellList = Object.values(cells);

  const topBrandIn = (countryId, catId) => brands.filter(b => b.category === catId).sort((a, b) => brandCountry[b.id][countryId] - brandCountry[a.id][countryId])[0];
  const cityOf = (c, i) => (c.cities.length ? c.cities[(i || 0) % c.cities.length] : c.name + ' metro');
  const REGION_QUOTA = { NA: 0.235, EUR: 0.205, APAC: 0.19, GC: 0.17, LATAM: 0.115, AME: 0.085 };
  // Pick top-N from a score-sorted candidate list, guaranteeing each region a revenue-weighted quota.
  function pickQuota(sortedCands, total, regionOf) {
    const byReg = {}; sortedCands.forEach(x => { const r = regionOf(x); (byReg[r] = byReg[r] || []).push(x); });
    const picked = new Set();
    Object.keys(REGION_QUOTA).forEach(r => { const arr = byReg[r] || []; const q = Math.min(arr.length, Math.round(total * REGION_QUOTA[r])); for (let i = 0; i < q; i++) picked.add(arr[i]); });
    for (const x of sortedCands) { if (picked.size >= total) break; picked.add(x); }
    return sortedCands.filter(x => picked.has(x)).slice(0, total);
  }
  const fmt1 = (x) => (Math.round(x * 10) / 10).toString();

  function addOpp(o) {
    oppSeq++;
    const lm = LEVER_META[o.lever];
    const cell = cells[o.country + '|' + o.category];
    const gross = o.tam * o.som;                        // theoretical pool × achievable share
    const cann = clamp(o.cann !== undefined ? o.cann : rr(0.04, 0.14), 0, 0.35);
    const postCann = gross * (1 - cann);
    const margin = clamp((categoryStats.find(s => s.id === o.category).cm) + lm.cmAdj + rr(-0.02, 0.02), 0.16, 0.5);
    const invRate = rr(lm.invRate[0], lm.invRate[1]); const invFixed = rr(1.5, 5.5);
    const invest = Math.max(4, postCann * invRate + invFixed);
    const ramp = Math.round(rr(lm.ramp[0], lm.ramp[1]));
    const prob = clamp(lm.prob + (o.probAdj || 0) + rr(-0.07, 0.07) + (cell.share > 0.14 ? 0.04 : 0) + (cell.cov > 0.7 ? 0.03 : -0.02), 0.24, 0.86);
    const unc = 0.22 + 0.32 * (1 - prob);
    const opp = {
      id: 'OP' + String(oppSeq).padStart(3, '0'), name: o.name, lever: o.lever, tactic: o.tactic,
      category: o.category, brand: o.brand, country: o.country, region: cell.region, channel: o.channel || 'multichannel',
      tam: o.tam, som: o.som, gross, cannRate: cann, postCann, prob, margin, invest, invRate, invFixed, ramp,
      ttv: Math.round(ramp * 0.6), // months to 60% run-rate
      unit: o.unit || 'revenue',
      capture: !!o.capture, tags: o.tags || [],
      low: postCann * (1 - unc), high: postCann * (1 + unc), unc,
      evidence: [], constraints: [], trend: o.trend || null, competitor: o.competitor || null, cluster: o.cluster || null,
      headroomCell: cell.headroom,
      supply: postCann * lm.supply,
      source: o.source || 'model',
      desc: o.desc || '',
    };
    cell.claims.push(opp.id);
    OPP.push(opp);
    return opp;
  }

  // category growth now reflects category-specific cell growth
  CATEGORIES.forEach(C => {
    const cs = categoryStats.find(x => x.id === C.id); let m = 0, g = 0;
    cellList.forEach(c => { if (c.category === C.id) { m += c.market; g += c.market * c.growth; } });
    cs.growth = g / m;
  });

  /* ---- 1. DISTRIBUTION: numeric distribution gaps (top 46 cells) ---- */
  const distCands = pickQuota(cellList.filter(c => c.cov < 0.74 && c.rev > 15).map(c => ({ c, score: (0.82 - c.cov) * Math.sqrt(c.market) * (0.6 + c.share * 2) })).sort((a, b) => b.score - a.score), 46, x => x.c.region);
  distCands.forEach(({ c }) => {
    const country = countries.find(x => x.id === c.country); const b = topBrandIn(c.country, c.category);
    const gap = Math.max(0.05, 0.82 - c.cov);
    const som = clamp(0.003 + 0.022 * gap * rr(0.7, 1.2), 0.003, 0.02);
    const o = addOpp({
      name: `Distribution expansion — ${country.name}`, lever: 'distribution', tactic: 'Numeric distribution expansion',
      category: c.category, brand: b.id, country: c.country, tam: c.market, som, rampBonus: 0,
      name2: '', desc: `Expand weighted distribution of ${b.name} in ${country.name} from ${Math.round(c.coverage)}% coverage toward the ${Math.round(0.82 * 100)}% benchmark across priority cities and retailers.`,
      channel: 'modern',
    });
    o.evidence = [
      `Weighted distribution ${Math.round(c.coverage)}% vs 82% benchmark (gap ${Math.round(82 - c.coverage)} pts)`,
      `Category market $${fmt1(c.market)}M growing ${fmt1(c.growth)}% p.a.; HCG share ${fmt1(c.share * 100)}%`,
      `${b.name} is the lead brand in-market at $${fmt1(brandCountry[b.id][c.country])}M revenue`,
      `Each +1pt distribution modelled at ~+0.55% revenue (coverage elasticity, 3-yr panel)`,
    ];
    o.constraints = [
      `Retailer listing fees & slotting: $${fmt1(o.invest * 0.38)}M upfront`,
      `Distributor capacity headroom ~${Math.round(rr(1.2, 4.5) * 10) / 10}M units/yr`,
      c.country === 'IND' || c.country === 'IDN' || c.country === 'VNM' ? 'Traditional-trade route-to-market requires sub-distributor onboarding' : 'Top-3 retailer negotiation window in next 2 quarters',
    ];
  });

  /* ---- 2. PRICING: price-architecture gaps (top 38 cells) ---- */
  const priceCands = cellList.filter(c => c.rev > 30).map(c => ({ c, score: (c.rev * (0.12 + (0.02 - Math.min(0.02, c.priceIdx - 0.97)) * 3) * (0.5 + c.prem)) })).sort((a, b) => b.score - a.score);
  // variety: pick a spread across categories & regions
  const pricePicked = pickQuota(priceCands, 38, x => x.c.region).map(x => x.c);
  pricePicked.forEach(c => {
    const country = countries.find(x => x.id === c.country); const b = brands.filter(x => x.category === c.category).sort((x, y) => y.priceIdx - x.priceIdx)[0];
    const gap = clamp(0.05 + (0.03 - Math.min(0.03, Math.max(-0.03, c.priceIdx - 0.96) * 0.5)) + rr(0, 0.02), 0.035, 0.085);
    addOpp({
      name: `Price architecture reset — ${b.name} in ${country.name}`, lever: 'pricing', tactic: 'Price architecture & pack premiumisation',
      category: c.category, brand: b.id, country: c.country, tam: c.rev, som: gap, desc: `Reset price-pack architecture for ${b.name}: close the ${Math.round((1 - c.priceIdx) * 100)}% index gap to the competitor set, introduce premium pack tiers and reduce promotional depth.`,
      channel: 'modern',
    });
    const o = OPP[OPP.length - 1];
    o.evidence = [
      `HCG price index ${Math.round(c.priceIdx * 100)} vs competitor set ${Math.round((c.priceIdx + rr(0.05, 0.12)) * 100)} (category panel, Q4 FY25)`,
      `Premium tier is ${Math.round(c.prem)}% of category value in ${country.name}`,
      `Modelled elasticity ${ELAST[c.category]} → +${fmt1(gap * 100)}% net revenue from mix & price realisation`,
      `Promotional depth ${Math.round(rr(18, 31))}% of volume vs ${Math.round(rr(11, 17))}% best-in-class`,
    ];
    o.constraints = ['Price-pack architecture requires 2 new SKUs & shelf reset', 'Elasticity risk if competitor matches within 2 quarters', 'Retailer margin neutrality required', 'Regulatory price-display rules apply'];
  });

  /* ---- 3. PENETRATION: share-gap & competitor share capture (top 44 cells) ---- */
  const penCands = cellList.filter(c => c.rev > 25).map(c => {
    return { c, score: Math.max(0, c.bench - c.share + 0.02) * c.market * (0.5 + c.growth / 10) };
  }).sort((a, b) => b.score - a.score);
  const penPicked = pickQuota(penCands, 44, x => x.c.region).map(x => x.c);
  penPicked.forEach((c, idx) => {
    const country = countries.find(x => x.id === c.country); const cs = categoryStats.find(s => s.id === c.category);
    const gap = Math.max(0.005, c.bench - c.share);
    const isCapture = idx % 2 === 0;
    const b = topBrandIn(c.country, c.category);
    const som = clamp(gap * rr(0.08, 0.16), 0.003, 0.022);
    // pick the most vulnerable competitor in this category
    const comp = competitors.filter(k => k.id !== 'regional').sort((a, b2) => b2.shareByCat[c.category] - a.shareByCat[c.category])[isCapture ? Math.floor(rr(0, 3)) : 0];
    addOpp({
      name: isCapture ? `Share capture from ${comp.name} — ${country.name}` : `Household penetration program — ${cs.short}, ${country.name}`,
      lever: 'penetration', tactic: isCapture ? 'Competitor share capture' : 'Household penetration & trial',
      category: c.category, brand: b.id, country: c.country, tam: c.market, som,
      capture: isCapture, competitor: isCapture ? comp.id : null,
      desc: isCapture
        ? `Displace ${comp.name} in ${country.name}: ${comp.name} holds ${fmt1(comp.shareByCat[c.category] * 100)}% of the $${fmt1(c.market)}M ${cs.short.toLowerCase()} market with ${comp.priceIdx > 1.05 ? 'a price premium and ' : ''}${comp.innov < 70 ? 'a thin innovation pipeline' : 'limited premium range'}; target ${fmt1(som * 100)}% share shift through price-pack and trade programmes.`
        : `Close the ${Math.round(gap * 100)}pt share gap to the top-quartile cell (${fmt1(c.bench * 100)}%): trial-generating pack sizes, sampling and first-purchase incentives for ${b.name}.`,
      channel: isCapture ? 'modern' : 'trade',
    });
    const o = OPP[OPP.length - 1];
    o.evidence = [
      `HCG share ${fmt1(c.share * 100)}% vs ${fmt1(c.bench * 100)}% top-quartile cell in ${country.region ? '' : ''}region; gap ${fmt1(gap * 100)} pts`,
      isCapture ? `${comp.name} share ${fmt1(comp.shareByCat[c.category] * 100)}% in category; price index ${comp.priceIdx}, innovation score ${comp.innov}/100` : `Household penetration ${Math.round(rr(18, 44))}% vs ${Math.round(rr(46, 68))}% category benchmark`,
      `Market $${fmt1(c.market)}M growing ${fmt1(c.growth)}% p.a.`,
      `Trial-to-repeat modelled at ${Math.round(rr(34, 58))}% (category benchmark)`,
    ];
    o.constraints = ['No new manufacturing line required', 'Requires trade-marketing budget in plan year', isCapture ? 'Competitor response likely within 2 quarters (price matching)' : 'Sampling permits & retailer approval lead time 8–10 weeks'];
  });

  /* ---- 4. INNOVATION: trend-led launches (top 46 country×trend pairs) ---- */
  const innovCands = [];
  TRENDS.forEach(t => {
    const cs = categoryStats.find(s => s.id === t.cat);
    countries.forEach(c => {
      const cell = cells[c.id + '|' + t.cat];
      const fit = cell.market * t.affinity * (0.55 + (cell.prem / 100) * 1.5) * (0.6 + c.ecom / 30) * (0.7 + c.growth / 12) * (1 + 0.3 * gauss());
      innovCands.push({ t, c, cell, fit });
    });
  });
  innovCands.sort((a, b) => b.fit - a.fit);
  const innovPicked = pickQuota(innovCands, 46, x => x.c.region);
  innovPicked.forEach(({ t, c, cell }, i) => {
    const cs = categoryStats.find(s => s.id === t.cat);
    const b = brands.filter(x => x.category === t.cat).sort((x, y) => y.innov - x.innov)[0];
    const tam = cell.market * t.affinity;              // trend-relevant segment value
    const som = clamp(rr(0.007, 0.018) * (t.momentum > 85 ? 1.12 : 1), 0.006, 0.023);
    addOpp({
      name: `${t.name} launch — ${c.name}`, lever: 'innovation', tactic: 'Trend-led new product launch',
      category: t.cat, brand: b.id, country: c.id, tam, som, trend: t.id,
      desc: `Launch a ${t.name.toLowerCase()} proposition under ${b.name} in ${c.name}: trend-relevant pool $${fmt1(tam)}M, targeting ${fmt1(som * 100)}% share within 36 months via ${c.ecom > 18 ? 'e-commerce-first' : 'modern trade-led'} launch.`,
      channel: c.ecom > 18 ? 'ecom' : 'modern', probAdj: t.momentum > 85 ? 0.06 : 0,
    });
    const o = OPP[OPP.length - 1];
    o.evidence = [
      `Trend "${t.name}" momentum ${t.momentum}/100, +${t.cagr}% CAGR; ${t.signal}`,
      `Trend-relevant segment $${fmt1(tam)}M = ${Math.round(t.affinity * 100)}% of the $${fmt1(cell.market)}M category`,
      `Premium tier ${Math.round(c.prem)}% of category; e-commerce ${Math.round(c.ecom)}%`,
      `${b.name} innovation score ${b.innov}/100; ${b.lineCount} lines today`,
    ];
    o.constraints = ['R&D & regulatory pipeline 9–14 months (varies by market)', 'Requires dedicated manufacturing capacity or co-packer', 'Cannibalisation of core range modelled at ' + Math.round(o.cannRate * 100) + '%', 'Launch spend front-loaded (45% in first 2 quarters)'];
  });

  /* ---- 5. CROSS-SELL: basket attachment (top 30 cells) ---- */
  const crossCands = cellList.filter(c => c.rev > 40 && c.share > 0.08).map(c => ({ c, score: c.rev * (0.45 + c.ecom / 40) * (1 + 0.3 * gauss()) })).sort((a, b) => b.score - a.score);
  const crossPicked = pickQuota(crossCands, 30, x => x.c.region).map(x => x.c);
  crossPicked.forEach(c => {
    const country = countries.find(x => x.id === c.country);
    const adj = { beauty: 'health', home: 'beauty', snacks: 'bev', bev: 'snacks', health: 'bev', pet: 'home' }[c.category];
    const b = topBrandIn(c.country, c.category); const b2 = topBrandIn(c.country, adj);
    const som = rr(0.028, 0.062);
    addOpp({
      name: `Cross-category bundle — ${b.name} × ${b2.name}, ${country.name}`, lever: 'crosssell', tactic: 'Basket attachment & cross-category bundles',
      category: c.category, brand: b.id, country: c.country, tam: c.rev, som,
      desc: `Bundle ${b.name} with ${b2.name} across ${c.channel === 'ecom' ? 'e-commerce' : 'modern retail'} to lift attach rate: ${Math.round(rr(7, 14))}% of ${b.name} buyers also purchase ${adj} — best-in-class is ${Math.round(rr(19, 28))}%.`,
      channel: 'modern',
    });
    const o = OPP[OPP.length - 1];
    o.evidence = [
      `Cross-category attach rate ${Math.round(rr(7, 14))}% vs ${Math.round(rr(19, 28))}% best-in-class`,
      `Installed base: $${fmt1(c.rev)}M ${b.name} revenue in ${country.name}`,
      `E-commerce ${Math.round(c.ecom)}% of category — bundle listings drive ${Math.round(rr(22, 41))}% attach uplift`,
      `No incremental media required; relies on pack architecture & retailer mechanics`,
    ];
    o.constraints = ['Requires retailer-specific bundle SKUs', 'Packaging change lead time 10–12 weeks', 'Limited to top-2 retailer joint business plans'];
  });

  /* ---- 6. RETENTION: loyalty & replenishment (top 30 cells) ---- */
  const retCands = cellList.filter(c => c.rev > 45 && (c.category === 'beauty' || c.category === 'home' || c.category === 'health' || c.category === 'pet' || c.category === 'bev')).map(c => ({ c, score: c.rev * (0.5 + c.ecom / 40) * (1 + 0.3 * gauss()) })).sort((a, b) => b.score - a.score);
  const retPicked = pickQuota(retCands, 30, x => x.c.region).map(x => x.c);
  retPicked.forEach(c => {
    const country = countries.find(x => x.id === c.country); const b = topBrandIn(c.country, c.category);
    const som = rr(0.022, 0.052);
    addOpp({
      name: `Retention & replenishment — ${b.name}, ${country.name}`, lever: 'retention', tactic: 'Loyalty, subscription & replenishment',
      category: c.category, brand: b.id, country: c.country, tam: c.rev, som,
      desc: `Reduce churn and raise rate-of-sale for ${b.name}: repeat rate ${Math.round(rr(38, 55))}% vs ${Math.round(rr(58, 70))}% category leader; subscription, replenishment reminders and loyalty tiering.`,
      channel: 'dtc',
    });
    const o = OPP[OPP.length - 1];
    o.evidence = [
      `Repeat purchase rate ${Math.round(rr(38, 55))}% vs ${Math.round(rr(58, 70))}% category leader`,
      `Rate of sale ${Math.round(rr(1.5, 2.4) * 10) / 10} units/store/week vs ${Math.round(rr(2.5, 3.4) * 10) / 10} best-in-class`,
      `Subscription & DTC ${Math.round(c.ecom)}% e-commerce penetration enables direct retention mechanics`,
      `Retention uplift modelled at +${fmt1(som * 100)}% of cell revenue, margin-accretive`,
    ];
    o.constraints = ['CRM & loyalty platform integration (6–9 months)', 'No manufacturing impact; minimal capital', 'Data-privacy compliance by market'];
  });

  /* ---- 7. MARKET EXPANSION: city clusters & whitespace (top 42) ---- */
  const expCands = countries.filter(c => c.growth > 4.4 && c.coverage < 78).map(c => ({ c, score: Math.sqrt(c.revenue) * c.growth * (0.6 + (1 - c.cov)) * (0.8 + 0.3 * gauss()) })).sort((a, b) => b.score - a.score);
  const expPicked = pickQuota(expCands, 42, x => x.c.region);
  expPicked.forEach(({ c }, i) => {
    const cats = CATEGORIES.map(C => C.id);
    const cat = cats[(i + Math.floor(rr(0, 5))) % cats.length];
    const cell = cells[c.id + '|' + cat]; const cs = categoryStats.find(s => s.id === cat);
    const b = brands.filter(x => x.category === cat).sort((x, y) => y.affinity[c.region] - x.affinity[c.region])[0];
    const cluster = cityOf(c, i + 1);
    const som = clamp(rr(0.011, 0.028), 0.008, 0.032);
    addOpp({
      name: `City-cluster entry — ${cluster}, ${c.name}`, lever: 'expansion', tactic: 'Whitespace & city-cluster entry',
      category: cat, brand: b.id, country: c.id, tam: cell.market, som, cluster,
      desc: `Enter ${cluster} with ${b.name} (${cs.short.toLowerCase()}): $${fmt1(cell.market)}M category market growing ${fmt1(c.growth)}% p.a., HCG share only ${fmt1(cell.share * 100)}%; ${c.coverage < 60 ? 'route-to-market via distributors initially' : 'direct modern-trade entry'}.`,
      channel: 'modern', probAdj: c.growth > 6 ? 0.05 : 0,
    });
    const o = OPP[OPP.length - 1];
    o.evidence = [
      `${cluster} population cluster with ${Math.round(rr(2.5, 14) * 10) / 10}M consumers; urbanisation ${Math.round(c.urban)}%`,
      `Category $${fmt1(cell.market)}M growing ${fmt1(c.growth)}% p.a.; HCG share ${fmt1(cell.share * 100)}%`,
      `${b.name} has regional affinity ${b.affinity[c.region].toFixed(2)}× group average in ${c.name}`,
      `Numeric distribution today ${Math.round(c.coverage)}%`,
    ];
    o.constraints = ['Route-to-market design & distributor appointment (3–6 months)', 'Working capital for trade receivables', 'Local regulatory registration of SKUs', c.coverage < 60 ? 'Limited cold-chain / modern-trade infrastructure' : 'Retailer concentration risk'];
  });

  /* sort deterministically by capital efficiency and index */
  OPP.sort((a, b) => (b.postCann * b.prob * b.margin / b.invest) - (a.postCann * a.prob * a.margin / a.invest));

  /* ------------------- DEDUPLICATION (cell headroom cap) ------------------- */
  // Every opportunity claims achievable revenue inside a (country x category) "growth cell".
  // Each cell has a realistic 36-month headroom ceiling. Where total claims exceed the ceiling,
  // the headroom is allocated pro-rata across the competing claims (overlap factor beta), so a
  // dollar of growth is counted exactly once across levers, brands and tactics.
  cellList.forEach(c => { c.alloc = 0; c.claimed = 0; });
  OPP.forEach(o => { const cell = cells[o.country + '|' + o.category]; cell.claimed += o.postCann; });
  cellList.forEach(c => { c.beta = c.claimed > c.headroom ? c.headroom / c.claimed : 1; c.overlapCut = c.claimed - Math.min(c.claimed, c.headroom); });
  OPP.forEach(o => {
    const cell = cells[o.country + '|' + o.category];
    o.net = o.postCann * cell.beta;                   // net incremental run-rate revenue after overlap resolution
    o.overlapCut = o.postCann - o.net;
    o.overlapFactor = cell.beta;
    o.cellUtil = cell.beta < 1 ? 1 : (cell.claimed / cell.headroom);
    o.invest = Math.max(3, o.net * o.invRate + o.invFixed);
    o.upfront = o.invest * (o.lever === 'innovation' ? 0.55 : o.lever === 'expansion' ? 0.5 : 0.4);
    o.active = o.net >= Math.max(3, o.postCann * 0.15);
    o.probWeighted = o.net * o.prob;
    o.contrib = o.net * o.margin;
    o.pwContrib = o.contrib * o.prob;
    o.investPerRev = o.invest / Math.max(1, o.net);
  });
  cellList.forEach(c => { c.alloc = c.claimed * c.beta; c.util = c.headroom ? c.alloc / c.headroom : 0; c.unclaimed = Math.max(0, c.headroom - c.alloc); c.claimants = c.claims.length; });
  let grossSum = 0, cannSum = 0, overlapSum = 0, netSum = 0, headroomSum = 0;
  OPP.forEach(o => {
    grossSum += o.gross; cannSum += o.gross - o.postCann; overlapSum += o.overlapCut; netSum += o.net;
  });
  headroomSum = cellList.reduce((a, c) => a + c.headroom, 0);

  // lever roll-up
  const leverStats = LEVER_KEYS.map(k => {
    const os = OPP.filter(o => o.lever === k);
    const lm = LEVER_META[k];
    return {
      id: k, label: lm.label, color: lm.color, count: os.length,
      gross: os.reduce((a, o) => a + o.gross, 0), postCann: os.reduce((a, o) => a + o.postCann, 0),
      net: os.reduce((a, o) => a + o.net, 0), pw: os.reduce((a, o) => a + o.probWeighted, 0),
      overlap: os.reduce((a, o) => a + o.overlapCut, 0), cann: os.reduce((a, o) => a + (o.gross - o.postCann), 0),
      invest: os.reduce((a, o) => a + o.invest, 0),
      contrib: os.reduce((a, o) => a + o.contrib, 0),
      pwContrib: os.reduce((a, o) => a + o.pwContrib, 0),
      avgProb: os.reduce((a, o) => a + o.prob, 0) / os.length, avgMargin: os.reduce((a, o) => a + o.margin * o.net, 0) / Math.max(1, os.reduce((a, o) => a + o.net, 0)),
    };
  });

  function currencyNote() { return 'top-2 retailer joint business plan'; }

  /* ------------------------------ WORLD OBJECT ------------------------------ */
  const regionStats = REGIONS.map(R => {
    const cs = countries.filter(c => c.region === R.id);
    const rev = cs.reduce((a, c) => a + c.revenue, 0);
    let market = 0, head = 0, net = 0, gross = 0;
    cs.forEach(c => CATEGORIES.forEach(C => { const cell = cells[c.id + '|' + C.id]; market += cell.market; head += cell.headroom; }));
    OPP.forEach(o => { if (o.region === R.id) { net += o.net; gross += o.gross; } });
    return { ...R, revenue: rev, market, share: rev / market, headroom: head, oppNet: net, oppGross: gross, countries: cs.length };
  });
  const countryStats = countries.map(c => {
    const cs = CATEGORIES.map(C => { const cell = cells[c.id + '|' + C.id]; return { id: C.id, rev: cell.rev, market: cell.market, share: cell.share, growth: c.growth, headroom: cell.headroom, util: cell.util }; });
    const market = cs.reduce((a, x) => a + x.market, 0);
    const headroom = cs.reduce((a, x) => a + x.headroom, 0);
    const os = OPP.filter(o => o.country === c.id);
    const topOpp = os.slice().sort((a, b) => b.pwContrib - a.pwContrib)[0];
    return {
      ...c, market, share: c.revenue / market, headroom, util: cs.reduce((a, x) => a + x.util * x.headroom, 0) / headroom,
      oppNet: os.reduce((a, o) => a + o.net, 0), oppCount: os.length, topOpp: topOpp ? topOpp.id : null,
      cats: cs,
      gapIdx: clamp((0.28 + (c.growth - 3) * 0.05 + (0.78 - c.coverage) * 0.35 + (benchShareAvg(c) - c.revenue / market) * 1.2), 0.1, 1.0),
    };
  });
  function benchShareAvg(c) { return CATEGORIES.reduce((a, C) => a + benchShare[C.id], 0) / 6; }

  // diagnostics
  const diag = {
    brandSum: brands.reduce((a, b) => a + b.revenue, 0),
    countrySum: countries.reduce((a, c) => a + c.revenue, 0),
    catSum: categoryStats.reduce((a, c) => a + c.revenue, 0),
    marketSum: totalMarket,
    matrixSum: Object.values(brandCountry).reduce((a, m) => a + Object.values(m).reduce((x, y) => x + y, 0), 0),
    lines: lines.length, lineRevSum: lines.reduce((a, l) => a + l.revenue, 0),
    spendSum: investBuckets.reduce((a, b) => a + b.spend, 0),
    headroomSum, grossSum, cannSum, overlapSum, netSum, pwSum: OPP.reduce((a, o) => a + o.probWeighted, 0),
    oppCount: OPP.length,
  };

  GI.data = {
    META, REGIONS, CATEGORIES, CATEGORY_STATS: categoryStats, COUNTRIES: countries, COUNTRY_STATS: countryStats,
    BRANDS: brands, BRAND_COUNTRY: brandCountry, COUNTRY_CATEGORY: countryCategory, LINES: lines,
    CHANNELS, CHANNEL_MIX, COMPETITORS: competitors, COMP_SHARES: COMPETITOR_WEIGHTS, SHARE_HISTORY: shareHistory,
    HISTORY: history, TRENDS, SEGMENTS, LEVER_META, LEVER_KEYS, LEVER_STATS: leverStats,
    OPPORTUNITIES: OPP, CELLS: cellList, CELL_MAP: cells, INVEST_BUCKETS: investBuckets,
    TOTALS: { market: totalMarket, share: overallShare, revenue: totalRevenue },
    REGION_STATS: regionStats, ELAST: ELAST, DIAG: diag,
    helpers: { rr, ri, pick, clamp, round, mulberry32, normalizeTo, fmt1 },
  };
})();
