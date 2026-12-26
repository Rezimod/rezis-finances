// Order edit window: layout, live totals, stock preview, save payload, and the double-tap zoom block. Fake backend.
// Run from the repo root:  node astroman/tools/check-ordedit.mjs   (OUT=dir saves screenshots)
import path from 'node:path';
import { chromium } from 'playwright';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let fails = 0;
const check = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' → ' + JSON.stringify(x))); if (!ok) fails++; };
const sq = c => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${c}"/></svg>`);
const store = new Map(), put = (c, id, d) => store.set(c + '/' + id, { c, id, d });
[['111', 'ვარსკვლავური რუკა(A3)', 7, 12, 55, sq('#24406b')], ['222', 'Foreseen 80/600 ტელესკოპი დიდი სახელით და შტატივით', 1, 160, 499, null], ['333', 'მთვარის სანათი', 9, 9, 32, sq('#c9a45c')]]
  .forEach(([b, n, q, cost, price, img]) => put('catalog', b, { b, n, cat: 'x', q, qs: q, min: 1, cost, price, img, hidden: false, countedAt: '2026-11-06' }));
const now = new Date(), at = now.toISOString(), day = now.toLocaleDateString('sv');
const base = { src: 'mars', at, day, status: 'ok', user: { id: 'mars', name: 'Mars' }, shift: null, sub: 55, disc: 0, change: 0, receipt: false, note: '' };
put('pos', 'a', { ...base, id: 'a', ch: 'delivery', no: 346, ship: 10, total: 65, cash: 65, pay: 'bog', paid: true, lines: [{ b: '111', n: 'ვარსკვლავური რუკა(A3)', q: 1, p: 55, d: 0 }], dl: { name: 'ტესტ კლიენტი', phone: '555000000', addr: 'ცაგერი', fee: 10, st: 'new', log: [{ st: 'new', at, by: 'Mars' }], seen: { at, by: 'Mea' } } });
put('pos', 'b', { ...base, id: 'b', ch: 'shop', no: 347, total: 531, cash: 531, pay: 'cash', paid: true, lines: [{ b: '222', n: 'Foreseen 80/600 ტელესკოპი დიდი სახელით და შტატივით', q: 1, p: 499, d: 0 }, { b: null, n: 'რაღაც', q: 1, p: 32, d: 0 }] });
put('pos', 'c', { ...base, id: 'c', ch: 'shop', no: 348, total: 55, pay: 'unknown', status: 'void', voidWhy: 'ორჯერ', lines: [{ b: '111', n: 'ვარსკვლავური რუკა(A3)', q: 1, p: 55, d: 0 }] });
const b = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.route('https://fake.backend.test/exec', r => { const q = JSON.parse(r.request().postData());
  if (q.action === 'write') { q.ops.forEach(o => put(o.c, o.id, o.d)); return r.fulfill({ json: { ok: true, n: q.ops.length } }); }
  if (q.action === 'all') return r.fulfill({ json: { docs: [...store.values(), { c: 'cfg', id: 'main', d: { fx: 2.7, regFrom: '2026-01', pos: { users: [] } } }], at: Date.now() } });
  if (q.action === 'since') return r.fulfill({ json: { docs: [...store.values()], keys: [...store.keys()], at: Date.now() } });
  return r.fulfill({ json: { error: 'mock' } }); });
await page.goto('file://' + path.join(root, 'index.html') + '#connect=' + Buffer.from(JSON.stringify({ u: 'https://fake.backend.test/exec', k: 'k' })).toString('base64'));
await page.waitForFunction(() => typeof S !== 'undefined' && S.pos && S.pos.size === 3, null, { timeout: 30000 });
const open = async id => { await page.evaluate(i => custOrderModal(i), id); await page.waitForTimeout(350); };
const shot = n => process.env.OUT ? page.screenshot({ path: path.join(process.env.OUT, n + '.png') }) : null;
const T = s => page.locator(s).innerText();
const seg = (k, v) => page.click(`[data-seg="${k}"][data-v="${v}"]`);
const wide = () => page.evaluate(() => { const m = document.querySelector('.modal.oem'); const bx = m.querySelector('.oeBox').getBoundingClientRect(), ft = m.querySelector('.oeFt').getBoundingClientRect(); return [m.scrollWidth - m.clientWidth + [...m.querySelectorAll('.oeL > *')].filter(e => e.getBoundingClientRect().right > bx.right).length + (m.clientWidth - ft.width > 1 ? 1 : 0), [...m.querySelectorAll('button,input:not([type=hidden]),select')].filter(e => e.offsetParent && e.getBoundingClientRect().right > m.getBoundingClientRect().right + 1).length]; });

