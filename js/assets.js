// Downloads the whole show once, keeps it on the laptop, and plays from there. After that the internet can go away.
export class Assets {
  constructor() { this.urls = new Map(); this.man = null; this.done = 0; this.total = 0; this.missing = []; }
  async init() {
    try { const r = await fetch('/media/manifest.json', { cache: 'no-cache' }); if (!r.ok) throw 0; this.man = await r.json(); localStorage.setItem('ln_man', JSON.stringify(this.man)); }
    catch { this.man = JSON.parse(localStorage.getItem('ln_man') || 'null'); }
    if (!this.man) throw new Error('No connection yet');
    this.cache = 'caches' in window ? await caches.open('ln-media') : null;
    navigator.storage?.persist?.(); return this.man;
  }
  key(f) { return '/media/' + f + '?v=' + this.man.files[f].h; }
  async grab(f, onBytes) {
    const k = this.key(f); let r = this.cache && await this.cache.match(k);
    if (r) { onBytes?.(this.man.files[f].s); return r; }
    for (let i = 0; ; i++) {
      let got = 0;
      try {
        const n = await fetch(k); if (!n.ok) throw new Error(f + ' ' + n.status);
        const rd = n.body.getReader(), parts = []; let last = Date.now();
        for (;;) { const x = await Promise.race([rd.read(), new Promise((_, j) => setTimeout(() => j(new Error('stalled')), 20000))]); if (x.done) break; parts.push(x.value); got += x.value.length; onBytes?.(x.value.length); }
        if (got !== this.man.files[f].s) throw new Error('short');
        const blob = new Blob(parts, { type: n.headers.get('content-type') || '' });
        r = new Response(blob, { headers: { 'content-type': blob.type } });
        if (this.cache) { try { await this.cache.put(k, r.clone()); } catch (e) { console.warn('cache full?', e); this.noSpace = true; } }
        return r;
      } catch (e) { onBytes?.(-got); if (i >= 40) throw e; this.retrying = true; await new Promise(z => setTimeout(z, Math.min(8000, 700 * (i + 1)))); }
    }
  }
  async all(onProg) {
    const fs = Object.keys(this.man.files).sort((a, b) => (this.man.files[a].p ?? 5) - (this.man.files[b].p ?? 5)); this.total = fs.reduce((s, f) => s + this.man.files[f].s, 0); this.done = 0;
    let i = 0; const work = async () => { while (i < fs.length) { const f = fs[i++]; await this.grab(f, n => { this.done += n; this.retrying = false; onProg(this.done / this.total); }); } };
    await Promise.all([work(), work(), work(), work()]);
    if (this.cache) { const want = new Set(fs.map(f => new URL(this.key(f), location).href)); for (const r of await this.cache.keys()) if (!want.has(r.url)) this.cache.delete(r); }
    this.ready = true;
  }
  async bytes(f) { if (!this.man.files[f]) throw new Error('no file ' + f); return (await this.grab(f)).arrayBuffer(); }
  async url(f) { if (!this.urls.has(f)) this.urls.set(f, (await this.grab(f)).blob().then(b => URL.createObjectURL(b))); return this.urls.get(f); }
  // big videos are stored in pieces (GitHub's 100 MB limit) and joined here
  async video(name) { if (!this.man.videos[name]) throw new Error('no video ' + name); const k = 'video:' + name; if (!this.urls.has(k)) this.urls.set(k, Promise.all(this.man.videos[name].map(f => this.grab(f).then(r => r.blob()))).then(bs => URL.createObjectURL(new Blob(bs, { type: 'video/mp4' })))); return this.urls.get(k); }
  dur(n) { return this.man.loops?.[n]; }
}
