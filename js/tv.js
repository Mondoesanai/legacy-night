import { makeClock } from './clock.js';
import { CUES, PEOPLE, SWOT, freshData, plan } from './show.js';
import { SCENES } from './scenes2d.js';
import { actCard, el } from './scenes.js';
import { loadType } from './flex.js';
import { initWorld, world, S3, stage as stage3, colorFor, warmPhotos, HEX } from './world.js';
import { makeUI, confetti } from './ui.js';
import { makeKids } from './kids.js';
import { Sound } from './audio.js';
import { Assets } from './assets.js';
import { TvLink, roomCode } from './net.js';
const $ = s => document.querySelector(s), g = window.gsap, LS = localStorage, q = new URLSearchParams(location.search);
const stage = $('#stage'), holder = $('#holder'), vid = $('#vid');
const size = () => { const s = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `scale(${s}) translate(-50%,-50%)`; }; addEventListener('resize', size); size();
const COL = ['red', 'sun', 'green', 'cobalt', 'pink'];


// ---------- state (survives a refresh) ----------
const saved = (() => { try { return JSON.parse(LS.getItem('ln_state')) || {}; } catch { return {}; } })();
const S = { i: Math.max(0, CUES.findIndex(c => c.id === saved.id)), id: saved.id || CUES[0].id, since: saved.since || Date.now(), data: Object.assign(freshData(), saved.data || {}), vol: saved.vol ?? 1, mute: !!saved.mute, mix: { music: 1, fx: 1, video: 1, ...saved.mix }, black: false, live: false, timer: saved.timer || null, prev: null };
let clock = null;
if (!saved.np) S.data.phones = false;   // the family chose no phones; a laptop that rehearsed with them on starts clean
const cue = () => CUES[S.i];
const save = () => { S.id = cue().id; LS.setItem('ln_state', JSON.stringify({ np: 1, id: S.id, since: S.since, data: S.data, vol: S.vol, mute: S.mute, mix: S.mix, clock: clock?.data(), timer: S.timer })); };
const timer = () => { const t = S.timer; if (!t) return null; const left = t.running ? Math.max(0, (t.end - Date.now()) / 1000) : t.left; return { left, total: t.total, running: t.running && left > 0, done: t.done || (t.running && left <= 0) }; };
const setTimer = (total, run) => { S.timer = total ? { total, left: total, running: !!run, end: Date.now() + total * 1000 } : null; save(); };
const assets = new Assets(), snd = new Sound(assets), urls = new Map();
const loud = () => S.mute ? 0 : S.vol, levels = () => { Object.assign(snd.mix, S.mix); snd.setVol(loud()); vid.volume = snd.videoVol(loud()); };
const state = () => ({ i: S.i, id: cue().id, live: S.live, loaded: !!assets.ready, since: S.since, now: Date.now(), timer: timer(), vid: vid.hidden ? null : { t: +vid.currentTime.toFixed(1), d: +(vid.duration || 0).toFixed(1), p: !vid.paused, end: vid.ended }, vol: S.vol, mute: S.mute, mix: S.mix, clock: clock.info, black: S.black, data: { ...S.data, blocks: S.data.blocks.slice(-10) }, busy, kids: kids.info, undo: S.prev && Date.now() - S.prev.t < 20000 ? S.prev.id : null });

