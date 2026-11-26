// Shareholder Lens Demonstration - pages and interaction.
import { buildData } from './data.js';
import * as E from './engine.js';
import * as C from './charts.js';

const data = buildData(2026);
const LAST = data.quarters.length - 1;
const CLIENT = data.client;
const state = {
  q: LAST, map: 'style', moverStyle: 'all', tStyle: 'all', minPeers: 3, period: '3M',
  brief: { messages: true, owners: true, movers: true, targets: true, market: true, talk: true },
};

const $ = (s, el = document) => el.querySelector(s);
const main = $('#main');
const sum = a => a.reduce((s, v) => s + v, 0);
const styleOf = id => data.styles.find(s => s.id === id);
const holderOf = id => data.holders.find(h => h.id === id);
const Q = (q = state.q) => data.quarters[q];
const asOf = () => E.niceDate(Q().end, true);
let draws = [];

// ---------- small pieces ----------
const dot = st => `<i class="dot" style="background:${styleOf(st).color}"></i>`;
const hbtn = h => `<button class="hlink" data-holder="${h.id}">${C.esc(h.name)}</button>`;
const who = h => `<span class="who">${dot(h.style)}${hbtn(h)}</span>`;
const tag = a => `<span class="tag tag-${a.key}">${a.label}</span>`;
const attr = html => C.esc(html);
const chips = (key, cur, opts) => `<div class="chips" role="group">${opts.map(([v, label, color]) =>
  `<button class="chip${cur === v ? ' on' : ''}" data-set="${key}=${v}" aria-pressed="${cur === v}">${color ? `<i class="dot" style="background:${color}"></i>` : ''}${label}</button>`).join('')}</div>`;
const styleChips = (key, cur, withIndex = true) => chips(key, cur,
  [['all', 'All'], ...data.styles.filter(s => withIndex || s.id !== 'index').map(s => [s.id, s.name, s.color])]);
const arrow = v => (v > 0 ? '▲' : v < 0 ? '▼' : '•');
const changeText = r => r.status === 'New' ? 'New' : r.status === 'Exited' ? 'Exited' : C.signed(r.chgPct, 1, '%');

function holderTip(r) {
  const st = styleOf(r.h.style);
  return attr(`<b>${C.esc(r.h.name)}</b><span>${st.name} · ${r.h.city}</span>`
    + `<span>${r.pct.toFixed(2)}% of shares · ${C.shares(r.shares)}</span>`
    + `<span>Change: ${changeText(r)}${r.status !== 'Held' && r.chg ? ` (${C.shares(r.chg, true)})` : ''}</span>`);
}

function peerStrip(h, q) {
  const cell = (id, cls = '') => {
    const p = h.pos[id][q] / data.companies[id].shares * 100, col = C.seqFor(p);
    return `<i class="ps ${cls}${col ? '' : ' empty'}" style="${col ? `background:${col}` : ''}" data-tip="${attr(`<b>${data.companies[id].name}</b><span>${p > 0 ? p.toFixed(2) + '% of shares' : 'No position'}</span>`)}"></i>`;
  };
  return `<span class="strip">${cell(CLIENT, 'own')}<span class="gap"></span>${data.peers.map(id => cell(id)).join('')}</span>`;
}

