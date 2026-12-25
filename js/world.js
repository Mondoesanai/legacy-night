// The 3D stage: five pillars, real light, real shadows. Used only for the moments that deserve it; everything else is 2D.
import * as T from './three.js';
import { PEOPLE, VALUES, PILLARS } from './show.js';
const g = window.gsap, EX = 'expo.out', IO = 'expo.inOut', H = 2.8125, PI = Math.PI;
export const HEX = { red: '#FF3D1F', sun: '#FFC21A', green: '#00A862', cobalt: '#1F3BFF', pink: '#FF4F9A', ink: '#0A0A0F', bone: '#F6F1E7' };
const C5 = ['red', 'sun', 'green', 'cobalt', 'pink'], ON = { red: 'bone', sun: 'ink', green: 'bone', cobalt: 'bone', pink: 'ink', ink: 'bone', bone: 'ink' }, LET = 'DAVIS';
let R, type, ok = null, images = new Map(), aniso = 4, quality = 1;
export const world = { get ok() { return ok; }, get info() { return { quality, calls: R?.info.render.calls, tris: R?.info.render.triangles, fps }; } };
let cur = null, fps = 60, slow = 0;

export async function initWorld(canvas) {
  try {
    type = await (await fetch('/js/type3.json')).json();
    R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.setSize(1920, 1080, false); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping; aniso = Math.min(8, R.capabilities.getMaxAnisotropy());
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; }); canvas.addEventListener('webglcontextrestored', () => { ok = true; });
    g.ticker.add(frame); ok = true;
  } catch (e) { console.warn('no 3D on this machine, using the flat show', e); ok = false; }
  return ok;
}
let last = 0;
function frame(time) {
  if (!cur || !ok) return; const dt = Math.min(.1, time - last); last = time; if (dt > 0 && !document.hidden) { fps += (1 / dt - fps) * .03; if (fps < 38 && ++slow > 150 && quality > .5) { slow = -200; quality -= .25; R.setPixelRatio(quality); R.setSize(1920, 1080, false); if (quality < .8 && cur.key.shadow.mapSize.x > 1024) { cur.key.shadow.mapSize.set(1024, 1024); cur.key.shadow.map?.dispose(); cur.key.shadow.map = null; } } else if (fps > 45) slow = Math.max(0, slow - 1); }
  cur.step(dt); R.render(cur.scene, cur.cam);
}
// ---------- materials & type ----------
const mats = new Map(); const mat = c => { const k = HEX[c] || c; if (!mats.has(k)) mats.set(k, new T.MeshLambertMaterial({ color: k })); return mats.get(k); };
const deep = c => { const k = 'deep' + c; if (!mats.has(k)) mats.set(k, new T.MeshLambertMaterial({ color: new T.Color(HEX[c] || c).multiplyScalar(.72) })); return mats.get(k); };
const geos = new Map();
function glyph(f, ch, depth) {
  const k = f + ch + depth; if (geos.has(k)) return geos.get(k); const d = type[f].glyphs[ch]; if (!d || !d.o) return null;
  const sp = new T.ShapePath(), o = d.o.split(' '), s = 1 / type[f].cap; let i = 0; while (i < o.length) { const op = o[i++], n = () => +o[i++] * s; if (op === 'm') sp.moveTo(n(), n()); else if (op === 'l') sp.lineTo(n(), n()); else if (op === 'q') { const x = n(), y = n(), a = n(), b = n(); sp.quadraticCurveTo(a, b, x, y); } else { const x = n(), y = n(), a = n(), b = n(), c = n(), e = n(); sp.bezierCurveTo(a, b, c, e, x, y); } }
  const geo = new T.ExtrudeGeometry(sp.toShapes(false), { depth, curveSegments: 10, bevelEnabled: true, bevelThickness: .012, bevelSize: .008, bevelSegments: 2 }); geos.set(k, geo); return geo;
}
// real extruded letters, each its own mesh so each can move. Unit = cap height 1, origin bottom-left, front at z=0
export function text3(str, { size = 1, depth = .3, c = 'bone', side, f = 'x', track = -.02, max } = {}) {
  const G = new T.Group(); G.letters = []; let x = 0; const s = 1 / type[f].cap; [...str].forEach((ch, i) => { const d = type[f].glyphs[ch] || type[f].glyphs[' ']; if (i) x += (type[f].kern[str[i - 1] + ch] || 0) * s + track; const geo = glyph(f, ch, depth); if (geo) { const m = new T.Mesh(geo, [mat(c), side ? mat(side) : deep(c)]); m.castShadow = m.receiveShadow = true; const p = new T.Group(); p.position.x = x; m.position.z = -depth; p.add(m); G.add(p); G.letters.push(p); } x += d.ha * s; });
  if (max && x * size > max) size = max / x; G.scale.setScalar(size); G.w = x * size; G.h = size; return G;
}
// ---------- textures ----------
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; t.minFilter = T.LinearMipmapLinearFilter; return t; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const FONT = { x: s => `900 extra-expanded ${s}px Arch`, n: s => `900 extra-condensed ${s}px Arch`, l: s => `800 ${s}px Arch`, b: s => `italic 700 ${s}px Bod` };
function wrap(x, t, w) { const out = []; let l = ''; for (const word of t.split(' ')) { const n = l ? l + ' ' + word : word; if (x.measureText(n).width > w && l) { out.push(l); l = word; } else l = n; } l && out.push(l); return out; }
export function drawText(x, t, bx, by, bw, bh, { f = 'l', max = 200, min = 20, lh = 1.04, c = '#fff', align = 'left', v = 'top' } = {}) { let s = max, L; for (; s > min; s -= 4) { x.font = FONT[f](s); L = wrap(x, t, bw); if (L.length * s * lh <= bh && L.every(l => x.measureText(l).width <= bw)) break; } x.font = FONT[f](s); L = wrap(x, t, bw); x.fillStyle = c; x.textBaseline = 'alphabetic'; x.textAlign = align; const hh = L.length * s * lh; let y = by + (v === 'mid' ? (bh - hh) / 2 : v === 'bot' ? bh - hh : 0) + s * .8; L.forEach(l => { x.fillText(l, align === 'center' ? bx + bw / 2 : bx, y); y += s * lh; }); return hh; }
async function img(url) { if (!images.has(url)) images.set(url, new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = url; })); return images.get(url); }
const photoCache = new Map();
async function photo(url, w = 512, h = 1440, fy = .35) { const k = url + w + h; if (photoCache.has(k)) return photoCache.get(k); const p = img(url).then(i => { const c = canvas(w, h), s = Math.max(w / i.width, h / i.height), W = i.width * s, HH = i.height * s; c.getContext('2d').drawImage(i, (w - W) / 2, (h - HH) * fy, W, HH); return tex(c); }); photoCache.set(k, p); if (photoCache.size > 60) { const [k0, v0] = photoCache.entries().next().value; photoCache.delete(k0); v0.then(t => setTimeout(() => t.dispose(), 4000)); } return p; }

