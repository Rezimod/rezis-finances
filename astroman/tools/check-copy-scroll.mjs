// Orders board test: a background sync keeps the scroll position (also when a new order arrives on top) and a text
// selection, and the consultant can copy every field and the whole order. Fake backend, no real data.
// Run from the repo root:  node astroman/tools/check-copy-scroll.mjs   (screenshots go to /tmp/mars-copy-*.png)
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { chromium } = await import('playwright');
let fails = 0;
const check = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' → ' + JSON.stringify(x))); if (!ok) fails++; };
const store = new Map(); const put = (c, id, d) => store.set(c + '/' + id, { c, id, d });
for (let i = 0; i < 60; i++) put('catalog', 'p' + i, { b: 'p' + i, n: 'პროდუქტი "' + i + '"', cat: 'სანათები', q: 5, qs: 5, price: 50 + i, sold: 1, img: null });
const day = new Date().toLocaleDateString('sv');
const order = (i, seen, at) => put('pos', 'o' + i, { id: 'o' + i, no: i, at: new Date(at).toISOString(), day, user: { id: 'u1', name: 'Rezi' }, device: 'other', src: 'mars', ch: 'delivery', pay: 'cod', paid: false, status: 'ok',
  lines: [{ b: 'p1', n: 'მთვარის სანათი ' + i, q: 2, p: 32, d: 0 }], sub: 64, disc: 0, ship: 6, total: 70, note: 'სართული ' + i, dl: { name: 'მყიდველი ' + i, phone: '599214240', addr: 'ბარნოვის ' + i, st: 'new', ...(seen ? { seen: { at: 'x', by: 'Irakli' } } : {}), log: [] } });
