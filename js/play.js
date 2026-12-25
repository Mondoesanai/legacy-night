// The family phones: pick your name, then whatever the TV is asking for.
import { PEOPLE, PILLARS, SWOT, fmt } from './show.js';
import { RemoteLink } from './net.js';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FOLK = [...PEOPLE, { id: 'lisa', name: 'Lisa' }, { id: 'guest', name: 'Guest' }], COL = ['red', 'sun', 'green', 'cobalt', 'pink'];
const colour = id => COL[Math.max(0, FOLK.findIndex(p => p.id === id)) % 5], nameOf = id => FOLK.find(p => p.id === id)?.name || '';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const buzz = n => { try { navigator.vibrate?.(n); } catch {} };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const born = Date.now();

let room = (location.hash.slice(1) || load('ln_play_room', '') || '').toUpperCase(), me = load('ln_play_who', ''), st = null, at = 0, link = null, shown = '', picking = false;
if (!FOLK.some(p => p.id === me)) me = '';
const box = load('ln_play_box', {});                 // what you typed, and whether it got there; survives refresh
for (const d of Object.values(box)) if (d.status === 'sending') d.status = 'failed';
const save = () => keep('ln_play_box', box);

function start() {
  if (load('ln_play_room', '') !== room) { for (const k in box) delete box[k]; save(); }   // a new show starts clean
  keep('ln_play_room', room); if (location.hash.slice(1).toUpperCase() !== room) history.replaceState(null, '', '#' + room);
  link = new RemoteLink(room, s => { st = s; at = Date.now(); paint(); }, { guest: true, who: me });
  window.PL = { link, get st() { return st; } };
  setInterval(paint, 300); paint();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  const awake = async () => { try { await navigator.wakeLock?.request('screen'); } catch {} };
  awake(); document.addEventListener('click', awake, { once: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { awake(); paint(); } });
}

// ---------- names ----------
function names() {
  const taken = [].concat(st?.taken || []);
  const key = 'n' + me + taken.join(); if ($('#names').dataset.k === key) return; $('#names').dataset.k = key;
  $('#names').innerHTML = FOLK.map(p => `<button class="key c-${colour(p.id)}${p.id === me ? ' mine' : ''}" data-who="${p.id}"><em aria-hidden="true">${esc(p.name[0])}</em><b>${esc(p.name)}</b>${taken.includes(p.id) && p.id !== me && p.id !== 'guest' ? '<small>has a phone</small>' : ''}</button>`).join('');
}
$('#names').addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (!b) return; me = b.dataset.who; keep('ln_play_who', me); if (link) link.who = me; picking = false; shown = ''; buzz(15); paint(); scrollTo(0, 0); });
$('#change').onclick = () => { picking = true; paint(); scrollTo(0, 0); };

// ---------- which screen ----------
function screen() {
  if (!st) return 'find'; if (!st.live) return 'early'; if (st.open === false) return 'closed';
  return ['win', 'swot', 'goals', 'board', 'cheer', 'spin'].includes(st.mode) ? st.mode : 'wait';
}
const SAY = { win: ['win', 'What are you proud of?', 'Your win'], swot: ['swot', 'What do you think?', 'Your answer'], board: ['board', 'What’s on your vision board?', 'Your vision'] };
// for anyone too young to type: tap one and it goes
const TAPS = { win: ['I was brave', 'I learned something new', 'I helped my family', 'I made a friend', 'I got stronger'], board: ['Faith', 'Family', 'Fitness', 'Finance', 'An adventure', 'A new skill'], s: ['We love each other', 'We pray', 'We laugh', 'We help'], w: ['Listening', 'Being on time', 'Too much screen time'], o: ['Family trips', 'Read together', 'Work out together'], t: ['Giving up', 'Pride', 'Being too busy'], faith: ['Pray every day', 'Read my Bible'], family: ['Help at home', 'Use kind words'], fitness: ['Play outside every day', 'Get stronger'], finance: ['Save my money', 'Give to someone'] };
const taps_ = k => `<div class="taps">${(TAPS[k] || []).map(t => `<button type="button" data-tap="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
const HINT = { faith: 'Your faith goal', family: 'Your family goal', fitness: 'Your fitness goal', finance: 'Your money goal' };
const qOf = () => st.mode === 'swot' && SWOT[st.q] ? st.q : '';
const prompt = () => st.prompt || (qOf() ? SWOT[st.q][1] : st.mode === 'goals' ? 'Our goals for 2027' : SAY[st.mode]?.[1]) || '';
const boxKey = (s, p) => [me, s, s === 'swot' ? qOf() : p || ''].join('|');
function entry(k) { const d = box[k] ||= { text: '', status: 'idle' }; if (d.status === 'sent' && d.cue !== st.id && !k.includes('|goals|')) Object.assign(d, { status: 'idle', text: '' }); return d; }

