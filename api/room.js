// Tiny mailbox between the TV and the phones. Each writer owns exactly one key, so nothing can overwrite anything else.
// Slots 0-7 are operator remotes, 8-31 are family phones.
import { getCache } from '@vercel/functions';
const OK = /^[A-Z0-9]{6}$/, OPS = 8, SLOTS = 32, TTL = 60 * 60 * 14;
export const config = { regions: ['iad1'] };
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  const { room, me, doc } = b || {};
  if (!OK.test(room || '') || !(me === 'tv' || (Number.isInteger(me) && me >= 0 && me < SLOTS))) return res.status(400).json({ error: 'bad room' });
  if (doc && JSON.stringify(doc).length > (me === 'tv' ? 200000 : me < OPS ? 60000 : 16000)) return res.status(413).json({ error: 'too big' });
  const c = getCache({ namespace: 'legacy-' + room });
  try {
    const now = Date.now();
    if (doc) await c.set(String(me), { ...doc, t: now }, { ttl: TTL });
    if (me === 'tv') {
      const d = await Promise.all(Array.from({ length: SLOTS }, (_, i) => c.get(String(i))));
      return res.status(200).json({ now, docs: d.map(x => x && now - x.t < 60000 ? x : null) });
    }
    let tv = await c.get('tv');
    // family phones only ever receive the guest view: never the operator state, which holds the secret winners
    if (tv && me >= OPS) tv = { t: tv.t, guest: tv.guest, ack: tv.ack, slots: tv.slots, rtc: tv.rtc?.[me] ? { [me]: tv.rtc[me] } : {} };
    return res.status(200).json({ now, tv });
  } catch (e) { return res.status(500).json({ error: String(e && e.message || e) }); }
}