// ---------- page: owners ----------
function owners() {
  const q = state.q, rows = E.snapshot(data, CLIENT, q), held = rows.filter(r => r.shares > 0);
  const m = E.metrics(data, CLIENT, q), mp = q > 0 ? E.metrics(data, CLIENT, q - 1) : null;
  const net = sum(rows.map(r => r.chg));
  const ins = E.insights(data, q);
  const vs = q > 0 ? `vs ${Q(q - 1).label}` : '';
  const d = (now, was, dec = 1, unit = ' pts') => mp ? `<span class="delta">${arrow(now - was)} ${Math.abs(now - was).toFixed(dec)}${unit} ${vs}</span>` : '<span class="delta">first quarter on file</span>';

  draws.push(() => drawSpark($('#spark')), () => drawTree($('#tree'), held), () => drawMix($('#mix')));

  const legend = state.map === 'style'
    ? data.styles.map(s => `<span>${dot(s.id)}${s.name}</span>`).join('')
    : C.DIVERGE.map(x => `<span><i class="dot sq" style="background:${x.color}"></i>${x.label}</span>`).join('');

  return `
  <section class="head">
    <div><h1>Who owns Northlake?</h1><p class="sub">Northlake Renewables (NLR) · holdings as of ${asOf()}</p></div>
  </section>

  <section class="tiles">
    <div class="tile hero">
      <span class="lab">Institutional ownership</span>
      <span class="val">${m.inst.toFixed(1)}<small>%</small></span>
      ${d(m.inst, mp?.inst)}
      <div id="spark" class="spark" aria-hidden="true"></div>
    </div>
    <div class="tile"><span class="lab">Institutional holders</span><span class="val">${m.holders}</span>${d(m.holders, mp?.holders, 0, '')}</div>
    <div class="tile"><span class="lab">Top 10 hold</span><span class="val">${m.top10.toFixed(1)}<small>%</small></span>${d(m.top10, mp?.top10)}</div>
    <div class="tile"><span class="lab">Net bought this quarter</span><span class="val">${q > 0 ? C.shares(net, true) : '–'}</span><span class="delta">${q > 0 ? `shares, ${net >= 0 ? 'about ' + C.money(net * data.qPrice[q]) + ' of demand' : 'about ' + C.money(net * data.qPrice[q]) + ' of supply'}` : 'first quarter on file'}</span></div>
  </section>

  ${ins.length ? `<section class="insights">${ins.map((x, i) => `
    <${x.holder ? `button data-holder="${x.holder}"` : 'div'} class="insight k-${x.kind}">
      <span class="num">${i + 1}</span>
      <span class="big">${x.big}</span>
      <b>${C.esc(x.title)}</b>
      <span class="txt">${C.esc(x.text)}</span>
    </${x.holder ? 'button' : 'div'}>`).join('')}</section>` : ''}

  <section class="card">
    <div class="card-h"><h2>Ownership map</h2>${chips('map', state.map, [['style', 'By investor type'], ['change', 'By change']])}</div>
    <div id="tree" class="tree"></div>
    <div class="legend">${legend}</div>
    <p class="hint">One box per investor, sized by shares held. Click a box to open the investor card.</p>
  </section>

  <section class="grid2">
    <div class="card">
      <div class="card-h"><h2>Investor mix over time</h2></div>
      <div id="mix" class="chart"></div>
      <div class="legend">${data.styles.map(s => `<span>${dot(s.id)}${s.name}</span>`).join('')}</div>
      <p class="hint">% of shares outstanding. Click a quarter to move the whole page there.</p>
    </div>
    <div class="card">
      <div class="card-h"><h2>Top 10 holders</h2></div>
      <div class="scroll"><table class="tbl">
        <thead><tr><th>#</th><th>Investor</th><th class="r">% of shares</th><th class="r hide-s">Change</th><th>Next step</th></tr></thead>
        <tbody>${held.slice(0, 10).map(r => `<tr>
          <td class="mut">${r.rank}</td>
          <td>${who(r.h)}</td>
          <td class="r num">${r.pct.toFixed(2)}%</td>
          <td class="r num hide-s chg-${r.chg > 0 ? 'up' : r.chg < 0 ? 'dn' : 'no'}">${q > 0 ? `${arrow(r.status === 'Held' ? 0 : r.chg)} ${changeText(r)}` : '–'}</td>
          <td>${tag(r.action)}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>
  </section>`;
}

function drawSpark(el) {
  if (!el || !el.clientWidth) return;
  const W = el.clientWidth || 160, H = 44, vals = data.quarters.map((_, i) => E.metrics(data, CLIENT, i).inst);
  const lo = Math.min(...vals), hi = Math.max(...vals), x = i => 6 + (W - 12) * i / LAST, y = v => 6 + (H - 12) * (1 - (v - lo) / (hi - lo || 1));
  el.innerHTML = `<svg width="${W}" height="${H}"><polyline fill="none" stroke="#9aa3ba" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/><circle cx="${x(state.q)}" cy="${y(vals[state.q])}" r="5" fill="#00b8d9" stroke="#fff" stroke-width="2"/></svg>`;
}

function fitName(name, w) {
  const fits = s => s.length * 6.3 <= w - 14;
  if (fits(name)) return name;
  const words = name.split(' ');
  for (let n = words.length - 1; n >= 1; n--) {
    const s = words.slice(0, n).join(' ');
    if (fits(s)) return n > 1 || s.length >= 7 ? s : '';   // never leave a lone short word such as "Blue"
  }
  return '';
}

function drawTree(el, held) {
  if (!el || !el.clientWidth) return;
  const W = el.clientWidth, H = W < 560 ? 460 : 480;
  el.style.height = H + 'px';
  const groups = data.styles.map(st => {
    const rows = held.filter(r => r.h.style === st.id);
    return { st, rows, value: sum(rows.map(r => r.shares)) };
  }).filter(g => g.value > 0).sort((a, b) => b.value - a.value);
  const total = data.companies[CLIENT].shares;
  let html = '';
  for (const g of C.squarify(groups, 0, 0, W, H)) {
    const st = g.item.st, head = g.h > 70 && g.w > 96 ? 22 : 0;
    if (head) html += `<div class="tm-head" style="left:${g.x + 4}px;top:${g.y + 3}px;width:${g.w - 8}px">${dot(st.id)}${st.name}<b>${(g.item.value / total * 100).toFixed(1)}%</b></div>`;
    const cells = C.squarify(g.item.rows.map(r => ({ value: r.shares, r })), g.x + 3, g.y + head + 2, g.w - 6, g.h - head - 5);
    for (const c of cells) {
      const r = c.item.r, col = state.map === 'style' ? { color: st.color, ink: st.ink } : C.divergeFor(r);
      const w = Math.max(2, c.w - 2), h = Math.max(2, c.h - 2);
      const name = h > 40 ? fitName(r.h.name, w) : '';
      const label = name ? `<span class="n">${C.esc(name)}</span><span class="v">${r.pct.toFixed(2)}%</span>`
        : (w > 46 && h > 22 ? `<span class="v">${r.pct.toFixed(1)}%</span>` : '');
      html += `<button class="tm-cell" data-holder="${r.h.id}" data-tip="${holderTip(r)}" aria-label="${C.esc(r.h.name)}, ${r.pct.toFixed(2)} percent of shares" style="left:${c.x + 1}px;top:${c.y + 1}px;width:${w}px;height:${h}px;background:${col.color};color:${col.ink}">${label}</button>`;
    }
  }
  el.innerHTML = html;
}

function drawMix(el) {
  if (!el || !el.clientWidth) return;
  const W = el.clientWidth, H = 250, m = { l: 36, r: 6, t: 10, b: 28 };
  const mixes = data.quarters.map((_, i) => E.styleMix(data, CLIENT, i));
  const max = Math.ceil(Math.max(...mixes.map(mx => sum(mx.map(s => s.pct)))) / 10) * 10;
  const band = (W - m.l - m.r) / mixes.length, bw = Math.min(24, band * 0.62), ph = H - m.t - m.b;
  const y = v => m.t + ph * (1 - v / max);
  let s = `<svg width="${W}" height="${H}" role="img" aria-label="Institutional ownership of Northlake by investor type, eight quarters">`;
  for (const t of C.niceTicks(0, max, 4)) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" class="grid${t === 0 ? ' base' : ''}"/><text x="${m.l - 6}" y="${y(t) + 4}" class="tick" text-anchor="end">${t}%</text>`;
  mixes.forEach((mx, i) => {
    const x = m.l + band * i + (band - bw) / 2;
    let acc = 0, segs = '';
    const parts = mx.filter(p => p.pct > 0);
    parts.forEach((p, j) => {
      const y1 = y(acc + p.pct), y0 = y(acc), h = Math.max(1, y0 - y1 - 2), top = j === parts.length - 1;
      const tip = attr(`<b>${p.name} · ${Q(i).label}</b><span>${p.pct.toFixed(1)}% of shares</span><span>${p.ofInst.toFixed(1)}% of institutional holdings</span>`);
      segs += top
        ? `<path d="M${x},${y1 + h}V${y1 + 4}Q${x},${y1} ${x + 4},${y1}H${x + bw - 4}Q${x + bw},${y1} ${x + bw},${y1 + 4}V${y1 + h}Z" fill="${p.color}" data-tip="${tip}"/>`
        : `<rect x="${x}" y="${y1}" width="${bw}" height="${h}" fill="${p.color}" data-tip="${tip}"/>`;
      acc += p.pct;
    });
    s += `<g class="col${i === state.q ? ' on' : ''}" data-q="${i}" role="button" tabindex="0" aria-label="${Q(i).label}"><rect x="${m.l + band * i}" y="${m.t}" width="${band}" height="${ph + m.b}" fill="transparent"/>${segs}<text x="${x + bw / 2}" y="${H - 9}" class="tick qlab" text-anchor="middle">${W < 430 ? Q(i).short.slice(0, 2) : Q(i).short}</text></g>`;
  });
  el.innerHTML = s + '</svg>';
}

