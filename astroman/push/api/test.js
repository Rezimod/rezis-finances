// "Send a test" in Mars: one notification to the device that asked. Needs the owner's key.
import { timingSafeEqual } from 'node:crypto';
import { send } from '../lib.js';

const cors = { 'Access-Control-Allow-Origin': 'https://rezimod.github.io', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST' };
export const OPTIONS = () => new Response(null, { headers: cors });
export async function POST(req) {
  const got = Buffer.from(req.headers.get('authorization') || ''), want = Buffer.from('Bearer ' + process.env.MARS_KEY);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return new Response('no', { status: 401, headers: cors });
  try {
    const { sub } = await req.json();
    await send(sub, { title: 'Mars', body: 'შეხსენებები ჩართულია', tag: 'test' });
    return Response.json({ ok: true }, { headers: cors });
  } catch (e) { return Response.json({ error: e.statusCode || 'failed' }, { status: 502, headers: cors }); }
}
