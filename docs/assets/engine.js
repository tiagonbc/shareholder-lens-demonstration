// Shareholder Lens Demonstration - analytics. Pure functions over the data object; no DOM.

const sum = a => a.reduce((s, v) => s + v, 0);
const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export const HOLD_BAND = 2; // a position that moves less than 2% in a quarter counts as "held"

function statusOf(prev, cur) {
  if (prev === 0 && cur > 0) return 'New';
  if (prev > 0 && cur === 0) return 'Exited';
  const ch = (cur - prev) / prev * 100;
  if (ch > HOLD_BAND) return 'Added';
  if (ch < -HOLD_BAND) return 'Trimmed';
  return 'Held';
}

// How many quarters in a row, ending at q, the holder has been selling (or buying).
function streak(series, q, dir) {
  let n = 0;
  for (let j = q; j > 0; j--) {
    const st = statusOf(series[j - 1], series[j]);
    const hit = dir < 0 ? (st === 'Trimmed' || st === 'Exited') : (st === 'Added' || st === 'New');
    if (!hit) break;
    n++;
  }
  return n;
}

export function action(row) {
  if (row.status === 'New') return { key: 'welcome', label: 'Welcome' };
  if (row.status === 'Exited') return { key: 'winback', label: 'Win back' };
  if (row.status === 'Trimmed' && ((row.sellStreak >= 2 && row.chgPct <= -5) || row.chgPct <= -10)) return { key: 'defend', label: 'Defend' };
  if (row.status === 'Added' && ((row.buyStreak >= 2 && row.chgPct >= 5) || row.chgPct >= 10)) return { key: 'reinforce', label: 'Reinforce' };
  return { key: 'maintain', label: 'Maintain' };
}

// One company's shareholder list for one quarter, with the change from the quarter before.
export function snapshot(data, cid, q) {
  const co = data.companies[cid];
  const rows = [];
  for (const h of data.holders) {
    const s = h.pos[cid], cur = s[q], prev = q > 0 ? s[q - 1] : cur;
    if (cur === 0 && prev === 0) continue;
    const row = {
      h, shares: cur, prev, chg: cur - prev,
      chgPct: prev > 0 ? (cur - prev) / prev * 100 : null,
      pct: cur / co.shares * 100,
      status: q > 0 ? statusOf(prev, cur) : 'Held',
      sellStreak: streak(s, q, -1), buyStreak: streak(s, q, 1),
    };
    row.streakSold = s[q - row.sellStreak] - cur;         // shares sold over the whole selling run
    if (cid === data.client) row.value = cur * data.qPrice[q];
    row.action = action(row);
    rows.push(row);
  }
  rows.sort((a, b) => b.shares - a.shares || a.h.id.localeCompare(b.h.id));
  rows.forEach((r, i) => { r.rank = r.shares > 0 ? i + 1 : null; });
  return rows;
}

export function styleMix(data, cid, q) {
  const co = data.companies[cid];
  const inst = sum(data.holders.map(h => h.pos[cid][q]));
  return data.styles.map(st => {
    const sh = sum(data.holders.filter(h => h.style === st.id).map(h => h.pos[cid][q]));
    return { id: st.id, name: st.name, color: st.color, shares: sh, pct: sh / co.shares * 100, ofInst: inst ? sh / inst * 100 : 0 };
  });
}

export const METRICS = [
  { id: 'inst',    label: 'Institutional ownership', unit: '%', note: 'of shares outstanding' },
  { id: 'holders', label: 'Institutional holders',   unit: '',  note: 'investors with a position' },
  { id: 'top10',   label: 'Top 10 holders',          unit: '%', note: 'of shares outstanding' },
  { id: 'active',  label: 'Actively managed',        unit: '%', note: 'of institutional shares, excludes index funds' },
  { id: 'hedge',   label: 'Hedge funds',             unit: '%', note: 'of institutional shares' },
  { id: 'foreign', label: 'Held outside Canada',     unit: '%', note: 'of institutional shares' },
];