// ---------- page: movers ----------
function movers() {
  const q = state.q;
  if (q === 0) return `<section class="head"><div><h1>Who moved this quarter?</h1><p class="sub">${Q().label} is the first quarter on file, so there is nothing to compare it with. Step forward a quarter.</p></div></section>`;
  const all = E.snapshot(data, CLIENT, q), b = E.breadth(all), n = all.length;
  const rows = all.filter(r => (state.moverStyle === 'all' || r.h.style === state.moverStyle) && r.status !== 'Held');
  const buyers = rows.filter(r => r.chg > 0).sort((x, y) => y.chg - x.chg).slice(0, 8);
  const sellers = rows.filter(r => r.chg < 0).sort((x, y) => x.chg - y.chg).slice(0, 8).reverse();
  const list = [...buyers, ...sellers], max = Math.max(1, ...list.map(r => Math.abs(r.chg)));
  const net = sum(all.map(r => r.chg));
  const order = [['New', 4], ['Added', 3], ['Held', 2], ['Trimmed', 1], ['Exited', 0]];

  const groups = [
    ['defend', 'Defend', 'Selling. Call before the next results.'],
    ['winback', 'Win back', 'Sold everything. Ask what changed.'],
    ['welcome', 'Welcome', 'New holder. Introduce management.'],
    ['reinforce', 'Reinforce', 'Buying. Keep them close.'],
  ].map(([key, label, why]) => ({ key, label, why, rows: all.filter(r => r.action.key === key).sort((x, y) => Math.abs(y.chg) - Math.abs(x.chg)) })).filter(g => g.rows.length);

  return `
  <section class="head">
    <div><h1>Who moved this quarter?</h1><p class="sub">Change in Northlake shares held, ${Q(q - 1).label} to ${Q().label}</p></div>
    <div class="headnum"><span class="val">${C.shares(net, true)}</span><span class="lab">net shares ${net >= 0 ? 'bought' : 'sold'} by institutions</span></div>
  </section>

  <section class="card">
    <div class="card-h"><h2>How many investors did what</h2></div>
    <div class="seg" role="img" aria-label="${order.map(([k]) => `${k} ${b[k]}`).join(', ')}">${order.filter(([k]) => b[k]).map(([k, i]) =>
      `<span style="flex:${b[k]};background:${C.DIVERGE[i].color};color:${C.DIVERGE[i].ink}" data-tip="${attr(`<b>${k}</b><span>${b[k]} of ${n} investors</span>`)}">${b[k] / n >= 0.04 ? b[k] : ''}</span>`).join('')}</div>
    <div class="legend">${order.map(([k, i]) => `<span><i class="dot sq" style="background:${C.DIVERGE[i].color}"></i>${k}</span>`).join('')}</div>
  </section>

  <section class="grid2 wide-left">
    <div class="card">
      <div class="card-h"><h2>Largest buyers and sellers</h2>${styleChips('moverStyle', state.moverStyle)}</div>
      ${list.length ? `<div class="mv"><div class="mv-axis"><span>Sold</span><span>Bought</span></div>${list.map(r => {
        const w = Math.abs(r.chg) / max * 26, pos = r.chg > 0;
        return `<div class="mv-row">
          <div class="mv-name">${dot(r.h.style)}${hbtn(r.h)}</div>
          <div class="mv-bar" data-tip="${holderTip(r)}">
            <i class="bar ${pos ? 'pos' : 'neg'}" style="${pos ? 'left' : 'right'}:50%;width:${w}%"></i>
            <span class="mv-val" style="${pos ? 'left' : 'right'}:calc(50% + ${w}% + 6px)">${C.shares(r.chg, true)}</span>
          </div>
          <div class="mv-tag">${tag(r.action)}</div>
        </div>`; }).join('')}</div>` : '<p class="empty">No moves of this type this quarter.</p>'}
      <p class="hint">Shares bought or sold in the quarter. Moves under ${E.HOLD_BAND}% of a position count as held.</p>
    </div>
    <div class="card">
      <div class="card-h"><h2>Calls to make</h2></div>
      ${groups.map(g => `<div class="calls">
        <div class="calls-h">${tag({ key: g.key, label: g.label })}<span>${g.why}</span></div>
        <ul>${g.rows.slice(0, 4).map(r => `<li>${dot(r.h.style)}${hbtn(r.h)}<span class="num">${changeText(r)}</span></li>`).join('')}</ul>
        ${g.rows.length > 4 ? `<p class="more">and ${g.rows.length - 4} more</p>` : ''}
      </div>`).join('')}
    </div>
  </section>`;
}

