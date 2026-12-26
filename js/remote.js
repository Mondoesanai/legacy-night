import { CUES, ACTS, actName, PEOPLE, PILLARS, SWOT, fmt, plan } from './show.js';
import { RemoteLink } from './net.js';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let room = (location.hash.slice(1) || localStorage.getItem('ln_remote') || '').toUpperCase(), st = null, at = 0, link = null, pend = null, lockUntil = 0;
const HOLD = 650, PASS = { red: ['--red', '--ink'], sun: ['--sun', '--ink'], cobalt: ['--cobalt', '--bone'], pink: ['--pink', '--ink'], green: ['--green', '--ink'], bone: ['--bone', '--ink'] };
if (!/^[A-Z0-9]{6}$/.test(room)) { $('#join').hidden = false; const go = () => { const v = $('#code').value.trim().toUpperCase(); if (/^[A-Z0-9]{6}$/.test(v)) { location.hash = v; location.reload(); } else $('#code').focus(); }; $('#joinGo').onclick = go; $('#code').onkeydown = e => { if (e.key === 'Enter') go(); }; }
else { localStorage.setItem('ln_remote', room); $('#app').hidden = false; link = new RemoteLink(room, s => { st = s; at = Date.now(); paint(); }); window.RM = { link, get st() { return st; } }; setInterval(paint, 250); if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); (async () => { const k = async () => { try { await navigator.wakeLock?.request('screen'); } catch {} }; k(); document.addEventListener('click', k, { once: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) k(); }); })(); }

const buzz = n => { try { navigator.vibrate?.(n); } catch {} };
const send = c => link.send(c);
// by name first: the laptop may still be running the version it loaded before an update
const ix = () => { const k = CUES.findIndex(c => c.id === st.id); return k < 0 ? Math.min(st.i, CUES.length - 1) : k; }, cur = () => CUES[ix()], nxt = () => CUES[ix() + 1];
const tLeft = () => { const t = st?.timer; return t ? t.running ? Math.max(0, t.left - (Date.now() - at) / 1000) : t.left : null; };
const vLeft = () => { const v = st?.vid; return v && v.d ? Math.max(0, v.d - v.t - (v.p ? (Date.now() - at) / 1000 : 0)) : null; };