export function metrics(data, cid, q) {
  const co = data.companies[cid];
  const held = data.holders.map(h => ({ h, sh: h.pos[cid][q] })).filter(x => x.sh > 0).sort((a, b) => b.sh - a.sh);
  const inst = sum(held.map(x => x.sh));
  const part = f => inst ? sum(held.filter(x => f(x.h)).map(x => x.sh)) / inst * 100 : 0;
  return {
    inst: inst / co.shares * 100,
    holders: held.length,
    top10: sum(held.slice(0, 10).map(x => x.sh)) / co.shares * 100,
    active: part(h => h.style !== 'index'),
    hedge: part(h => h.style === 'hedge'),
    foreign: part(h => h.region !== 'Canada'),
    instShares: inst,
  };
}

export function benchmark(data, q) {
  const all = Object.keys(data.companies).map(id => ({ id, name: data.companies[id].name, m: metrics(data, id, q) }));
  return METRICS.map(def => {
    const pts = all.map(c => ({ id: c.id, name: c.name, v: c.m[def.id], client: c.id === data.client }));
    const peerVals = pts.filter(p => !p.client).map(p => p.v);
    return { ...def, pts, client: pts.find(p => p.client).v, peerMedian: median(peerVals) };
  });
}

export function breadth(rows) {
  const out = { New: 0, Added: 0, Held: 0, Trimmed: 0, Exited: 0 };
  for (const r of rows) out[r.status]++;
  return out;
}

// Investors who own the peers but little or no Northlake, ranked by how good a fit they are.
export function targets(data, q, { style = 'all', minPeers = 2 } = {}) {
  const client = data.companies[data.client], price = data.qPrice[q];
  const out = [];
  for (const h of data.holders) {
    if (h.style === 'index') continue;                     // index funds hold by rule, not by choice
    if (style !== 'all' && h.style !== style) continue;
    const peerPct = data.peers.map(id => h.pos[id][q] / data.companies[id].shares * 100);
    const held = peerPct.filter(v => v > 0);
    if (held.length < minPeers) continue;
    const avgPeer = sum(held) / held.length;
    const own = h.pos[data.client][q] / client.shares * 100;
    if (own >= 0.25 * avgPeer) continue;                   // already holds a comparable position
    const st = data.styles.find(s => s.id === h.style);
    const parts = {
      peers: 40 * held.length / data.peers.length,
      conviction: 25 * Math.min(avgPeer, 1.5) / 1.5,
      fit: 20 * st.fit,
      patience: 15 * (h.turnover === 'Low' ? 1 : h.turnover === 'Medium' ? 0.6 : 0.2),
    };
    const room = Math.max(0, Math.round((avgPeer - own) / 100 * client.shares / 100) * 100);
    out.push({ h, own, peerPct, peersHeld: held.length, avgPeer, parts, score: Math.round(sum(Object.values(parts))), roomShares: room, roomValue: room * price });
  }
  out.sort((a, b) => b.score - a.score || b.roomValue - a.roomValue);
  return out;
}

// The three things worth telling the client first.
export function insights(data, q) {
  const rows = snapshot(data, data.client, q);
  const out = [];
  if (q >= 4) {
    const now = styleMix(data, data.client, q), then = styleMix(data, data.client, q - 4);
    const moves = now.filter(s => s.id !== 'index').map((s, i) => ({ s, d: s.ofInst - then.find(t => t.id === s.id).ofInst }));
    moves.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const m = moves[0];
    out.push({
      kind: 'style', big: (m.d > 0 ? '+' : '−') + Math.abs(m.d).toFixed(1) + ' pts',
      title: `${m.s.name} funds are ${m.d > 0 ? 'gaining' : 'losing'} weight`,
      text: `${m.s.name} investors hold ${m.s.ofInst.toFixed(1)}% of institutional shares, ${m.d > 0 ? 'up' : 'down'} from ${(m.s.ofInst - m.d).toFixed(1)}% a year ago.`,
      style: m.s.id,
    });
  }
  // A long-term holder selling quarter after quarter matters more than one fast-money trade.
  const sellers = rows.filter(r => r.action.key === 'defend').sort((a, b) => (b.sellStreak >= 2) - (a.sellStreak >= 2) || b.streakSold - a.streakSold);
  if (sellers.length) {
    const r = sellers[0];
    out.push({
      kind: 'seller', big: r.chgPct.toFixed(0).replace('-', '−') + '%', holder: r.h.id,
      title: `${r.h.name} is selling`,
      text: r.sellStreak >= 2
        ? `Trimmed for ${r.sellStreak} quarters in a row and still holds ${r.pct.toFixed(2)}% of the company.`
        : `Cut its position by ${Math.abs(r.chgPct).toFixed(0)}% this quarter; it still holds ${r.pct.toFixed(2)}%.`,
    });
  }
  const t = targets(data, q)[0];
  if (t) {
    out.push({
      kind: 'target', big: `${t.peersHeld} of ${data.peers.length}`, holder: t.h.id,
      title: `${t.h.name} owns the peers, not us`,
      text: `Holds ${t.peersHeld} of ${data.peers.length} peers at about ${t.avgPeer.toFixed(1)}% each${t.own > 0 ? ' and only a small Northlake position' : ' and no Northlake'}.`,
    });
  }
  return out;
}