// ---------- page: peers & targets ----------
function peers() {
  const q = state.q, bm = E.benchmark(data, q);
  const tg = E.targets(data, q, { style: state.tStyle, minPeers: state.minPeers });
  const row = b => {
    const vals = b.pts.map(p => p.v), lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.08 || 1;
    const x = v => ((v - (lo - pad)) / (hi - lo + 2 * pad) * 100).toFixed(2);
    const f = v => b.unit === '%' ? v.toFixed(1) + '%' : String(Math.round(v));
    return `<div class="bm-row">
      <div class="bm-lab"><b>${b.label}</b><small>${b.note}</small></div>
      <div class="bm-track">
        <i class="bm-med" style="left:${x(b.peerMedian)}%" data-tip="${attr(`<b>Peer median</b><span>${f(b.peerMedian)}</span>`)}"></i>
        ${b.pts.filter(p => !p.client).map(p => `<i class="bm-dot" style="left:${x(p.v)}%" data-tip="${attr(`<b>${p.name}</b><span>${f(p.v)}</span>`)}"></i>`).join('')}
        <i class="bm-dot me" style="left:${x(b.client)}%" data-tip="${attr(`<b>Northlake</b><span>${f(b.client)}</span>`)}"></i>
      </div>
      <div class="bm-val"><b>${f(b.client)}</b><small>peers ${f(b.peerMedian)}</small></div>
    </div>`;
  };
  return `
  <section class="head">
    <div><h1>How do we compare, and who should we meet?</h1><p class="sub">Northlake against five peers · holdings as of ${asOf()}</p></div>
  </section>

  <section class="card">
    <div class="card-h"><h2>Northlake against its peers</h2>
      <div class="legend inline"><span><i class="bm-key me"></i>Northlake</span><span><i class="bm-key"></i>Each peer</span><span><i class="bm-key med"></i>Peer median</span></div></div>
    <div class="bm">${bm.map(row).join('')}</div>
  </section>

  <section class="card">
    <div class="card-h"><h2>Investors to meet next</h2>
      <div class="filters">${styleChips('tStyle', state.tStyle, false)}${chips('minPeers', state.minPeers, [[2, '2+ peers'], [3, '3+'], [4, '4+'], [5, 'All 5']])}</div></div>
    ${tg.length ? `<div class="scroll"><table class="tbl targets">
      <thead><tr><th>#</th><th>Investor</th>
        <th><span class="strip head"><span>NLR</span><span class="gap"></span>${data.peers.map(id => `<span>${id}</span>`).join('')}</span></th>
        <th>Fit score</th><th class="r">Could hold</th></tr></thead>
      <tbody>${tg.slice(0, 10).map((t, i) => `<tr>
        <td class="mut">${i + 1}</td>
        <td>${who(t.h)}<small class="under">${styleOf(t.h.style).name} · ${t.h.city}</small></td>
        <td>${peerStrip(t.h, q)}</td>
        <td><span class="score" data-tip="${attr(`<b>Fit score ${t.score} of 100</b><span>Peers owned: ${t.parts.peers.toFixed(0)} of 40</span><span>Size of those positions: ${t.parts.conviction.toFixed(0)} of 25</span><span>Investor type: ${t.parts.fit.toFixed(0)} of 20</span><span>Holding period: ${t.parts.patience.toFixed(0)} of 15</span>`)}"><i style="width:${t.score}%"></i></span><b class="num">${t.score}</b></td>
        <td class="r num"><b>${C.money(t.roomValue)}</b><small class="under">${C.shares(t.roomShares)} shares</small></td>
      </tr>`).join('')}</tbody></table></div>` : '<p class="empty">No investor matches these filters.</p>'}
    <div class="legend"><span class="mut">Share of each company owned:</span><span><i class="ps empty"></i>none</span>${C.SEQ.map((c, i) => `<span><i class="ps" style="background:${c}"></i>${['up to 0.5%', 'up to 1%', 'up to 1.75%', 'more'][i]}</span>`).join('')}</div>
    <p class="hint">These investors own the peers and little or no Northlake. “Could hold” is the position they would have at their average peer weight.</p>
  </section>`;
}

// ---------- page: market ----------
function market() {
  const period = E.PERIODS.find(p => p.id === state.period), c = E.commentary(data, period), s = c.stats;
  draws.push(() => drawMarket($('#mkt'), s));
  const last = data.market.dates.at(-1);
  return `
  <section class="head">
    <div><h1>What did the stock do?</h1><p class="sub">Northlake against the median of its five peers · to ${E.niceDate(last, true)}</p></div>
    ${chips('period', state.period, E.PERIODS.map(p => [p.id, p.id]))}
  </section>

  <section class="tiles four">
    <div class="tile hero"><span class="lab">Northlake</span><span class="val">${C.signed(s.ret, 1)}<small>%</small></span><span class="delta">$${s.last.toFixed(2)} last close</span></div>
    <div class="tile"><span class="lab">Peers</span><span class="val">${C.signed(s.peerRet, 1)}<small>%</small></span><span class="delta">median of five</span></div>
    <div class="tile"><span class="lab">Difference</span><span class="val">${C.signed(s.rel, 1)}<small> pts</small></span><span class="delta">${Math.abs(s.rel) < 1 ? 'in line with peers' : s.rel > 0 ? 'ahead of peers' : 'behind peers'}</span></div>
    <div class="tile"><span class="lab">Trading volume</span><span class="val">${s.volRatio.toFixed(1)}<small>×</small></span><span class="delta">the one-year average</span></div>
  </section>

  <section class="card">
    <div class="card-h"><h2>Price, rebased to 100</h2>
      <div class="legend inline"><span><i class="lk" style="background:#1b2f7a"></i>Northlake</span><span><i class="lk" style="background:#8a93a8"></i>Peer median</span><span><i class="lk thin"></i>Each peer</span><span><i class="dot" style="background:#6f46ce"></i>Event</span></div></div>
    <div id="mkt" class="chart mkt"></div>
    <p class="hint">Move across the chart to read any day. The lower bars are Northlake’s daily volume.</p>
  </section>

  <section class="card note">
    <div class="card-h"><h2>Commentary, ready to send</h2><button class="btn ghost" data-copy="${attr(c.lines.join('\n'))}">Copy text</button></div>
    <ul class="lines">${c.lines.map(l => `<li>${C.esc(l)}</li>`).join('')}</ul>
    <p class="hint">Written from the numbers above by a fixed set of rules, so it changes with the period.</p>
  </section>`;
}