// ---------- scenes ----------
const kids = makeKids({ host: stage, snd, toast: t => toast(t), img: f => urls.get(f) || '/media/' + f, vol: () => loud(), changed: () => link?.push(), ask: w => { const c = cue(), m = MODE(c), p = w || (c.scene === 'picker' ? (S.data.person[c.id] || '').split('|')[0] : ''); return { who: p, kind: c.scene === 'goal' ? 'family' : { win: 'win', swot: 'swot', board: 'board', goals: 'goal' }[m.mode] || 'win', q: m.q || '', p: c.p || '', prompt: c.scene === 'goal' ? `Our ${c.p} goal for 2027` : m.prompt || 'Something to celebrate' }; }, submit: r => { if (r.kind === 'family') cmd({ do: 'set', path: 'goals.' + r.p, val: r.text }); else family({ do: 'say', local: 1, id: 'v' + Date.now().toString(36), ...r, who: r.who || 'all' }); link?.push(); } });
clock = makeClock({ host: stage, snd, changed: () => { save(); link?.push(); }, home: () => cue().scene === 'countdown' }); clock.restore(saved.clock);
let run = null, busy = false; const gl = $('#gl'), ui = makeUI({ $, S, timer, clock: () => clock.home(), room: () => room, img: f => urls.get(f) || '/media/' + f, cue });
const use3 = c => world.ok && !q.has('flat') && !!S3[c.scene];
function build(c, fast) {
  const root = el('scene'); const jobs = [], tls = [], offs = [], ctl = { root, dead: false }, three = use3(c);
  const ctx = { cue: c, fast, st: () => ({ data: S.data, timer: timer() }), wall: assets.man.wall.map(f => 'p/' + f), img: f => urls.get(f) || '/media/' + f, has: f => urls.has(f), photosOf: w => (assets.man.of?.[w] || []).map(f => 'p/' + f), ui, confetti: (r, secs, n = 220) => offs.push(confetti(r, secs, n, 3)), fx: (n, v = 1) => { if (!ctl.dead && S.live) snd.one(n, { vol: v }); },
    tl: o => { const t = g.timeline(o); tls.push(t); return t; }, every: (ms, f) => jobs.push(setInterval(() => ctl.dead || document.hidden || f(), ms)), after: (ms, f) => jobs.push(setTimeout(() => ctl.dead || f(), Math.max(0, ms))), off: f => offs.push(f) };
  holder.append(root); let r = {}; gl.hidden = !three;
  const make = (table, name) => { ctl.g = g.context(() => { r = table[name]?.(ctx, root) || {}; }); };
  try { make(three ? S3 : SCENES, c.scene); }
  catch (e) { console.error('scene', c.id, e); root.innerHTML = ''; root.className = 'scene'; gl.hidden = true; try { if (!three) throw e; make(SCENES, c.scene); } catch { root.className = 'scene cobalt'; root.innerHTML = `<div class="abs x" style="left:60px;top:420px;font-size:140px;white-space:normal">${c.name}</div>`; } }
  const st3 = three ? stage3() : null; ctl.stage = st3;
  ctl.tick = () => { try { r.tick?.(ctx.st()); } catch (e) { if (!ctl.warned) { ctl.warned = 1; console.error('tick', c.id, e); } } };
  ctl.kill = () => { ctl.dead = true; jobs.forEach(j => { clearInterval(j); clearTimeout(j); }); offs.forEach(f => f()); tls.forEach(t => t.kill()); ctl.g?.kill(); g.killTweensOf(root.querySelectorAll('*')); root.remove(); st3?.kill(); };
  ctl.tick(); return ctl;
}
const wipe = (up, c) => ui.wipe(up, c);
const wait = ms => new Promise(r => setTimeout(r, ms));
function upcomingAudio() { const a = []; for (let k = S.i; k < Math.min(CUES.length, S.i + 3); k++) { const c = CUES[k]; c.music && a.push(c.music); c.sting && a.push(c.sting); c.card && a.push('act_' + c.act); } return [...new Set(a)]; }
function warm() { const a = upcomingAudio(); snd.keepOnly(a); a.forEach(n => snd.load(n).catch(() => {})); const v = CUES.slice(S.i, S.i + 4).find(c => c.video); if (v) assets.video(v.video).catch(() => {}); }

