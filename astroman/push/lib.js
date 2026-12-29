import webpush from 'web-push';
import './rules.js';

const { MARS_URL, MARS_KEY, VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
webpush.setVapidDetails('https://astroman.ge', VAPID_PUBLIC, VAPID_PRIVATE);

// Google sometimes answers with an HTML error page, so each call is tried a few times.
export async function mars(body) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(MARS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...body, key: MARS_KEY }), signal: AbortSignal.timeout(50000) });
      const j = JSON.parse(await r.text());
      if (!j.info && !j.error) return j;
    } catch {}
    await new Promise(z => setTimeout(z, 1500));
  }
  throw new Error('Mars backend did not answer');
}
export const send = (sub, m) => webpush.sendNotification(sub, JSON.stringify(m), { TTL: 6 * 3600, urgency: 'high' });