function drawMarket(el, s) {
  if (!el || !el.clientWidth) return;
  const mk = data.market, W = el.clientWidth, H1 = W < 560 ? 240 : 300, H2 = 84, GAP = 18, m = { l: 40, r: W < 560 ? 54 : 92, t: 14 };
  const a = s.a, b = s.b, n = b - a, own = mk.series[CLIENT];
  const idx = id => { const cl = mk.series[id].close, base = cl[a]; return Array.from({ length: n + 1 }, (_, i) => cl[a + i] / base * 100); };
  const me = idx(CLIENT), ps = data.peers.map(idx), med = me.map((_, i) => E.median(ps.map(p => p[i])));
  const all = [...me, ...ps.flat()], lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.08;
  const pw = W - m.l - m.r, x = i => m.l + pw * i / n, y = v => m.t + (H1 - m.t - 8) * (1 - (v - (lo - pad)) / (hi - lo + 2 * pad));
  const path = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const H = H1 + GAP + H2 + 22;
  let g = `<svg width="${W}" height="${H}" role="img" aria-label="Northlake share price against the peer median, rebased to 100, with daily volume below">`;
  for (const t of C.niceTicks(lo - pad, hi + pad, 4)) g += `<line x1="${m.l}" x2="${m.l + pw}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${m.l - 6}" y="${y(t) + 4}" class="tick" text-anchor="end">${t}</text>`;
  for (const p of ps) g += `<path d="${path(p)}" class="ln faint"/>`;
  g += `<path d="${path(med)}" class="ln peer"/><path d="${path(me)}" class="ln me"/>`;
  const events = mk.events.map(e => ({ ...e, i: mk.dates.indexOf(e.date) - a })).filter(e => e.i > 0 && e.i <= n);
  for (const e of events) g += `<circle cx="${x(e.i)}" cy="${y(me[e.i])}" r="5" class="ev"/>`;
  let y1 = y(me[n]), y2 = y(med[n]);
  if (Math.abs(y1 - y2) < 15) { const mid = (y1 + y2) / 2, up = y1 <= y2 ? -1 : 1; y1 = mid + up * 8; y2 = mid - up * 8; }
  g += `<circle cx="${x(n)}" cy="${y(me[n])}" r="4.5" class="end me"/><circle cx="${x(n)}" cy="${y(med[n])}" r="4.5" class="end peer"/>`;
  g += `<text x="${x(n) + 9}" y="${y1 + 4}" class="endlab"><tspan class="b">${me[n].toFixed(1)}</tspan>${W < 560 ? '' : ' Northlake'}</text><text x="${x(n) + 9}" y="${y2 + 4}" class="endlab"><tspan class="b">${med[n].toFixed(1)}</tspan>${W < 560 ? '' : ' Peers'}</text>`;
  // volume
  const v0 = H1 + GAP, vols = own.vol.slice(a, b + 1), vmax = Math.max(...vols, s.yearVol) * 1.05, vy = v => v0 + H2 * (1 - v / vmax), bw = Math.max(1, Math.min(10, pw / (n + 1) - 1));
  const evDates = new Set(events.map(e => e.i));
  vols.forEach((v, i) => { if (i) g += `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${vy(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(v0 + H2 - vy(v)).toFixed(1)}" class="vol${evDates.has(i) ? ' hot' : ''}"/>`; });
  g += `<line x1="${m.l}" x2="${m.l + pw}" y1="${v0 + H2}" y2="${v0 + H2}" class="grid base"/><line x1="${m.l}" x2="${m.l + pw}" y1="${vy(s.yearVol)}" y2="${vy(s.yearVol)}" class="avg"/><text x="${m.l + pw + 9}" y="${vy(s.yearVol) + 4}" class="endlab">${W < 560 ? 'avg' : '1-yr average'}</text>`;
  g += `<text x="${m.l - 6}" y="${v0 + H2 + 4}" class="tick" text-anchor="end">0</text><text x="${m.l - 6}" y="${vy(vmax / 1.05) + 4}" class="tick" text-anchor="end">${C.shares(Math.round(vmax / 1.05))}</text>`;
  const nt = W < 560 ? 3 : 5, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (let k = 0; k <= nt; k++) {
    const i = Math.round(n * k / nt), dte = mk.dates[a + i];
    const lab = n > 130 ? `${MON[+dte.slice(5, 7) - 1]} ’${dte.slice(2, 4)}` : E.niceDate(dte);
    g += `<text x="${x(i)}" y="${H - 5}" class="tick" text-anchor="${k === 0 ? 'start' : k === nt ? 'end' : 'middle'}">${lab}</text>`;
  }
  g += `<g class="xh" hidden><line y1="${m.t}" y2="${v0 + H2}" class="xh-line"/><circle r="5" class="end me"/><circle r="5" class="end peer"/></g>`;
  g += `<rect data-xh x="${m.l}" y="${m.t}" width="${pw}" height="${v0 + H2 - m.t}" fill="transparent"/></svg>`;
  el.innerHTML = g;

  const xh = $('.xh', el), [ln] = xh.children, [, c1, c2] = xh.children, hit = $('[data-xh]', el);
  const move = ev => {
    const box = hit.getBoundingClientRect(), i = Math.max(0, Math.min(n, Math.round((ev.clientX - box.left) / box.width * n)));
    xh.removeAttribute('hidden');
    ln.setAttribute('x1', x(i)); ln.setAttribute('x2', x(i));
    c1.setAttribute('cx', x(i)); c1.setAttribute('cy', y(me[i])); c2.setAttribute('cx', x(i)); c2.setAttribute('cy', y(med[i]));
    const e = events.find(e2 => Math.abs(e2.i - i) <= (n > 130 ? 2 : n > 30 ? 1 : 0));
    showTip(`<b>${E.niceDate(mk.dates[a + i], true)}</b><span><i class="lk" style="background:#1b2f7a"></i>Northlake ${me[i].toFixed(1)} · $${own.close[a + i].toFixed(2)}</span><span><i class="lk" style="background:#8a93a8"></i>Peer median ${med[i].toFixed(1)}</span><span>Volume ${C.shares(own.vol[a + i])}</span>${e ? `<span class="evt"><i class="dot" style="background:#6f46ce"></i>${C.esc(e.label)} · ${E.niceDate(e.date)}</span>` : ''}`, ev.clientX, ev.clientY);
  };
  hit.addEventListener('pointermove', move);
  hit.addEventListener('pointerdown', move);
  hit.addEventListener('pointerleave', () => { xh.setAttribute('hidden', ''); hideTip(); });
}

