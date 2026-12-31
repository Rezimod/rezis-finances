// Split payment without a browser: runs the register and Mars in jsdom on made-up products, presses the real buttons and
// checks what is saved and how every total counts it. No real data, nothing is sent.
//   npm i jsdom (in any folder)   JSDOM=<that folder>/node_modules/jsdom node astroman/tools/check-split-node.mjs [folder with an older astroman copy]
// With an older copy it also checks that unsplit sales are saved exactly as before and that every page shows the same numbers for them.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); const { JSDOM, VirtualConsole } = req(process.env.JSDOM ? path.resolve(process.env.JSDOM) : 'jsdom');
const NEW = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), OLD = process.argv[2] && path.resolve(process.argv[2]);
let fails = 0; const J = JSON.stringify;
const check = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' → ' + J(x).slice(0, 700))); if (!ok) fails++; };
const same = (n, a, b) => check(n, J(a) === J(b), [a, b]);
const wait = t => new Promise(r => setTimeout(r, t));
const day = new Date().toLocaleDateString('sv');
const prod = (b, n, price, cost) => ({ c: 'catalog', id: b, d: { b, n, cat: 'ტელესკოპები', q: 9, qs: 9, qw: 3, min: 1, cost, price, sold: 3, img: null, hidden: false, countedAt: '2026-01-01' } });
const base = () => [prod('10', 'Telescope 80/600', 500, 200), prod('11', 'Lamp', 355, 90), prod('12', 'Poster', 40.5, 8),
  { c: 'cfg', id: 'main', d: { fx: 2.7, regFrom: '2026-01', balances: { bog: { gel: 1000, asOf: '2026-01-01' }, tbc: { gel: 1000, asOf: '2026-01-01' }, cash: { gel: 100, asOf: '2026-01-01' }, personal: { gel: 10, asOf: '2026-01-01' } }, pos: { key: 'k', users: [{ id: 'u1', name: 'Test', pin: '' }] } } }];