const field = (k, rows, label) => `<textarea data-k="${k}" rows="${rows}" maxlength="80" placeholder="${esc(label)}" aria-label="${esc(label)}" enterkeyhint="send" autocapitalize="sentences"></textarea>`;
const block = (text, cls = '') => `<div class="block ${cls}"><p>${esc(text)}</p></div>`;
const cube = () => `<button id="cube" aria-label="Turn the block"><span>${['red', 'sun', 'green', 'cobalt', 'pink', 'bone'].map((c, i) => `<i class="f${i} c-${c}">${i === 0 || i === 5 ? esc(nameOf(me)) : ''}</i>`).join('')}</span></button>`;
const cheerButton = (big) => `<button id="cheer" class="key${big ? ' big' : ''}" aria-label="Cheer"><b>Cheer</b><span>${big ? 'Tap it. Keep tapping.' : 'Tap to throw a block'}</span><i id="count"></i></button>`;

function html(s) {
  if (s === 'find') return `<div class="hello"><h2>Finding<br>the TV</h2>${cube()}<p>Keep this page open. Room ${esc(room)}.</p></div>`;
  if (s === 'early') return `<div class="hello"><h2>You’re<br>in.</h2>${cube()}<p>Tap the block while you wait. Your turn will pop up here.</p></div>`;
  if (s === 'closed') return `<div class="hello"><h2>Eyes<br>up.</h2>${cube()}<p>Phones are off for now. Look at the TV.</p></div>`;
  if (s === 'wait') return `<div class="wait"><div class="ontv"><p>On the TV now</p><h2 id="tvName"></h2><b id="tvTime"></b></div><p class="eyes">Eyes up.<br>Your turn will pop up here.</p></div>`;
  if (s === 'cheer') return `<div class="full">${cheerButton(true)}</div>`;
  if (s === 'spin') return `<div class="spin"><h2>Spin it</h2><div id="pad" role="slider" tabindex="0" aria-label="Spin it: drag in circles" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="0">${wheel()}</div><div id="power" aria-hidden="true">${'<i></i>'.repeat(10)}</div><p>Drag your finger in circles. It spins what’s on the TV.</p></div>`;
  if (s === 'goals') return `<div class="goals"><h2 id="q"></h2><p class="each">Send each one when you’re ready.</p>${PILLARS.map(p => { const k = boxKey('goals', p.id), d = entry(k); return `<form class="goal c-${p.c}" data-f="${k}" data-p="${p.id}"><h3>${p.t}<em></em></h3>${d.status === 'sent' ? `${block(d.sent, 'mini')}<button type="button" class="again" data-again="${k}">Change it</button>` : `${field(k, 2, HINT[p.id])}${taps_(p.id)}<button class="key send">Send</button><p class="err" role="alert"></p>`}</form>`; }).join('')}<button class="key" data-pass>Pass the phone</button></div>`;
  const k = boxKey(s), d = entry(k);
  if (d.status === 'sent') return `<div class="done"><h2>It’s on<br>the TV</h2><div class="stage">${block(d.sent)}</div><button class="key" data-pass>Pass the phone</button><button class="key again" data-again="${k}">Send another</button></div>`;
  const q = qOf();
  return `<form class="say" data-f="${k}">${q ? `<h4 class="c-${SWOT[q][2]}">${SWOT[q][0][0] + SWOT[q][0].slice(1).toLowerCase()}</h4>` : ''}<h2 id="q"></h2>${field(k, 3, SAY[s][2])}<div class="left"><span class="err" role="alert"></span><span class="n"></span></div><button class="key send">Send</button>${taps_(q || s)}<div class="preview" aria-hidden="true"><small>How it lands on the TV</small><div class="block"><p></p></div></div></form>`;
}
function wheel() {
  const C = ['#FF3D1F', '#FFC21A', '#00A862', '#1F3BFF', '#FF4F9A'], P = a => [150 + 148 * Math.sin(a), 150 - 148 * Math.cos(a)].map(n => n.toFixed(2)).join(' ');
  return `<svg viewBox="0 0 300 300" aria-hidden="true"><g id="wheel">${Array.from({ length: 10 }, (_, i) => `<path d="M150 150L${P(i * Math.PI / 5)}A148 148 0 0 1 ${P((i + 1) * Math.PI / 5)}Z" fill="${C[i % 5]}"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<rect x="143" y="14" width="14" height="14" fill="#0A0A0F" transform="rotate(${i * 36} 150 150)"/>`).join('')}</g><circle cx="150" cy="150" r="46" fill="#F6F1E7"/><rect x="134" y="134" width="32" height="32" fill="#0A0A0F"/></svg>`;
}

