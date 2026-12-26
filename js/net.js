// Two paths at once: a direct phone-to-laptop link over the house Wi-Fi (keeps working if the internet drops), and the website as backup.
// Every command has an id and runs once, whichever path delivers it first.
// Slots 0-7 are operator remotes. Slots 8-31 are family phones ("guests"): they may only say, throw and spin, and only see the guest state.
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const OPS = 8, SLOTS = 32, HOLD_SLOT = 25000;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const post = async body => {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 5000);
  try { const r = await fetch('/api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(to); }
};
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const to = setTimeout(r, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(to); r(); } }); });
export const roomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
// Award winners are a secret until the reveal: they never travel to, or stay on, a family phone.
const scrub = o => o == null ? o : JSON.parse(JSON.stringify(o, (k, v) => k === 'winners' ? undefined : v));
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const str = (v, n) => String(v ?? '').slice(0, n);
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
// Rebuild a guest command from scratch so nothing unexpected reaches the show. null means "not allowed".
function guestCmd(c) {
  const b = { do: c.do, id: str(c.id, 24), who: str(c.who, 24) };
  if (c.do === 'throw') return { ...b, n: Math.round(num(c.n || 1, 1, 10)) };
  if (c.do === 'spin') return { ...b, v: num(c.v, -1, 1) };
  if (c.do !== 'say' || !['win', 'swot', 'goal', 'board'].includes(c.kind)) return null;
  const text = str(c.text, 200).replace(/\s+/g, ' ').trim().slice(0, 80); if (!text) return null;
  Object.assign(b, { kind: c.kind, text });
  if (['s', 'w', 'o', 't'].includes(c.q)) b.q = c.q;
  if (['faith', 'family', 'fitness', 'finance'].includes(c.p)) b.p = c.p;
  return b;
}