async function app(dir, kind, docs, user) {
  const errors = [], vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Not implemented|navigation|Could not load|getContext/.test(e.message)) errors.push(e.message + ' ' + (e.detail && e.detail.stack || '').split('\n')[1]); });
  const store = new Map(docs.map(x => [x.c + '/' + x.id, x]));
  const dom = new JSDOM(fs.readFileSync(path.join(dir, kind === 'till' ? 'store/index.html' : 'index.html'), 'utf8'), { url: 'http://localhost/astroman/' + (kind === 'till' ? 'store/' : ''), runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    w.fetch = async (u, o) => { let r = { error: 'mock' }; if (String(u).includes('fake.test')) { const q = JSON.parse(o.body);
      if (q.ops) { q.ops.forEach(x => { const k = x.c + '/' + x.id; if (x.op === 'delete') store.delete(k); else store.set(k, { c: x.c, id: x.id, d: x.op === 'patch' ? { ...(store.get(k) || {}).d, ...x.d } : x.d }); }); r = { ok: true, n: q.ops.length }; }
      else if (/all|since/.test(q.action)) r = { docs: [...store.values()], keys: [...store.keys()], at: Date.now(), pos: store.get('cfg/main').d.pos }; }
      const t = J(r); return { ok: true, status: 200, text: async () => t, json: async () => JSON.parse(t) }; };
    w.matchMedia = q => ({ matches: /reduced-motion/.test(q), addListener() {}, addEventListener() {}, removeEventListener() {} }); w.scrollTo = () => {}; w.print = () => {}; w.IntersectionObserver = w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    w.HTMLElement.prototype.scrollIntoView = () => {}; w.HTMLElement.prototype.scrollTo = () => {}; w.CSS = w.CSS || { escape: s => s }; w.structuredClone = structuredClone;
    for (const k of ['af.backend', 'pos.backend']) w.localStorage.setItem(k, J({ u: 'https://fake.test/exec', k: 'k' })); w.localStorage.setItem('pos.device', 'd'); w.localStorage.setItem('pos.sugDay', day); w.localStorage.setItem('pos.unfinAt', String(Date.now()));
    if (user) { w.localStorage.setItem('pos.user', J(user)); w.sessionStorage.setItem('pos.user', J(user)); } } });
  const w = dom.window, $ = s => w.document.querySelector(s), T = s => w.eval(s);
  for (let i = 0; i < 100; i++) { await wait(50); try { if (T(kind === 'till' ? 'P.loaded&&P.cat.size>2' : 'S.pos.size>=0&&S.catalog.size>2&&!!S.db')) break; } catch (e) {} }
  await wait(200);
  const click = s => { const e = $(s); if (!e) throw new Error('no ' + s); if (e.disabled) throw new Error('disabled ' + s); e.click(); }, type = (s, v) => { const e = $(s); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  return { w, $, T, click, type, store, errors, docs: c => [...store.values()].filter(x => x.c === c).map(x => x.d), close: () => w.close() };
}
const U = { id: 'u1', name: 'Test' };
async function till(dir, docs) {
  const A = await app(dir, 'till', docs, U); A.T(`P.user=${J(U)};render()`); if (!A.T('!!openShift()')) { A.T('shiftOpenModal()'); A.type('#oc', '70'); A.click('#ocGo'); }
  A.sell = (b, how) => { A.T(`P.view='sale';render()`); A.click(`.card[data-add="${b}"]`); A.click('[data-act="pay"]'); how(A); const last = () => A.T('P.last&&P.last.id'), was = last(); A.click('[data-act="confirm"]'); if (last() === was) throw new Error('not saved'); const o = JSON.parse(A.T('JSON.stringify(P.last)')); return o; };
  A.stats = () => JSON.parse(A.T('JSON.stringify(shiftStats(openShift()))'));
  return A;
}
const PLAIN = [['10', A => { A.click('[data-method="cash"]'); A.type('#cash', '520'); }], ['11', A => A.click('[data-method="pos"]')], ['12', A => A.click('[data-method="bog"]')], ['12', A => A.click('[data-method="tbc"]')], ['11', A => A.click('[data-method="personal"]')], ['12', A => A.click('[data-method="installment"]')],
  ['11', A => A.click('[data-ch="wolt"]')], ['11', A => { A.click('[data-ch="delivery"]'); A.click('[data-method="cod"]'); A.type('#dlPhone', '555000111'); A.type('#dlName', 'Test'); A.type('#dlAddr', 'Street 1'); }]];
const bare = o => { const x = JSON.parse(J(o, (k, v) => /^(id|at|shift|editedAt|paidAt|openedAt|closedAt|early)$/.test(k) ? '·' : v)); return x; };
async function plainRun(dir) { const A = await till(dir, base()), out = []; for (const [b, how] of PLAIN) out.push(bare(A.sell(b, how))); await wait(500); return { A, out }; }

