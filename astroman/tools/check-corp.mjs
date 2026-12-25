// Corporate orders: kept in their own `corp` collection, which the register never reads; counted in the month's
// sales; shown in their own card on the owner's main screen; each line has its own cost and says where the pieces
// came from (warehouse, store, or bought for the order). Fake backend, no real data.
// Run from the repo root:  node astroman/tools/check-corp.mjs
import path from 'node:path';
import fs from 'node:fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let fails = 0;
const check = (name, ok, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok || extra === undefined ? '' : ' → ' + JSON.stringify(extra))); if (!ok) fails++; };
const near = (a, b) => Math.abs(a - b) < 0.02;
const { chromium } = await import('playwright');
const now = new Date(), m = now.toISOString().slice(0, 7), day = m + '-02';
const docs = [
  { c: 'catalog', id: '500', d: { b: '500', n: 'Star projector', cat: 'პროექტორები', q: 10, qs: 10, qw: 25, qwT: '2020-01-01T00:00:00Z', countedAt: '2020-01-01T00:00:00Z', cost: 20, price: 65 } },
  { c: 'catalog', id: '600', d: { b: '600', n: 'Moon lamp', cat: 'სანათები', q: 8, qs: 8, qw: 0, countedAt: '2020-01-01T00:00:00Z', cost: 10, price: 40 } },
  { c: 'pos', id: 'p1', d: { day, at: day + 'T10:00:00Z', ch: 'shop', pay: 'pos', total: 100, lines: [{ b: '600', n: 'Moon lamp', q: 2, p: 50, d: 0 }], status: 'ok' } },
];
const store = new Map(docs.map(x => [x.c + '/' + x.id, x]));
store.set('cfg/main', { c: 'cfg', id: 'main', d: { fx: 2.7, regFrom: m, method: 'auto' } });
let b; try { b = await chromium.launch({ channel: 'chrome' }); } catch { b = await chromium.launch(); }
const page = await b.newPage({ viewport: { width: 1300, height: 900 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.route('https://fake.backend.test/exec', r => {
  const body = JSON.parse(r.request().postData());
  if (body.action === 'write') { body.ops.forEach(o => { const k = o.c + '/' + o.id; if (o.op === 'delete') store.delete(k); else store.set(k, { c: o.c, id: o.id, d: o.op === 'patch' ? { ...(store.get(k) || {}).d, ...o.d } : o.d }); }); return r.fulfill({ json: { ok: true, n: body.ops.length } }); }
  if (body.action === 'all' || body.action === 'since') return r.fulfill({ json: { docs: [...store.values()], keys: [...store.keys()], at: Date.now() } });
  return r.fulfill({ json: { error: 'mock' } });
});
await page.route('**/wp-content/uploads/**', r => r.abort());
const link = Buffer.from(JSON.stringify({ u: 'https://fake.backend.test/exec', k: 'k' })).toString('base64');
await page.goto('file://' + path.join(root, 'index.html') + '#connect=' + link);
await page.waitForFunction(() => typeof S !== 'undefined' && S.pos && S.pos.size >= 1 && S.loaded.corp && S.sales && S.sales.size, null, { timeout: 30000 });
const ev = (f, a) => page.evaluate(f, a ?? m);
await ev(() => { S.animate = false; go('overview'); }); await page.waitForSelector('#marsCorp');
check('main screen has the corporate orders card', /კორპორატიული შეკვეთები/.test(await page.textContent('#marsCorp')));

// new order through the form: 60 bought for the order (typed name, own cost), 10 from the warehouse (catalog item)
await page.click('#marsCorp [data-act="cp_new"]'); await page.waitForSelector('#cpName');
await page.fill('#cpName', 'Test Company'); await page.fill('#cpTin', '123'); await page.fill('#cpInv', 'INV-1'); await page.fill('#cpDue', m + '-28'); await page.fill('#cpSup', 'Supplier X');
const L = i => `#cpLines .cpLine[data-i="${i}"]`;
await page.fill(L(0) + ' [data-k="n"]', 'Speaker projector special'); await page.fill(L(0) + ' [data-k="q"]', '60'); await page.fill(L(0) + ' [data-k="p"]', '75'); await page.fill(L(0) + ' [data-k="c"]', '38.3333');
await page.click('[data-act="cp_add"]'); await page.waitForSelector(L(1));
await page.fill(L(1) + ' [data-k="n"]', 'Star projector'); await page.dispatchEvent(L(1) + ' [data-k="n"]', 'change'); await page.waitForTimeout(50);
await page.fill(L(1) + ' [data-k="q"]', '10'); await page.fill(L(1) + ' [data-k="p"]', '55');
check('a typed name not in the catalog is set to “bought for this order”', await page.inputValue(L(0) + ' [data-k="from"]') === 'buy');
check('a catalog product keeps “from the warehouse”', await page.inputValue(L(1) + ' [data-k="from"]') === 'wh');
check('form total 5,050', /5,050/.test(await page.textContent('#cpTot')), await page.textContent('#cpTot'));
await page.click('[data-act="cp_save"]'); await page.waitForTimeout(500);
const saved = [...store.values()].filter(x => x.c === 'corp');
check('saved to the corp collection, never to the register\'s pos', saved.length === 1 && [...store.values()].filter(x => x.c === 'pos').length === 1, saved.length);
const o = saved[0] && saved[0].d;
check('saved unpaid, pending, with client, invoice, due date and supplier', o && o.paid === false && o.pay === 'pending' && o.client.name === 'Test Company' && o.invoice === 'INV-1' && o.due === m + '-28' && o.sup === 'Supplier X' && o.total === 5050, o);
check('lines keep their own cost and source', o && o.lines[0].b === null && o.lines[0].from === 'buy' && near(o.lines[0].c, 38.33) && o.lines[1].b === '500' && o.lines[1].from === 'wh', o && o.lines);
const id = saved[0].id;

let r = await ev(m => { S.mc = new Map(); const M = metrics(m); const cat = S.catalog.get('500'); const row = S.sales.get(m).rows.find(r => r.corp); return { sales: M.sales, wh: whQ(cat), st: catLive(cat), row, cogs: M.cogs, gross: M.gross }; });
check('the month\'s sales include the corporate order (100 + 5,050)', near(r.sales, 5150), r.sales);
check('10 left the warehouse (25 → 15); the store count is untouched', r.wh === 15 && r.st === 10, { wh: r.wh, st: r.st });
check('month row is marked corporate and unpaid', r.row && r.row.ch === 'corp' && r.row.paid === false && r.row.c === 'Test Company', r.row);
check('cost of goods uses the order\'s own costs (60 × 38.33 + 10 × 20) plus the shop sale (2 × 10)', near(r.cogs, 60 * 38.33 + 200 + 20), r.cogs);
check('warehouse change is written to the catalog with qwT, so the register sees it too', store.get('catalog/500').d.qw === 15 && !!store.get('catalog/500').d.qwT && store.get('catalog/500').d.qwT > '2021');

await page.waitForTimeout(300);
await ev(() => { closeModal(); render(); }); await page.waitForSelector('#marsCorp .mgLi');
const card = await page.textContent('#marsCorp');
check('card lists the order with its total and profit', /Test Company/.test(card) && /5,050/.test(card) && /გადაუხდელი/.test(card), card.slice(0, 300));

// mark paid by BOG
await page.click('#marsCorp .mgLi'); await page.waitForSelector('[data-act="cp_paid"][data-v="bog"]');
await page.click('[data-act="cp_paid"][data-v="bog"]'); await page.waitForTimeout(400);
r = await ev(m => S.sales.get(m).rows.find(r => r.corp));
check('marked paid by BOG', store.get('corp/' + id).d.paid === true && r.pay === 'bog' && r.paid === true, r);

// sales page renders a corporate tile
await ev(() => { closeModal(); go('sales'); }); await page.waitForTimeout(400);
const sl = await page.textContent('#main');
check('sales page shows a corporate tile', /კორპორატიული/.test(sl));

// edit: 10 → 8 from the warehouse moves 2 back
await ev(id => { go('overview'); cpForm(id); }, id); await page.waitForSelector(L(1));
await page.fill(L(1) + ' [data-k="q"]', '8'); await page.click('[data-act="cp_save"]'); await page.waitForTimeout(500);
r = await ev(() => whQ(S.catalog.get('500')));
check('editing 10 → 8 puts 2 back in the warehouse (17)', r === 17, r);

// cancel: everything goes back, the sale leaves the month
await ev(id => cpView(id), id); await page.waitForSelector('[data-act="cp_void"]');
await page.click('[data-act="cp_void"]'); await page.click('[data-act="cp_void"]'); await page.waitForTimeout(500);
r = await ev(m => { S.mc = new Map(); return { sales: metrics(m).sales, wh: whQ(S.catalog.get('500')), void: [...S.corp.values()][0].status }; });
check('cancelling returns the warehouse to 25 and takes the sale out of the month', r.wh === 25 && near(r.sales, 100) && r.void === 'void', r);
await page.click('[data-act="cp_restore"]'); await page.waitForTimeout(500);
r = await ev(m => { S.mc = new Map(); return { sales: metrics(m).sales, wh: whQ(S.catalog.get('500')) }; });
check('restoring takes the 8 again and counts the sale', r.wh === 17 && near(r.sales, 100 + 60 * 75 + 8 * 55), r);

// the register never reads corp
const reg = fs.readFileSync(path.join(root, 'store', 'index.html'), 'utf8');
check('the register page has no reference to corporate orders', !/['"]corp['"]|corp\//.test(reg));

// phone: the main screen with the card does not scroll sideways
await page.setViewportSize({ width: 390, height: 844 }); await ev(() => { closeModal(); go('overview'); }); await page.waitForTimeout(400);
const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check('phone: no sideways scroll on the main screen', wide <= 1, wide);
await page.screenshot({ path: '/tmp/corp-phone.png', fullPage: false });
await ev(id => cpForm(id), id); await page.waitForTimeout(300); await page.screenshot({ path: '/tmp/corp-form-phone.png' });
await page.setViewportSize({ width: 1300, height: 900 }); await ev(() => { closeModal(); render(); }); await page.waitForTimeout(300);
await page.evaluate(() => document.querySelector('#marsCorp').scrollIntoView()); await page.screenshot({ path: '/tmp/corp-desk.png' });
check('no page errors', !errors.length, errors);
await b.close();
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
