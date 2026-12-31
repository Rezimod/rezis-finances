// Reminders: the rules (fixed clock, made-up records), then the Mars pages if Playwright is installed.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
await import(path.join(root, 'push/rules.js'));
const R = globalThis.MarsRem; let fails = 0;
const check = (n, ok, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok || got === undefined ? '' : ' → ' + JSON.stringify(got))); if (!ok) fails++; };
const at = s => Date.parse(s + '+04:00');
const pos = (id, day, x) => ({ c: 'pos', id, d: { day, at: day + 'T08:00:00.000Z', lines: [{ b: '1', n: 'Lamp', q: 1, p: 50 }], total: 50, paid: true, ...x } });
const shift = (id, day, x) => ({ c: 'shift', id, d: { day, openedAt: day + 'T07:00:00.000Z', user: { name: 'Test' }, ...x } });
const lamp = { c: 'catalog', id: '1', d: { b: '1', n: 'Lamp', qs: 40, cost: 10, price: 50 } };
const keys = (docs, now) => R.due(R.fromDocs(docs), at(now)).map(r => r.k);
const base = [lamp, shift('s0', '2026-12-10')];

const quiet = [lamp, shift('q', '2026-12-09')];
check('nothing due on a quiet day', keys(quiet, '2026-12-09T15:00').length === 0, keys(quiet, '2026-12-09T15:00'));
const log = (day, st = 'out') => [{ st, at: day + 'T08:00:00.000Z' }], lvl = (docs, now, k) => (R.due(R.fromDocs(docs), at(now)).find(r => r.k === k) || {}).lvl;
const out = (sent, x) => [...base, pos('a', sent, { dl: { st: 'out', log: log(sent) }, ...x })];
check('with the courier 3 days is only good to know, 4 days is to be checked', lvl(out('2026-12-07'), '2026-12-10T15:00', 'orders.onway') === 'info' && !keys(out('2026-12-07'), '2026-12-10T15:00').includes('orders.late') && keys(out('2026-12-06'), '2026-12-10T15:00').includes('orders.late'));
check('the days count from the hand-over, not from the sale', !keys([...base, pos('a', '2026-12-01', { dl: { st: 'out', log: log('2026-12-09') } })], '2026-12-10T15:00').includes('orders.late'));
check('New Year days do not make an order late', !keys(out('2026-12-29'), '2027-01-07T15:00').includes('orders.late') && keys(out('2026-12-29'), '2027-01-11T15:00').includes('orders.late'));
check('to pack: ordinary at first, urgent after 2 days, gone once packed', lvl([...base, pos('a', '2026-12-08', { dl: { st: 'new' } })], '2026-12-10T15:00', 'orders.pack') === 'warn' && lvl([...base, pos('a', '2026-12-07', { dl: { st: 'new' } })], '2026-12-10T15:00', 'orders.pack') === 'bad' && !keys([...base, pos('a', '2026-12-07', { dl: { st: 'ready' } })], '2026-12-10T15:00').some(k => k.startsWith('orders')));
check('a paid order the customer collects is only good to know', lvl([...base, pos('a', '2026-12-05', { dl: { st: 'new', pick: true } })], '2026-12-10T15:00', 'orders.pickup') === 'info' && !keys([...base, pos('a', '2026-12-05', { dl: { st: 'new', pick: true } })], '2026-12-10T15:00').includes('orders.pack') && keys([...base, pos('a', '2026-12-05', { paid: false, dl: { st: 'new', pick: true } })], '2026-12-10T15:00').includes('orders.pack'));
const plan = [...base, pos('a', '2026-12-10', { note: 'მიტანა ზუსტად 20 დეკემბერს, არც ადრე', dl: { st: 'new' } })];
check('an agreed later day waits, and is to be packed the day before', lvl(plan, '2026-12-15T15:00', 'orders.planned') === 'info' && !keys(plan, '2026-12-15T15:00').includes('orders.pack') && keys(plan, '2026-12-19T12:00').includes('orders.pack'));
check('an agreed day over the New Year', R.agreedDay({ day: '2026-12-29', note: '9 იანვარს' }, '2026-12-31') === '2027-01-09' && R.agreedDay({ day: '2026-12-29', note: 'delivery 30 or 31 Dec' }, '2026-12-31') === '' && R.agreedDay({ day: '2026-12-10', note: 'ქვითარი 9 დეკ' }, '2026-12-12') === '');
check('cancelled on the way comes back', keys(out('2026-12-09', { paid: false, comments: [{ t: 'გააუქმა, უკან უნდა დაბრუნდეს', by: 'Mars', at: '2026-12-10T08:00:00.000Z' }] }), '2026-12-10T15:00').includes('orders.back'));
check('delivered but unpaid is asked for, cancelled or not yet delivered is not', keys([...base, pos('a', '2026-12-10', { paid: false, dl: { st: 'done' } })], '2026-12-10T15:00').includes('orders.pay') && !keys([...base, pos('a', '2026-12-10', { status: 'void', paid: false, dl: { st: 'done' } })], '2026-12-10T15:00').includes('orders.pay') && !keys([...base, pos('a', '2026-12-05', { paid: false, pay: 'cod', dl: { st: 'out', log: log('2026-12-09') } })], '2026-12-10T15:00').includes('orders.pay'));
const said = (st, more = []) => [...base, pos('a', '2026-12-10', { comments: [{ t: 'დარეკილია', by: 'Test', at: '2026-12-10T08:00:00.000Z' }], dl: { st, log: more } })], hasC = L => keys(L, '2026-12-10T15:00').some(k => k.startsWith('comment'));
check('a comment goes when the order is finished or has moved on', hasC(said('new')) && !hasC(said('done')) && !hasC(said('ready', [{ st: 'ready', at: '2026-12-10T09:00:00.000Z' }])));
check('shift not opened: only after 11:30', !keys([lamp], '2026-12-09T11:20').some(k => k.startsWith('shift')) && keys([lamp], '2026-12-09T11:30').includes('shift.open.2026-12-09'));
check('shift left open after 21:00', keys(base, '2026-12-10T21:00').includes('shift.close.s0') && !keys(base, '2026-12-10T20:59').includes('shift.close.s0'));
const till = n => lvl([lamp, shift('s1', '2026-12-10', { closedAt: '2026-12-10T16:30:00.000Z', closeCash: 100 - n, expected: 100 })], '2026-12-10T21:00', 'cash.s1');
check('cash difference: small is only good to know, 20 or more needs a look', till(10) === 'info' && till(20) === 'bad' && till(0) === undefined);
check('the shop is closed on January 1 and 2', !keys([lamp], '2027-01-02T12:00').some(k => k.startsWith('shift')) && keys([lamp], '2027-01-04T12:00').includes('shift.open.2027-01-04'));
check('taxes from the 10th to the 15th', keys(base, '2026-12-10T12:00').includes('tax.2026-12') === true && !keys([lamp, shift('s', '2026-12-16')], '2026-12-16T12:00').includes('tax.2026-12'));
const loan = [{ c: 'loan', id: 'l', d: { kind: 'repay', date: '2026-12-31', gel: 100 } }];
check('loan: month end, five days ahead', keys([lamp, ...loan], '2027-01-26T10:00').includes('loan.2027-01-31') && !keys([lamp, ...loan], '2027-01-25T10:00').includes('loan.2027-01-31'));
const many = (n, x) => [{ ...lamp, d: { ...lamp.d, ...x } }, shift('s0', '2026-12-08'), ...Array.from({ length: n }, (_, i) => pos('p' + i, '2026-12-08'))];
check('sold out', keys(many(4, { qs: 4 }), '2026-12-08T12:00').includes('stock.none'), keys(many(4, { qs: 4 }), '2026-12-08T12:00'));
const coming = (st, x) => ({ c: 'ships', id: 'w', d: { status: st, ...x } }), buy = { c: 'ships', id: 'o', d: { kind: 'order', shipId: 'w', date: '2026-12-01', lines: [{ sku: '1', q: 10 }] } };
check('sold out but already ordered is only good to know', lvl([...many(4, { qs: 4 }), coming('transit'), buy], '2026-12-08T12:00', 'stock.coming') === 'info' && !keys([...many(4, { qs: 4 }), coming('transit'), buy], '2026-12-08T12:00').includes('stock.none') && keys([...many(4, { qs: 4 }), coming('arrived', { stocked: { at: 'x' } }), buy], '2026-12-08T12:00').includes('stock.none'));
check('sales before the count do not lower the stock again', !keys(many(4, { qs: 9, countedAt: '2026-12-08T09:00:00.000Z' }), '2026-12-08T12:00').includes('stock.none'));
check('made to order never runs out', !keys(many(4, { qs: 0, mto: true }), '2026-12-08T12:00').some(k => k.startsWith('stock')));
const own = x => ({ c: 'rem', id: 'o', d: { kind: 'own', t: 'Call', at: '2026-12-08T15:00', rep: '', ...x } });
check('own reminder waits for its hour', !keys([...base, own()], '2026-12-08T14:59').some(k => k.startsWith('own')) && keys([...base, own()], '2026-12-08T15:00').includes('own.o.2026-12-08T15:00'));
check('monthly on the 31st keeps the 31st', R.nextAt('2027-01-31T10:00', 'month', at('2027-01-31T11:00')) === '2027-02-28T10:00' && R.nextAt('2027-01-31T10:00', 'month', at('2027-02-28T11:00')) === '2027-03-31T10:00');
check('daily skips the days missed', R.nextAt('2026-12-01T10:00', 'day', at('2026-12-08T09:00')) === '2026-12-08T10:00');
const lateDocs = [...base, pos('a', '2026-12-01', { dl: { st: 'out', log: log('2026-12-01') } })], snooze = d => ({ c: 'rem', id: 'snooze', d: { map: { 'orders.late': d } } });
check('postponed until tomorrow, back tomorrow', !keys([...lateDocs, snooze('2026-12-09')], '2026-12-08T12:00').includes('orders.late') && keys([...lateDocs, snooze('2026-12-09')], '2026-12-09T12:00').includes('orders.late'));
const msg = (docs, now, sent = {}) => R.messages(R.fromDocs(docs), at(now), sent);
check('morning list once', msg(lateDocs, '2026-12-08T10:20').length === 1 && msg(lateDocs, '2026-12-08T11:05', { 'am.2026-12-08': 1 }).filter(m => m.ids[0].startsWith('am')).length === 0);
check('ordinary things are not pushed during the day', msg([...lateDocs, shift('d', '2026-12-08')], '2026-12-08T16:00').length === 0, msg([...lateDocs, shift('d', '2026-12-08')], '2026-12-08T16:00'));
check('own reminder is pushed once', msg([...base, shift('d', '2026-12-08'), own()], '2026-12-08T15:10').length === 1 && msg([...base, shift('d', '2026-12-08'), own()], '2026-12-08T16:10', { 'own.o.2026-12-08T15:00': 1 }).length === 0);
check('evening result', msg([lamp, shift('d', '2026-12-08', { closedAt: '2026-12-08T16:30:00.000Z' }), pos('z', '2026-12-08')], '2026-12-08T21:10').some(m => m.title.includes('50 ₾')));

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
check('rules.js is loaded with the current build number', html.includes(`push/rules.js?v=${html.match(/const BUILD='([^']+)'/)[1]}"`));