// ---------- page: client brief ----------
function talkingPoints(q, rows, ins, tg) {
  const out = [];
  const seller = ins.find(x => x.kind === 'seller'), style = ins.find(x => x.kind === 'style');
  if (seller) { const r = rows.find(x => x.h.id === seller.holder); out.push(`Call ${r.h.name}: ${r.sellStreak >= 2 ? `${r.sellStreak} quarters of selling` : 'a large sale this quarter'}. Ask what changed in their view.`); }
  if (tg[0]) out.push(`Ask ${tg[0].h.name} for a first meeting: they own ${tg[0].peersHeld} of ${data.peers.length} peers and ${tg[0].own > 0 ? 'very little' : 'no'} Northlake.`);
  if (style) out.push(`${styleOf(style.style).name} funds are ${style.big.startsWith('+') ? 'arriving' : 'leaving'}: shape the next presentation around what they look for.`);
  const fresh = rows.filter(r => r.status === 'New'), gone = rows.filter(r => r.status === 'Exited');
  if (fresh.length) out.push(`Welcome ${fresh.map(r => r.h.name).join(' and ')}: new on the register this quarter.`);
  if (gone.length) out.push(`Find out why ${gone.map(r => r.h.name).join(' and ')} sold out.`);
  return out;
}

function brief() {
  const q = state.q, rows = E.snapshot(data, CLIENT, q), m = E.metrics(data, CLIENT, q), mix = E.styleMix(data, CLIENT, q);
  const ins = E.insights(data, q), tg = E.targets(data, q, { minPeers: 3 }), com = E.commentary(data, E.PERIODS[2]);
  const on = state.brief;
  const buyers = rows.filter(r => r.chg > 0).sort((a, b) => b.chg - a.chg).slice(0, 5), sellers = rows.filter(r => r.chg < 0).sort((a, b) => a.chg - b.chg).slice(0, 5);
  const mini = (title, list) => `<div><h4>${title}</h4><table class="tbl small"><tbody>${list.map(r => `<tr><td>${dot(r.h.style)}${C.esc(r.h.name)}</td><td class="r num">${C.shares(r.chg, true)}</td><td class="r num mut">${changeText(r)}</td></tr>`).join('') || '<tr><td class="mut">None</td></tr>'}</tbody></table></div>`;
  const sections = [['messages', 'Key messages'], ['owners', 'Ownership'], ['movers', 'Buyers and sellers'], ['targets', 'Targets'], ['market', 'Market'], ['talk', 'For the call']];
  return `
  <section class="head noprint">
    <div><h1>The client brief</h1><p class="sub">One page, built from the same numbers. Choose the sections, then print or save as PDF.</p></div>
    <button class="btn" data-print>Print or save PDF</button>
  </section>
  <div class="chips noprint brief-opts" role="group" aria-label="Sections">${sections.map(([k, label]) => `<button class="chip${on[k] ? ' on' : ''}" data-toggle="${k}" aria-pressed="${on[k]}">${on[k] ? '✓ ' : ''}${label}</button>`).join('')}</div>

  <article class="paper" id="paper">
    <header class="paper-h">
      <div><span class="eyebrow">Quarterly shareholder review · ${Q().label}</span><h2>Northlake Renewables</h2></div>
      <div class="paper-meta">Holdings as of ${asOf()}<br>Market data to ${E.niceDate(data.market.dates.at(-1), true)}<br>Prepared by Tiago Costa</div>
    </header>

    ${on.messages && ins.length ? `<section><h3>Three things to know</h3><ol class="msgs">${ins.map(x => `<li><b>${C.esc(x.title)}.</b> ${C.esc(x.text)}</li>`).join('')}</ol></section>` : ''}

    ${on.owners ? `<section><h3>Who owns the company</h3>
      <div class="figs"><div><b>${m.inst.toFixed(1)}%</b><span>held by institutions</span></div><div><b>${m.holders}</b><span>institutional holders</span></div><div><b>${m.top10.toFixed(1)}%</b><span>held by the top 10</span></div><div><b>${m.active.toFixed(0)}%</b><span>actively managed</span></div></div>
      <div class="seg slim" role="img" aria-label="${mix.map(x => `${x.name} ${x.ofInst.toFixed(0)} percent`).join(', ')}">${mix.filter(x => x.shares).map(x => `<span style="flex:${x.ofInst};background:${x.color};color:${styleOf(x.id).ink}">${x.ofInst >= 7 ? x.ofInst.toFixed(0) + '%' : ''}</span>`).join('')}</div>
      <div class="legend">${mix.map(x => `<span>${dot(x.id)}${x.name}${x.ofInst < 7 ? ' ' + x.ofInst.toFixed(0) + '%' : ''}</span>`).join('')}<span class="mut">share of institutional holdings</span></div></section>` : ''}

    ${on.movers && q > 0 ? `<section><h3>Buyers and sellers, ${Q(q - 1).label} to ${Q().label}</h3><div class="two">${mini('Largest buyers', buyers)}${mini('Largest sellers', sellers)}</div></section>` : ''}

    ${on.targets ? `<section><h3>Investors to meet next</h3><table class="tbl small"><thead><tr><th>Investor</th><th>Type</th><th class="r">Peers owned</th><th class="r">Fit score</th><th class="r">Could hold</th></tr></thead><tbody>${tg.slice(0, 5).map(t => `<tr><td>${dot(t.h.style)}${C.esc(t.h.name)}</td><td class="mut">${styleOf(t.h.style).name} · ${t.h.city}</td><td class="r num">${t.peersHeld} of ${data.peers.length}</td><td class="r num">${t.score}</td><td class="r num">${C.money(t.roomValue)}</td></tr>`).join('')}</tbody></table></section>` : ''}

    ${on.market ? `<section><h3>The market, past three months</h3><ul class="lines">${com.lines.map(l => `<li>${C.esc(l)}</li>`).join('')}</ul></section>` : ''}

    ${on.talk ? `<section><h3>For the call</h3><ul class="lines check">${talkingPoints(q, rows, ins, tg).map(l => `<li>${C.esc(l)}</li>`).join('')}</ul></section>` : ''}

    <footer class="paper-f">Demonstration document. Northlake Renewables, its peers and every investor named here are invented, and so are all figures. Not affiliated with Nasdaq.</footer>
  </article>`;
}