function paint() {
  if (!link) return;
  const choose = !me || picking;
  $('#picker').hidden = !choose; $('#app').hidden = choose; status();
  if (choose) { names(); shown = ''; return; }
  document.body.dataset.me = colour(me); $('#me').textContent = nameOf(me);
  const s = screen(); document.body.dataset.screen = s;
  const sig = [s, me, st?.id && SAY[s] ? st.id : '', s === 'swot' ? qOf() : '', s === 'goals' ? PILLARS.map(p => box[boxKey('goals', p.id)]?.status === 'sent') : SAY[s] ? box[boxKey(s)]?.status === 'sent' : ''].join('/');
  if (sig !== shown) {
    const same = shown.startsWith('goals/' + me + '/') && s === 'goals', a = document.activeElement, k = same && a?.dataset?.k, y = scrollY;   // one goal landing must not close the keyboard on another
    shown = sig; $('#view').innerHTML = html(s); wire(s); $('#view').classList.toggle('steady', same); scrollTo(0, same ? y : 0);
    if (k) $(`[data-k="${k}"]`)?.focus({ preventScroll: true });
  }
  if (!st) return;
  const q = $('#q'); if (q && q.textContent !== prompt()) { q.textContent = prompt(); q.classList.toggle('long', prompt().length > 34); }
  const tv = $('#tvName'); if (tv) { const n = st.name || 'The show'; if (tv.textContent !== n) tv.textContent = n; const t = st.timer, left = t && (t.running ? t.left - (Date.now() - at) / 1000 : 0); $('#tvTime').textContent = left > 0 ? fmt(left) : ''; }
  document.querySelectorAll('[data-f]').forEach(update);
}
function status() {
  const age = link.lastTv ? Date.now() - link.lastTv : 1e9, el = $('#net');
  const t = navigator.onLine === false && !link.isDirect() ? 'No Wi-Fi. Trying again.' : age < 14000 ? '' : link.lastTv ? 'Lost the TV. Trying again.' : Date.now() - born > 4000 ? 'Looking for the TV' : '';
  el.hidden = !t; el.textContent = t; document.body.classList.toggle('offline', !!t);
}