export class TvLink {
  constructor(room, getState, onCmd, getGuestState) {
    const now = Date.now();
    Object.assign(this, { room, getState, onCmd, getGuestState, seen: new Set(lsGet('ln_seen', [])), acks: lsGet('ln_ack', []).filter(a => now - a[1] < 30000), peers: {}, rtc: {}, slots: {}, own: {}, online: false, remotes: 0, guests: 0 });
    this.poll(); setInterval(() => this.push(), 1000); addEventListener('pagehide', () => this.save());
  }
  save() { clearTimeout(this.saveT); this.saveT = 0; lsSet('ln_seen', [...this.seen]); lsSet('ln_ack', this.acks); }
  ack(id) { const now = Date.now(); if (this.acks.some(a => a[0] === id)) return; this.acks = this.acks.filter(a => now - a[1] < 30000).slice(-199); this.acks.push([id, now]); }
  take(cmd, age, slot = 0) {
    if (!cmd || typeof cmd.id !== 'string') return;
    const guest = slot >= OPS; if (guest && this.noGuests) return; if (guest) { cmd = guestCmd(cmd) && { ...guestCmd(cmd), ts: cmd.ts }; if (!cmd) return; }
    const quiet = guest && cmd.do !== 'say';        // taps and spins are fire-and-forget: no receipt, no extra traffic
    const peer = this.peers[slot];
    if (guest && !quiet && peer) peer.acks = [...(peer.acks || []).filter(x => x !== cmd.id), cmd.id].slice(-12);
    if (this.seen.has(cmd.id)) { if (!quiet && age <= 12000) this.ack(cmd.id); return; }   // a Retry of something that did arrive just gets the receipt again
    if (age > 12000) return;                       // a tap that got stuck on bad Wi-Fi never fires late, and is not reported as delivered
    this.seen.add(cmd.id); if (this.seen.size > 3000) this.seen.delete(this.seen.values().next().value);
    if (!quiet) this.ack(cmd.id);
    if (guest) this.saveT ||= setTimeout(() => this.save(), 250); else this.save();
    delete cmd.ts;
    try { this.onCmd(cmd, { guest, slot }); } catch (e) { console.error('cmd', cmd.do, e); }
    if (!quiet) { this.push(); this.soon(); }
  }
  packet() { return { state: this.getState(), ack: this.acks.map(a => a[0]) }; }
  guestState() { try { return scrub(this.getGuestState?.() ?? null); } catch (e) { console.error('guest state', e); return null; } }
  push() {
    let op, gs;
    for (const [slot, p] of Object.entries(this.peers)) {
      if (p.dc?.readyState !== 'open') continue;
      try {
        if (+slot < OPS) p.dc.send(op ||= JSON.stringify(this.packet()));
        else { if (gs === undefined) gs = this.guestState(); p.dc.send(JSON.stringify({ state: gs, ack: p.acks || [] })); }
      } catch {}
    }
  }
  soon() { this.soonT ||= setTimeout(() => { this.soonT = 0; clearTimeout(this.timer); this.poll(); }, 60); }
  // who is on a family phone right now: [{ slot, who, direct }]
  guestList() { return Object.entries(this.live || {}).filter(([i]) => +i >= OPS).map(([i, who]) => ({ slot: +i, who, direct: this.isOpen(i) })); }
  isOpen(i) { return this.peers[i]?.dc?.readyState === 'open'; }
  async poll() {
    if (this.busy) { this.again = true; return; } this.busy = true;
    let opPolled = false, guestPolled = false;
    try {
      const j = await post({ room: this.room, me: 'tv', doc: { ...this.packet(), guest: this.guestState(), rtc: this.rtc, slots: this.slots } });
      this.online = true; let n = 0, g = 0; const live = {};
      j.docs.forEach((d, i) => {
        let o = this.own[i];
        if (d) {
          // A slot belongs to the first phone seen on it; a second phone on the same number sees that and moves.
          if (!o || o.sid === d.sid || j.now - o.at > HOLD_SLOT) o = this.own[i] = { sid: d.sid, at: o && o.sid === d.sid ? Math.max(o.at, d.t) : d.t };
          for (const c of d.cmds || []) this.take(c, j.now - c.ts, i);
          if (j.now - d.t < 20000 && o.sid === d.sid) { live[i] = str(d.who, 24); if (i < OPS) n++; else g++; if (!this.isOpen(i)) { if (i < OPS) opPolled = true; else guestPolled = true; } }
          if (d.offer && o.sid === d.sid && (!this.rtc[i] || this.rtc[i].oid !== d.offer.oid)) this.answer(i, d.offer);
        }
        if (o && j.now - o.at > HOLD_SLOT) o = this.own[i] = null;
        if (o) this.slots[i] = o.sid; else delete this.slots[i];
      });
      this.live = live; this.remotes = n; this.guests = g;
    } catch { this.online = false; }
    this.busy = false; clearTimeout(this.timer);
    this.timer = setTimeout(() => this.poll(), this.again ? 80 : opPolled ? 700 : guestPolled ? 900 : this.remotes || this.guests ? 2500 : 2000); this.again = false;
  }
  direct() { return Object.keys(this.peers).filter(i => +i < OPS && this.isOpen(i)).length; }   // operator remotes only
  async answer(slot, offer) {
    if (+slot >= OPS && this.noGuests) return;   // family phones are off: do not even open a line
    this.rtc[slot] = { oid: offer.oid };
    try {
      this.peers[slot]?.pc.close(); const pc = new RTCPeerConnection(ICE), p = this.peers[slot] = { pc };
      pc.ondatachannel = e => {
        p.dc = e.channel;
        p.dc.onopen = () => { if (this.rtc[slot]?.oid === offer.oid) this.rtc[slot] = { oid: offer.oid }; this.push(); };   // answer delivered: keep the mailbox small
        p.dc.onclose = () => { if (this.peers[slot] === p) { delete this.peers[slot]; pc.close(); } };
        p.dc.onmessage = m => { try { if (m.data.length > 4000) return; const c = JSON.parse(m.data); if (c.ping) return p.dc.send(JSON.stringify({ pong: c.ping })); this.take(c, 0, slot); } catch {} };
      };
      await pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
      if (this.peers[slot] !== p) return;
      this.rtc[slot] = { oid: offer.oid, sdp: pc.localDescription.sdp }; this.soon();
    } catch (e) { console.warn('direct link', e); }
  }
}