// ---------- moving the show: always an exact target, always from where we think we are ----------
async function go(to, force, picked) {
  if (!st?.live) return flash('Press Start on the laptop first', 'bad');
  if (pend || (!picked && Date.now() < lockUntil)) return; // the lock only guards against a double NEXT
  const c = cur();
  if (!force) {
    const l = vLeft(); if (c.video && l > 4 && !st.vid.end) return sheet(c.id === 'film' ? 'The film is still playing' : 'The trailer is still playing', `${fmt(l)} left. It moves on by itself${c.autoNext ? '' : ' to a still frame'} when it ends.`, `End it and go to ${CUES.find(x => x.id === to).name}`, () => go(to, true, true));
    const t = CUES.find(x => x.id === to); if (t.scene === 'reveal' && !st.data.winners[t.award]) return sheet('No winner picked yet', 'Tap the winner’s name on this screen first. The TV keeps it secret until you reveal.', 'Reveal without a name', () => go(to, true, true));
  }
  pend = to; paint(); const ok = await send({ do: 'goto', to, from: c.id }); pend = null;
  if (ok) { lockUntil = Date.now() + 2200; buzz(40); flash('On the TV: ' + CUES.find(x => x.id === to).name, 'done', 2200); } else flash('Did not go through. Hold again.', 'bad', 3000); paint();
}
let fl = null; function flash(t, cls, ms = 2500) { fl = { t, cls, u: Date.now() + ms }; paint(); }
function sheet(h, p, yes, fn) { const s = $('#sheet'); s.querySelector('h2').textContent = h; s.querySelector('p').textContent = p; s.querySelector('.go').textContent = yes; s.hidden = false; s.querySelector('.go').onclick = () => { s.hidden = true; fn(); }; s.querySelector('.no').onclick = () => { s.hidden = true; }; }
function holdable(e, fill, ms, fn) {
  let t = 0, raf = 0, x = 0, y = 0; const stop = () => { clearTimeout(t); cancelAnimationFrame(raf); t = 0; fill(0); };
  e.addEventListener('pointerdown', v => { if (v.button) return; x = v.clientX; y = v.clientY; const s = performance.now(); buzz(8); const f = () => { fill(Math.min(1, (performance.now() - s) / ms)); raf = requestAnimationFrame(f); }; f(); t = setTimeout(() => { stop(); fn(); }, ms); });
  e.addEventListener('pointermove', v => { if (t && Math.hypot(v.clientX - x, v.clientY - y) > 24) stop(); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => e.addEventListener(k, stop)); e.addEventListener('contextmenu', v => v.preventDefault());
  e.addEventListener('keydown', v => { if (v.key === 'Enter' && !v.repeat) fn(); });
}
holdable($('#next'), p => { $('#next i').style.transform = `scaleX(${p})`; }, HOLD, () => { if (st && nxt()) go(nxt().id); });
$('#list').innerHTML = CUES.map((c, i) => (i === 0 || CUES[i - 1].act !== c.act ? `<li class="act">${esc(actName(c.act))}</li>` : '') + `<li data-id="${c.id}" tabindex="0"><i></i><time>${c.at}</time><div><b>${esc(c.name)}</b><small>${esc(c.lead)}</small></div></li>`).join('');
document.querySelectorAll('#list [data-id]').forEach(li => holdable(li, p => { li.firstChild.style.width = p * 100 + '%'; }, 800, () => { if (st && li.dataset.id !== cur().id) go(li.dataset.id, false, true); }));
$('#undo button').onclick = () => { if (st?.undo) go(st.undo, true); };
// ---------- sound: four faders. They move from where you grab them, so a stray touch can never blast the room ----------
const F = [...document.querySelectorAll('.fd')].map(e => ({ e, ch: e.dataset.ch, tr: e.querySelector('.tr'), v: 1, t: 0, on: false, busy: false, next: null }));
function put(f) { const n = Math.round(f.v * 100); f.e.querySelector('b').textContent = n; f.tr.style.setProperty('--v', f.v); f.tr.setAttribute('aria-valuenow', n); }
async function push(f) { f.t = Date.now(); f.next = f.v; if (f.busy) return; f.busy = true; while (f.next !== null) { const v = f.next; f.next = null; await Promise.race([send({ do: 'vol', ch: f.ch, v }), new Promise(r => setTimeout(r, 400))]); await new Promise(r => setTimeout(r, 60)); } f.busy = false; f.t = Date.now(); }
const setF = (f, v) => { f.v = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100; put(f); push(f); };
F.forEach(f => { let y0 = 0, v0 = 0; const end = () => { f.on = false; f.e.classList.remove('grab'); f.t = Date.now(); };
  f.tr.addEventListener('pointerdown', e => { e.preventDefault(); try { f.tr.setPointerCapture(e.pointerId); } catch {} f.on = true; f.e.classList.add('grab'); y0 = e.clientY; v0 = f.v; buzz(8); });
  f.tr.addEventListener('pointermove', e => { if (!f.on) return; const v = v0 + (y0 - e.clientY) / (f.tr.clientHeight - 34); if (Math.round(Math.max(0, Math.min(1, v)) * 100) !== Math.round(f.v * 100)) setF(f, v); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => f.tr.addEventListener(k, end));
  f.tr.addEventListener('keydown', e => { const d = { ArrowUp: .01, ArrowRight: .01, ArrowDown: -.01, ArrowLeft: -.01, PageUp: .1, PageDown: -.1 }[e.key]; if (d) { e.preventDefault(); setF(f, f.v + d); } }); put(f); });
document.querySelectorAll('[data-nudge]').forEach(b => { b.onclick = () => { buzz(6); setF(F[0], F[0].v + b.dataset.nudge / 100); }; });
$('#mute').onclick = () => st && send({ do: 'vol', mute: !st.mute });
// ---------- the countdown clock ----------
const ck = { size: 'full' }, dig = (id, hi) => Math.max(0, Math.min(hi, parseInt($(id).value, 10) || 0)), ckSec = () => dig('#ckM', 99) * 60 + dig('#ckS', 59), ckPut = s => { s = Math.max(0, Math.min(5999, s)); $('#ckM').value = Math.floor(s / 60); $('#ckS').value = String(s % 60).padStart(2, '0'); };
['#ckM', '#ckS'].forEach(i => { $(i).onfocus = e => setTimeout(() => e.target.select(), 30); $(i).onblur = () => ckPut(ckSec()); });
$('#ckOff').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.t) ckPut(+d.t); if (d.st) { buzz(6); ckPut(ckSec() + +d.st.slice(1) * (d.st[0] === 'm' ? 60 : 1)); } if (d.where) { ck.size = d.where; document.querySelectorAll('[data-where]').forEach(x => x.classList.toggle('on', x.dataset.where === ck.size)); } if (b.id === 'ckGo') { if (!st?.live) return flash('Press Start on the laptop first', 'bad'); const s = ckSec(); if (!s) return flash('Set a time first', 'bad'); buzz(20); send({ do: 'clock', op: 'start', s, size: ck.size, label: $('#ckL').value.trim() }); } };
$('#ckOn').onclick = e => { const b = e.target.closest('button'); if (!b) return; buzz(8); const d = b.dataset; if (d.add) send({ do: 'clock', op: 'add', s: +d.add }); else if (d.size) send({ do: 'clock', op: 'size', size: d.size }); else if (b.id === 'ckX') send({ do: 'clock', op: 'hide' }); else if (b.id === 'ckP') send({ do: 'clock', op: st?.clock?.running ? 'pause' : 'resume' }); };
$('#blk').onclick = () => st && send({ do: 'black', on: !st.black });
$('#phones').onclick = () => st && send({ do: 'set', path: 'phones', val: st.data.phones === false });
$('#blocks').onclick = e => { const b = e.target.dataset.unblock; if (b) send({ do: 'unblock', block: b }); }; let bk = '';
$('#kg').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { buzz(10); send({ do: 'kids', mode: b.dataset.g }); } }; let kk0 = null;
$('#wipe').onclick = () => sheet('Clear everything?', 'This erases team scores, winners, goals and SWOT answers, and goes back to the countdown.', 'Yes, clear it', () => send({ do: 'reset' }));
$('#copy').onclick = async () => { if (!st) return; const d = st.data, t = ['DAVIS FAMILY 2027', '', 'FAMILY GOALS', ...PILLARS.map(p => `${p.t}: ${d.goals[p.id] || '-'}`), ...Object.entries(SWOT).flatMap(([k, v]) => ['', v[0], ...d.swot[k].map(x => '- ' + x)])].join('\n'); try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); $('#copy').textContent = 'Copied'; } } catch {} };