for (let i = 1; i <= 25; i++) order(i, true, Date.now() - (30 - i) * 60000);
let b; try { b = await chromium.launch({ channel: 'chrome' }); } catch { b = await chromium.launch(); }
for (const [label, viewport] of [['desk', { width: 1440, height: 860 }], ['small', { width: 1100, height: 760 }], ['phone', { width: 390, height: 844 }]]) {
  store.delete('pos/o26'); store.delete('pos/o27');
  const ctx = await b.newContext({ viewport }); await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.route('https://fake.backend.test/exec', r => {
    const q = JSON.parse(r.request().postData());
    if (q.action === 'pos_write') { q.ops.forEach(o => put(o.c, o.id, o.d)); return r.fulfill({ json: { ok: true } }); }
    return r.fulfill({ json: { docs: [...store.values()], keys: [...store.keys()], at: Date.now(), pos: { users: [{ id: 'u1', name: 'Irakli', pin: '' }] } } });
  });
  await page.goto('file://' + path.join(root, 'store/index.html') + '#connect=' + Buffer.from(JSON.stringify({ u: 'https://fake.backend.test/exec', k: 'k' })).toString('base64'));
  await page.waitForFunction(() => P.loaded && !loading);
  await page.evaluate(() => { P.user = { id: 'u1', name: 'Irakli' }; P.view = 'sale'; closeModal(); render(); });
  const sync = () => page.evaluate(() => load(false));
  const clip = () => page.evaluate(() => navigator.clipboard.readText());
  await page.evaluate(() => { $('#grid').scrollTop = 300; });
  const g0 = await page.evaluate(() => $('#grid').scrollTop); await sync();
  check(label + ': product list keeps its place', g0 > 0 && await page.evaluate(() => $('#grid').scrollTop) === g0, g0);
  await page.evaluate(() => { P.view = 'orders'; render(); });
  await page.evaluate(() => { $('.ords').scrollTop = 900; });
  const yOf = id => page.evaluate(id => Math.round(document.querySelector(`[data-oid="${id}"]`).getBoundingClientRect().top), id);
  const topId = await page.evaluate(() => [...document.querySelectorAll('.ord')].find(x => x.getBoundingClientRect().top > 200).dataset.oid);
  const y0 = await yOf(topId); await sync();
  check(label + ': orders keep their place on refresh', await yOf(topId) === y0 && y0 > 0, [y0, await yOf(topId)]);
  order(26, true, Date.now()); order(27, true, Date.now() + 1); const vis = await page.evaluate(() => { const t = $('.ords').getBoundingClientRect().top; return [...document.querySelectorAll('.ord')].find(x => x.getBoundingClientRect().bottom > t + 60).dataset.oid }); const y1 = await yOf(vis); await sync();
  check(label + ': new orders on top do not push the page', Math.abs(await yOf(vis) - y1) <= 1 && !!(await page.$('[data-oid="o27"]')), [y1, await yOf(vis)]);
  const s0 = await page.evaluate(() => $('.ords').scrollTop);
  await page.evaluate(id => document.querySelector(`[data-oid="${id}"] .stp button:nth-child(2)`).click(), vis);
  check(label + ': status change keeps the place', await page.evaluate(() => $('.ords').scrollTop) === s0);
  // selection by mouse survives a sync
  const box = await page.evaluate(id => { const e = document.querySelector(`[data-oid="${id}"]`); e.scrollIntoView({ block: 'center' }); const n = e.querySelector('.opn').firstChild, r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect(); return { x: q.x, y: q.y + 8, w: q.width } }, vis);
  await page.mouse.move(box.x + 1, box.y); await page.mouse.down(); await page.mouse.move(box.x + box.w - 2, box.y, { steps: 6 }); await page.mouse.up();
  const sel = await page.evaluate(() => getSelection().toString()); await sync();
  check(label + ': product name can be selected and stays selected', sel.length > 4 && await page.evaluate(() => getSelection().toString()) === sel && !(await page.$('#scrim')), sel);
  await page.evaluate(() => getSelection().removeAllRanges());
  for (const [what, want] of [['სახელი', 'მყიდველი'], ['ტელეფონი', '599'], ['მისამართი', 'ბარნოვის'], ['შენიშვნა', 'სართული'], ['პროდუქტი', 'მთვარის'], ['თანხა', '70']]) {
    await page.click(`[data-oid="${vis}"] [aria-label="კოპირება: ${what}"]`); await page.waitForTimeout(60);
    const t = await clip(); check(label + ': copy ' + what, t.startsWith(want), t);
  }
  await page.click(`[data-oid="${vis}"] .btn[data-copy]`); await page.waitForTimeout(60);
  const all = await clip(); check(label + ': copy all', ['მყიდველი', '599', 'ბარნოვის', 'მთვარის', '70', 'სართული', '× 2'].every(x => all.includes(x)), all); if (label === 'desk') console.log(all);
  await page.click(`[data-oid="${vis}"] .opi`); check(label + ': picture still opens', !!(await page.$('#ppic'))); await page.evaluate(() => closeModal());
  await page.screenshot({ path: `/tmp/mars-copy-${label}.png` });
  // typing in the search box survives a sync
  await page.fill('#oq', 'მყიდ'); await page.evaluate(() => { clearTimeout($('#oq').t); return load(false) });
  check(label + ': search text and cursor stay', await page.evaluate(() => $('#oq').value === 'მყიდ' && document.activeElement.id === 'oq'));
  // pop-up of a new order
  order(28, false, Date.now()); await sync(); await page.waitForSelector('.bcard'); await page.click('.cpall'); await page.waitForTimeout(80);
  check(label + ': pop-up copy all', (await clip()).includes('ბარნოვის 28'));
  await page.evaluate(() => { getSelection().selectAllChildren($('.bcard h2')) }); await page.keyboard.press('ControlOrMeta+c'); await page.waitForTimeout(80);
  check(label + ': pop-up Ctrl+C', (await clip()).trim() === 'მყიდველი 28', await clip());
  await page.screenshot({ path: `/tmp/mars-copy-pop-${label}.png` });
  store.delete('pos/o28'); check(label + ': no page errors', !errors.length, errors); await ctx.close();
}
await b.close(); console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
