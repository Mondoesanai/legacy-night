// All levels live in the files. This only fades between them, so nobody has to ride the volume.
// Loop files carry 0.25 s of wrapped audio on both sides; looping inside that padding is seamless in every browser.
const PAD = .25;
export class Sound {
  constructor(assets) { this.a = assets; this.ctx = null; this.cur = null; this.vol = 1; this.duck = 1; this.buf = new Map(); }
  start() { if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); this.music = this.ctx.createGain(); this.music.connect(this.master); this.ctx.onstatechange = () => { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }; } return this.ctx.resume(); }
  async load(n) { if (this.buf.has(n)) return this.buf.get(n); const p = this.a.bytes('a/' + n + '.m4a').then(b => this.ctx.decodeAudioData(b)); this.buf.set(n, p); p.catch(() => this.buf.delete(n)); return p; }
  keepOnly(names) { for (const k of this.buf.keys()) if (!this.fx?.includes(k) && !names.includes(k) && k !== this.cur?.name) this.buf.delete(k); }
  setVol(v) { this.vol = v; if (this.ctx) this.music.gain.setTargetAtTime(v, this.ctx.currentTime, .25); }
  async play(name, { vol = 1, fade = 1.6, delay = 0 } = {}) {
    if (this.cur && this.cur.name === name) { this.cur.g.gain.setTargetAtTime(vol, this.ctx.currentTime, .4); return; }
    this.stop(fade); const tok = this.tok = {};
    if (!name) return;
    let b; try { b = await this.load(name); } catch (e) { console.warn('music', name, e); return; }
    if (this.tok !== tok) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime + delay;
    s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = b.duration > 3 ? (this.a.dur(name) || b.duration - 2 * PAD) + PAD : b.duration;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.max(.05, fade)); s.connect(g).connect(this.music); s.start(t, PAD); this.cur = { name, s, g };
  }
  stop(fade = 1.2) { this.tok = null; const c = this.cur; this.cur = null; if (!c) return; const t = this.ctx.currentTime; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + fade); c.s.stop(t + fade + .05); }
  async one(name, { vol = 1, delay = 0 } = {}) { if (!this.ctx) return; let b; try { b = await this.load(name); } catch { return; } const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; g.gain.value = vol * this.vol; s.connect(g).connect(this.master); s.start(this.ctx.currentTime + delay); const h = { stop: f => { const t = this.ctx.currentTime; g.gain.setTargetAtTime(0, t, (f || .4) / 3); s.stop(t + (f || .4) * 2); } }; return h; }
}
