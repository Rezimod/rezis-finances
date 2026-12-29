// Called every hour from 10:00 to 23:00 Tbilisi time: sends what is due and remembers it in rem/sent.
import { mars, send } from '../lib.js';

export async function GET(req) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET) return new Response('no', { status: 401 });
  const now = Date.now(), { docs } = await mars({ action: 'all' });
  const D = MarsRem.fromDocs(docs), subs = [...D.rem.values()].filter(r => r.kind === 'sub');
  if (!subs.length) return Response.json({ devices: 0 });
  const sent = (D.rem.get('sent') || {}).map || {}, gone = new Set();
  const list = MarsRem.messages(D, now, sent);
  let ok = 0;
  for (const m of list) {
    const res = await Promise.allSettled(subs.filter(s => !gone.has(s.id)).map(s => send(s.sub, { title: m.title, body: m.body, badge: m.badge, tag: m.ids[0] }).catch(e => { if (e.statusCode === 404 || e.statusCode === 410) gone.add(s.id); throw e; })));
    if (res.some(r => r.status === 'fulfilled')) { ok++; m.ids.forEach(id => sent[id] = new Date(now).toISOString()); }
  }
  const ops = [...gone].map(id => ({ op: 'delete', c: 'rem', id }));
  if (ok) {
    const keep = new Date(now - 40 * 864e5).toISOString();
    ops.push({ op: 'set', c: 'rem', id: 'sent', d: { map: Object.fromEntries(Object.entries(sent).filter(([, at]) => at > keep)) } });
  }
  if (ops.length) await mars({ action: 'write', ops });
  return Response.json({ devices: subs.length - gone.size, sent: ok, due: list.length });
}
