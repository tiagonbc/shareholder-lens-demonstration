// Shareholder Lens Demonstration - data layer.
// Everything here is invented: the company, its peers, the investors and every number.
// One seed builds the same world every time, so the pages and the tests agree.

export const STYLES = [
  { id: 'index',   name: 'Index',      color: '#0e7fb0', ink: '#ffffff', turnover: 'Low',    fit: 0 },
  { id: 'growth',  name: 'Growth',     color: '#e0672f', ink: '#ffffff', turnover: 'Medium', fit: 1 },
  { id: 'value',   name: 'Value',      color: '#18a57a', ink: '#ffffff', turnover: 'Low',    fit: 0.7 },
  { id: 'income',  name: 'Income',     color: '#e3a008', ink: '#14162b', turnover: 'Low',    fit: 0.9 },
  { id: 'hedge',   name: 'Hedge fund', color: '#6f46ce', ink: '#ffffff', turnover: 'High',   fit: 0.35 },
  { id: 'pension', name: 'Pension',    color: '#d0568f', ink: '#ffffff', turnover: 'Low',    fit: 0.9 },
];

export const COMPANIES = [
  { id: 'NLR', name: 'Northlake Renewables',       shares: 180e6, price: 38.40, client: true },
  { id: 'CSP', name: 'Cascadia Power',             shares: 240e6, price: 52.10 },
  { id: 'BRL', name: 'Borealis Clean Energy',      shares: 150e6, price: 21.75 },
  { id: 'PWS', name: 'Prairie Wind & Solar',       shares:  95e6, price: 14.20 },
  { id: 'AHP', name: 'Atlantic Hydro Partners',    shares: 310e6, price: 44.60 },
  { id: 'SGI', name: 'Summit Grid Infrastructure', shares: 205e6, price: 67.30 },
];

export const QUARTERS = [
  { end: '2024-12-31', label: 'Q4 2024', short: "Q4 '24" },
  { end: '2025-03-31', label: 'Q1 2025', short: "Q1 '25" },
  { end: '2025-06-30', label: 'Q2 2025', short: "Q2 '25" },
  { end: '2025-09-30', label: 'Q3 2025', short: "Q3 '25" },
  { end: '2025-12-31', label: 'Q4 2025', short: "Q4 '25" },
  { end: '2026-03-31', label: 'Q1 2026', short: "Q1 '26" },
  { end: '2026-06-30', label: 'Q2 2026', short: "Q2 '26" },
  { end: '2026-09-30', label: 'Q3 2026', short: "Q3 '26" },
];