await open('a'); await shot('desk');
check('fits one desktop screen without scrolling', await page.evaluate(() => { const m = document.querySelector('.modal.oem'); return m.scrollHeight <= m.clientHeight + 1; }));
check('total and stock', /65/.test(await T('#omTot')) && (await T('.oeS')).trim() === 'მაღაზიაში 6', await T('.oeS'));
await page.click('[data-oeq="0"][data-d="1"]');
check('one more piece: total 120, stock 6 → 5', /120/.test(await T('#omTot')) && /6 → 5/.test(await T('.oeS')), await T('.oeS'));
await seg('omSt', 'ready'); await seg('omPaid', '0'); await page.fill('#omPhone', '123');
await page.click('[data-act="or_upd"]'); check('bad phone is refused', /ტელეფონ/.test(await T('#omErr'))); await shot('error');
await page.fill('#omPhone', '555 11 22 33'); await page.fill('#oeQ', 'მთვარ'); await page.keyboard.press('Enter');
await page.fill('#omDisc', '7'); await page.fill('#omAddr', 'თბილისი, ჭავჭავაძის 1'); await page.keyboard.press('Control+Enter'); await page.waitForTimeout(700);
const a = store.get('pos/a').d;
check('saved order', a.total === 145 && a.sub === 142 && a.disc === 7 && a.ship === 10 && a.paid === false && a.pay === 'bog' && a.dl.st === 'ready' && a.dl.phone === '555112233' && a.dl.addr === 'თბილისი, ჭავჭავაძის 1' && a.lines.length === 2 && a.lines[0].q === 2 && a.ch === 'delivery' && a.dl.log.length === 2, a);
check('window closed after saving', await page.locator('.modal.oem').count() === 0);

await open('b'); await shot('shop');
check('shop sale hides delivery status and address', !(await page.isVisible('#oeSt')) && !(await page.isVisible('#oeAddrF')));
await seg('omCh', 'wolt'); check('platform picks its own payment', await page.inputValue('#omPay') === 'wolt');
await seg('omCh', 'delivery'); check('delivery shows status and address', await page.isVisible('#oeSt') && await page.isVisible('#oeAddrF') && await page.inputValue('#omPay') === 'cod');
await page.click('[data-oelink]'); await page.fill('#oeQ', 'მთვარ'); await page.locator('#oeSug [data-b]').first().dispatchEvent('mousedown');
check('unlinked line can be linked', await page.locator('[data-oelink]').count() === 0);
await page.keyboard.press('Escape');
await open('c'); check('cancelled order offers restore only, keeps its payment', await page.isVisible('[data-act="or_unvoid"]') && !(await page.isVisible('[data-act="or_upd"]')) && await page.inputValue('#omPay') === 'unknown'); await page.keyboard.press('Escape');

const z = d => page.evaluate(y => { const e = new WheelEvent('wheel', { ctrlKey: true, deltaY: y, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; }, d);
check('trackpad double-tap zoom is stopped, pinch is not', await z(0) === true && await z(-4) === false);
check('touch double-tap zoom is off', await page.evaluate(() => getComputedStyle(document.querySelector('#main')).touchAction === 'manipulation'));
await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await open('b'); await shot('dark'); check('dark: nothing sticks out', String(await wide()) === '0,0', await wide()); await page.keyboard.press('Escape');
await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
for (const w of [390, 360]) { await page.setViewportSize({ width: w, height: 844 }); await open('b'); await shot('phone' + w); check(w + ': nothing sticks out', String(await wide()) === '0,0', await wide()); await page.evaluate(() => { document.querySelector('.modal.oem').scrollTop = 9999; }); await shot('phone' + w + '-end'); await page.evaluate(() => closeModal()); await page.waitForTimeout(300); }
check('no page errors', !errors.length, errors);
await b.close(); process.exit(fails ? 1 : 0);