// ---------- tools for the section on screen ----------
const T = $('#tools'); let tk = '';
const btn = (t, a, c = '') => `<button class="bt ${c}" data-a='${esc(JSON.stringify(a))}'>${esc(t)}</button>`;
T.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { buzz(10); send(JSON.parse(b.dataset.a)); } });
const winnersFor = k => `<div class="hint">Who wins? Only you can see this.</div><div class="chips">${PEOPLE.map(p => btn(p.name, { do: 'set', path: 'winners.' + k, val: p.id }, st.data.winners[k] === p.id ? 'on' : '')).join('')}</div>`;
function tools() {
  const c = cur(), d = st.data, t = st.timer; let h = '', key = c.id + st.live;
  if (!st.live) { key = 'pre'; h = '<div class="hint">You are connected. Now press Start on the laptop.</div>'; }
  else {
    if (st.vid) { key += st.vid.p; h += `<div class="r">${btn('−10 s', { do: 'video', op: 'seek', s: -10 })}${st.vid.p ? btn('Pause', { do: 'video', op: 'pause' }) : btn('Play', { do: 'video', op: 'play' }, 'hot')}${btn('+10 s', { do: 'video', op: 'seek', s: 10 })}</div>`; }
    if (t) { key += t.running + '' + t.total; h += `<div class="r">${t.running ? btn('Pause timer', { do: 'timer', op: 'pause' }) : btn(t.left < t.total && t.left > 0 ? 'Resume' : c.id === 'photo' ? 'Start 10-second photo' : 'Start timer', { do: 'timer', op: 'start' }, 'hot big')}${t.total > 10 ? btn('+1 min', { do: 'timer', op: 'add', s: 60 }) : ''}${btn('Reset', { do: 'timer', op: 'reset' })}</div>`; if (c.scene === 'game') h += `<div class="r">${[30, 60, 120, 180].map(s => btn(fmt(s), { do: 'timer', set: s })).join('')}</div>`; }
    if (['game', 'olympics', 'winners'].includes(c.scene) && c.id !== 'blindfold') { key += JSON.stringify(d.teams); h += '<div class="hint">Teams (tap a name to change it)</div>' + d.teams.map((x, i) => x.on === false ? `<div class="r">${btn('Add ' + x.name, { do: 'set', path: `teams.${i}.on`, val: true })}</div>` : `<div class="team"><input data-team="${i}" value="${esc(x.name)}" maxlength="18" aria-label="Team name">${btn('−', { do: 'score', team: i, d: -1 })}<b>${x.score}</b>${btn('+', { do: 'score', team: i, d: 1 }, 'hot')}</div>`).join('') + `<div class="r">${btn('One less team', { do: 'set', path: `teams.${d.teams.reduce((m, x, i) => x.on === false ? m : i, 0)}.on`, val: false })}</div>`; }
    if (c.scene === 'picker') { const w = (d.person[c.id] || '').split('|')[0], P = d.picks[c.id] || []; key += w + P.join(); h += btn(w ? 'Spin again' : 'Spin: who’s up?', { do: 'pick' }, 'hot big') + `<div class="chips">${PEOPLE.map(p => btn(p.name, { do: 'pick', who: p.id }, w === p.id ? 'on' : P.includes(p.id) ? 'was' : '')).join('')}</div>` + (w ? `<div class="r">${btn('Back to the question', { do: 'pick', who: 'none' })}</div>` + btn('Let them say it to the TV', { do: 'kids', mode: 'voice' }, 'hot big') : ''); }
    if (c.scene === 'comedy') h += `<div class="r">${btn('Stop the sound', { do: 'hush' }, 'big')}</div><button class="bt big hot" data-endit>End comedy now</button><div class="r">${btn('Rimshot', { do: 'fx', name: 'rimshot' }, 'hot')}${btn('Cheer', { do: 'fx', name: 'cheer' }, 'hot')}</div><div class="r">${btn('Air horn', { do: 'fx', name: 'airhorn' })}${btn('Womp womp', { do: 'fx', name: 'sadhorn' })}</div>`;
    if (c.award) { key += d.winners[c.award]; h += winnersFor(c.award); }
    if (c.scene === 'swot' && c.q !== 'all') { key += JSON.stringify(d.swot[c.q]); h += `<div class="r"><input class="txt" data-swot="${c.q}" maxlength="70" placeholder="Type an answer" aria-label="Answer" enterkeyhint="send"></div><button class="bt hot" data-addswot="${c.q}">Put it on the TV</button>` + d.swot[c.q].map((x, i) => `<div class="it"><span>${esc(x)}</span><button data-del="${c.q}.${i}" aria-label="Remove">Remove</button></div>`).join(''); }
    if (c.scene === 'goal') { h += `<textarea data-goal="${c.p}" rows="3" maxlength="150" placeholder="Our ${c.p} goal for 2027" aria-label="Family goal">${esc(d.goals[c.p])}</textarea><button class="bt hot" data-setgoal="${c.p}">Put it on the TV</button>`; }
    if (c.id === 'lisa') h += `<div class="hint">Lisa’s topic, if you have it</div><input class="txt" data-topic maxlength="40" value="${esc(d.lisaTopic)}" aria-label="Topic"><button class="bt" data-settopic>Update the TV</button>`;
  }
  if (key === tk) return; const a = document.activeElement, keep = a && T.contains(a) && (a.dataset.swot || a.dataset.team || a.dataset.goal) ? { s: a.dataset.swot ? `[data-swot="${a.dataset.swot}"]` : a.dataset.team ? `[data-team="${a.dataset.team}"]` : `[data-goal="${a.dataset.goal}"]`, v: a.value } : null;
  tk = key; T.innerHTML = h; if (keep) { const e = T.querySelector(keep.s); if (e) { e.value = keep.v; e.focus(); } }
}
const addSwot = q => { const e = T.querySelector(`[data-swot="${q}"]`), v = e.value.trim(); if (!v) return e.focus(); e.value = ''; send({ do: 'set', path: 'swot.' + q, val: [...st.data.swot[q], v].slice(0, 14) }); };
T.addEventListener('click', e => { const D = e.target.dataset; if ('endit' in D && st && nxt()) go(nxt().id, false, true); if (D.addswot) addSwot(D.addswot); if (D.del) { const [q, i] = D.del.split('.'); send({ do: 'set', path: 'swot.' + q, val: st.data.swot[q].filter((_, k) => k !== +i) }); } if (D.setgoal) { const v = T.querySelector('textarea').value.trim(); send({ do: 'set', path: 'goals.' + D.setgoal, val: v }); document.activeElement.blur(); } if ('settopic' in D) send({ do: 'set', path: 'lisaTopic', val: T.querySelector('[data-topic]').value.trim() }); });
T.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.swot) { e.preventDefault(); addSwot(e.target.dataset.swot); } if (e.key === 'Enter' && e.target.dataset.team) e.target.blur(); });
T.addEventListener('change', e => { if (e.target.dataset.team) send({ do: 'set', path: `teams.${e.target.dataset.team}.name`, val: e.target.value.trim() || 'Team ' + (+e.target.dataset.team + 1) }); });