// ---------- market ----------

export const PERIODS = [
  { id: '1W', days: 5, words: 'the past week' },
  { id: '1M', days: 21, words: 'the past month' },
  { id: '3M', days: 63, words: 'the past three months' },
  { id: '1Y', days: 252, words: 'the past year' },
];

export function periodStats(data, days) {
  const mk = data.market, n = mk.dates.length, a = n - 1 - days, b = n - 1;
  const ret = id => (mk.series[id].close[b] / mk.series[id].close[a] - 1) * 100;
  const c = mk.series[data.client];
  const peerRet = median(data.peers.map(ret));
  const yearVol = sum(c.vol.slice(n - 252)) / 252;
  const perVol = sum(c.vol.slice(a + 1)) / days;
  let bigI = a + 1, busyI = a + 1;
  for (let i = a + 1; i <= b; i++) {
    const move = Math.abs(c.close[i] / c.close[i - 1] - 1);
    if (move > Math.abs(c.close[bigI] / c.close[bigI - 1] - 1)) bigI = i;
    if (c.vol[i] > c.vol[busyI]) busyI = i;
  }
  const hi = Math.max(...c.close.slice(n - 252));
  const evOn = i => mk.events.find(e => e.date === mk.dates[i]) || null;
  return {
    a, b, days, ret: ret(data.client), peerRet, rel: ret(data.client) - peerRet,
    volRatio: perVol / yearVol, perVol, yearVol,
    big: { i: bigI, date: mk.dates[bigI], move: (c.close[bigI] / c.close[bigI - 1] - 1) * 100, event: evOn(bigI) },
    busy: { i: busyI, date: mk.dates[busyI], ratio: c.vol[busyI] / yearVol, event: evOn(busyI) },
    last: c.close[b], high: hi, offHigh: (c.close[b] / hi - 1) * 100,
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const niceDate = (iso, year = false) => `${MONTHS[+iso.slice(5, 7) - 1]} ${+iso.slice(8, 10)}${year ? ', ' + iso.slice(0, 4) : ''}`;
const signed = (v, d = 1) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);

export function commentary(data, period) {
  const s = periodStats(data, period.days);
  const name = 'Northlake';
  const dir = s.ret >= 0 ? 'rose' : 'fell';
  const vs = Math.abs(s.rel) < 1 ? 'in line with' : s.rel > 0 ? 'ahead of' : 'behind';
  const lines = [
    `${name} ${dir} ${Math.abs(s.ret).toFixed(1)}% over ${period.words}, ${vs} its peers (${signed(s.peerRet)}%).`,
  ];
  if (Math.abs(s.big.move) >= 2) {
    lines.push(`The largest move was ${signed(s.big.move)}% on ${niceDate(s.big.date)}${s.big.event ? ` (${s.big.event.label})` : ''}.`);
  } else {
    lines.push('No single day moved the shares more than 2%.');
  }
  const volWord = s.volRatio > 1.15 ? 'above' : s.volRatio < 0.87 ? 'below' : 'close to';
  lines.push(`Trading volume ran at ${s.volRatio.toFixed(1)}× the one-year average, ${volWord} normal; the busiest day was ${niceDate(s.busy.date)}${s.busy.event ? ` (${s.busy.event.label})` : ''}.`);
  lines.push(s.offHigh > -0.05
    ? `The shares closed at $${s.last.toFixed(2)}, a 52-week high.`
    : `The shares closed at $${s.last.toFixed(2)}, ${Math.abs(s.offHigh).toFixed(1)}% below the 52-week high.`);
  return { stats: s, lines };
}

export { median, sum };