// ---------- words ----------
function update(f) {
  const d = box[f.dataset.f], t = f.querySelector('textarea'); if (!t || !d) return;
  const b = f.querySelector('.send'), busy = d.status === 'sending', bad = d.status === 'failed';
  b.textContent = busy ? 'Sending' : bad ? 'Retry' : 'Send'; b.disabled = busy || !t.value.trim(); b.classList.toggle('busy', busy); t.readOnly = busy;
  f.querySelector('.err').textContent = bad ? 'That didn’t reach the TV. Your words are still here.' : '';
  const pv = f.querySelector('.preview p'); if (pv) { const v = t.value.trim() || nameOf(me); if (pv.textContent !== v) { pv.textContent = v; if (t.value && !still.matches) pv.parentElement.animate?.([{ transform: 'scale(1.035)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.16,1,.3,1)' }); } }
  const n = f.querySelector('.n'); if (n) n.textContent = t.value.length > 50 ? 80 - t.value.length + ' letters left' : '';
}
async function submit(f) {
  const k = f.dataset.f, d = box[k], t = f.querySelector('textarea'), text = t.value.trim();
  if (!text) return t.focus(); if (d.status === 'sending') return;
  const s = screen(), c = { do: 'say', who: me, kind: s === 'goals' ? 'goal' : s, text, id: d.id ||= uid() };
  if (s === 'swot' && qOf()) c.q = st.q; if (s === 'goals') c.p = f.dataset.p;
  Object.assign(d, { text, status: 'sending', cue: st.id }); save(); t.blur(); buzz(20); paint();
  const ok = await link.send(c);
  if (ok) { Object.assign(d, { status: 'sent', sent: text, text: '', id: '' }); buzz([30, 50, 60]); if (document.querySelector(`[data-f="${k}"]`)) burst(innerWidth / 2, innerHeight * .45, 26); }
  else { d.status = 'failed'; buzz(200); }
  save(); paint();
}
$('#view').addEventListener('submit', e => { e.preventDefault(); submit(e.target); });
$('#view').addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; const d = box[k]; d.text = e.target.value; d.id = ''; d.status = 'idle'; save(); update(e.target.form); });
$('#view').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.k) { e.preventDefault(); submit(e.target.form); } });
$('#view').addEventListener('click', e => { if ('pass' in e.target.dataset) { picking = true; paint(); return scrollTo(0, 0); } const w = e.target.dataset.tap; if (w) { const f = e.target.closest('form'), t = f.querySelector('textarea'); if (t.readOnly) return; t.value = w; Object.assign(box[f.dataset.f], { text: w, id: '', status: 'idle' }); return submit(f); } });
$('#view').addEventListener('click', e => { const k = e.target.dataset.again; if (!k) return; Object.assign(box[k], { status: 'idle', text: k.includes('|goals|') ? box[k].sent : '' }); save(); shown = ''; paint(); if (!k.includes('|goals|')) document.querySelector(`[data-k="${k}"]`)?.focus(); });