// ---------- page: about ----------
function about() {
  const map = [
    ['Research and interpret ownership data from multiple sources; shareholder analysis', 'Who owns Northlake?', '#/'],
    ['Identify key movements and trends in shareholder bases', 'Who moved this quarter?', '#/movers'],
    ['Peer benchmarking', 'How do we compare, and who should we meet?', '#/peers'],
    ['Actionable market commentary', 'What did the stock do?', '#/market'],
    ['Client-ready reports and presentations; client meetings', 'The client brief', '#/brief'],
  ];
  const terms = [
    ['Institutional ownership', 'The share of a company held by professional investors such as funds and pension plans.'],
    ['Investor type', 'How an investor picks stocks: index (owns everything in an index), growth, value, income, hedge fund, pension.'],
    ['13F filing', 'A quarterly US filing in which large investment managers list their holdings. It arrives up to 45 days after the quarter ends.'],
    ['Peer', 'A company investors compare with the client, usually in the same industry and of similar size.'],
    ['Targeting', 'Finding investors who are likely to buy the stock but do not own it yet, so management can meet them.'],
    ['Turnover', 'How often an investor trades. Low turnover means long holding periods.'],
    ['Rebased to 100', 'Every line starts at 100, so prices of different sizes can be compared on one scale.'],
  ];
  return `
  <section class="head"><div><h1>About this demonstration</h1><p class="sub">A work sample for the Capital Markets Analyst role, by Tiago Costa.</p></div></section>

  <section class="grid2">
    <div class="card prose">
      <h2>What it is</h2>
      <p>An investor relations team asks an analyst four questions every quarter: who owns us, who moved, how do we compare, and who should we meet. This app answers them for one invented client, then turns the answers into a one-page brief.</p>
      <p>I designed and built it myself, working with an AI coding agent under automated tests, and I can change any part of it.</p>
      <p class="links"><a class="btn" href="https://www.linkedin.com/in/tiagonbc">LinkedIn</a><a class="btn ghost" href="https://github.com/tiagonbc/shareholder-lens-demonstration">Source code</a></p>
    </div>
    <div class="card prose">
      <h2>What is real and what is not</h2>
      <ul>
        <li><b>Invented:</b> Northlake Renewables, its five peers, all 60 investors, every holding and every price.</li>
        <li><b>Real:</b> the method. Positions change quarter by quarter, the analysis reads only those positions, and nothing is typed in by hand.</li>
        <li><b>Tested:</b> eight stories are written into the data (a fund selling three quarters in a row, a new holder, investors who own the peers only). Automated tests check that the analysis finds each one.</li>
      </ul>
      <p class="hint">On a real desk the same pages would read regulatory filings (13F, fund reports, insider and early-warning reports), shareholder identification work and the client’s own meeting log.</p>
    </div>
  </section>

  <section class="card">
    <div class="card-h"><h2>The posting, page by page</h2></div>
    <table class="tbl map"><thead><tr><th>The role asks for</th><th>Where to see it</th></tr></thead>
    <tbody>${map.map(([ask, page, href]) => `<tr><td>${ask}</td><td><a href="${href}">${page}</a></td></tr>`).join('')}</tbody></table>
  </section>

  <section class="card">
    <div class="card-h"><h2>Words used here</h2></div>
    <dl class="gloss">${terms.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
  </section>`;
}

// ---------- investor card ----------
const drawer = $('#drawer'), scrim = $('#scrim');
let lastFocus = null;

const REASONS = {
  welcome: 'New on the register this quarter. Introduce management and the story.',
  winback: 'Sold the whole position. Ask what changed.',
  defend: 'Selling. Call before the next results.',
  reinforce: 'Adding. Keep them close to the story.',
  maintain: 'Steady holder. Keep the regular contact.',
};

function openDrawer(id) {
  const h = holderOf(id), st = styleOf(h.style), q = state.q, co = data.companies[CLIENT];
  const row = E.snapshot(data, CLIENT, q).find(r => r.h.id === id);
  const t = E.targets(data, q, { minPeers: 1 }).find(x => x.h.id === id);
  let act, why;
  if (row) { act = row.action; why = row.sellStreak >= 2 && act.key === 'defend' ? `Selling for ${row.sellStreak} quarters in a row. Call before the next results.` : REASONS[act.key]; }
  else if (t) { act = { key: 'target', label: 'Target' }; why = `Owns ${t.peersHeld} of ${data.peers.length} peers and no Northlake. Ask for a first meeting.`; }
  else { act = { key: 'maintain', label: 'Watch' }; why = 'Not a holder this quarter.'; }
  const series = h.pos[CLIENT], maxPeer = Math.max(0.5, ...Object.keys(data.companies).map(c => h.pos[c][q] / data.companies[c].shares * 100));
  lastFocus = document.activeElement;
  drawer.innerHTML = `
    <div class="dr-top"><span class="pill">${dot(h.style)}${st.name}</span><button class="x" data-close aria-label="Close investor card">×</button></div>
    <h2>${C.esc(h.name)}</h2>
    <p class="sub">${h.city} · ${h.region} · $${h.aum}B in equities · ${h.turnover.toLowerCase()} turnover</p>
    <div class="dr-act">${tag(act)}<span>${why}</span></div>
    <div class="dr-figs">
      <div><b>${row && row.shares ? row.pct.toFixed(2) + '%' : '0%'}</b><span>of Northlake</span></div>
      <div><b>${row && row.shares ? C.shares(row.shares) : '0'}</b><span>shares</span></div>
      <div><b>${row && q > 0 ? changeText(row) : '–'}</b><span>this quarter</span></div>
      <div><b>${row && row.rank ? '#' + row.rank : '–'}</b><span>rank</span></div>
    </div>
    <h3>Position in Northlake</h3>
    <div id="dr-chart" class="chart"></div>
    <h3>What else they own</h3>
    <div class="dr-peers">${Object.values(data.companies).map(c => {
      const p = h.pos[c.id][q] / c.shares * 100;
      return `<div class="${c.client ? 'me' : ''}"><span>${c.name}</span><span class="pbar"><i style="width:${(p / maxPeer * 100).toFixed(1)}%"></i></span><b class="num">${p > 0 ? p.toFixed(2) + '%' : '–'}</b></div>`;
    }).join('')}</div>
    <p class="hint">% of each company’s shares · source: ${h.source.toLowerCase()} · as of ${asOf()}${row?.value ? ` · position worth about ${C.money(row.value)}` : ''}</p>`;
  drawer.hidden = false; scrim.hidden = false;
  requestAnimationFrame(() => { drawer.classList.add('open'); scrim.classList.add('open'); drawHistory($('#dr-chart'), series, co); $('.x', drawer).focus(); });
}

function closeDrawer() {
  if (drawer.hidden) return;
  drawer.classList.remove('open'); scrim.classList.remove('open');
  setTimeout(() => { drawer.hidden = true; scrim.hidden = true; }, 180);
  lastFocus?.focus?.();
}

