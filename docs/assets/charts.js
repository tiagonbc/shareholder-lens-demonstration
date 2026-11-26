// Shareholder Lens Demonstration - small chart helpers. No dependencies.

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pct = (v, d = 1) => v.toFixed(d) + '%';
export const signed = (v, d = 1, unit = '') => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d) + unit;
export function shares(n, sign = false) {
  const a = Math.abs(n), s = sign ? (n > 0 ? '+' : n < 0 ? '−' : '') : (n < 0 ? '−' : '');
  if (a >= 1e6) return s + (a / 1e6).toFixed(2) + 'M';
  if (a >= 1e3) return s + Math.round(a / 1e3) + 'K';
  return s + a;
}
export function money(v) {
  const a = Math.abs(v);
  if (a >= 1e9) return '$' + (a / 1e9).toFixed(1) + 'B';
  if (a >= 1e6) return '$' + Math.round(a / 1e6) + 'M';
  return '$' + Math.round(a / 1e3) + 'K';
}

// Squarified treemap. items: [{ value, ... }] sorted large to small. Returns [{ item, x, y, w, h }].
export function squarify(items, x, y, w, h) {
  const out = [];
  let rest = items.filter(i => i.value > 0);
  let remaining = rest.reduce((s, i) => s + i.value, 0);
  while (rest.length) {
    const short = Math.min(w, h), k = (w * h) / remaining;
    const worst = (total, minV, maxV) => {
      const s = total * k;
      return Math.max((short * short * maxV * k) / (s * s), (s * s) / (short * short * minV * k));
    };
    const row = [rest[0]];
    let rowSum = rest[0].value, i = 1;
    while (i < rest.length) {
      const v = rest[i].value;
      if (worst(rowSum + v, v, row[0].value) <= worst(rowSum, row[row.length - 1].value, row[0].value)) { row.push(rest[i]); rowSum += v; i++; }
      else break;
    }
    const area = rowSum * k;
    if (w >= h) {
      const cw = area / h; let cy = y;
      for (const it of row) { const ch = (it.value * k) / cw; out.push({ item: it, x, y: cy, w: cw, h: ch }); cy += ch; }
      x += cw; w -= cw;
    } else {
      const rh = area / w; let cx = x;
      for (const it of row) { const cw = (it.value * k) / rh; out.push({ item: it, x: cx, y, w: cw, h: rh }); cx += cw; }
      y += rh; h -= rh;
    }
    remaining -= rowSum;
    rest = rest.slice(row.length);
  }
  return out;
}

// Five-step blue/red scale around a grey midpoint, for "bought vs sold".
export const DIVERGE = [
  { max: -10, color: '#c9413f', ink: '#ffffff', label: 'Sold 10%+' },
  { max: -2, color: '#eda9a4', ink: '#14162b', label: 'Trimmed' },
  { max: 2, color: '#dfe3ea', ink: '#14162b', label: 'Held' },
  { max: 10, color: '#8fbcee', ink: '#14162b', label: 'Added' },
  { max: Infinity, color: '#2a78d6', ink: '#ffffff', label: 'Bought 10%+' },
];
export function divergeFor(row) {
  if (row.status === 'New') return DIVERGE[4];
  if (row.status === 'Exited') return DIVERGE[0];
  return DIVERGE.find(d => row.chgPct <= d.max);
}

// One-hue ramp for "how much of this company does the investor own".
export const SEQ = ['#cde2fb', '#86b6ef', '#3987e5', '#184f95'];
export function seqFor(p) {
  if (p <= 0) return null;
  return p <= 0.5 ? SEQ[0] : p <= 1 ? SEQ[1] : p <= 1.75 ? SEQ[2] : SEQ[3];
}

export function niceTicks(lo, hi, n = 4) {
  const span = hi - lo || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}