// ---------- taps and spins ----------
let taps = 0, sent = 0, later = 0, total = 0;
function flush() {
  clearTimeout(later); later = 0; if (!taps) return;
  const wait = sent + (link.isDirect() ? 210 : 600) - Date.now(); if (wait > 0) return void (later = setTimeout(flush, wait));
  const n = Math.min(10, taps); taps = 0; sent = Date.now(); link.fire({ do: 'throw', who: me, n });
}
function tap(b, x, y) {
  taps++; total++; flush(); buzz(12); burst(x, y, 7);
  $('#count').textContent = total; b.classList.add('down');
  if (!still.matches) for (const e of [b.querySelector('b'), $('#count')]) e.animate?.([{ transform: 'scale(1.14) rotate(' + (total % 2 ? -4 : 4) + 'deg)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); clearTimeout(b.up); b.up = setTimeout(() => b.classList.remove('down'), 90);
}
function burst(x, y, n) {
  if (still.matches) return; const host = $('#bits'), mine = document.body.dataset.me;
  for (let i = 0; i < n && host.childElementCount < 90; i++) {
    const e = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 170, s = 16 + Math.random() * 30;
    const other = ['bone', ...COL.filter(c => c !== mine)]; e.className = 'c-' + other[i % other.length];   // never the colour underneath
    e.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px`; host.append(e);
    const to = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - 60}px) rotate(${(Math.random() - .5) * 540}deg)`;
    const done = () => e.remove(); if (!e.animate) { done(); continue; }
    e.animate([{ transform: 'translate(0,0) scale(1.3)', opacity: 1 }, { transform: to + ' scale(.6)', opacity: 1, offset: .75 }, { transform: to + ' translateY(40px) scale(0)', opacity: 0 }], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = done;
  }
}

let spin = null;
function wire(s) {
  cancelAnimationFrame(spin?.raf); clearTimeout(spin?.t); clearInterval(spin?.i); spin = null;
  document.querySelectorAll('[data-k]').forEach(t => { t.value = box[t.dataset.k]?.text || ''; });
  const c = $('#cube');
  if (c) { let x = -24, y = -34; const turn = (dx, dy) => { x += dx; y += dy; c.firstChild.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`; }; turn(0, 0); c.onclick = () => { buzz(12); Math.random() < .5 ? turn(0, 90) : turn(180, 90); const r = c.getBoundingClientRect(); burst(r.x + r.width / 2, r.y + r.height / 2, 8); }; spin = { t: 0, i: setInterval(() => still.matches || document.hidden || turn(0, 90), 2400) }; }
  const b = $('#cheer');
  if (b) {
    b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); tap(b, e.clientX, e.clientY); });
    b.addEventListener('click', e => { if (!e.detail) { const r = b.getBoundingClientRect(); tap(b, r.x + r.width / 2, r.y + r.height / 2); } });   // keyboard and screen readers
    b.addEventListener('contextmenu', e => e.preventDefault()); if (total) $('#count').textContent = total;
  }
  if (s === 'spin') pad($('#pad'));
}
function pad(el) {
  const me_ = spin = { a: 0, w: 0, raf: 0, t: 0, last: 0, v: 0, drag: null };
  const flushV = () => {
    clearTimeout(me_.t); me_.t = 0; if (!me_.v) return;
    const wait = me_.last + (link.isDirect() ? 85 : 600) - Date.now(); if (wait > 0) return void (me_.t = setTimeout(flushV, wait));
    link.fire({ do: 'spin', who: me, v: +me_.v.toFixed(2) }); el.setAttribute('aria-valuenow', me_.v.toFixed(2)); me_.v = 0; me_.last = Date.now();
  };
  const push = w => { me_.w = w; const v = Math.max(-1, Math.min(1, w / 900)); if (Math.abs(v) >= .04 && Math.abs(v) >= Math.abs(me_.v)) me_.v = v; flushV(); };   // 900 degrees a second is a full-strength spin
  const angle = e => { const r = el.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2; return { a: Math.atan2(y, x) * 180 / Math.PI, d: Math.hypot(x, y) / (r.width / 2) }; };
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); me_.drag = { ...angle(e), t: e.timeStamp }; me_.w = 0; buzz(8); });
  el.addEventListener('pointermove', e => {
    const p = me_.drag; if (!p) return; const n = { ...angle(e), t: e.timeStamp }, dt = Math.max(8, n.t - p.t) / 1000;
    const d = ((n.a - p.a + 540) % 360 - 180) * Math.min(1, n.d * 2.5);      // gentle near the middle, where angles jump
    me_.drag = n; me_.a += d; push(me_.w * .5 + d / dt * .5); turn();
  });
  ['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, () => { me_.drag = null; }));
  el.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); push(d * 600); } });
  const turn = () => { $('#wheel')?.setAttribute('transform', `rotate(${me_.a.toFixed(1)} 150 150)`); const n = Math.round(Math.min(1, Math.abs(me_.w) / 900) * 10); $('#power')?.childNodes.forEach((c, i) => c.classList.toggle('on', i < n)); };
  let prev = performance.now(); const coast = now => { const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (!me_.drag && Math.abs(me_.w) > 3) { me_.a += me_.w * dt; me_.w *= Math.exp(-dt * (still.matches ? 8 : 1.3)); turn(); } else if (!me_.drag && me_.w) { me_.w = 0; turn(); } me_.raf = requestAnimationFrame(coast); }; me_.raf = requestAnimationFrame(coast);
}

// ---------- join ----------
if (!/^[A-Z0-9]{6}$/.test(room)) {
  $('#join').hidden = false;
  const go = () => { const v = $('#code').value.trim().toUpperCase(); if (/^[A-Z0-9]{6}$/.test(v)) { location.hash = v; location.reload(); } else $('#code').focus(); };
  $('#joinGo').onclick = go; $('#code').onkeydown = e => { if (e.key === 'Enter') go(); };
} else start();
addEventListener('hashchange', () => location.reload());