export class RemoteLink {
  constructor(room, onState, { guest = false, who = '' } = {}) {
    Object.assign(this, { room, onState, guest, who, sid: uid(), cmds: [], lastTv: 0, lastDirect: 0, skew: 0, online: false, waiting: {}, joined: !guest, tries: 0, lastPoll: 0, movedAt: 0 });
    this.slot = this.pickSlot();
    if (guest) {                                    // a refresh keeps the same seat
      try { const s = JSON.parse(sessionStorage.getItem('ln_seat_' + room)); if (s && s.slot >= OPS && s.slot < SLOTS) Object.assign(this, { sid: s.sid, slot: s.slot }); } catch {}
      this.seat();
    }
    this.connect(); this.poll(); setInterval(() => this.keep(), 1500);
    const wake = () => { this.tries = 0; if (this.dc?.readyState !== 'open') { this.offerAt = 0; this.connect(); } this.poll(); this.keep(); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { this.poll(); this.keep(); } });
    addEventListener('online', wake); addEventListener('offline', () => { this.online = false; });
    if (guest) addEventListener('pageshow', e => { if (e.persisted) wake(); });
  }
  pickSlot(taken = {}) {
    const [lo, hi] = this.guest ? [OPS, SLOTS] : [0, OPS];
    const free = Array.from({ length: hi - lo }, (_, i) => lo + i).filter(i => !taken[i] || taken[i] === this.sid);
    return free.length ? free[Math.floor(Math.random() * free.length)] : lo + Math.floor(Math.random() * (hi - lo));
  }
  seat() { try { sessionStorage.setItem('ln_seat_' + this.room, JSON.stringify({ sid: this.sid, slot: this.slot })); } catch {} }
  got(d, direct) {
    this.lastTv = Date.now(); if (direct) this.lastDirect = Date.now();
    this.acked(d.ack);
    const s = this.guest ? scrub(d.state) : d.state; if (s) this.onState(s);
  }
  acked(ids) { for (const id of ids || []) { this.cmds = this.cmds.filter(c => c.id !== id); const w = this.waiting[id]; if (w) { clearTimeout(w.to); delete this.waiting[id]; w.r(true); } } }
  stamp(cmd) { return { ...cmd, id: cmd.id || uid(), ts: Date.now() + this.skew }; }
  // Resolves true once the TV has it. Pass the same cmd.id again to retry without it ever showing twice.
  send(cmd) {
    const c = this.stamp(cmd);
    this.cmds = this.cmds.filter(x => x.id !== c.id); this.cmds.push(c); if (!this.guest) this.cmds = this.cmds.slice(-12);
    if (this.dc && this.dc.readyState === 'open') { try { this.dc.send(JSON.stringify(c)); } catch {} }
    this.poll();
    return new Promise(r => {
      const old = this.waiting[c.id]; if (old) { clearTimeout(old.to); old.r(false); }
      this.waiting[c.id] = { r, to: setTimeout(() => { delete this.waiting[c.id]; this.cmds = this.cmds.filter(x => x.id !== c.id); r(false); }, 9000) };
    });
  }
  // Fire and forget (taps, spins): straight down the direct link, or in the mailbox for a few seconds.
  fire(cmd) {
    const c = { ...this.stamp(cmd), fire: true };
    if (this.isDirect()) { try { this.dc.send(JSON.stringify(c)); return; } catch {} }
    this.cmds = [...this.cmds.filter(x => !x.fire), ...this.cmds.filter(x => x.fire).slice(-7), c];
    this.nudge();
  }
  nudge() {
    if (this.busy) { this.again = true; return; }
    const due = Math.max(0, this.lastPoll + 600 - Date.now());
    if (this.nextAt - Date.now() <= due) return;
    clearTimeout(this.timer); this.nextAt = Date.now() + due; this.timer = setTimeout(() => this.poll(), due);
  }
  isDirect() { return !!this.dc && this.dc.readyState === 'open' && Date.now() - this.lastDirect < 5000; }
  async poll() {
    if (this.busy) { this.again = true; return; } this.busy = true; this.lastPoll = Date.now();
    let soon = false;
    try {
      this.cmds = this.cmds.filter(c => !c.fire || Date.now() + this.skew - c.ts < 5000);
      const doc = this.joined ? { sid: this.sid, cmds: this.cmds, offer: this.offer, ...(this.guest ? { who: this.who } : {}) } : undefined;   // a new guest looks before sitting down
      const j = await post({ room: this.room, me: this.slot, doc });
      this.online = true; this.skew = j.now - Date.now(); const tv = j.tv;
      if (!this.joined) { this.joined = true; soon = true; if (tv?.slots?.[this.slot] && tv.slots[this.slot] !== this.sid) { this.slot = this.pickSlot(tv.slots); this.seat(); } }
      if (tv) {
        const owner = tv.slots && tv.slots[this.slot];
        const settled = this.guest ? Date.now() - this.movedAt > 1500 : this.offerAt && Date.now() - this.offerAt > 6000;
        if (doc && owner && owner !== this.sid && settled) { this.movedAt = Date.now(); this.slot = this.pickSlot(tv.slots); if (this.guest) this.seat(); this.offer = null; this.tries = 0; soon = true; this.connect(); }
        const a = tv.rtc && tv.rtc[this.slot]; if (a && a.sdp && this.offer && a.oid === this.offer.oid && this.pc && this.pc.signalingState === 'have-local-offer') this.pc.setRemoteDescription({ type: 'answer', sdp: a.sdp }).catch(() => {});
        if (j.now - tv.t < 12000) { if (this.isDirect()) this.acked(tv.ack); else this.got({ state: this.guest ? tv.guest : tv.state, ack: tv.ack }, false); }
      }
    } catch { this.online = false; }
    this.busy = false; clearTimeout(this.timer);
    const hidden = document.visibilityState !== 'visible';
    const wait = this.guest
      ? (soon ? 150 : this.again ? 600 : hidden ? 15000 : this.isDirect() ? 8000 : 2500)
      : (this.again || soon ? 80 : hidden ? 5000 : this.isDirect() ? 4000 : 700);
    this.again = false; this.nextAt = Date.now() + wait; this.timer = setTimeout(() => this.poll(), wait);
  }
  keep() {
    if (this.dc && this.dc.readyState === 'open') { try { this.dc.send(JSON.stringify({ ping: Date.now() })); } catch {} }
    if (this.isDirect()) { this.tries = 0; return; }
    // family phones that cannot get a direct link (mobile data, guest Wi-Fi) ask less and less often
    const every = this.guest ? Math.min(60000, 12000 * 2 ** Math.max(0, this.tries - 1)) : 12000;
    if (Date.now() - (this.offerAt || 0) > every && this.online && (!this.guest || document.visibilityState === 'visible')) this.connect();
  }
  async connect() {
    this.offerAt = Date.now(); this.tries++; if (!window.RTCPeerConnection) return;
    try {
      this.pc?.close(); const pc = this.pc = new RTCPeerConnection(ICE), dc = pc.createDataChannel('ln'); this.dc = dc;
      dc.onopen = () => { this.lastDirect = Date.now(); }; dc.onmessage = m => { try { const d = JSON.parse(m.data); if (d.pong) { this.lastDirect = Date.now(); return; } this.got(d, true); } catch {} };
      await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (this.pc !== pc) return;
      this.offer = { oid: uid(), sdp: pc.localDescription.sdp }; this.poll();
    } catch (e) { console.warn('direct link', e); }
  }
}