// ---------- the till: unsplit sales ----------
const N = await plainRun(NEW), A = N.A; let O = null;
same('unsplit sales: only cash is expected in the drawer', [A.stats().cashExpected, A.stats().by.cash, A.stats().by.personal], [570, 500, 355]);
if (OLD) { O = await plainRun(OLD); same('unsplit sales are saved exactly as before (8 kinds)', N.out, O.out); same('and give the same shift numbers', A.stats(), O.A.stats()); O.A.close(); }
// ---------- the till: split sales ----------
let exp = 570; const S1 = A.stats();
A.click('[data-act="newSale"]'); A.click('.card[data-add="10"]'); A.click('[data-act="pay"]'); A.click('[data-act="splitOn"]');
const off = () => A.$('[data-act="confirm"]').disabled, msg = () => A.$('#splitSum').textContent;
check('cannot confirm before the cash part is typed', off()); A.type('#cash', '350'); check('cannot confirm before the other way is chosen, and it says so', off() && /აირჩიეთ/.test(msg()) && /150/.test(msg()), msg());
A.click('[data-split-card="personal"]'); check('350 cash + 150 personal is ready to confirm', !off() && /ნაღდი 350.00 \+ რეზის პირადი 150.00 = 500.00/.test(msg()), msg());
A.type('#cash', '500'); check('cash equal to the total is refused', off()); A.type('#cash', '600'); check('cash above the total is refused', off()); A.type('#cash', '0'); check('zero cash is refused', off());
A.click('[data-act="splitOff"]'); check('back to one method', !!A.$('[data-method="cash"]') && !A.$('.splitbox')); A.T(`clearCart();P.view='sale';render()`);
const splits = {};
for (const [k, c, b] of [['pos', '300', '10'], ['bog', '0.5', '12'], ['tbc', '20.25', '12'], ['personal', '350', '10']]) {
  const o = A.sell(b, A => { A.click('[data-act="splitOn"]'); A.type('#cash', c); A.click(`[data-split-card="${k}"]`); }); splits[k] = o; exp += +c; const rest = Math.round((o.total - c) * 100) / 100;
  same(`split cash + ${k}: saved with both parts, adding up to the total`, [o.pay, o.parts, o.cash, o.change, o.paid], ['split', { cash: +c, [k]: rest }, +c, 0, true]);
  check(`  the finished screen and the receipt name both parts`, A.$('.done').textContent.includes('ნაღდი') && (h => h.includes(o.parts[k].toFixed(2)) && h.includes((+c).toFixed(2)))(A.T('receiptHtml(P.last)')));
  same(`  the drawer grows by the cash part only`, A.stats().cashExpected, exp);
}
const S2 = A.stats(); same('each part is under its own method; the sale is counted once', [S2.by.split, S2.by.personal - S1.by.personal, S2.n - S1.n, Math.round((S2.total - S1.total) * 100) / 100], [undefined, 150, 4, 1081]);
A.click('[data-act="newSale"]'); A.click('.card[data-add="12"]'); A.click('[data-act="pay"]'); check('the next sale starts as an ordinary payment', !A.$('.splitbox')); A.click('[data-act="splitOn"]'); check('and the next split starts with nothing chosen', !A.$('[data-split-card][aria-pressed="true"]')); A.T(`clearCart();P.view='sale';render()`);
// void one split
A.T(`orderView('${splits.pos.id}')`); A.click('#ovVoid'); A.type('#vw', 'test'); A.click('#vwGo'); exp -= 300;
same('a voided split leaves the drawer and the totals', [A.stats().cashExpected, A.stats().voids, A.stats().n], [exp, 1, S2.n - 1]);
A.T('cashMove("out")'); A.type('#cm', '20'); A.click('#cmGo'); exp -= 20;
await wait(700); const mid = [...A.store.values()].map(x => JSON.parse(J(x)));
// close the shift on the expected amount
A.T('shiftCloseModal(true,true)'); A.click('#ccExp'); check('the close window expects ' + exp, A.$('#cc').value === exp.toFixed(2), A.$('#cc').value); A.click('#ccGo'); await wait(700);
const sh = A.docs('shift').find(s => s.closedAt); same('shift closed without a difference, parts under their own methods', [sh.expected, sh.closeCash, sh.diff, sh.stats.by.split, sh.stats.by.cash, sh.stats.by.personal], [exp, exp, undefined, undefined, Math.round((exp - 70 + 20) * 100) / 100, 505]);
check('no errors on the till', !A.errors.length, A.errors); A.close();