const NQ = QUARTERS.length;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(r) {
  let u = 0;
  while (u === 0) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

const FIRST = [
  'Tamarack Ridge', 'Loon Lake', 'Cedar Narrows', 'Grey Heron', 'Copper Jay', 'Saltmarsh Row', 'Frostline',
  'Wolf Willow', 'Blue Camas', 'Kettle Point', 'Harrow & Finch', 'Stone Orchard', 'Lantern Bay', 'Northmere',
  'Elk Crossing', 'Birchmount Lane', 'Whitewater Ferry', 'Osprey Hill', 'Juniper Row', 'Marlowe Sound',
  'Driftwood Spit', 'Sandhill Crane', 'Flint & Larch', 'Quarry Road', 'Iron Spruce', 'Mistral Peak', 'Oxbow Fen',
  'Windrow', 'Thistledown', 'Calder Gate', 'Gull Rock', 'Hawthorn Mill', 'Larkfield', 'Moss Harbour',
  'Nettlebank', 'Otterburn', 'Pikeview', 'Redfern Cove', 'Skerry Light', 'Tidewater Elm', 'Underhill',
  'Wrenfield', 'Yarrow Bend', 'Brackenridge', 'Cloudberry', 'Dunmore Reach', 'Eastmarch', 'Glenhaven Oak',
  'Heronsgate', 'Islay Street', 'Kingfisher Row', 'Lowell Tarn', 'Merrivale', 'Aldergrove Park', 'Fennimore',
  'Halvard Quay', 'Vantage Fir', 'Pemberley Quay', 'Ravenscroft Lane', 'Foxglove Lane',
];

const SUFFIX = {
  index:   ['Index Advisors', 'Passive Strategies', 'Index Funds', 'ETF Trust'],
  growth:  ['Growth Partners', 'Capital Management', 'Growth Equity', 'Investment Counsel'],
  value:   ['Value Investors', 'Asset Management', 'Value Partners'],
  income:  ['Income Funds', 'Dividend Management', 'Equity Income'],
  hedge:   ['Capital LP', 'Master Fund', 'Partners LP'],
  pension: ['Pension Plan', 'Retirement System', 'Investment Board'],
};

const CITIES = {
  Canada: ['Toronto', 'Montréal', 'Vancouver', 'Calgary'],
  'United States': ['New York', 'Boston', 'San Francisco', 'Chicago'],
  Europe: ['London', 'Edinburgh', 'Zurich', 'Oslo'],
  'Asia-Pacific': ['Tokyo', 'Singapore', 'Sydney'],
};

// count, chance of holding a given company, range of position (% of shares), quarterly noise, assets range ($B)
const SPEC = {
  index:   { n: 8,  p: 1.00, lo: 0.3, hi: 3.3, sd: 0.012, aum: [150, 900] },
  growth:  { n: 14, p: 0.62, lo: 0.3, hi: 2.6, sd: 0.10,  aum: [8, 120] },
  value:   { n: 10, p: 0.55, lo: 0.3, hi: 2.2, sd: 0.07,  aum: [5, 80] },
  income:  { n: 10, p: 0.62, lo: 0.4, hi: 2.8, sd: 0.05,  aum: [6, 90] },
  hedge:   { n: 10, p: 0.45, lo: 0.15, hi: 1.3, sd: 0.30, aum: [2, 30] },
  pension: { n: 8,  p: 0.60, lo: 0.4, hi: 2.4, sd: 0.035, aum: [20, 250] },
};

const INDEX_SIZES = [3.3, 2.7, 1.9, 0.9, 0.7, 0.5, 0.4, 0.3];

function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

function buildHolders(r) {
  const names = FIRST.slice();
  for (let i = names.length - 1; i > 0; i--) {           // seeded shuffle
    const j = Math.floor(r() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  const holders = [];
  let k = 0;
  for (const style of STYLES) {
    const spec = SPEC[style.id];
    for (let i = 0; i < spec.n; i++) {
      const u = r();
      const region = u < 0.45 ? 'Canada' : u < 0.80 ? 'United States' : u < 0.93 ? 'Europe' : 'Asia-Pacific';
      const turnover = style.id === 'hedge' ? 'High'
        : style.id === 'growth' ? (r() < 0.7 ? 'Medium' : 'High')
        : style.id === 'index' || style.id === 'pension' ? 'Low'
        : (r() < 0.6 ? 'Low' : 'Medium');
      const source = region === 'United States' ? '13F filing'
        : region === 'Canada' ? (r() < 0.6 ? '13F filing' : 'Fund report')
        : 'Fund report';
      const aum = Math.round(spec.aum[0] + (spec.aum[1] - spec.aum[0]) * Math.pow(r(), 1.5));
      const pctPos = {};                                   // % of each company's shares, by quarter
      for (const c of COMPANIES) {
        const series = new Array(NQ).fill(0);
        if (style.id === 'index') {
          let v = INDEX_SIZES[i] * (0.92 + 0.16 * r());
          for (let q = 0; q < NQ; q++) { v *= Math.exp(normal(r) * spec.sd); series[q] = v; }
        } else if (r() < spec.p) {
          let v = (spec.lo + (spec.hi - spec.lo) * Math.pow(r(), 1.6)) * Math.exp(normal(r) * 0.15);
          let holding = true;
          for (let q = 0; q < NQ; q++) {
            if (style.id === 'hedge' && q > 0) {
              if (holding && r() < 0.10) holding = false;
              else if (!holding && r() < 0.15) { holding = true; v = spec.lo + (spec.hi - spec.lo) * r() * 0.6; }
            }
            v *= Math.exp(normal(r) * spec.sd);
            series[q] = holding ? v : 0;
          }
        }
        pctPos[c.id] = series;
      }
      holders.push({
        id: 'H' + String(k + 1).padStart(2, '0'),
        name: names[k] + ' ' + pick(r, SUFFIX[style.id]),
        style: style.id, region, city: pick(r, CITIES[region]), turnover, source, aum, pctPos,
      });
      k++;
    }
  }
  return holders;
}

// The stories an analyst should find. Each one is written into the data on purpose,
// and tests/engine.test.mjs checks that the analytics surface them without being told.
function plantStories(holders, r) {
  const by = id => holders.filter(h => h.style === id);
  const growth = by('growth'), income = by('income'), hedge = by('hedge'), pension = by('pension'), value = by('value');

  // 1. Growth money rotating in over the last four quarters.
  for (const h of growth.slice(0, 6)) {
    const s = h.pctPos.NLR;
    if (s[0] === 0) { let v = 0.5 + 0.5 * r(); for (let q = 0; q < NQ; q++) { s[q] = v; v *= 1 + 0.03 * normal(r); } }
    let boost = 1;
    for (let q = 4; q < NQ; q++) { boost *= 1.07 + 0.03 * r(); s[q] = s[q] > 0 ? s[q] * boost : 0; }
  }
  // 2. A new growth holder building a position.
  growth[6].pctPos.NLR = [0, 0, 0, 0, 0, 0, 0.55, 0.85];
  // 3. A growth fund that owns four peers and no Northlake: the top target.
  Object.assign(growth[7], { aum: 96, turnover: 'Medium', region: 'United States', city: 'Boston', source: '13F filing' });
  growth[7].pctPos = { NLR: flat(0), CSP: wobble(r, 1.45), BRL: wobble(r, 1.2), PWS: flat(0), AHP: wobble(r, 1.05), SGI: wobble(r, 1.6) };
  // 4. The largest income holder trimming three quarters in a row.
  Object.assign(income[0], { aum: 88, turnover: 'Low', region: 'Canada', city: 'Toronto', source: 'Fund report' });
  income[0].pctPos.NLR = [2.60, 2.65, 2.70, 2.68, 2.70, 2.46, 2.16, 1.84];
  // 5. A hedge fund arriving in the latest quarter, and one leaving.
  hedge[0].pctPos.NLR = [0, 0, 0, 0, 0, 0, 0, 0.92];
  hedge[1].pctPos.NLR = [0.30, 0.45, 0.50, 0.55, 0.60, 0.58, 0.50, 0];
  // 6. A pension plan that owns all five peers and no Northlake: the second target.
  Object.assign(pension[0], { aum: 212, turnover: 'Low', region: 'Canada', city: 'Montréal', source: '13F filing' });
  pension[0].pctPos = { NLR: flat(0), CSP: wobble(r, 1.25), BRL: wobble(r, 0.9), PWS: wobble(r, 0.8), AHP: wobble(r, 1.3), SGI: wobble(r, 1.1) };
  // 7. A steady, large pension holder and a value fund adding every quarter.
  pension[1].pctPos.NLR = wobble(r, 2.1);
  value[0].pctPos.NLR = [0.60, 0.66, 0.74, 0.80, 0.90, 1.00, 1.12, 1.25];
}

const flat = v => new Array(NQ).fill(v);
function wobble(r, v) { return Array.from({ length: NQ }, () => v * (1 + 0.02 * normal(r))); }

const EVENTS = [
  { date: '2025-02-13', label: 'Q4 results', kind: 'results', jump: 0.031 },
  { date: '2025-05-08', label: 'Q1 results: weak wind output', kind: 'results', jump: -0.042 },
  { date: '2025-08-07', label: 'Q2 results', kind: 'results', jump: 0.024 },
  { date: '2025-11-06', label: 'Q3 results', kind: 'results', jump: 0.012 },
  { date: '2026-02-12', label: 'Q4 results: two new contracts', kind: 'results', jump: 0.056 },
  { date: '2026-05-07', label: 'Q1 results: project delay', kind: 'results', jump: -0.028 },
  { date: '2026-08-06', label: 'Q2 results', kind: 'results', jump: 0.039 },
  { date: '2026-09-16', label: 'Investor day', kind: 'company', jump: 0.018, vol: 1.5 },
  { date: '2026-09-18', label: 'Index rebalance', kind: 'market', jump: 0, vol: 3.2 },
  { date: '2026-10-22', label: 'Peer profit warning (Cascadia)', kind: 'market', sector: -0.035, vol: 1.9 },
  { date: '2026-11-05', label: 'Q3 results: guidance raised', kind: 'results', jump: 0.063 },
];

function buildMarket(r) {
  const dates = [];
  for (let t = Date.UTC(2024, 11, 2); t <= Date.UTC(2026, 10, 25); t += 86400000) {
    const d = new Date(t), wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) dates.push(d.toISOString().slice(0, 10));
  }
  const n = dates.length;
  const ev = Object.fromEntries(EVENTS.map(e => [e.date, e]));
  const sector = dates.map(d => 0.00025 + 0.008 * normal(r) + (ev[d]?.sector || 0));
  const series = {};
  for (const c of COMPANIES) {
    const beta = c.client ? 1.0 : 0.8 + 0.4 * r();
    const drift = c.client ? 0.00045 : 0.0001 + 0.0002 * r();
    const path = [1], rets = [0];
    for (let i = 1; i < n; i++) {
      let ret = drift + beta * sector[i] + 0.010 * normal(r);
      if (c.client && ev[dates[i]]?.jump) ret += ev[dates[i]].jump;
      if (c.id === 'CSP' && dates[i] === '2026-10-22') ret -= 0.09;
      rets.push(ret);
      path.push(path[i - 1] * (1 + ret));
    }
    // Bend the path so the two-year return lands on a chosen, believable figure.
    const want = Math.log(c.client ? 1.42 : 0.92 + 0.26 * r());
    const tilt = (want - Math.log(path[n - 1])) / (n - 1);
    for (let i = 1; i < n; i++) { path[i] *= Math.exp(tilt * i); rets[i] = path[i] / path[i - 1] - 1; }
    const k = c.price / path[n - 1];
    const s = { close: path.map(v => Math.round(v * k * 100) / 100) };
    if (c.client) {
      s.vol = rets.map((ret, i) => {
        const e = ev[dates[i]], prev = ev[dates[i - 1]];
        let m = Math.exp(0.32 * normal(r)) * (1 + Math.abs(ret) * 22);
        if (e) m *= e.vol || (e.kind === 'results' ? 2.4 : 1);
        if (prev && prev.kind === 'results') m *= 1.5;
        return Math.round(620000 * m / 100) * 100;
      });
    }
    series[c.id] = s;
  }
  return { dates, series, events: EVENTS.map(({ date, label, kind }) => ({ date, label, kind })) };
}

export function buildData(seed = 2026) {
  const r = rng(seed);
  const holders = buildHolders(r);
  plantStories(holders, r);
  const market = buildMarket(r);
  const companies = Object.fromEntries(COMPANIES.map(c => [c.id, c]));
  for (const h of holders) {                               // percentages become whole board lots
    h.pos = {};
    for (const c of COMPANIES) {
      h.pos[c.id] = h.pctPos[c.id].map(p => Math.max(0, Math.round((p / 100) * c.shares / 100) * 100));
    }
    delete h.pctPos;
  }
  const qIndex = QUARTERS.map(q => {                       // last trading day on or before each quarter end
    let i = market.dates.length - 1;
    while (i > 0 && market.dates[i] > q.end) i--;
    return i;
  });
  return {
    seed, client: 'NLR', companies, peers: COMPANIES.filter(c => !c.client).map(c => c.id),
    holders, market, quarters: QUARTERS, styles: STYLES,
    qPrice: qIndex.map(i => market.series.NLR.close[i]),
    insidersPct: 3.6,
  };
}
