// All levels live in the files. This only fades between them, so nobody has to ride the volume.
// Loop files carry 0.25 s of wrapped audio on both sides; looping inside that padding is seamless in every browser.
const PAD = .25;
// ears hear level as a curve: this makes 10 on the fader a whisper and gives the quiet end as much room as the loud end
export const curve = v => v <= 0 ? 0 : Math.pow(Math.min(1, v), 2.2);
export class Sound {
  constructor(assets) { this.a = assets; this.ctx = null; this.cur = null; this.vol = 1; this.mix = { music: 1, fx: 1, video: 1 }; this.buf = new Map(); }
  start() { if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); this.music = this.ctx.createGain(); this.music.connect(this.master); this.fxBus = this.ctx.createGain(); this.fxBus.connect(this.master); this.ctx.onstatechange = () => { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }; } return this.ctx.resume(); }
  async load(n) { if (this.buf.has(n)) return this.buf.get(n); const p = this.a.bytes('a/' + n + '.m4a').then(b => this.ctx.decodeAudioData(b)); this.buf.set(n, p); p.catch(() => this.buf.delete(n)); return p; }
  keepOnly(names) { for (const k of this.buf.keys()) if (!this.fx?.includes(k) && !names.includes(k) && k !== this.cur?.name) this.buf.delete(k); }
  setVol(v) { this.vol = v; if (!this.ctx) return; const t = this.ctx.currentTime; this.music.gain.setTargetAtTime(curve(v) * curve(this.mix.music), t, .06); this.fxBus.gain.setTargetAtTime(curve(v) * curve(this.mix.fx), t, .06); }
  videoVol(v = this.vol) { return curve(v) * curve(this.mix.video); }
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
  // cut every sting, joke sound and intro that is playing right now
  hush() { this.cut = (this.cut || 0) + 1; for (const h of this.live || []) h.stop(.12); }
  async one(name, { vol = 1, delay = 0 } = {}) { if (!this.ctx) return; const cut = this.cut; let b; try { b = await this.load(name); } catch { return; } if (cut !== this.cut) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g).connect(/^(act_|intro_|reveal)/.test(name) ? this.music : this.fxBus); s.start(this.ctx.currentTime + delay); const h = { stop: f => { const t = this.ctx.currentTime; g.gain.setTargetAtTime(0, t, (f || .4) / 3); s.stop(t + (f || .4) * 2); } }; (this.live ||= new Set()).add(h); s.onended = () => this.live.delete(h); return h; }
}