// ---------- Mars ----------
const mars = async (dir, docs) => { const M = await app(dir, 'mars', docs); M.w.eval('S.animate=false'); return M; };
const PAGES = ['overview', 'sales', 'orders', 'store', 'pl', 'recap', 'owner', 'bank'];
const texts = async M => { const out = {}; for (const p of PAGES) { try { M.T(`go('${p}')`); } catch (e) { out[p] = 'ERR ' + e.message; continue; } await wait(350); out[p] = (M.$('#main') || M.w.document.body).textContent.replace(/\s+/g, ' ').replace(/\d+ (წამის|წუთის) წინ/g, ''); } out.accounts = M.T('JSON.stringify(liveBalances())'); out.own = M.T('JSON.stringify([...payOrders()])'); out.recapPays = M.T(`JSON.stringify(recapModel('month','${day.slice(0, 7)}').payRows)`); return out; };
const edit = async (M, id, f) => { M.T(`custOrderModal('${id}')`); await wait(60); f(M); M.click('[data-act="or_upd"]'); await wait(120); return JSON.parse(M.T(`JSON.stringify(S.pos.get('${id}'))`)); };
const plainDocs = () => mid.filter(x => !(x.c === 'pos' && x.d.pay === 'split')).map(x => JSON.parse(J(x)));
if (OLD) {
  const a = await mars(OLD, plainDocs()), b = await mars(NEW, plainDocs()); const ta = await texts(a), tb = await texts(b);
  for (const p of Object.keys(ta)) check(`unsplit sales: ${p} shows the same as before`, ta[p] === tb[p] && ta[p].length > 20, [ta[p].length, tb[p].length, ta[p].slice(0, 80), [...ta[p]].findIndex((c, i) => c !== tb[p][i])]);
  const ids = a.docs('pos').map(o => o.id); const ra = [], rb = [];
  for (const id of ids) for (const [M, R] of [[a, ra], [b, rb]]) { R.push(bare(await edit(M, id, M => M.type('#omNote', 'x')))); R.push(bare(await edit(M, id, M => { const s = M.$('#omPay'); s.value = s.value === 'tbc' ? 'cash' : 'tbc'; s.dispatchEvent(new M.w.Event('change')); }))); }
  same(`unsplit orders are saved exactly as before from the edit window (${ra.length} saves)`, ra, rb); a.close(); b.close();
  // an existing cash + card sale: the record and its receipt stay as they are
  const c = [...base(), { c: 'pos', id: 'old1', d: { ...splits.pos, id: 'old1', status: 'ok' } }], x = await mars(OLD, JSON.parse(J(c))), y = await mars(NEW, JSON.parse(J(c)));
  same('an older cash + card sale saved again without changes is the same record', bare(await edit(y, 'old1', () => {})), bare(await edit(x, 'old1', () => {})));
  same('and its shift counts the same', y.T(`shiftExpected({id:'${splits.pos.shift}',openCash:70})`), x.T(`shiftExpected({id:'${splits.pos.shift}',openCash:70})`)); x.close(); y.close();
}
const M = await mars(NEW, mid.map(x => JSON.parse(J(x)))); const mk = day.slice(0, 7), P = splits.personal;
const by = () => JSON.parse(M.T(`JSON.stringify(S.sales.get('${mk}').rows.reduce((a,r)=>{rowPays(r).forEach(([k,v])=>a[k]=Math.round(((a[k]||0)+v)*100)/100);a.total=Math.round(((a.total||0)+r.a)*100)/100;return a},{}))`));
const B0 = by(); same('Mars: parts under their own methods add up to revenue once', [B0.split, B0.personal, B0.cash, Math.round((Object.entries(B0).filter(([k]) => k !== 'total').reduce((s, [, v]) => s + v, 0)) * 100) / 100], [undefined, 505, 870.75, B0.total]);
const bal = JSON.parse(M.T('JSON.stringify(liveBalances())')); same('accounts: the cash part goes to the drawer, the other part to its account (with cash on delivery 362 in cash)', [bal.cash.sales, bal.personal.sales], [Math.round((870.75 + B0.cod) * 100) / 100, 505]);
same('Mars expects the same drawer as the till', M.T(`shiftExpected([...S.shift.values()].find(s=>!s.kind))`), exp);
const own = JSON.parse(M.T('JSON.stringify([...payOrders()])'))[0][1]; same('personal and cash panel', [own.pa, own.ca], [505, Math.round((870.75 + B0.cod) * 100) / 100]);
const X = JSON.parse(M.T(`JSON.stringify(recapModel('month','${mk}').payRows)`)); check('recap: no lump line, personal 505', !X.some(r => /\/გადარიცხვა/.test(r.k)) && X.some(r => r.v === 505), X);
const T1 = await texts(M); for (const p of ['sales', 'store', 'overview']) check(`${p} page opens and names a split by its parts`, !/^ERR/.test(T1[p]) && (p === 'overview' || /ნაღდი 350 ₾ \+ რეზის/.test(T1[p])), T1[p].slice(0, 300));
check('no lump “cash + card/transfer” line in any page', !Object.entries(T1).some(([, t]) => t.includes('ნაღდი + ბარათი/გადარიცხვა')));
check('payment check looks for card and transfer parts in the bank, never for cash or the personal account', (r => r.some(x => x[0] === 'bog' && x[1] === 40) && !r.some(x => /cash|personal/.test(x[0])))(JSON.parse(M.T(`JSON.stringify((P=>P.match.map(x=>x[0]).concat(P.miss).map(x=>[x.pay,x.a]))(payCheck('${mk}')))`))));
// change the split, the price, and turn a cash sale into a split (what sale 526 needs)
let o = await edit(M, P.id, M => { M.type('#omSplitCash', '200'); M.type('#omSplitRest', 'tbc'); }); same('changing a split: 200 cash + 300 TBC', [o.parts, o.cash, o.total], [{ cash: 200, tbc: 300 }, 200, 500]);
M.T(`custOrderModal('${P.id}')`); await wait(60); const E = () => M.$('#omErr').textContent, was = M.T(`JSON.stringify(S.pos.get('${P.id}'))`);
for (const [c, r, why] of [['', 'tbc', 'no cash'], ['500', 'tbc', 'cash = total'], ['200', '', 'no other method']]) { M.type('#omSplitCash', c); M.type('#omSplitRest', r); M.click('[data-act="or_upd"]'); await wait(80); check(`refused and not saved: ${why}`, !!E() && M.T(`JSON.stringify(S.pos.get('${P.id}'))`) === was, E()); } M.T('closeModal()');
const cashSale = M.docs('pos').find(x => x.pay === 'cash'), e0 = M.T(`shiftExpected([...S.shift.values()].find(s=>!s.kind))`), t0 = by().total;
M.T(`(o=>S.db.doc('pos/'+o.id).set({...o,lines:[{...o.lines[0],p:350}],sub:350,total:350,cash:350,change:0,note:'150 personal'}))(S.pos.get('${cashSale.id}'))`); await wait(300); const e1 = M.T(`shiftExpected([...S.shift.values()].find(s=>!s.kind))`);
o = await edit(M, cashSale.id, M => { M.type('[data-oe="0"][data-k="p"]', '500'); M.type('#omPay', 'split'); M.type('#omSplitCash', '350'); M.type('#omSplitRest', 'personal'); });
same('a 350 cash sale corrected to 500 = 350 cash + 150 personal', [o.total, o.sub, o.pay, o.parts, o.cash, o.change, o.paid, o.shift === cashSale.shift, o.at === cashSale.at, o.no], [500, 500, 'split', { cash: 350, personal: 150 }, 350, 0, true, true, true, cashSale.no]);
same('its drawer stays the same, revenue grows by 150', [M.T(`shiftExpected([...S.shift.values()].find(s=>!s.kind))`), by().total - (t0 - 150)], [e1, 150]);
o = await edit(M, cashSale.id, M => M.type('#omPay', 'pos')); same('turning a split back into one method drops the parts', [o.pay, o.parts, o.cash, o.total], ['pos', undefined, 500, 500]);
check('no errors in Mars', !M.errors.length, M.errors); M.close();
// the manager's order edit on the till keeps a split
const D = await till(NEW, [...base(), { c: 'pos', id: 'd1', d: { ...P, id: 'd1', shift: null, ch: 'delivery', ship: 0, dl: { name: 'Test', phone: '555000111', addr: 'Street', st: 'new', seen: { by: 'x', at: P.at }, log: [] } } }]); D.T(`P.user={id:'m',name:'M',admin:true};dlEditModal(P.pos.get('d1'))`); D.type('#deFee', '10'); D.click('#deGo'); await wait(500);
o = D.store.get('pos/d1').d; same('till order edit: a split order keeps its cash part, the rest follows the new total', [o.pay, o.total, o.parts, o.cash], ['split', 510, { cash: 350, personal: 160 }, 350]);
D.T(`dlEditModal(P.pos.get('d1'))`); D.type('#dePay', 'bog'); D.click('#deGo'); await wait(500); o = D.store.get('pos/d1').d; same('and another method drops the parts', [o.pay, o.parts, o.cash], ['bog', undefined, 510]); check('no errors', !D.errors.length, D.errors); D.close();
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
