// Living type. Draws Archivo from its outlines and morphs every letter between condensed and expanded, live, so a word can always
// fill its box exactly while each letter grows, squeezes, stretches or reacts to the beat. True variable-width shapes, not scaling.
let T = null; export const loadType = async () => (T ||= await (await fetch('/js/type3.json')).json());
const parsed = new Map();
function outline(ch) {
  if (parsed.has(ch)) return parsed.get(ch); const a = T.x.glyphs[ch], b = T.n.glyphs[ch]; if (!a) return null; const A = a.o ? a.o.split(' ') : [], B = b.o ? b.o.split(' ') : [], ops = []; const same = A.length === B.length;
  for (let i = 0; i < A.length;) { const op = A[i++], n = op === 'q' ? 4 : op === 'b' ? 6 : 2; ops.push([op, A.slice(i, i + n).map(Number), (same ? B : A).slice(i, i + n).map(Number)]); i += n; }
  const r = { ops, wx: a.ha, wn: b.ha }; parsed.set(ch, r); return r;
}
const CAP = 686;
// rows: [{t:'WORD', c:'#fff'}], style(rowIndex, letterIndex, count, time) -> {w: weight, h?: 0..1 height factor, y?: offset px}
export class Flex {
  constructor(parent, { w = 1808, h = 900, x = 56, y = 56, rows, gap = 18, track = 6, color = '#F6F1E7', style = () => ({ w: 1 }), rowStyle = () => 1, fps = 60, z = 1 }) {
    Object.assign(this, { w, h, rows: rows.map(r => typeof r === 'string' ? { t: r } : r), gap, track, color, style, rowStyle, born: performance.now(), fps });
    const c = this.c = document.createElement('canvas'), pad = this.pad = 40; c.width = w + pad * 2; c.height = h + pad * 2; c.style.cssText = `position:absolute;left:${x - pad}px;top:${y - pad}px;width:${c.width}px;height:${c.height}px;z-index:${z}`; parent.append(c); this.x = c.getContext('2d'); this.last = 0; this.seen = false; this.loop = this.loop.bind(this); requestAnimationFrame(this.loop); this.draw(0);
  }
  loop(t) { if (this.c.isConnected) this.seen = true; else if (this.seen || t - this.born > 4000) return; requestAnimationFrame(this.loop); if (t - this.last < 1000 / this.fps - 2) return; this.last = t; this.draw((t - this.born) / 1000); }
  set(rows) { this.rows = rows.map(r => typeof r === 'string' ? { t: r } : r); this.born = performance.now(); }
  draw(t) {
    const { x, w, h, gap, track, pad } = this; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.c.width, this.c.height); const rh = this.rows.map((r, i) => Math.max(.02, this.rowStyle(i, t))), sum = rh.reduce((a, b) => a + b, 0), H = h - gap * (this.rows.length - 1); let y = pad;
    this.rows.forEach((r, ri) => { const hh = H * rh[ri] / sum, sy = hh / CAP, ls = [...r.t], n = ls.length, st = ls.map((_, i) => this.style(ri, i, n, t)), G = ls.map(outline), W = w - track * (n - 1);
      const base = ls.map((ch, i) => G[i] && ch !== ' ' ? (G[i].wx + G[i].wn) / 2 * Math.max(.03, st[i].w) : 0), ink = base.reduce((a, b) => a + b, 0) / (base.filter(Boolean).length || 1); ls.forEach((ch, i) => { if (ch === ' ') base[i] = ink * .5; }); const tot = base.reduce((a, b) => a + b, 0) || 1; let px = pad; x.fillStyle = r.c || this.color;
      ls.forEach((ch, i) => { const cw = W * base[i] / tot, g = G[i]; if (g && g.ops.length) { const nat = cw / sy, k = Math.max(0, Math.min(1, (nat - g.wn) / (g.wx - g.wn || 1))), gw = g.wn + (g.wx - g.wn) * k, sx = cw / gw, s = st[i], hf = s.h ?? 1, a = s.a ?? 1; if (a > 0) { x.globalAlpha = a; x.setTransform(sx, 0, (s.sk || 0) * sx, -sy * hf, px + (s.x || 0), y + hh + (s.y || 0)); x.beginPath(); for (const [op, A, B] of g.ops) { const p = A.map((v, j) => B[j] + (v - B[j]) * k); if (op === 'm') x.moveTo(p[0], p[1]); else if (op === 'l') x.lineTo(p[0], p[1]); else if (op === 'q') x.quadraticCurveTo(p[2], p[3], p[0], p[1]); else x.bezierCurveTo(p[2], p[3], p[4], p[5], p[0], p[1]); } x.fill(); } } px += cw + track; }); y += hh + gap; });
    x.globalAlpha = 1;
  }
}
const out = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * Math.max(0, t)), wv = Math.sin;
export const STYLE = {
  wave: (amp = .55, sp = 1.5, ph = .8) => (r, i, n, t) => ({ w: 1 + amp * wv(t * sp - i * ph + r * 1.7), h: 1, y: 0 }),
  enter: (inner, st = .06, dur = .9) => (r, i, n, t) => { const k = out((t - (r * 2 + i) * st) / dur), s = inner(r, i, n, t); return { ...s, w: s.w * (.06 + .94 * k), h: (s.h ?? 1) * k }; },
  beat: (bpm, amp = .8) => (r, i, n, t) => { const b = t * bpm / 60, k = Math.pow(1 - b % 1, 3), hot = Math.floor(b) % n === i; return { w: 1 + (hot ? amp * 1.6 * k : -.12 * k), h: 1 }; },
  boil: (fps = 9) => (r, i, n, t) => { const f = Math.floor(t * fps), q = s => { const v = wv((f * 12.9 + i * 78.2 + r * 37.7 + s) * 43.75) * 1e4; return v - Math.floor(v) - .5; }; return { w: 1 + q(1) * .34, h: 1 + q(2) * .1, y: q(3) * 10, sk: q(4) * .1 }; },
};