// ---------- one stage ----------
class Stage {
  constructor(ctx, { bg = 'ink', fov = 24 } = {}) {
    this.ctx = ctx; this.scene = new T.Scene(); this.bg = new T.Color(HEX[bg]); this.scene.background = this.bg; this.cam = new T.PerspectiveCamera(fov, 16 / 9, .1, 200); this.fov = fov;
    this.p = { yaw: 0, pitch: 0, dist: this.frontDist(H), x: 0, y: H / 2, z: 0, roll: 0, sway: 1 }; this.spin = 0; this.spinV = 0; this.shake = 0; this.t = 0; this.blocks = []; this.disp = [];
    this.amb = new T.AmbientLight('#ffffff', .4 * PI); const k = this.key = new T.DirectionalLight('#ffffff', .86 * PI); k.position.set(4.5, 8.5, 10); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); const s = k.shadow.camera; s.left = -7; s.right = 7; s.top = 7; s.bottom = -5; s.near = 1; s.far = 34; k.shadow.radius = 5; k.shadow.bias = -.0004; k.shadow.normalBias = .02; this.scene.add(this.amb, k, k.target); k.target.position.set(0, 1, 0);
    const fl = new T.Mesh(new T.PlaneGeometry(120, 120), this.fm = new T.ShadowMaterial({ color: '#000', opacity: bg === 'ink' ? .55 : .24 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; this.scene.add(fl); this.root = new T.Group(); this.scene.add(this.root);
  }
  frontDist(h) { return h / 2 / Math.tan(this.fov * PI / 360); }
  color(c, d = .8, at) { const to = new T.Color(HEX[c] || c); const o = { r: to.r, g: to.g, b: to.b, duration: d, ease: 'power2.inOut' }; at === undefined ? g.to(this.bg, o) : this.ctx.tl().to(this.bg, o, at); }
  step(dt) {
    this.t += dt; this.spin += this.spinV * dt; this.spinV *= Math.pow(.35, dt); if (Math.abs(this.spinV) < .3) this.spin += (Math.round(this.spin / (2 * PI)) * 2 * PI - this.spin) * Math.min(1, dt * .8);
    const p = this.p, sw = p.sway, yaw = p.yaw + Math.sin(this.t * .23) * .05 * sw + this.spin, pi = p.pitch + Math.sin(this.t * .17 + 1) * .012 * sw, d = p.dist; const sh = this.shake; this.shake *= Math.pow(.002, dt);
    this.cam.position.set(p.x + Math.sin(yaw) * Math.cos(pi) * d + (Math.random() - .5) * sh, Math.max(.06, p.y + Math.sin(pi) * d + (Math.random() - .5) * sh), p.z + Math.cos(yaw) * Math.cos(pi) * d); this.cam.lookAt(p.x, p.y, p.z); if (p.roll) this.cam.rotateZ(p.roll); this.onstep?.(dt); this.physics(dt);
  }
  // little legacy blocks thrown by the family's phones
  throwBlock(c, label) { if (this.blocks.length > 70) { const b = this.blocks.shift(); this.scene.remove(b.m); } const w = label ? 1 : .22 + Math.random() * .16, m = new T.Mesh(new T.BoxGeometry(w, label ? .5 : w, label ? .3 : w), mat(c)); m.castShadow = true; const p = this.p; m.position.set(p.x + (Math.random() - .5) * 4.6, 5 + Math.random(), this.landing && this.busy ? p.z - 2.2 - Math.random() * 2 : p.z + 1.5 + Math.random() * 1.6); m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); this.scene.add(m); this.blocks.push({ m, v: new T.Vector3((Math.random() - .5) * 1.5, -1, (Math.random() - .5)), r: new T.Vector3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4), h: w / 2, rest: 0 }); }
  sweep() { this.blocks.splice(0).forEach(({ m }) => g.to(m.position, { y: -2.5, duration: .45, ease: 'power3.in', onComplete: () => this.scene.remove(m) })); }
  physics(dt) { for (const b of this.blocks) { if (b.rest > .4) continue; b.v.y -= 13 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += b.r.x * dt; b.m.rotation.y += b.r.y * dt; b.m.rotation.z += b.r.z * dt; if (b.m.position.y < b.h) { b.m.position.y = b.h; b.v.y = Math.abs(b.v.y) > .8 ? -b.v.y * .36 : 0; b.v.x *= .7; b.v.z *= .7; b.r.multiplyScalar(.55); const q = v => Math.round(v / (PI / 2)) * PI / 2; b.m.rotation.x += (q(b.m.rotation.x) - b.m.rotation.x) * .3; b.m.rotation.z += (q(b.m.rotation.z) - b.m.rotation.z) * .3; if (!b.v.y) { b.rest += dt; b.r.set(0, 0, 0); b.m.rotation.x = q(b.m.rotation.x); b.m.rotation.z = q(b.m.rotation.z); } } } }
  kill() { g.killTweensOf(this.p); g.killTweensOf(this.bg); this.root.traverse(o => { g.killTweensOf(o.position); g.killTweensOf(o.rotation); g.killTweensOf(o.scale); }); this.disp.forEach(d => d.dispose?.()); if (cur === this) cur = null; }
}
class Pillar {
  constructor(st, i, { w = .998, d = .998, h = H } = {}) {
    this.i = i; this.st = st; this.g = new T.Group(); this.g.position.x = i - 2; this.m = new T.Mesh(new T.BoxGeometry(w, h, d), Array.from({ length: 6 }, () => mat(C5[i]))); this.m.position.y = h / 2; this.m.castShadow = this.m.receiveShadow = true; this.g.add(this.m); st.root.add(this.g); this.k = 0; this.h = h; this.d = d; this.w = w;
  }
  // sides in turning order: 0 front, 1 right, 2 back, 3 left
  face(n, t, c) { const mi = [4, 0, 5, 1][((n % 4) + 4) % 4]; let m = mat(c || C5[this.i]); if (t) { m = new T.MeshLambertMaterial({ map: t }); m.color.setScalar(1.12); this.st.disp.push(m); } this.m.material[mi] = m; }
  turnTo(k, dur = .9, delay = 0, ease = IO) { this.k = k; return g.to(this.g.rotation, { y: -k * PI / 2, duration: dur, delay, ease }); }
  label(draw, n = this.k, W = 512) { const c = canvas(W, Math.round(W * this.h / this.w)), x = c.getContext('2d'); draw(x, c.width, c.height); const t = tex(c); this.st.disp.push(t); this.face(n, t); }
}
// spread one picture over pillars a..b so they read as a single huge photograph
async function spread(ps, url, n, fy = .3) { const c = ps.length, im = await img(url); ps.forEach((p, i) => { const W = 640, HH = Math.round(W * H), cv = canvas(W, HH), s = Math.max(W * c / im.width, HH / im.height), w = im.width * s, h = im.height * s; cv.getContext('2d').drawImage(im, -(w - W * c) / 2 - i * W, -(h - HH) * fy, w, h); const t = tex(cv); p.st.disp.push(t); p.face(typeof n === 'function' ? n(p) : n, t); }); }
const five = (st, o) => LET.split('').map((_, i) => new Pillar(st, i, o));
const letterFace = (p, n, c = C5[p.i], h = 1, poster) => p.label((x, W, HH) => { x.fillStyle = HEX[c]; x.fillRect(0, 0, W, HH); x.save(); x.fillStyle = HEX[ON[c]]; x.font = FONT.n(1000); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText(LET[p.i]), th = HH * .82 * h, tw = Math.min(W * .84, LET[p.i] === 'I' ? W * .36 : 9e9); if (poster) { x.translate(W / 2, HH * .704); x.scale(tw / m.width, HH * .632 / 686); } else { x.translate(W / 2, (HH + th) / 2); x.scale(tw / m.width, th / 686); } x.fillText(LET[p.i], 0, 0); x.restore(); }, n);
const slam = (ctx, st, k = .12) => { ctx.fx('slam1'); st.shake = k; };
const person = id => PEOPLE.find(p => p.id === id), colorOf = id => C5[Math.max(0, PEOPLE.findIndex(p => p.id === id)) % 5];
const drop = (G, tl, at, { from = 5, dur = .55, st = .05 } = {}) => G.letters.forEach((l, i) => { tl.from(l.position, { y: from / G.scale.x, duration: dur, ease: 'power3.in' }, at + i * st); tl.fromTo(l.scale, { y: 1 }, { y: .72, duration: .06, yoyo: true, repeat: 1, ease: 'power1.out' }, at + i * st + dur); });
const rise = (G, tl, at, { dur = .9, st = .05 } = {}) => G.letters.forEach((l, i) => tl.from(l.position, { y: -1.4, duration: dur, ease: EX }, at + i * st));

