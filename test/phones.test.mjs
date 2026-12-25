// Family phones, end to end: a stand-in TV, 15 phones at once and one operator remote.  node test/phones.test.mjs [port]
// Needs Playwright installed globally or locally. SHOTS=dir also saves a screenshot of every mode.
import { createRequire } from 'module';
import { spawn, execSync } from 'child_process';
import path from 'path';
import { register } from 'module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), PORT = +process.argv[2] || 4300, URL_ = `http://localhost:${PORT}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0; const ok = (c, t) => { console.log((c ? '  ok   ' : '  FAIL ') + t); if (!c) failed++; };
const until = async (f, ms = 20000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await f()) return true; await sleep(250); } return false; };

// ---- the real api/room.js, with the cache stubbed ----
{
  const stub = 'const m = new Map(); export const getCache = ({ namespace }) => ({ get: async k => m.get(namespace + k) ?? null, set: async (k, v) => { m.set(namespace + k, structuredClone(v)); } });';
  register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, next) => s === '@vercel/functions' ? { url: 'data:text/javascript,' + encodeURIComponent(${JSON.stringify(stub)}), shortCircuit: true } : next(s, c);`));
  const { default: api } = await import(path.join(ROOT, 'api/room.js'));
  const call = async body => { let code, out; const res = { setHeader() {}, status(c) { code = c; return this; }, json(j) { out = j; } }; await api({ method: 'POST', body }, res); return { code, ...out }; };
  const room = 'ABCDEF';
  await call({ room, me: 'tv', doc: { state: { data: { winners: { year: 'jr' } } }, ack: ['a'], guest: { mode: 'win' }, rtc: { 9: { oid: 'x' }, 10: { oid: 'y' } }, slots: {} } });
  const g = await call({ room, me: 9, doc: { sid: 's', cmds: [] } }), op = await call({ room, me: 0 }), tv = await call({ room, me: 'tv' });
  ok(g.tv.guest.mode === 'win' && !g.tv.state && !JSON.stringify(g).includes('winners') && !g.tv.rtc[10], 'api: a family phone gets only the guest view and its own answer');
  ok(op.tv.state.data.winners.year === 'jr', 'api: operator remote still gets full state');
  ok(tv.docs.length === 32 && tv.docs[9].sid === 's', 'api: TV reads all 32 slots in one call');
  ok((await call({ room, me: 32 })).code === 400 && (await call({ room, me: 31 })).code === 200, 'api: slots 0-31 only');
}

const server = spawn('node', [path.join(ROOT, 'dev.mjs'), String(PORT)], { stdio: 'ignore' }); await sleep(600);
const browser = await pw.chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errors = [];
const IDS = ['dad', 'mom', 'jr', 'zoay', 'sanai', 'zion', 'chayil', 'shiloh', 'zayden', 'josiah', 'kairo', 'honor', 'leeani', 'lisa', 'guest'];
const room = 'TEST' + Math.floor(10 + Math.random() * 89);
async function page({ url, who, seat, noRtc, watch, size } = {}) {
  const ctx = await browser.newContext({ viewport: size || { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.addInitScript(({ who, seat, noRtc, room }) => {
    if (who && !localStorage.getItem('ln_play_who')) localStorage.setItem('ln_play_who', JSON.stringify(who));
    if (seat && !sessionStorage.getItem('ln_seat_' + room)) sessionStorage.setItem('ln_seat_' + room, JSON.stringify(seat));
    if (noRtc) delete window.RTCPeerConnection;
    window.__wire = [];
    if (window.RTCPeerConnection) { const make = RTCPeerConnection.prototype.createDataChannel; RTCPeerConnection.prototype.createDataChannel = function (...a) { const c = make.apply(this, a); c.addEventListener('message', m => window.__wire.push(String(m.data))); return c; }; }
  }, { who, seat, noRtc, room });
  const p = await ctx.newPage(); p.on('pageerror', e => errors.push(who + ': ' + e.message));
  if (watch) p.on('response', async r => { if (r.url().endsWith('/api/room')) try { watch.push(await r.text()); } catch {} });
  await p.goto(url || `${URL_}/play#${room}`); return p;
}

