// Two paths at once: a direct phone-to-laptop link over the house Wi-Fi (keeps working if the internet drops), and the website as backup.
// Every command has an id and runs once, whichever path delivers it first.
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const post = async body => {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 5000);
  try { const r = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(to); }
};
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const to = setTimeout(r, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(to); r(); } }); });
export const roomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');

export class TvLink {
  constructor(room, getState, onCmd) {
    Object.assign(this, { room, getState, onCmd, seen: new Set(JSON.parse(localStorage.getItem('ln_seen') || '[]')), peers: {}, rtc: {}, slots: {}, online: false, remotes: 0 });
    this.poll(); setInterval(() => this.push(), 1000);
  }
  take(cmd, age) {
    if (!cmd || !cmd.id || this.seen.has(cmd.id)) return;
    this.seen.add(cmd.id); const a = [...this.seen].slice(-120); this.seen = new Set(a); localStorage.setItem('ln_seen', JSON.stringify(a));
    if (age > 12000) return;                       // a tap that got stuck on bad Wi-Fi never fires late
    this.onCmd(cmd); this.push(); this.soon();
  }
  packet() { return { state: this.getState(), ack: [...this.seen].slice(-24) }; }
  push() { const m = JSON.stringify(this.packet()); for (const p of Object.values(this.peers)) if (p.dc && p.dc.readyState === 'open') { try { p.dc.send(m); } catch {} } }
  soon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.poll(), 60); }
  async poll() {
    if (this.busy) { this.again = true; return; } this.busy = true;
    try {
      const j = await post({ room: this.room, me: 'tv', doc: { ...this.packet(), rtc: this.rtc, slots: this.slots } });
      this.online = true; let n = 0;
      j.docs.forEach((d, i) => { if (!d) { delete this.slots[i]; return; } if (j.now - d.t < 15000) n++; this.slots[i] = d.sid; for (const c of d.cmds || []) this.take(c, j.now - c.ts); if (d.offer && (!this.rtc[i] || this.rtc[i].oid !== d.offer.oid)) this.answer(i, d.offer); });
      this.remotes = n;
    } catch { this.online = false; }
    this.busy = false; clearTimeout(this.timer);
    const direct = this.direct();
    this.timer = setTimeout(() => this.poll(), this.again ? 80 : direct && direct >= this.remotes ? 4000 : this.remotes ? 700 : 2000); this.again = false;
  }
  direct() { return Object.values(this.peers).filter(p => p.dc && p.dc.readyState === 'open').length; }
  async answer(slot, offer) {
    this.rtc[slot] = { oid: offer.oid };
    try {
      this.peers[slot]?.pc.close(); const pc = new RTCPeerConnection(ICE), p = this.peers[slot] = { pc };
      pc.ondatachannel = e => { p.dc = e.channel; p.dc.onopen = () => this.push(); p.dc.onmessage = m => { try { const c = JSON.parse(m.data); if (c.ping) return p.dc.send(JSON.stringify({ pong: c.ping })); this.take(c, 0); } catch {} }; };
      await pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
      this.rtc[slot] = { oid: offer.oid, sdp: pc.localDescription.sdp }; this.soon();
    } catch (e) { console.warn('direct link', e); }
  }
}

export class RemoteLink {
  constructor(room, onState) {
    Object.assign(this, { room, onState, sid: uid(), slot: Math.floor(Math.random() * 8), cmds: [], lastTv: 0, lastDirect: 0, skew: 0, online: false, waiting: {} });
    this.connect(); this.poll(); setInterval(() => this.keep(), 1500);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { this.poll(); this.keep(); } });
  }
  got(d, direct) {
    this.lastTv = Date.now(); if (direct) this.lastDirect = Date.now();
    for (const id of d.ack || []) { this.cmds = this.cmds.filter(c => c.id !== id); if (this.waiting[id]) { this.waiting[id](true); delete this.waiting[id]; } }
    this.onState(d.state);
  }
  send(cmd) {
    const c = { ...cmd, id: uid(), ts: Date.now() + this.skew };
    this.cmds.push(c); this.cmds = this.cmds.slice(-12);
    if (this.dc && this.dc.readyState === 'open') { try { this.dc.send(JSON.stringify(c)); } catch {} }
    this.poll();
    return new Promise(r => { this.waiting[c.id] = r; setTimeout(() => { if (this.waiting[c.id]) { delete this.waiting[c.id]; this.cmds = this.cmds.filter(x => x.id !== c.id); r(false); } }, 9000); });
  }
  isDirect() { return this.dc && this.dc.readyState === 'open' && Date.now() - this.lastDirect < 5000; }
  async poll() {
    if (this.busy) { this.again = true; return; } this.busy = true;
    try {
      const j = await post({ room: this.room, me: this.slot, doc: { sid: this.sid, cmds: this.cmds, offer: this.offer } });
      this.online = true; this.skew = j.now - Date.now(); const tv = j.tv;
      if (tv) {
        const owner = tv.slots && tv.slots[this.slot];
        if (owner && owner !== this.sid && this.offerAt && Date.now() - this.offerAt > 6000) { this.slot = Math.floor(Math.random() * 8); this.connect(); }
        const a = tv.rtc && tv.rtc[this.slot]; if (a && a.sdp && this.offer && a.oid === this.offer.oid && this.pc && this.pc.signalingState === 'have-local-offer') this.pc.setRemoteDescription({ type: 'answer', sdp: a.sdp }).catch(() => {});
        if (!this.isDirect() && j.now - tv.t < 12000) this.got(tv, false);
      }
    } catch { this.online = false; }
    this.busy = false; clearTimeout(this.timer);
    this.timer = setTimeout(() => this.poll(), this.again ? 80 : document.visibilityState !== 'visible' ? 5000 : this.isDirect() ? 4000 : 700); this.again = false;
  }
  keep() {
    if (this.dc && this.dc.readyState === 'open') { try { this.dc.send(JSON.stringify({ ping: Date.now() })); } catch {} }
    if (!this.isDirect() && Date.now() - (this.offerAt || 0) > 12000 && this.online) this.connect();
  }
  async connect() {
    this.offerAt = Date.now(); if (!window.RTCPeerConnection) return;
    try {
      this.pc?.close(); const pc = this.pc = new RTCPeerConnection(ICE), dc = pc.createDataChannel('ln'); this.dc = dc;
      dc.onopen = () => { this.lastDirect = Date.now(); }; dc.onmessage = m => { try { const d = JSON.parse(m.data); if (d.pong) { this.lastDirect = Date.now(); return; } this.got(d, true); } catch {} };
      await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (this.pc !== pc) return;
      this.offer = { oid: uid(), sdp: pc.localDescription.sdp }; this.poll();
    } catch (e) { console.warn('direct link', e); }
  }
}