function drawHistory(el, series, co) {
  if (!el || !el.clientWidth) return;
  const W = el.clientWidth, H = 150, m = { l: 6, r: 6, t: 22, b: 24 }, n = series.length;
  const vals = series.map(v => v / co.shares * 100), max = Math.max(0.2, ...vals) * 1.1;
  const band = (W - m.l - m.r) / n, bw = Math.min(24, band * 0.6), ph = H - m.t - m.b, y = v => m.t + ph * (1 - v / max);
  let s = `<svg width="${W}" height="${H}" role="img" aria-label="Position in Northlake over eight quarters, percent of shares"><line x1="${m.l}" x2="${W - m.r}" y1="${m.t + ph}" y2="${m.t + ph}" class="grid base"/>`;
  vals.forEach((v, i) => {
    const x = m.l + band * i + (band - bw) / 2, yy = y(v), h = m.t + ph - yy, on = i === state.q;
    const tip = attr(`<b>${Q(i).label}</b><span>${v > 0 ? v.toFixed(2) + '% of shares · ' + C.shares(series[i]) : 'No position'}</span>`);
    if (v > 0) s += `<path d="M${x},${yy + h}V${yy + Math.min(4, h)}Q${x},${yy} ${x + 4},${yy}H${x + bw - 4}Q${x + bw},${yy} ${x + bw},${yy + Math.min(4, h)}V${yy + h}Z" class="hcol${on ? ' on' : ''}" data-tip="${tip}"/>`;
    if (on) s += `<text x="${x + bw / 2}" y="${(v > 0 ? yy : m.t + ph) - 6}" class="endlab b" text-anchor="middle">${v > 0 ? v.toFixed(2) + '%' : 'none'}</text>`;
    s += `<text x="${x + bw / 2}" y="${H - 7}" class="tick${on ? ' on' : ''}" text-anchor="middle">${Q(i).short.slice(0, 2)}<tspan class="yr"> ${Q(i).short.slice(3)}</tspan></text>`;
  });
  el.innerHTML = s + '</svg>';
}

// ---------- tooltip ----------
const tip = $('#tip');
function showTip(html, cx, cy) {
  tip.innerHTML = html; tip.hidden = false;
  const r = tip.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
  let x = cx + 14, y = cy + 14;
  if (x + r.width > vw - 8) x = Math.max(8, cx - r.width - 14);
  if (y + r.height > vh - 8) y = Math.max(8, cy - r.height - 14);
  tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}
function hideTip() { tip.hidden = true; }
document.addEventListener('pointermove', e => {
  if (e.target.closest?.('[data-xh]')) return;
  const t = e.target.closest?.('[data-tip]');
  if (t) showTip(t.dataset.tip, e.clientX, e.clientY); else hideTip();
});
document.addEventListener('focusin', e => {
  const t = e.target.closest?.('[data-tip]');
  if (t) { const r = t.getBoundingClientRect(); showTip(t.dataset.tip, r.left + r.width / 2, r.bottom); }
});
document.addEventListener('focusout', hideTip);
window.addEventListener('scroll', hideTip, { passive: true });

// ---------- shell ----------
const ROUTES = [
  ['/', 'Owners', owners], ['/movers', 'Movers', movers], ['/peers', 'Peers & targets', peers],
  ['/market', 'Market', market], ['/brief', 'Client brief', brief], ['/about', 'About', about],
];

function render(keepScroll = true) {
  const path = location.hash.replace(/^#/, '') || '/';
  const route = ROUTES.find(r => r[0] === path) || ROUTES[0];
  const sy = window.scrollY;
  draws = [];
  main.innerHTML = route[2]();
  $('#nav').innerHTML = ROUTES.map(([p, label]) => `<a href="#${p}"${p === route[0] ? ' class="on" aria-current="page"' : ''}>${label}</a>`).join('');
  $('#qstep').innerHTML = `<button data-qstep="-1" aria-label="Previous quarter"${state.q === 0 ? ' disabled' : ''}>‹</button><span>${Q().label}</span><button data-qstep="1" aria-label="Next quarter"${state.q === LAST ? ' disabled' : ''}>›</button>`;
  $('#qstep').classList.toggle('dim', route[0] === '/market' || route[0] === '/about');
  document.title = `${route[1]} · Shareholder Lens · Demonstration`;
  draws.forEach(f => f());
  if (keepScroll) window.scrollTo(0, sy);
  $('#nav .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-holder],[data-set],[data-q],[data-qstep],[data-toggle],[data-close],[data-print],[data-copy]');
  if (e.target === scrim) return closeDrawer();
  if (!el) return;
  if (el.dataset.close !== undefined) return closeDrawer();
  if (el.dataset.print !== undefined) return window.print();
  if (el.dataset.copy !== undefined) {
    navigator.clipboard?.writeText(el.dataset.copy).then(() => { el.textContent = 'Copied'; setTimeout(() => { el.textContent = 'Copy text'; }, 1600); }, () => { el.textContent = 'Select and copy below'; });
    return;
  }
  if (el.dataset.holder) { hideTip(); return openDrawer(el.dataset.holder); }
  if (el.dataset.set) { const [k, v] = el.dataset.set.split('='); state[k] = v !== '' && !isNaN(+v) ? +v : v; }
  else if (el.dataset.q !== undefined) state.q = +el.dataset.q;
  else if (el.dataset.qstep) state.q = Math.max(0, Math.min(LAST, state.q + +el.dataset.qstep));
  else if (el.dataset.toggle) state.brief[el.dataset.toggle] = !state.brief[el.dataset.toggle];
  hideTip();
  render();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeDrawer();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-q]')) { e.preventDefault(); state.q = +e.target.dataset.q; render(); }
});
window.addEventListener('hashchange', () => { closeDrawer(); render(false); window.scrollTo(0, 0); main.focus({ preventScroll: true }); });
// Redraw the charts whenever the page width changes (window resize, or a tab that loaded while hidden).
let rz, lastW = main.clientWidth;
new ResizeObserver(() => {
  const w = main.clientWidth;
  if (w === lastW || w === 0) return;
  lastW = w; clearTimeout(rz); rz = setTimeout(() => draws.forEach(f => f()), 100);
}).observe(main);

render(false);