function paint() {
  if (!link) return; const age = link.lastTv ? (Date.now() - link.lastTv) / 1000 : 1e9, ok = age < 8;
  const cn = $('#conn'); cn.className = ok ? 'ok' : 'bad'; cn.textContent = ok ? (link.isDirect() ? 'Connected direct' : 'Connected') : link.lastTv ? `Lost the TV ${fmt(age)} ago, retrying` : link.online ? 'Looking for the laptop' : 'No internet, retrying';
  const n = $('#next'); if (!st) { $('#nowT').textContent = 'Waiting for the laptop'; $('#nextT').textContent = 'Open the show on the laptop'; n.classList.add('wait'); return; }
  const c = cur(), x = nxt(), a = PASS[ACTS[c.act].c]; document.documentElement.style.setProperty('--c', `var(${a[0]})`); document.documentElement.style.setProperty('--t', `var(${a[1]})`);
  $('#nowT').textContent = st.live ? c.name : 'Laptop is ready to start'; $('#nowL').textContent = c.lead || '';
  const l = vLeft() ?? tLeft(), tot = st.vid ? st.vid.d : st.timer?.total, el = (Date.now() - at + st.now - st.since) / 1000; $('#left').textContent = !st.live ? '' : l != null ? (l <= 0 ? st.vid ? 'Finished' : 'Time' : fmt(l)) : `${fmt(el)} in`; $('#prog').style.width = l != null && tot ? 100 * (1 - l / tot) + '%' : c.len ? Math.min(100, el / 60 / c.len * 100) + '%' : 0;
  const now = new Date(), diff = now.getHours() * 60 + now.getMinutes() - plan(c.at) - c.len; const pc = $('#pace'); pc.textContent = !st.live || c.id === 'arrival' || Math.abs(diff) > 300 ? '' : diff > 1 ? `${diff} min behind` : now.getHours() * 60 + now.getMinutes() < plan(c.at) - 1 ? `${plan(c.at) - now.getHours() * 60 - now.getMinutes()} min ahead` : 'On time';
  const f = fl && Date.now() < fl.u ? fl : null; n.className = f ? f.cls : pend || !ok ? 'wait' : ''; n.querySelector('small').textContent = pend ? 'Sending' : f ? (f.cls === 'done' ? 'Done' : 'Heads up') : x ? c.autoNext ? 'Plays next by itself. Hold to skip ahead' : 'Hold for next' : 'That’s the whole day'; $('#nextT').textContent = f ? f.t : x ? x.name : 'Legacy built.'; n.style.setProperty('--n', `var(${PASS[ACTS[(x || c).act].c][0]})`);
  const np = st.live && ix() ? cur().prep : ''; $('#nowp').textContent = np ? 'Now: ' + np : ''; $('#prep').textContent = x ? (x.award && x.scene === 'reveal' ? (st.data.winners[x.award] ? `Winner locked: ${PEOPLE.find(p => p.id === st.data.winners[x.award])?.name}. ` : 'Pick the winner first. ') : '') + (x.prep || 'Nothing to set up.') : 'Nothing left.';
  const u = $('#undo'); u.hidden = !(st.undo && st.live) || !!pend; if (!u.hidden) u.firstChild.textContent = 'Wrong one? Go back to ' + CUES.find(z => z.id === st.undo).name;
  F.forEach(f => { if (f.on || f.busy || Date.now() - f.t < 2500) return; const v = f.ch ? st.mix?.[f.ch] ?? 1 : st.vol; if (v !== f.v) { f.v = v; put(f); } }); $('#mute').classList.toggle('on', !!st.mute); $('#mute').textContent = st.mute ? 'Unmute' : 'Mute'; $('#fds').classList.toggle('off', !!st.mute);
  const q = st.clock; $('#ckOn').hidden = !q; $('#ckOff').hidden = !!q; if (q) { const l = q.running ? Math.max(0, q.left - (Date.now() - at) / 1000) : q.left; $('#ckT').textContent = q.done ? 'Time!' : fmt(l); $('#ckP').textContent = q.running ? 'Pause' : 'Resume'; document.querySelectorAll('[data-size]').forEach(x => x.classList.toggle('on', x.dataset.size === q.size)); }
  $('#blk').classList.toggle('on', st.black); $('#blk').textContent = st.black ? 'Show the TV' : 'Black screen';
  const kd = st.kids, ks = kd ? kd.mode + kd.who + kd.text : st.live && !st.vid ? 'idle' : ''; $('#kidg').hidden = !ks; if (ks !== kk0) { kk0 = ks; const G = (m, t, h = '') => `<button class="bt ${h}" data-g="${m}">${t}</button>`; $('#kg').innerHTML = kd ? (kd.mode === 'mission' ? `<div class="hint">Read it out loud: “${esc(PEOPLE.find(p => p.id === kd.who)?.name)}, your mission: ${esc(kd.text)}.”</div>` + G('done', 'They did it', 'hot big') : '') + (kd.mode === 'voice' ? G('done', 'Put it up now', 'hot big') : '') + G('off', 'Stop') : G('voice', 'Talk to the TV', 'hot') + G('side', 'Pick a side', 'hot') + G('mirror', 'Catch the blocks', 'hot') + G('noise', 'Make some noise', 'hot') + G('mission', 'Kid mission', 'hot') + '<div class="hint">Talk to the TV: they say it out loud and it goes up, no phone needed. Catch the blocks and Pick a side use the laptop camera, so point it at the room. In any spin section, a kid can hit the space bar on the laptop to spin.</div>'; }
  const pf = st.data.phones !== false; $('#phones').textContent = pf ? 'Family phones are on. Tap to turn them off' : 'Family phones are off. Tap to allow them'; $('#phones').classList.toggle('on', !pf); const bs = (st.data.blocks || []).slice(-6).reverse(), kk = bs.map(b => b.id).join(); if (kk !== bk) { bk = kk; $('#blocks').innerHTML = bs.length ? '<div class="hint" style="margin:12px 0 8px">Latest from the family</div>' + bs.map(b => `<div class="it" style="margin-bottom:6px"><span><b>${esc(b.name)}</b> ${esc(b.text)}</span><button data-unblock="${esc(b.id)}">Remove</button></div>`).join('') : ''; }
  const here = ix(); document.querySelectorAll('#list [data-id]').forEach(li => { const i = CUES.findIndex(z => z.id === li.dataset.id); li.classList.toggle('cur', i === here && st.live); li.classList.toggle('past', i < here); }); tools();
}