export const S3 = {
  countdown(ctx, r) {
    const st = cur = new Stage(ctx, { bg: 'cobalt' }), P = five(st), W = [...ctx.wall].sort(() => Math.random() - .5); let n = 0; const p = st.p; Object.assign(p, { dist: 11, pitch: .13, yaw: -.32, y: 1.05, x: .75 }); P.forEach((q, i) => { q.g.position.x = (i - 2) * 1.16; letterFace(q, 0); });
    const cols = ['cobalt', 'red', 'green', 'sun', 'pink']; let round = 0;
    const turn = async () => { const back = ++round % 5 === 0; for (let i = 0; i < 5; i++) { const q = P[i], k = q.k + 1; if (back) letterFace(q, k); else { try { const t = await photo(ctx.img(W[n++ % W.length])); if (st !== cur) return; q.face(k, t); } catch {} } } P.forEach((q, i) => { const o = back ? i : [2, 0, 4, 1, 3][i]; q.turnTo(q.k + 1, 1.5, o * .22); g.to(q.g.position, { z: .55, duration: .75, delay: o * .22, yoyo: true, repeat: 1, ease: 'power2.inOut' }); }); g.to(p, { yaw: round % 2 ? .3 : -.32, dist: back ? 10.4 : 11.2, duration: 7, ease: 'sine.inOut' }); if (back) st.color(cols[(round / 5) % 5], 2); };
    ctx.after(900, turn); ctx.every(8200, turn); ctx.tl().from(P.map(q => q.g.position), { y: -3.1, duration: 1.3, ease: EX, stagger: .12 }, 0);
    ctx.ui.arrival(r); return { tick: ctx.ui.arrivalTick };
  },
  title(ctx, r) {
    const st = cur = new Stage(ctx, { bg: 'ink' }), P = five(st), p = st.p; p.sway = 0; P.forEach(q => letterFace(q, 0, undefined, 1, true)); const band = ctx.fast ? null : ctx.ui.band(r, 'Family Legacy Summit');
    const L = P.map(q => { const G = text3(LET[q.i], { f: 'n', depth: .34, c: ON[C5[q.i]] }), w = G.w; G.scale.set(LET[q.i] === 'I' ? .3 / w : .8 / w, H * .632, .01); G.position.set(-(LET[q.i] === 'I' ? .3 : .8) / 2, H * .296, .5); G.children.forEach(m => m.children[0].position.z = 0); q.g.add(G); G.visible = false; return G; });
    const t1 = text3('FAMILY LEGACY SUMMIT', { c: 'red', side: 'ink', depth: .5, max: 6 }); t1.position.set(-t1.w / 2, 0, 1.75); st.root.add(t1); const tl = ctx.tl(), h = ctx.fast ? 0 : .7;
    // begins as the flat poster the trailer ends on, then turns out to be a real place
    tl.call(() => { P.forEach(q => q.face(0)); L.forEach(G => G.visible = true); band && g.to(band, { yPercent: 105, duration: .6, ease: 'power3.in' }); ctx.fx('whoosh2', .8); }, null, h).to(p, { dist: 10.7, yaw: .46, pitch: .13, y: 1.3, z: .4, sway: 1, duration: 2.6, ease: IO }, h).to(L.map(G => G.scale), { z: 1, duration: 1.4, ease: EX, stagger: .08 }, h + .5); P.forEach((q, i) => tl.to(q.g.position, { x: (i - 2) * 1.12, z: -Math.abs(i - 2) * .16, duration: 2, ease: IO }, h + .3)); rise(t1, tl, h + 1.5); st.color('bone', 1.4, h + .4);
    tl.to(p, { yaw: -.42, duration: 16, ease: 'sine.inOut', yoyo: true, repeat: -1 }, h + 3.4); P.forEach((q, i) => tl.to(q.g.position, { y: .16, duration: 2.4 + i * .3, ease: 'sine.inOut', yoyo: true, repeat: -1 }, h + 3 + i * .3)); return {};
  },
  winners(ctx, r) {
    const st = cur = new Stage(ctx, { bg: 'green' }), all = ctx.st().data.teams.map((t, i) => ({ ...t, c: C5[i] })).filter(t => t.on !== false), max = Math.max(...all.map(t => t.score)), best = all.filter(t => t.score === max && max > 0), p = st.p, tl = ctx.tl(), n = all.length, gap = 1.25;
    Object.assign(p, { dist: 8.6, pitch: .05, yaw: -.25, y: .9 }); const rank = [...all].sort((a, b) => a.score - b.score);
    const Q = all.map((t, i) => { const q = new Pillar(st, 0, { h: 4 }); q.g.position.set((i - (n - 1) / 2) * gap, -4.02, 0); for (let k = 0; k < 4; k++) q.face(k, null, t.c); q.m.material[2] = mat(t.c); q.label((x, W, HH) => { x.fillStyle = HEX[t.c]; x.fillRect(0, 0, W, HH); drawText(x, String(max ? t.score : ''), 30, 60, W - 60, 420, { f: 'x', max: 300, c: HEX[ON[t.c]], align: 'center' }); drawText(x, t.name, 30, 470, W - 60, 330, { f: 'l', max: 120, c: HEX[ON[t.c]], align: 'center' }); }, 0); return q; });
    const hOf = t => max ? .95 + 2.3 * t.score / max : 2.4; let at = .4; rank.forEach((t, k) => { const q = Q[all.indexOf(t)], last = k === n - 1; tl.to(q.g.position, { y: -4 + hOf(t), duration: last ? 1.7 : .8, ease: last ? 'power4.inOut' : EX }, at).call(() => ctx.fx(last ? 'whoosh3' : 'ding', .8), null, at); at += last ? 1.5 : .62; }); tl.to(p, { y: 2.1, dist: 10, yaw: .2, pitch: .1, duration: at + .2, ease: 'power2.inOut' }, 0);
    tl.call(() => { slam(ctx, st); const one = best.length === 1 ? best[0] : null; st.color(one ? one.c === 'green' ? 'cobalt' : 'green' : 'cobalt', .3); const nm = text3((one ? one.name : best.length ? 'IT’S A TIE' : 'CHAMPIONS').toUpperCase(), { c: 'bone', side: 'ink', depth: .5, max: Math.min(6, .78 * (one ? one.name : 'ITS A TIE').length) }); nm.position.set(-nm.w / 2, 0, 2.1); st.root.add(nm); drop(nm, ctx.tl(), 0, { dur: .35, st: .03 }); all.forEach((t, i) => { if (t !== one) ctx.tl().to(Q[i].g.position, { y: -4 + 2.35 + .75 * (max ? t.score / max : 0), duration: 1.2, ease: EX }, 0); }); if (one) { const q = Q[all.indexOf(one)]; ctx.tl().to(q.g.position, { y: -.12, duration: 1.4, ease: EX }, 0).to(q.g.rotation, { y: PI * 2, duration: 2, ease: EX }, .1); } ctx.tl().to(p, { dist: 11.8, y: 2, z: .8, yaw: -.18, duration: 2.2, ease: EX }, 0).to(p, { yaw: .28, duration: 12, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 2.2); ctx.confetti(r, 16); }, null, at + .3); return {};
  },
  // five reels that spin like a slot machine and land on one person
  picker(ctx, r) {
    const q = ctx.cue, st = cur = new Stage(ctx, { bg: q.c }), P = five(st), p = st.p, ids = PEOPLE.map(x => x.id); Object.assign(p, { dist: 11.4, pitch: .07, yaw: -.12, y: 2.25, x: .75 }); st.reels = P;
    P.forEach((o, i) => { o.g.position.x = (i - 2) * 1.12; for (let k = 0; k < 4; k++) photo(ctx.img(`f/${ids[(i * 3 + k * 5) % 13]}.jpg`)).then(t => o.face(k, t)); }); const idle = () => { if (!st.busy) P.forEach((o, i) => o.turnTo(o.k + 1, 1.4, [0, 2, 4, 1, 3][i] * .12)); }; ctx.every(5200, idle); ctx.tl().from(P.map(o => o.g.position), { y: -3.2, duration: 1, ease: EX, stagger: .08 }, .1);
    ctx.ui.pickerHead(r); let was = '';
    return { tick(s) { const w = s.data.person[q.id] || ''; if (w !== was) { const quick = (!was && ctx.fast) || w.endsWith('|q'); was = w; land(ctx, st, r, w.split('|')[0], quick, q); } ctx.ui.pickerTick?.(s); } };
  },
  reveal(ctx, r) {
    const q = ctx.cue, st = cur = new Stage(ctx, { bg: 'ink' }), P = five(st), p = st.p, ids = PEOPLE.map(x => x.id); Object.assign(p, { dist: 9.4, pitch: .03, yaw: .2, y: 1.5 }); st.reels = P; P.forEach((o, i) => { o.g.position.x = (i - 2) * 1.5; for (let k = 0; k < 4; k++) photo(ctx.img(`f/${ids[(i * 3 + k * 5) % 13]}.jpg`)).then(t => o.face(k, t)); });
    const hit = ctx.fast ? .05 : 4; let landed = null; ctx.tl().to(p, { dist: 7.4, yaw: -.25, duration: hit, ease: 'power2.in' }, 0); const go = () => { const w = ctx.st().data.winners[q.award] || ''; if (landed === w) return; const first = landed === null; landed = w; land(ctx, st, r, w, true, q, true, first); };
    if (hit > 1) P.forEach((o, i) => { o.k = 24 + i % 2 * 4; g.to(o.g.rotation, { y: -o.k * PI / 2, duration: hit - .02, ease: 'power1.in' }); g.to(o.g.position, { y: .5, duration: .25, yoyo: true, repeat: Math.floor(hit / .5) * 2 - 1, delay: i * .1, ease: 'sine.inOut' }); }); ctx.after(hit * 1000, go); return { tick() { if (landed !== null) go(); } };
  },
  values(ctx, r) {
    const st = cur = new Stage(ctx, { bg: 'ink' }), P = five(st), p = st.p, tl = ctx.tl(); Object.assign(p, { dist: 9, pitch: .05, yaw: -.5, y: 1.4 }); P.forEach((q, i) => { const v = VALUES[i], c = v.c; q.g.position.set((i - 2) * 1.14, 0, 0); q.face(0, null, 'ink'); letterFace(q, 1, c, .62); q.label((x, W, HH) => { x.fillStyle = HEX[c]; x.fillRect(0, 0, W, HH); x.save(); x.fillStyle = HEX[ON[c]]; x.font = FONT.n(1000); x.textAlign = 'center'; const m = x.measureText(v.l), th = HH * .52, tw = v.l === 'I' ? W * .32 : W * .82; x.translate(W / 2, HH * .07 + th); x.scale(tw / m.width, th / 686); x.fillText(v.l, 0, 0); x.restore(); drawText(x, v.t, 40, HH * .66, W - 60, HH * .3, { f: 'l', max: 104, lh: 1, c: HEX[ON[c]] }); }, 1);
      const at = ctx.fast ? 0 : .5 + i * 1.05; for (let k = 0; k < 6; k++) if ([0, 1, 5].includes(k)) q.m.material[k === 0 ? 5 : k === 1 ? 1 : k] = mat('ink'); tl.call(() => { q.m.material[2] = mat(c); }, null, at); tl.to(q.g.rotation, { y: -PI / 2, duration: .8, ease: EX }, at).to(q.g.position, { z: .9, duration: .25, ease: 'power2.out' }, at).to(q.g.position, { z: .0, duration: .9, ease: IO }, at + .5).call(() => slam(ctx, st, .05), null, at + .08); q.k = 1; });
    tl.to(p, { yaw: 0, dist: 9.3, y: 1.42, pitch: .03, duration: 5.8, ease: 'power1.inOut' }, 0); if (!ctx.fast) st.color('bone', 1.2, 5.9); else st.color('bone', .1); tl.to(p, { yaw: .3, duration: 10, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 6.2); return {};
  },
  // everything the family said today flies together and becomes 2027
  monument(ctx, r) {
    const st = cur = new Stage(ctx, { bg: 'ink' }), p = st.p, D = ctx.st().data, tl = ctx.tl(), close = ctx.cue.id === 'closing', B = ['01110100010000100110010001000011111', '01110100011000110001100011000101110', '01110100010000100110010001000011111', '11111000010001000100001000010000100'], cells = []; B.forEach((b, d) => [...b].forEach((v, i) => { if (v === '1') cells.push([d * 6 + i % 5, 6 - Math.floor(i / 5)]); })); const N = cells.length;
    let W = (D.blocks || []).filter(b => !(b.kind === 'swot' && 'wt'.includes(b.q))).map(b => ({ t: b.text, w: b.name || person(b.who)?.name || '', c: person(b.who) ? colorOf(b.who) : 'bone' })); for (const [k, a] of Object.entries(D.swot)) if ('so'.includes(k)) a.forEach(t => { if (!W.some(x => x.t === t)) W.push({ t, w: '', c: { s: 'green', w: 'red', o: 'cobalt', t: 'pink' }[k] }); }); PILLARS.forEach(x => D.goals[x.id] && W.push({ t: D.goals[x.id], w: x.t, c: x.c })); ['Do Hard Things', 'Advance', 'Victors, Not Victims', '“I Am” Lives Inside', 'Simplify', 'Faith', 'Family', 'Fitness', 'Finance', 'Pain is the path', 'Comfort is the enemy', 'Kings never quit'].forEach((t, i) => W.push({ t, w: '', c: C5[i % 5] })); W = W.slice(-N); let k = 0; const L = [...PEOPLE.map(x => ({ f: `f/${x.id}.jpg` })), ...ctx.wall.map(f => ({ f }))]; while (W.length < N) W.push(L[k++ % L.length]); W.sort(() => Math.random() - .5); // words and faces mixed
    const cw = .5, ch = .5, bw = .485, bg = new T.BoxGeometry(bw, bw, .5), blocks = cells.map(([x, y], i) => { const o = W[i], c = o.c || C5[i % 5], side = mat(C5[(x + y) % 5]), m = new T.Mesh(bg, [side, side, side, side, mat(c), side]); if (o.f) photo(ctx.img(o.f), 384, 384, .25).then(t => { const a = new T.MeshLambertMaterial({ map: t }); st.disp.push(a); m.material[4] = a; }); else { const cv = canvas(384, 384), z = cv.getContext('2d'); z.fillStyle = HEX[c]; z.fillRect(0, 0, 384, 384); drawText(z, o.t, 26, 26, 332, o.w ? 270 : 332, { f: 'l', max: 92, min: 26, lh: 1.02, c: HEX[ON[c]] }); if (o.w) drawText(z, o.w, 26, 306, 332, 56, { f: 'b', max: 50, c: HEX[ON[c]] }); const t = tex(cv), a = new T.MeshLambertMaterial({ map: t }); st.disp.push(t, a); m.material[4] = a; } m.castShadow = m.receiveShadow = true; m.home = [(x - 11) * cw, .27 + y * ch, 0]; m.word = !o.f; st.root.add(m); return m; });
    const far = { dist: 17.4, yaw: -.2, pitch: .17, x: 0, y: 1.4, z: 0 }; st.key.shadow.camera.left = -9; st.key.shadow.camera.right = 9; st.key.shadow.camera.updateProjectionMatrix();
    if (ctx.fast || close) { blocks.forEach(m => m.position.set(...m.home)); Object.assign(p, far); st.bg.set(HEX.bone); } else {
      // first drift past the words close enough to read, then they lock into place
      Object.assign(p, { dist: 7, yaw: 0, pitch: 0, y: 1.8, x: -5.5, z: 0, sway: .3 }); const front = [...blocks].sort((a, b) => b.word - a.word); front.forEach((m, i) => { const c = i % 24, z = 1.6 - Math.floor(i / 24) * 1.5; m.position.set(-7 + c * .66 + (Math.random() - .5) * .3, .55 + (i * 7 % 5) * .62 + Math.random() * .2, z + Math.random() * .5); m.rotation.set((Math.random() - .5) * .3, (Math.random() - .5) * .4, (Math.random() - .5) * .16); m.bob = g.to(m.position, { y: '+=.14', duration: 2 + Math.random() * 2, yoyo: true, repeat: -1, ease: 'sine.inOut' }); });
      tl.to(p, { x: 5, duration: 11, ease: 'sine.inOut' }, 0).to(p, { ...far, sway: 1, duration: 4.2, ease: IO }, 10.4); st.color('bone', 2.2, 11.2); blocks.forEach((m, i) => { const at = 11 + (m.home[0] + 6) * .16 + Math.random() * .35; tl.call(() => { m.bob?.kill(); const a = m.position.y; g.to(m.position, { x: m.home[0], z: 0, duration: 1.3, ease: IO }); g.fromTo(m.position, { y: a }, { y: m.home[1], duration: 1.3, ease: 'back.inOut(1.1)', overwrite: false }); g.to(m.rotation, { x: 0, y: PI * 2, z: 0, duration: 1.3, ease: IO }); }, null, at); }); tl.call(() => ctx.fx('whoosh3'), null, 11).call(() => { slam(ctx, st, .16); ctx.confetti(r, 20); }, null, 14.7); }
    const t2 = text3(close ? 'BUILD THE LEGACY' : 'WE BUILT THIS', { c: 'red', side: 'ink', depth: .3, max: 10.4 }); t2.position.set(-t2.w / 2, 0, 3); st.root.add(t2); rise(t2, tl, ctx.fast || close ? .4 : 15.4); tl.to(p, { yaw: .26, duration: 14, ease: 'sine.inOut', yoyo: true, repeat: -1 }, ctx.fast || close ? 1 : 16); return {};
  },
};
// shared landing: the photo opens over two pillars, the rest drop into steps, the name comes down in front
function land(ctx, st, r, id, quick, q, award, first) {
  const P = st.reels, p = st.p, w = person(id), my = st.landing = {}; st.busy = !!id; if (id) st.sweep(); if (st.name) { const o = st.name; g.to(o.position, { y: -2, duration: .4, ease: 'power3.in', onComplete: () => st.root.remove(o) }); st.name = null; } if (!award) ctx.ui.pickerMode?.(r, !!id, w ? ON[colorOf(w.id)] : ON[q.c]);
  if (!id && !award) { P.forEach((o, i) => { g.to(o.g.position, { x: (i - 2) * 1.12, y: 0, z: 0, duration: .9, ease: EX }); photo(ctx.img(`f/${PEOPLE[(i * 4) % 13].id}.jpg`)).then(t => { for (let k = 0; k < 4; k++) o.face(k, t); }); }); st.color(q.c); g.to(p, { dist: 11.4, y: 2.25, x: .75, z: 0, yaw: -.12, pitch: .07, duration: 1, ease: EX }); return; }
  const url = w ? ctx.img(`f/${w.id}.jpg`) : null, c = award ? q.c : w ? colorOf(w.id) : q.c, stops = [0, 1, 2, 3, 4].map(i => quick ? 0 : 1.7 + i * .52);
  if (!quick) { ctx.fx('whoosh2', .7); g.to(p, { dist: 9.4, y: 1.7, yaw: .16, duration: 3, ease: 'power2.inOut' }); P.forEach((o, i) => { g.to(o.g.position, { x: (i - 2) * 1.5, y: 0, z: 0, duration: .5, ease: EX }); const k = o.k + 12 + i * 4 - (o.k % 4); o.k = k; g.to(o.g.rotation, { y: -k * PI / 2, duration: stops[i] + .35, ease: 'power3.out' }); ctx.after((stops[i] + .1) * 1000, () => ctx.fx('tick', .9)); }); }
  const T0 = quick ? 0 : stops[4] + .45; if (url) ctx.after(T0 * 1000 - (quick ? 0 : 500), () => spread(award ? P.slice(1, 4) : [P[3], P[4]], url, o => o.k, award ? .16 : .3));
  if (quick) P.forEach(o => { g.killTweensOf(o.g.rotation); g.killTweensOf(o.g.position); o.g.position.y = 0; o.k = Math.ceil(o.k / 4) * 4; o.g.rotation.y = -o.k * PI / 2; });
  ctx.after(T0 * 1000, () => { if (st.landing !== my) return; slam(ctx, st, .14); st.color(c, .25); if (award && url) { st.awarded = id; const fl = C5.filter(x => x !== c); P.forEach((o, i) => { const side = i % 4 === 0; g.killTweensOf(o.g.position); if (side) for (let k = 0; k < 4; k++) o.face(k, null, fl[i ? 3 : 0]); if (side) o.m.material[2] = mat(fl[i ? 3 : 0]); g.to(o.g.position, { x: (i - 2) * (side ? 1.06 : 1), y: side ? (i ? -.55 : -1.05) : 0, z: side ? -.35 : 0, duration: .6, ease: EX }); if (side) g.to(o.g.position, { y: i ? -1.05 : -.55, duration: 3.4, delay: 1, ease: 'sine.inOut', yoyo: true, repeat: -1 }); }); g.killTweensOf(p); const tl = ctx.tl(), yr = q.top === '2026'; Object.assign(p, { dist: 5, yaw: 0, pitch: 0, x: 0, y: 1.7, z: .5 }); tl.to(p, { dist: 10.4, y: .62, yaw: .2, pitch: .015, duration: 1.6, ease: EX }, 0).to(p, { yaw: -.2, duration: 11, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 1.6); ctx.ui.awardLine(r, w, ['red', 'sun', 'green', 'cobalt', 'pink'][(C5.indexOf(c) + 2) % 5]); if (first) ctx.confetti(r, ctx.fast ? 2 : yr ? 40 : 14); return; } const steps = C5.filter(x => x !== c); P.forEach((o, i) => { const photoP = i > 2; if (!photoP) { for (let k = 0; k < 4; k++) o.face(k, null, steps[i]); o.m.material[2] = mat(steps[i]); } else if (!url) for (let k = 0; k < 4; k++) o.face(k, null, steps[i % 4]); g.to(o.g.position, { x: photoP ? i - 2.35 + (award ? .1 : .1) : (i - 2) * 1.0 - .55, y: photoP ? .0 : [-2.55, -2.25, -1.95][i], z: photoP ? 0 : .1, duration: .55, ease: EX }); });
    const nm = text3((w ? w.name : id || 'You decide').toUpperCase(), { c: ON[c] === 'ink' ? 'ink' : 'bone', side: ON[c] === 'ink' ? 'red' : 'ink', depth: .55, max: w && w.name.length < 6 ? 3.3 : 3.75 }); nm.position.set(-2.62, 0, 1.5); st.root.add(nm); st.name = nm; drop(nm, ctx.tl(), 0, { dur: .32, st: .035 }); g.killTweensOf(p); const tl = ctx.tl(); tl.to(p, { dist: 8.7, y: 1.36, x: -.15, z: .3, yaw: .2, pitch: .06, duration: 1.1, ease: EX }, 0).to(p, { yaw: -.16, duration: 12, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 1.1); if (award) { ctx.ui.awardLine(r, null, q.c === 'red' ? 'ink' : 'red'); if (first) ctx.confetti(r, ctx.fast ? 2 : 18); } });
}
export const stage = () => cur; export const endStage = s => { if (s) s.kill(); }; export const colorFor = colorOf;
export function warmPhotos(ctx) { PEOPLE.forEach(p => photo(ctx.img(`f/${p.id}.jpg`)).catch(() => {})); }
