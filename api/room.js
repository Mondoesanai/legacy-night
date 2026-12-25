// Tiny mailbox between the TV and the remotes. Each writer owns exactly one key, so nothing can overwrite anything else.
import { getCache } from '@vercel/functions';
const OK = /^[A-Z0-9]{6}$/, SLOTS = 8, TTL = 60 * 60 * 14;
export const config = { regions: ['iad1'] };
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  const { room, me, doc } = b || {};
  if (!OK.test(room || '') || !(me === 'tv' || (Number.isInteger(me) && me >= 0 && me < SLOTS))) return res.status(400).json({ error: 'bad room' });
  if (doc && JSON.stringify(doc).length > 60000) return res.status(413).json({ error: 'too big' });
  const c = getCache({ namespace: 'legacy-' + room });
  try {
    const now = Date.now();
    if (doc) await c.set(String(me), { ...doc, t: now }, { ttl: TTL });
    if (me === 'tv') {
      const d = await Promise.all(Array.from({ length: SLOTS }, (_, i) => c.get(String(i))));
      return res.status(200).json({ now, docs: d.map(x => x && now - x.t < 60000 ? x : null) });
    }
    return res.status(200).json({ now, tv: await c.get('tv') });
  } catch (e) { return res.status(500).json({ error: String(e && e.message || e) }); }
}
