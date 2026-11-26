// Run with:  node --test tests/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildData, STYLES, QUARTERS } from '../docs/assets/data.js';
import * as E from '../docs/assets/engine.js';
import { squarify } from '../docs/assets/charts.js';

const data = buildData(2026);
const LAST = QUARTERS.length - 1;
const rows = E.snapshot(data, 'NLR', LAST);
const byStyle = id => data.holders.filter(h => h.style === id);
const rowOf = h => rows.find(r => r.h.id === h.id);
const sum = a => a.reduce((s, v) => s + v, 0);

test('the same seed builds the same world', () => {
  assert.deepEqual(buildData(2026).holders.map(h => h.pos.NLR), data.holders.map(h => h.pos.NLR));
  assert.notDeepEqual(buildData(7).holders.map(h => h.name), data.holders.map(h => h.name));
});

test('holdings are whole board lots and never negative', () => {
  for (const h of data.holders) for (const id of Object.keys(data.companies)) for (const v of h.pos[id]) {
    assert.ok(Number.isInteger(v) && v >= 0 && v % 100 === 0);
  }
  assert.equal(data.holders.length, 60);
  assert.equal(new Set(data.holders.map(h => h.name)).size, 60, 'investor names are unique');
});

test('institutions never own more than the company', () => {
  for (const id of Object.keys(data.companies)) for (let q = 0; q <= LAST; q++) {
    const m = E.metrics(data, id, q);
    assert.ok(m.inst > 20 && m.inst + data.insidersPct < 100, `${id} q${q}: ${m.inst}`);
    assert.ok(m.top10 <= m.inst);
  }
});

test('investor types add up to the institutional total', () => {
  for (let q = 0; q <= LAST; q++) {
    const mix = E.styleMix(data, 'NLR', q), m = E.metrics(data, 'NLR', q);
    assert.ok(Math.abs(sum(mix.map(s => s.pct)) - m.inst) < 1e-9);
    assert.ok(Math.abs(sum(mix.map(s => s.ofInst)) - 100) < 1e-9);
    assert.equal(mix.length, STYLES.length);
  }
});

test('the shareholder list is ranked, and changes reconcile', () => {
  const held = rows.filter(r => r.shares > 0);
  held.forEach((r, i) => { assert.equal(r.rank, i + 1); if (i) assert.ok(held[i - 1].shares >= r.shares); });
  for (const r of rows) assert.equal(r.shares - r.prev, r.chg);
  const b = E.breadth(rows);
  assert.equal(sum(Object.values(b)), rows.length);
  assert.equal(sum(rows.map(r => r.chg)), E.metrics(data, 'NLR', LAST).instShares - E.metrics(data, 'NLR', LAST - 1).instShares);
});

// ---- the eight stories written into the data: the analysis has to find each one unaided ----

test('story 1: growth money is rotating in', () => {
  const first = E.insights(data, LAST)[0];
  assert.equal(first.kind, 'style');
  assert.equal(first.style, 'growth');
  assert.ok(first.big.startsWith('+'));
});

test('story 2: a new growth holder is building a position', () => {
  const h = byStyle('growth')[6];
  assert.equal(E.snapshot(data, 'NLR', LAST - 1).find(r => r.h.id === h.id).status, 'New');
  assert.equal(rowOf(h).action.key, 'reinforce');
});

test('stories 3 and 6: investors who own the peers but no Northlake are top targets', () => {
  const top = E.targets(data, LAST).slice(0, 6).map(t => t.h.id);
  assert.ok(top.includes(byStyle('growth')[7].id));
  assert.ok(top.includes(byStyle('pension')[0].id));
  for (const t of E.targets(data, LAST)) {
    assert.notEqual(t.h.style, 'index');
    assert.ok(t.score >= 0 && t.score <= 100 && t.own < 0.25 * t.avgPeer && t.peersHeld >= 2);
  }
});

test('story 4: the income fund selling three quarters in a row is the lead seller', () => {
  const h = byStyle('income')[0], r = rowOf(h);
  assert.equal(r.sellStreak, 3);
  assert.equal(r.action.key, 'defend');
  assert.equal(E.insights(data, LAST).find(x => x.kind === 'seller').holder, h.id);
});

test('story 5: a hedge fund arrives and another leaves', () => {
  assert.equal(rowOf(byStyle('hedge')[0]).action.key, 'welcome');
  assert.equal(rowOf(byStyle('hedge')[1]).action.key, 'winback');
  assert.equal(rowOf(byStyle('hedge')[1]).shares, 0);
});

test('story 7: the value fund adding every quarter is flagged to reinforce', () => {
  const r = rowOf(byStyle('value')[0]);
  assert.equal(r.buyStreak, LAST);
  assert.equal(r.action.key, 'reinforce');
});

test('story 8: the steady pension holder is left alone', () => {
  const r = rowOf(byStyle('pension')[1]);
  assert.equal(r.action.key, 'maintain');
  assert.ok(r.rank <= 10);
});

// ---- market ----

test('prices and events line up', () => {
  const mk = data.market;
  assert.equal(mk.series.NLR.close.at(-1), 38.40);
  assert.equal(mk.dates.at(-1), '2026-11-25');
  for (const e of mk.events) assert.ok(mk.dates.includes(e.date), e.date);
  for (const d of mk.dates) { const wd = new Date(d + 'T00:00:00Z').getUTCDay(); assert.ok(wd >= 1 && wd <= 5); }
  assert.equal(data.qPrice.length, QUARTERS.length);
});

test('the commentary says what the numbers say', () => {
  for (const p of E.PERIODS) {
    const { stats: s, lines } = E.commentary(data, p), cl = data.market.series.NLR.close;
    assert.ok(Math.abs(s.ret - (cl.at(-1) / cl.at(-1 - p.days) - 1) * 100) < 1e-9);
    assert.ok(lines[0].includes(Math.abs(s.ret).toFixed(1) + '%'));
    assert.ok(lines[0].includes(s.ret >= 0 ? 'rose' : 'fell'));
    assert.ok(lines[0].includes(Math.abs(s.rel) < 1 ? 'in line with' : s.rel > 0 ? 'ahead of' : 'behind'));
    assert.ok(Math.abs(s.rel - (s.ret - s.peerRet)) < 1e-9);
  }
  const q3 = E.periodStats(data, 63);
  assert.equal(q3.big.date, '2026-11-05');
  assert.equal(q3.big.event.label, 'Q3 results: guidance raised');
});

test('the ownership map keeps every share', () => {
  const items = rows.filter(r => r.shares > 0).map(r => ({ value: r.shares }));
  const rects = squarify(items, 0, 0, 900, 480);
  assert.equal(rects.length, items.length);
  const area = sum(rects.map(r => r.w * r.h));
  assert.ok(Math.abs(area - 900 * 480) < 1e-6);
  for (const r of rects) assert.ok(r.x >= -1e-9 && r.y >= -1e-9 && r.x + r.w <= 900 + 1e-6 && r.y + r.h <= 480 + 1e-6);
});