let token = 0, stingH = null;
async function show(i, { first = false, resume = false } = {}) {
  kids.stop(); const my = ++token, c = CUES[i], old = run, oldVid = !vid.hidden; busy = true; S.i = i; S.since = resume ? S.since : Date.now();
  if (!resume) { setTimer(c.timer || (c.id === 'photo' ? 10 : 0), false); if (c.scene === 'picker') S.data.person[c.id] = S.data.person[c.id]?.replace(/\|.*/, '') + '|q'; }
  if (!resume && c.scene === 'picker' && /^undefined|^\|/.test(S.data.person[c.id] || '|')) S.data.person[c.id] = '';
  save(); link?.push(); warm(); ui.incomingClear(c); stingH?.stop(.3); stingH = null;
  if (oldVid) fadeVid(.45);
  const seamless = oldVid && c.id === 'welcome' && use3(c);
  const noMusic = c.video || c.sting || (c.card && !resume);
  if (noMusic) snd.stop(c.video ? .6 : .9); else snd.play(c.music, { vol: c.musicVol ?? 1, fade: first ? .4 : 1.4 });
  if (!first) { if (!seamless) snd.one('whoosh' + (1 + i % 3), { vol: .7 }); if (!seamless) await wipe(true, c); if (my !== token) return; }
  old?.kill(); run = null; vid.pause(); if (!seamless) vid.hidden = true; $('#card').innerHTML = '';
  if (c.card && !resume) { const k = actCard($('#card'), c.act); snd.one('act_' + c.act, { delay: Math.max(0, .02) }); await Promise.all([wipe(false), wait(3300)]); if (my !== token) return; snd.one('whoosh1', { vol: .6 }); await wipe(true); if (my !== token) return; k.remove(); }
  if (c.video) { await playVideo(c, my, resume); if (my !== token) return; await wipe(false); }
  else {
    if (c.sting && !resume) { stingH = { stop() {} }; snd.one(c.sting).then(h => { if (my === token) stingH = h; else h?.stop(.2); }); }
    run = build(c, resume); if (seamless) { await wait(120); vid.hidden = true; } else await wipe(false, c); if (my !== token) return;
    if (c.sting || c.card) { const d = c.sting && !resume ? (c.scene === 'reveal' ? 11000 : 8300) : 0; setTimeout(() => { if (my === token) snd.play(c.music, { vol: c.musicVol ?? 1, fade: 2.4 }); }, d); }
    if (c.auto && !resume) { S.timer = { total: c.timer, left: c.timer, running: true, end: Date.now() + c.timer * 1000 }; save(); }
  }
  busy = false; link?.push();
}
let vfade = 0;
function fadeVid(s) { clearInterval(vfade); const v0 = vid.volume, t0 = performance.now(); vfade = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / (s * 1000)); vid.volume = v0 * (1 - k); if (k >= 1) clearInterval(vfade); }, 30); }
async function playVideo(c, my, resume) {
  try {
    const u = await assets.video(c.video); if (my !== token) return; clearInterval(vfade); if (vid.dataset.n !== c.video) { vid.src = u; vid.dataset.n = c.video; }
    vid.hidden = false; vid.volume = snd.videoVol(loud()); vid.currentTime = resume ? Math.max(0, (+LS.getItem('ln_vt_' + c.video) || 0) - 2) : 0; await vid.play();
  } catch (e) { console.error('video', e); toast('Tap the laptop once, then press play on the remote'); }
}
vid.addEventListener('timeupdate', () => { if (!vid.hidden) LS.setItem('ln_vt_' + vid.dataset.n, vid.currentTime.toFixed(1)); });
vid.addEventListener('ended', () => { link?.push(); if (cue().autoNext && !busy) show(S.i + 1); });
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('on'), 4000); };

