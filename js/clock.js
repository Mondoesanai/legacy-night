// A countdown clock that can go over anything: MM:SS is five characters, so every character gets one of the five columns.
// Colour drains down the room as the time runs out. The same clock shrinks into the corner without missing a tick.
const g = window.gsap, C = ['red', 'sun', 'green', 'cobalt', 'pink'], ON = { red: 'bone', sun: 'ink', green: 'bone', cobalt: 'bone', pink: 'ink' };
const mmss = s => { s = Math.max(0, Math.min(5999, Math.ceil(s))); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const CORNER = { scale: .27, x: 1920 * .73 - 34, y: 34 }, FULL = { scale: 1, x: 0, y: 0 };
export function makeClock({ host, snd, changed, home }) {
  let k = null, root = null, A = [], B = [], shown = '', size = '', sec = null, off = 0;
  const left = () => k ? k.running ? Math.max(0, (k.end - Date.now()) / 1000) : k.left : 0;
  const cell = (c, i, lit) => `<div class="col" style="left:${i * 384}px;width:385px;height:1080px;overflow:hidden;background:var(--${lit ? c : 'ink'});color:var(--${lit ? ON[c] : c})"><span style="position:absolute;left:0;right:0;top:50%;text-align:center;font-size:760px;font-weight:900;font-stretch:62%;line-height:1;letter-spacing:0">0</span></div>`;
  function draw() {
    root = document.createElement('div'); root.id = 'clock'; root.style.cssText = 'position:absolute;left:0;top:0;width:1920px;height:1080px;z-index:55;transform-origin:0 0;overflow:hidden;box-shadow:0 0 0 26px var(--ink)';
    root.innerHTML = `<div class="fill dry">${C.map((c, i) => cell(c, i, false)).join('')}</div><div class="fill wet">${C.map((c, i) => cell(c, i, true)).join('')}</div><div class="lb x" style="position:absolute;left:0;bottom:0;max-width:1920px;overflow:hidden;background:var(--ink);color:var(--bone);font-size:104px;padding:34px 56px 30px"></div>`;
    host.append(root); A = [...root.querySelectorAll('.wet span')]; B = [...root.querySelectorAll('.dry span')]; g.set([...A, ...B], { yPercent: -52 }); shown = ''; size = '';
  }
  function clear(now) { const r = root; root = null; if (!r) return; g.killTweensOf(r); if (now) return r.remove(); g.to(r, { y: '-=1130', duration: .55, ease: 'expo.in', onComplete: () => r.remove() }); }
  // on the opening screen a small clock takes over the countdown that is already there
  const atHome = () => k && k.size === 'corner' && home();
  function paint() {
    if (!k) return; if (atHome()) { clear(true); return; } const fresh = !root; if (fresh) draw(); const l = left(), t = mmss(l), f = k.total ? Math.min(1, l / k.total) : 0;
    root.querySelector('.wet').style.clipPath = `inset(${((1 - f) * 100).toFixed(3)}% 0 0 0)`;
    if (t !== shown) { [...t].forEach((ch, i) => { if (shown[i] === ch) return; A[i].textContent = B[i].textContent = ch; if (shown && l > 0) g.fromTo([A[i], B[i]], { y: -120 }, { y: 0, duration: .32, ease: 'expo.out' }); }); shown = t; }
    const lb = root.querySelector('.lb'); if (lb.textContent !== k.label) lb.textContent = k.label; lb.style.display = k.label && k.size === 'full' ? '' : 'none';
    if (size !== k.size) { const to = k.size === 'full' ? FULL : CORNER; if (fresh) { g.set(root, { ...to, y: to.y - 1130 }); g.to(root, { ...to, duration: .8, ease: 'expo.out' }); } else g.to(root, { ...to, duration: .8, ease: 'expo.inOut' }); size = k.size; }
  }
  const run = () => { k.running = true; k.end = Date.now() + k.left * 1000; k.done = 0; };
  const api = {
    get info() { return k && { left: left(), total: k.total, running: k.running, size: k.size, label: k.label, done: !!k.done }; },
    home: () => atHome() ? mmss(left()).replace(/^0/, '') : '',
    data: () => k, restore(o) { if (o && o.total && !o.done && !(o.running && o.end < Date.now())) k = o; },
    cmd(c) {
      const n = v => Math.max(1, Math.min(5999, Math.round(+v || 0)));
      if (c.op === 'start') { const s = n(c.s); k = { total: s, left: s, size: c.size === 'corner' ? 'corner' : 'full', label: String(c.label || '').slice(0, 24) }; run(); clear(true); sec = null; snd.one('go'); }
      else if (!k) return;
      else if (c.op === 'hide') { k = null; clear(); }
      else if (c.op === 'pause') { if (k.running) { k.left = left(); k.running = false; } }
      else if (c.op === 'resume') { if (k.left <= 0 || k.done) k.left = k.total; run(); }
      else if (c.op === 'add') { const l = n(left() + (+c.s || 0)); k.total = Math.max(k.total, l); k.left = l; if (k.running || k.done) run(); }
      else if (c.op === 'size') k.size = c.size === 'corner' ? 'corner' : 'full';
      paint(); changed();
    },
    tick(live) {
      if (!k || !live) return; const l = left(), s = Math.ceil(l);
      if (k.running && s !== sec) { sec = s; if (s <= 5 && s > 0) snd.one('beep', { vol: .8 }); if (s <= 0) { k.running = false; k.left = 0; k.done = Date.now(); snd.one('buzzer'); changed(); } }
      paint(); if (k.done) { if (root) root.style.opacity = Math.floor((Date.now() - k.done) / 350) % 2 ? .82 : 1; if (Date.now() - k.done > 7000) api.cmd({ op: 'hide' }); }
    },
  };
  return api;
}