let chromium = null; try { ({ chromium } = await import('playwright')); } catch { console.log('skip  playwright not installed'); }
if (chromium) {
  const t = R.tb(Date.now()).slice(0, 10), iso = new Date().toISOString();
  const docs = [lamp, { c: 'cfg', id: 'main', d: { fx: 2.7, regFrom: t.slice(0, 7), pos: { users: [] } } }, pos('late', R.add(t, -5), { no: 7, dl: { st: 'out', name: 'Nino' } }),
    { c: 'shift', id: 's', d: { day: t, openedAt: iso, closedAt: iso, openCash: 0, closeCash: 0, expected: 0, user: { name: 'Test' } } }];
  let b; try { b = await chromium.launch({ channel: 'chrome' }); } catch { b = await chromium.launch(); }
  const link = Buffer.from(JSON.stringify({ u: 'https://fake.backend.test/exec', k: 'k' })).toString('base64');
  for (const [name, vp] of [['desk', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const p = await b.newPage({ viewport: vp }), errs = [], writes = []; p.on('pageerror', e => errs.push(String(e)));
    await p.route('https://fake.backend.test/exec', r => { const q = JSON.parse(r.request().postData());
      if (q.action === 'write') { writes.push(...q.ops); return r.fulfill({ json: { ok: true, n: q.ops.length } }); }
      return r.fulfill({ json: { docs: q.action === 'all' ? docs : [], keys: docs.map(x => x.c + '/' + x.id), at: Date.now() } }); });
    await p.goto('file://' + path.join(root, 'index.html') + '#connect=' + link);
    await p.waitForSelector('.rmHome'); check(name + ' home shows what to do', (await p.innerText('.rmHome')).includes('კურიერთან'));
    if (name === 'desk') check('menu has 7 entries', await p.locator('#menu button').count() === 7);
    const pages = await p.evaluate(() => { const bad = []; for (const h of HUBS) for (const id of h.sub || [h.id]) { if (id === 'recap') continue; go(id, 'tab'); if (S.view !== id || !document.querySelector('#main').children.length) bad.push(id); if (document.documentElement.scrollWidth > innerWidth + 1) bad.push(id + ' scrolls sideways'); } return bad; });
    check(name + ' every page opens and fits', !pages.length, pages);
    await p.evaluate(() => go('reminders', 'tab'));
    await p.click('[data-act="rm_new"]'); await p.fill('#rmT', 'ბუღალტერი'); await p.fill('#rmD', R.add(t, 2)); await p.selectOption('#rmR', 'month'); await p.click('[data-act="rm_save"]');
    await p.waitForFunction(() => document.querySelector('#main').innerText.includes('ბუღალტერი')); check(name + ' own reminder is added', true);
    await p.click('[data-act="rm_later"]'); await p.waitForFunction(() => !document.querySelector('[data-act="rm_later"]')); check(name + ' postpone hides it', true);
    await p.click('[data-act="rm_back"]'); await p.waitForSelector('[data-act="rm_later"]'); await p.click('.rmRow.warn .rmMain'); await p.waitForTimeout(200);
    check(name + ' a tap opens the late order', await p.evaluate(() => document.querySelector('#modalRoot').innerText.includes('Nino')));
    await p.waitForTimeout(700); check(name + ' reminder reached the backend', writes.some(o => o.c === 'rem' && o.d && o.d.t === 'ბუღალტერი' && o.d.rep === 'month'));
    check(name + ' no page errors', !errs.length, errs.slice(0, 2)); await p.close();
  }
  await b.close();
}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