// ---------- commands (phone or keyboard) ----------
const setPath = (o, p, v) => { const k = p.split('.'), l = k.pop(); for (const x of k) { if (!Object.hasOwn(o, x)) return; o = o[x]; } if (l === '__proto__') return; o[l] = v; };
function cmd(c, from) {
  if (from?.guest || c.do === 'say' || c.do === 'throw' || c.do === 'spin') return family(c);
  if (c.do === 'goto') { const i = CUES.findIndex(x => x.id === c.to); if (i < 0 || !S.live) return; if (c.from && c.from !== cue().id) return; if (busy && Date.now() - S.since < 900) return; if (i !== S.i || c.again) { S.prev = { id: cue().id, t: Date.now() }; show(i); } }
  else if (c.do === 'timer') { const t = S.timer, l = timer(); if (c.set) setTimer(c.set, c.run); else if (!t) return; else if (c.op === 'start') { const left = l.left > 0 ? l.left : t.total; Object.assign(t, { left, running: true, done: false, end: Date.now() + left * 1000 }); if (cue().scene === 'game') snd.one('go'); } else if (c.op === 'pause') Object.assign(t, { left: l.left, running: false }); else if (c.op === 'reset') Object.assign(t, { left: t.total, running: false, done: false }); else if (c.op === 'add') { const left = Math.max(1, l.left + c.s); Object.assign(t, { left, total: Math.max(t.total, left), end: Date.now() + left * 1000, done: false }); } save(); }
  else if (c.do === 'set') { setPath(S.data, c.path, c.val); save(); if (c.path === 'phones') { link.noGuests = S.data.phones === false; phonesUI(); } }
  else if (c.do === 'score') { const t = S.data.teams[c.team]; if (t) { t.score = Math.max(0, t.score + c.d); snd.one('ding', { vol: .7 }); save(); } }
  else if (c.do === 'pick') { const id = cue().id, P = S.data.picks[id] ||= [], last = (S.data.person[id] || '').split('|')[0]; let who = c.who; if (!who) { let pool = PEOPLE.map(p => p.id).filter(p => !P.includes(p)); if (!pool.length) { S.data.picks[id] = []; pool = PEOPLE.map(p => p.id); } if (pool.length > 1) pool = pool.filter(p => p !== last); who = pool[Math.floor(Math.random() * pool.length)]; } if (who === 'none') S.data.person[id] = ''; else { if (!S.data.picks[id].includes(who)) S.data.picks[id].push(who); S.data.person[id] = who + '|' + Date.now().toString(36) + (c.who ? '|q' : ''); if (cue().smart) { const my = token; setTimer(cue().timer, false); setTimeout(() => { if (my === token && S.timer) { S.timer.running = true; S.timer.end = Date.now() + S.timer.left * 1000; save(); } }, c.who ? 1500 : 5600); } } save(); }
  else if (c.do === 'kids') { if (c.mode === 'off') kids.stop(); else if (c.mode === 'done') kids.done(); else if (vid.hidden && !busy) kids.start(c.mode, c.who); }
  else if (c.do === 'fx') snd.one(c.name);
  else if (c.do === 'vol') { const v = Math.max(0, Math.min(1, +c.v || 0)); if (c.ch && c.ch in S.mix) S.mix[c.ch] = v; else if ('mute' in c) S.mute = !!c.mute; else { S.vol = v; S.mute = false; } levels(); save(); }
  else if (c.do === 'hush') { snd.hush(); stingH = null; if (cue().scene === 'comedy' && !busy) { const o = run; run = build(cue(), true); o?.kill(); const r = run; setTimeout(() => r.dead || r.g?.getTweens?.().forEach(t => t.pause()), 1300); } }
  else if (c.do === 'clock') { clock.cmd(c); save(); }
  else if (c.do === 'black') { S.black = c.on; $('#black').classList.toggle('on', S.black); }
  else if (c.do === 'video') { if (vid.hidden) return; if (c.op === 'play') vid.play().catch(() => {}); if (c.op === 'pause') vid.pause(); if (c.op === 'seek') vid.currentTime = Math.max(0, Math.min((vid.duration || 1) - .5, vid.currentTime + c.s)); }
  else if (c.do === 'unblock') { const b = S.data.blocks.find(x => x.id === c.block); if (b) { S.data.blocks = S.data.blocks.filter(x => x !== b); if (b.kind === 'swot') S.data.swot[b.q] = S.data.swot[b.q].filter(t => t !== b.text); ui.incomingClear(); save(); } }
  else if (c.do === 'reset') { S.data = freshData(); link.noGuests = true; phonesUI(); save(); show(0); }
  run?.tick();
}
let lastSec = null;
setInterval(() => {
  clock.tick(S.live); run?.tick(); const t = timer(); if (!S.live || !t || !S.timer.running) { lastSec = null; return; }
  const s = Math.ceil(t.left), c = cue(); if (s !== lastSec) { lastSec = s; if (c.scene === 'game' && s <= 5 && s > 0) snd.one('beep', { vol: .8 }); if (s <= 0) { S.timer.running = false; S.timer.left = 0; S.timer.done = true; save(); if (c.scene === 'game') snd.one('buzzer'); else if (c.id !== 'photo') snd.one('ding'); run?.tick(); link?.push(); } }
}, 100);
// the laptop alone can run the whole day: every remote button has a key
const KEYS = [['→ ←', 'Next, back'], ['Space', 'Spin, or start the timer'], ['V', 'Talk to the TV'], ['P', 'Pick a side'], ['M', 'Catch the blocks'], ['N', 'Make some noise'], ['K', 'Kid mission'], ['1 to 5', 'Point for a team'], ['W + name', 'Pick a winner in secret'], ['R', 'Connect a new remote'], ['C', 'Countdown clock'], ['+ −   X', 'Volume, mute'], ['B', 'Black screen'], ['Z', 'Remove the last message'], ['H', 'Hide this']];
let panel = null, secret = null, mins = null; const askClock = () => { mins = ''; toast('Clock: type the minutes, then Enter'); }; const sheet = html => { panel?.remove(); if (!html) return void (panel = null); panel = document.createElement('div'); panel.className = 'fill'; panel.style.cssText = 'z-index:45;background:var(--bone);color:var(--ink)'; panel.innerHTML = html; stage.append(panel); };
function keyMore(e) {
  const k = e.key.toLowerCase(), c = cue();
  if (mins !== null) { if (k === 'escape') { mins = null; toast('Cancelled'); } else if (k === 'enter') { const m = +mins; mins = null; if (m) { cmd({ do: 'clock', op: 'start', s: m * 60, size: 'full' }); toast('C takes it down'); } else toast('Cancelled'); } else if (/^\d$/.test(k) && mins.length < 2) { mins += k; toast(`Clock: ${mins} min. Press Enter`); } return true; }
  if (secret !== null) { if (k === 'escape') { secret = null; toast('Cancelled'); return true; } if (k.length > 1) return k === 'shift'; secret += k; const m = PEOPLE.filter(p => p.id.startsWith(secret) || p.name.toLowerCase().startsWith(secret)); if (!m.length) { secret = ''; toast('No match. Start the name again.'); } else if (m.length === 1) { cmd({ do: 'set', path: 'winners.' + c.award, val: m[0].id }); secret = null; toast('Locked in. Nobody saw it.'); link?.push(); } return true; }
  if (k === 'w' && c.award) { secret = ''; toast('Type the winner’s name. It stays hidden.'); } else if (k === 'v') { if (!['speaker', 'video', 'prayer'].includes(c.scene)) cmd({ do: 'kids', mode: 'voice' }); } else if (k === 'p') cmd({ do: 'kids', mode: 'side' });
  else if (k === 'h' || k === '?') sheet(panel ? '' : `<div class="abs x" style="left:60px;top:50px;font-size:120px">Run it from here</div>` + KEYS.map(([a, b], i) => `<div class="abs" style="left:${60 + (i % 2) * 920}px;top:${220 + Math.floor(i / 2) * 104}px;width:880px;display:flex;align-items:center;gap:28px;font-size:44px;font-weight:800"><b style="background:var(--ink);color:var(--bone);padding:14px 22px;min-width:250px;text-align:center">${a}</b>${b}</div>`).join(''));
  else if (k === 'r') { const qr = qrcode(0, 'M'); qr.addData(rurl); qr.make(); sheet(panel ? '' : `<div class="abs x" style="left:60px;top:60px;font-size:150px">New<br>remote</div><div class="abs" style="left:64px;top:380px;width:820px;font-size:56px;font-weight:800;line-height:1.1">Scan this with any phone. It picks up right where we are.<br><br>${location.host}/remote<br>Code ${room}<br><br>Press R to hide this.</div><div class="abs" style="right:80px;top:140px;width:800px;height:800px">${qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true })}</div>`); }
  else if (k === 'escape') { if (panel) sheet(''); else if (kids.info) kids.stop(); else return false; } else if (k === '+' || k === '=' || k === '-') { cmd({ do: 'vol', v: Math.round((S.vol + (k === '-' ? -.05 : .05)) * 100) / 100 }); toast(`Volume ${Math.round(S.vol * 100)}`); } else if (k === 'x') { cmd({ do: 'vol', mute: !S.mute }); toast(S.mute ? 'Sound off' : 'Sound on'); } else if (k === 'c') { clock.info ? cmd({ do: 'clock', op: 'hide' }) : askClock(); } else if (k === 'z') { const b = S.data.blocks.at(-1); if (b) { cmd({ do: 'unblock', block: b.id }); toast('Removed the last message'); } } else if (/^Digit[1-5]$/.test(e.code)) cmd({ do: 'score', team: +e.code[5] - 1, d: e.shiftKey ? -1 : 1 }); else return false; return true;
}
let hold = 0; addEventListener('keydown', e => { if (!S.live) return; if (kids.key(e)) return; if (e.repeat && e.key !== 'ArrowRight') return; if (keyMore(e)) return void e.preventDefault(); if (panel && e.key.startsWith('Arrow')) sheet(''); if (e.key === 'ArrowRight' || e.key === 'PageDown') { if (Date.now() - hold < 1200) return; hold = Date.now(); if (S.i + 1 < CUES.length) cmd({ do: 'goto', to: CUES[S.i + 1].id }); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { if (S.i > 0) cmd({ do: 'goto', to: CUES[S.i - 1].id }); } else if (e.key === ' ') { e.preventDefault(); if (!vid.hidden) cmd({ do: 'video', op: vid.paused ? 'play' : 'pause' }); else if (cue().scene === 'picker') cmd({ do: 'pick' }); else if (S.timer) cmd({ do: 'timer', op: timer().running ? 'pause' : 'start' }); } else if (e.key === 'm') cmd({ do: 'kids', mode: kids.info ? 'off' : 'mirror' }); else if (e.key === 'n') cmd({ do: 'kids', mode: 'noise' }); else if (e.key === 'k') cmd({ do: 'kids', mode: 'mission' }); else if (e.key === 'b') cmd({ do: 'black', on: !S.black }); else if (e.key === 's' && cue().scene === 'picker') cmd({ do: 'pick' }); else if (e.key === 'f') document.documentElement.requestFullscreen?.().catch(() => {}); });
addEventListener('pagehide', save);

// ---------- setup ----------
$('#cam').onclick = async e => { try { await kids.ask(); e.target.textContent = 'Camera and mic are ready'; e.target.disabled = true; } catch { e.target.textContent = 'Blocked. Click the camera icon in the address bar, allow it, then tap here'; } };
let room = LS.getItem('ln_room'); if (!room) { room = roomCode(); LS.setItem('ln_room', room); }
const MODE = c => c.scene === 'swot' && c.q !== 'all' ? { mode: 'swot', q: c.q, prompt: SWOT[c.q][1] } : c.id === 'victories' || c.id === 'reflect' ? { mode: 'win', prompt: 'What are you proud of in 2026?' } : c.id === 'smart' ? { mode: 'goals', prompt: 'Your goals for 2027' } : c.id === 'vb_make' || c.id === 'vb_think' || c.id === 'vb_share' ? { mode: 'board', prompt: 'One thing on your 2027 vision board' } : ['countdown', 'monument'].includes(c.scene) ? { mode: 'spin', prompt: 'Spin it' } : ['speaker', 'video', 'prayer', 'charge', 'points', 'title'].includes(c.scene) ? { mode: 'wait', prompt: '' } : { mode: 'cheer', prompt: '' };
const guestState = () => { const c = cue(); return { live: S.live, id: c.id, name: c.name, scene: c.scene, act: c.act, timer: timer(), now: Date.now(), open: S.data.phones !== false, taken: window.LN?.link ? LN.link.guestList().map(g => g.who).filter(Boolean) : [], ...MODE(c) }; };
let thrown = 0; setInterval(() => { thrown = 0; }, 1000);
function family(c) {
  if (S.data.phones === false && c.do !== 'spin' && !c.local) return; const p = PEOPLE.find(x => x.id === c.who), name = p?.name || ({ lisa: 'Lisa', all: 'The family' }[c.who] || 'Guest'), color = p ? colorFor(p.id) : 'bone', quiet = ['speaker', 'video', 'prayer', 'charge', 'points', 'title'].includes(cue().scene);
  if (c.do === 'spin') { const s = run?.stage; if (s && cue().scene !== 'winners') s.spinV = Math.max(-7, Math.min(7, s.spinV + (+c.v || 0) * 1.6)); return; }
  if (c.do === 'throw') { if (quiet) return; const n = Math.min(4, Math.max(1, c.n | 0 || 1)); for (let k = 0; k < n && thrown < 24; k++, thrown++) { if (run?.stage) run.stage.throwBlock(color); else ui.toss(color); } return; }
  const text = String(c.text || '').replace(/\s+/g, ' ').trim().slice(0, 90); if (!text) return; const K = ['win', 'swot', 'goal', 'board'].includes(c.kind) ? c.kind : 'win'; if (S.data.blocks.length > 260) return;
  S.data.blocks.push({ id: c.id, who: p?.id || '', name, kind: K, q: c.q || '', p: c.p || '', text }); if (K === 'swot' && SWOT[c.q] && S.data.swot[c.q].length < 14) S.data.swot[c.q].push(text); save(); if (!quiet) { ui.incoming({ text, name, color, kind: K, p: c.p, face: p && `f/${p.id}.jpg` }); snd.one('ding', { vol: .7 }); run?.stage?.throwBlock(color, 1); } run?.tick();
}
const link = new TvLink(room, state, cmd, guestState); link.noGuests = S.data.phones === false; const phonesUI = () => stage.classList.toggle('nophones', S.data.phones === false); phonesUI(); window.LN = { world, family, ui, build, get run() { return run; }, S, cmd, state, link, snd, assets, show, CUES, vid };
const rurl = `${location.origin}/remote#${room}`; { const qr = qrcode(0, 'M'); qr.addData(rurl); qr.make(); $('#qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); } $('#code').textContent = room; $('#host').textContent = location.host;
setInterval(() => { if (!S.live) $('#rem').textContent = link.remotes || link.direct() ? '✓ Remote connected' : link.online ? 'No remote connected yet' : 'Offline. The show still plays; use the arrow keys.'; }, 700);
let wake; const awake = async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch {} }; document.addEventListener('visibilitychange', () => { if (!document.hidden && S.live) awake(); });
async function load() {
  for (let k = 0; ; k++) { try { await assets.init(); break; } catch { $('#pct').textContent = 'Waiting for internet…'; await wait(2500); } }
  const mb = Object.values(assets.man.files).reduce((s, f) => s + f.s, 0) / 1e6;
  for (;;) { try { await assets.all(p => { $('#bar').style.width = (p * 100).toFixed(1) + '%'; $('#pct').textContent = `${Math.floor(p * 100)}% of ${mb.toFixed(0)} MB${assets.retrying ? ' · Wi-Fi hiccup, still trying' : ''}`; }); break; } catch { await wait(4000); } }
  for (const f of Object.keys(assets.man.files)) if (/^[pcf]\//.test(f)) urls.set(f, await assets.url(f));
  await Promise.all([...urls].map(([, u]) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); })); await document.fonts.load('900 100px Arch'); await Promise.all(['900 extra-expanded 100px Arch', '900 extra-condensed 100px Arch', '800 100px Arch', 'italic 700 100px Bod'].map(f => document.fonts.load(f))); await loadType(); await initWorld(gl);
  $('#bar').style.width = '100%'; $('#msg').textContent = 'Everything is on this laptop. From here the show plays even if the Wi-Fi drops.'; $('#pct').textContent = `Ready · ${mb.toFixed(0)} MB saved${assets.noSpace ? ' (this browser is low on space, so do not close this tab)' : ''}`;
  const b = $('#go'); b.disabled = false; b.textContent = S.i > 0 ? `Pick up at: ${cue().name}` : 'Start the show';
  if (S.i > 0) { const a = document.createElement('button'); a.textContent = 'Start from the beginning'; a.style.cssText = 'background:none;color:var(--ink);padding:0;font-size:20px;text-decoration:underline'; a.onclick = () => { S.i = 0; S.timer = null; begin(false); }; b.after(a); }
}
async function begin(resume) { await snd.start(); levels(); ['whoosh1', 'whoosh2', 'whoosh3', 'slam1', 'slam2', 'tick', 'beep', 'go', 'buzzer', 'ding'].forEach(n => snd.load(n)); snd.fx = ['whoosh1', 'whoosh2', 'whoosh3', 'slam1', 'slam2', 'tick', 'beep', 'go', 'buzzer', 'ding', 'rimshot', 'laugh', 'airhorn', 'sadhorn', 'cheer', 'sparkle'];
  try { vid.muted = true; await assets.video('trailer').then(u => { vid.src = u; vid.dataset.n = 'trailer'; }); await vid.play(); vid.pause(); vid.muted = false; } catch { vid.muted = false; }
  if (!q.has('nofs')) document.documentElement.requestFullscreen?.().catch(() => {}); awake(); S.live = true; document.body.classList.add('live'); $('#setup').remove(); show(S.i, { first: true, resume }); }
$('#go').addEventListener('click', () => begin(S.i > 0)); if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); load();