try {
  // ---- stand-in TV ----
  const tv = await page({ url: URL_ + '/' });
  await tv.evaluate(async room => {
    const { TvLink } = await import('/js/net.js');
    localStorage.removeItem('ln_seen'); localStorage.removeItem('ln_ack');
    window.LOG = [];
    window.GS = { live: true, id: 'victories', name: 'Celebrating the Victories', scene: 'picker', act: 1, timer: null, mode: 'win', prompt: 'What are you proud of accomplishing in 2026?', q: '', open: true, taken: [] };
    window.TV = new TvLink(room, () => ({ i: 0, id: 'arrival', live: true, data: { winners: { year: 'SECRET' } } }), (c, from) => LOG.push({ ...c, ...from }),
      () => ({ ...GS, now: Date.now(), data: { winners: { year: 'SECRET' } } }));     // deliberately leaky: net.js must strip it
  }, room);
  const log = () => tv.evaluate(() => LOG), set = o => tv.evaluate(o => { Object.assign(GS, o); TV.push(); TV.soon(); }, o);
  const says = async text => (await log()).filter(c => c.do === 'say' && c.text === text);

  console.log('15 phones + 1 operator');
  const bodies = [], phones = [];
  for (let i = 0; i < 15; i++) phones.push(await page({
    who: IDS[i], watch: bodies,
    seat: i < 6 ? { sid: 'clash' + i, slot: 8 } : null,     // six phones start on the same slot
    noRtc: i % 3 === 2,                                        // a third can only reach the website
  }));
  const op = await page({ url: URL_ + '/' });
  await op.evaluate(async room => { const { RemoteLink } = await import('/js/net.js'); window.OP = new RemoteLink(room, s => { window.ST = s; }); }, room);
  ok(await until(async () => (await Promise.all(phones.map(p => p.evaluate(() => PL.st?.mode === 'win')))).every(Boolean), 30000), 'every phone sees the question');
  const direct = async () => (await Promise.all(phones.map(p => p.evaluate(() => PL.link.isDirect())))).filter(Boolean).length;
  await until(async () => await direct() >= 10, 30000); console.log('  direct links:', await direct(), 'of 10 possible');
  ok(await until(async () => new Set(await Promise.all(phones.map(p => p.evaluate(() => PL.link.slot)))).size === 15, 30000), 'slot collisions resolve: 15 phones on 15 different slots');
  ok((await Promise.all(phones.map(p => p.evaluate(() => PL.link.slot)))).every(s => s >= 8 && s < 32), 'phones stay in slots 8-31');
  ok(await op.evaluate(() => OP.slot < 8), 'operator stays in slots 0-7');
  await sleep(3000);
  ok(await tv.evaluate(() => TV.guests === 15 && TV.remotes === 1 && TV.direct() <= 1), 'TV counts phones apart from remotes');

  await Promise.all(phones.map(async (p, i) => { await p.fill('textarea', 'win from ' + IDS[i]); await p.click('.send'); }));
  const opSent = op.evaluate(() => OP.send({ do: 'goto', to: 'trailer', from: 'arrival' }));
  ok(await until(async () => (await Promise.all(phones.map(p => p.locator('.done').count()))).every(Boolean), 25000), 'all 15 see "It’s on the TV"');
  ok(await opSent, 'operator command acknowledged');
  await sleep(3000);
  let l = await log();
  ok(IDS.every(id => l.filter(c => c.text === 'win from ' + id).length === 1), 'every say arrived exactly once');
  ok(l.filter(c => c.do === 'say').every(c => c.guest === true && c.slot >= 8 && c.kind === 'win'), 'says are marked guest, with slot and kind');
  ok(l.filter(c => c.do === 'goto' && c.guest === false).length === 1, 'operator goto ran once, not as guest');

  console.log('not allowed');
  for (const i of [0, 2]) await phones[i].evaluate(() => { for (const c of [{ do: 'goto', to: 'closing' }, { do: 'reset' }, { do: 'set', path: 'winners.year', val: 'dad' }, { do: 'score', team: 0, d: 9 }, { do: 'say', kind: 'hack', text: 'x' }]) PL.link.send(c); });
  await phones[1].evaluate(() => PL.link.send({ do: 'say', who: 'mom', kind: 'win', text: 'y'.repeat(300), evil: 1 }));
  await sleep(6000); l = await log();
  ok(l.filter(c => c.guest && !['say', 'throw', 'spin'].includes(c.do)).length === 0 && !l.some(c => c.kind === 'hack'), 'guest goto/reset/set/score/bad kind are dropped');
  ok(l.some(c => c.text === 'y'.repeat(80) && !('evil' in c)), 'long text cut to 80, extra fields removed');

  console.log('secrets');
  const wire = (await Promise.all(phones.map(p => p.evaluate(() => __wire.join(''))))).join('');
  ok(wire.includes('"mode":"win"') && !wire.includes('SECRET') && !wire.includes('winners'), 'no winners in anything sent down the direct link');
  ok(bodies.length > 20 && !bodies.join('').includes('SECRET'), 'no winners in any website response to a phone');
  ok((await Promise.all(phones.map(p => p.evaluate(() => !JSON.stringify(PL.st).includes('winners'))))).every(Boolean), 'no winners kept on a phone');

  console.log('offline and back');
  const off = phones[5];                                        // website-only phone
  await set({ mode: 'swot', q: 's', id: 'swot_s', prompt: 'What are we doing well?' });
  await off.waitForSelector('.say h4', { timeout: 20000 });
  await off.context().setOffline(true); await off.fill('textarea', 'we show up'); await off.click('.send');
  ok(await until(async () => (await off.locator('.send').textContent()) === 'Retry', 15000), 'a failed send says so and offers Retry');
  ok(await off.inputValue('textarea') === 'we show up', 'the words are still there');
  await off.context().setOffline(false); await off.reload(); await off.waitForSelector('textarea', { timeout: 20000 });
  ok(await off.inputValue('textarea') === 'we show up' && (await off.locator('.send').textContent()) === 'Retry', 'and survive a refresh');
  await off.click('.send'); ok(await until(async () => await off.locator('.done').count() > 0), 'retry goes through');
  await sleep(2000); ok((await says('we show up')).length === 1 && (await says('we show up'))[0].q === 's', 'it arrived exactly once, with its quadrant');
  // delivered but the receipt was lost: Retry must not show it twice
  const same = { do: 'say', id: 'dup12345', who: 'zion', kind: 'win', text: 'only once' };
  await off.evaluate(c => PL.link.send(c), same); ok(await off.evaluate(c => PL.link.send(c), same), 'a repeat send is still acknowledged'); ok((await says('only once')).length === 1, 'and shows once');

  console.log('cheer and spin');
  await set({ mode: 'cheer', id: 'celebrate', prompt: '' });
  const t0 = Date.now(); let tapping = 0;
  await Promise.all([phones[0], phones[2]].map(async p => { await p.waitForSelector('#cheer.big', { timeout: 20000 }); for (let i = 0; i < 20; i++) { await p.tap('#cheer'); await sleep(60); } tapping = Math.max(tapping, Date.now() - t0); }));
  await sleep(4000); l = await log();
  const thrown = who => l.filter(c => c.do === 'throw' && c.who === who);
  for (const who of ['dad', 'jr']) ok(thrown(who).reduce((n, c) => n + c.n, 0) === 20, `${who}: 20 taps gave 20 blocks in ${thrown(who).length} messages (${who === 'dad' ? 'direct' : 'website'})`);
  ok(thrown('dad').length <= Math.ceil(tapping / 200) + 2, `direct taps are batched to about 5 a second (${thrown('dad').length} messages in ${tapping} ms)`);
  await set({ mode: 'spin', id: 'spin' });
  for (const p of [phones[0], phones[2]]) {
    await p.waitForSelector('#pad', { timeout: 20000 }); const b = await p.locator('#pad').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * .38;
    await p.mouse.move(cx + r, cy); await p.mouse.down(); for (let i = 1; i <= 60; i++) { await p.mouse.move(cx + r * Math.cos(i / 6), cy + r * Math.sin(i / 6)); await sleep(16); } await p.mouse.up();
  }
  await sleep(3000); l = await log();
  for (const who of ['dad', 'jr']) { const s = l.filter(c => c.do === 'spin' && c.who === who); ok(s.length && s.every(c => c.v > 0 && c.v <= 1), `${who}: ${s.length} spin messages, all within -1..1`); }

  console.log('screens');
  await set({ mode: 'goals', id: 'smart', prompt: 'One goal each' }); const g = phones[3];
  await g.waitForSelector('.goals', { timeout: 20000 });
  await g.fill('[data-p="family"] textarea', 'dinner together'); await g.fill('[data-p="faith"] textarea', 'pray daily'); await g.click('[data-p="faith"] .send');
  await g.focus('[data-p="family"] textarea'); ok(await until(async () => await g.locator('[data-p="faith"] .block').count() > 0), 'one goal sends alone');
  ok(await g.inputValue('[data-p="family"] textarea') === 'dinner together' && await g.evaluate(() => document.activeElement.dataset.k?.endsWith('family')), 'without disturbing the one being typed');
  await set({ open: false }); ok(await until(async () => (await g.locator('#view h2').textContent()).includes('Eyes')), 'operator can close phones');
  await set({ open: true }); await g.click('#change'); await g.click('[data-who="honor"]'); ok(await g.locator('#me').textContent() === 'Honor', 'can change who you are');
  ok(errors.length === 0, 'no page errors ' + errors.join(' | '));
} catch (e) { console.log(e.message.split('\n')[0], errors.slice(0, 5)); failed++; }
finally { await browser.close(); server.kill(); }
console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
