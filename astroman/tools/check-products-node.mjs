// The products list without a browser: Mars in jsdom on made-up products. The list comes in blocks of 30, grows while scrolling; search redraws only the list, so the page does not jump and the keyboard stays; no
// small button may leave its place (on Dec 31 a style named .sm stretched every .btn.sm over the whole screen); and search, filter and open a product as before.
//   npm i jsdom (in any folder)   JSDOM=<that folder>/node_modules/jsdom node astroman/tools/check-products-node.mjs [phone]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); const { JSDOM, VirtualConsole } = req(process.env.JSDOM ? path.resolve(process.env.JSDOM) : 'jsdom');
const DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), J = JSON.stringify, wait = t => new Promise(r => setTimeout(r, t));
const DESK = !process.argv.includes('phone'); // run twice: as a computer, and with "phone"
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok || x === undefined ? '' : ' → ' + J(x).slice(0, 400))); if (!ok) fails++; };
const N = 100, day = new Date().toLocaleDateString('sv');
const docs = [{ c: 'cfg', id: 'main', d: { fx: 2.7, regFrom: '2026-01' } }, { c: 'optimo', id: 'stock', d: { kind: 'stock', at: '2026-01-01T00:00:00Z', rows: [] } },
  ...Array.from({ length: N }, (_, i) => ({ c: 'catalog', id: String(1000 + i), d: { b: String(1000 + i), n: 'Item ' + i, cat: i % 2 ? 'A' : 'B', qs: 9, q: 9, qw: 4, cost: 10, price: 30, sold: N - i, img: i % 3 ? 'https://pics.test/' + i + '.jpg' : null, hidden: false, countedAt: '2026-01-01' } })),
  { c: 'pos', id: 'p1', d: { id: 'p1', day, at: new Date().toISOString(), ch: 'shop', pay: 'cash', total: 60, status: 'ok', lines: [{ b: '1000', n: 'Item 0', q: 2, p: 30, d: 0 }] } },
  { c: 'pos', id: 'p2', d: { id: 'p2', day, at: new Date().toISOString(), ch: 'shop', pay: 'cash', total: 30, status: 'void', lines: [{ b: '1000', n: 'Item 0', q: 1, p: 30, d: 0 }] } },
  { c: 'shift', id: 'r1', d: { id: 'r1', kind: 'receive', from: 'wh', at: new Date().toISOString(), status: 'ok', lines: [{ b: '1000', n: 'Item 0', q: 3 }] } }];
const errors = [], vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Not implemented|navigation|Could not load|getContext/.test(e.message)) errors.push(e.message); });
const seen = []; class IO { constructor(cb) { this.cb = cb; seen.push(this); } observe(el) { this.el = el; } unobserve() { this.el = null; } disconnect() { this.el = null; } }
const dom = new JSDOM(fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), { url: 'http://localhost/astroman/', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
  w.fetch = async (u, o) => { const t = J(String(u).includes('fake.test') && /all|since/.test(JSON.parse(o.body).action) ? { docs, at: Date.now() } : { ok: true }); return { ok: true, status: 200, text: async () => t, json: async () => JSON.parse(t) }; };
  w.matchMedia = q => ({ matches: !DESK && /max-width/.test(q), addListener() {}, addEventListener() {}, removeEventListener() {} }); w.scrollTo = () => {}; w.IntersectionObserver = IO; w.ResizeObserver = class { observe() {} disconnect() {} }; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.localStorage.setItem('af.backend', J({ u: 'https://fake.test/exec', k: 'k' })); } });
const w = dom.window, T = s => w.eval(s), all = s => [...w.document.querySelectorAll(s)], $ = s => w.document.querySelector(s);
for (let i = 0; i < 100 && !(() => { try { return T('S.catalog.size') === N; } catch (e) { return false; } })(); i++) await wait(50);
T(`go('products')`); await wait(100);
const rows = () => all('.pzR').length, names = () => all('.pzR').map(x => x.dataset.b), cards = () => all('.pzG').map(x => x.querySelectorAll('.pzR').length);
const G = 30; check('opens with the count and the first block', rows() === G && $('#pzCount').textContent.includes(String(N)), [rows(), $('#pzCount')?.textContent]);
const near = () => { const o = seen.filter(x => x.el && x.el.id === 'psMore').pop(); if (o) o.cb([{ isIntersecting: true }]); return !!o; };
check('scrolling adds the next card', near() && rows() === 2 * G && Math.max(...cards()) === G, cards());
$('[data-act="psMore"]').click(); check('so does the button', rows() === 3 * G, cards());
T('render()'); check('an update in the background keeps what was open', rows() === 3 * G, cards());
while ($('#psMore')) near(); check('the last card ends the list, every product once', rows() === N && !$('#psMore') && new Set(names()).size === N, cards());
check('no card holds more than one group', Math.max(...cards()) === G, cards());
all('.pzR')[95].click(); await wait(50); check('a product from a later card opens', !!$('#modalRoot .modal') && $('#modalRoot').textContent.includes('Item 95')); T('closeModal()');
const q = $('#psQ'), bar = $('.pzBar'); q.focus(); q.value = 'Item 9'; q.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(300); check('search finds by name', rows() === 11 && !$('#psMore'), names());
check('the search box is not rebuilt and keeps the cursor', $('#psQ') === q && $('.pzBar') === bar && w.document.activeElement === q && !$('#pzX').hidden);
$('#pzX').click(); check('the cross empties the search, the cursor stays', rows() === G && q.value === '' && w.document.activeElement === q && $('#pzX').hidden);
const typed = async v => { q.value = v; q.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(300); return names(); };
check('words in any order, or the code', (await typed('97 item')).join() === '1097' && (await typed('1042')).join() === '1042'); check('nothing found says so', (await typed('zzz')).length === 0 && /ვერაფერი/.test($('#pzList').textContent)); await typed('');
const chip = v => $(`[data-act="psFilter"][data-v="${v}"]`); chip('out').click(); check('sold out: none of these', rows() === 0 && chip('out').getAttribute('aria-pressed') === 'true' && $('#psQ') === q);
await typed('Item 7'); $('[data-act="pzWide"]').click(); check('found outside the filter: one tap shows them', rows() === 11 && chip('all').getAttribute('aria-pressed') === 'true'); await typed(''); q.blur();
check('filters are folded, one button opens them', $('#pzF').hidden); $('#pzFb').click(); check('the panel opens', !$('#pzF').hidden && $('#pzFb').getAttribute('aria-expanded') === 'true');
const sel = (id, v) => { const e = $(id); e.value = v; e.onchange({ target: e }); }; sel('#psCat', 'A'); check('category', $('#pzCount').textContent.startsWith('50 ') && $('#pzFb i').textContent === '1', $('#pzCount').textContent); sel('#psSort', 'n'); check('order by name, the button counts both', names()[0] === '1001' && $('#pzFb i').textContent === '2', names().slice(0, 3));
check('every action is there', ['st_dups', 'st_pickNext', 'newOrder', 'st_add'].every(a => $(`#main [data-act="${a}"]`))); T(`render()`); check('the panel stays open after an update', !$('#pzF').hidden && $('#psCat').value === 'A'); sel('#psCat', ''); sel('#psSort', 'sold'); $('#pzFb').click(); check('back to the first block', rows() === G && $('#pzF').hidden);
$('#pzFb').click(); $('#pzMoreF [data-act="psFilter"]').click(); check('a filter from the panel closes it and shows as the first chip', $('#pzF').hidden && /✕/.test($('#pzChips button').textContent) && $('#pzFb i').textContent === '1'); $('#pzChips button').click(); check('its cross goes back to all', rows() === G && !/✕/.test($('#pzChips').textContent));
check('totals in one line, folded', !$('#pzSum').open && /საწყობი/.test($('#pzSum summary').textContent) && all('#pzSum .kpi').length === 4);
const im = $('.pzI img'); im.dispatchEvent(new w.Event('error')); check('a picture that fails shows the initials', all('.pzI .ph').length > 0 && !im.isConnected);
check('the list shows names, pictures, stock and prices', all('.pzI img').length > 0 && /Item 0/.test($('.pzR').textContent) && /30/.test($('.pzP').textContent) && [...$('.pzR').querySelectorAll('.pzQ')].map(x => x.textContent).join() === '10,1');
const pos = e => w.getComputedStyle(e).position; const small = () => { const d = w.document.createElement('button'); d.className = 'btn sm ghost'; $('#main').append(d); const p = pos(d); d.remove(); return p; };
check('small buttons stay in their place', !['fixed', 'absolute'].includes(small()) && all('#main .btn').every(e => !['fixed', 'absolute'].includes(pos(e))), small());
const txt = () => $('#main').innerHTML; check('no Optimo on the products page', !/optimo(?!\.ge)|ოპტიმო/i.test(txt().replace(/cdn\.optimo\.ge/g, ''))); T(`S.prod.view='sales';render()`); check('nor on sales by month', !/optimo|ოპტიმო/i.test(txt())); T(`S.prod.view='stock';render()`);
check('store and warehouse numbers', T(`(()=>{const x=S.catalog.get('1000');return [catLive(x),whQ(x),splitQ(x).av].join()})()`) === '10,1,11', T(`(()=>{const x=S.catalog.get('1000');return [catLive(x),whQ(x),splitQ(x).av].join()})()`));
check('the backup file carries every collection', T(`(()=>{S.counts.set('c',{id:'c'});S.rem.set('r',{id:'r'});const k=new Set(backupDocs().map(x=>x.c));return ['catalog','pos','shift','cfg','counts','rem'].every(x=>k.has(x))})()`));
if (!DESK) { // the browser killed the page: the note is still there at the next start
  w.localStorage.setItem('af.alive', J({ v: 'products', st: 'open 3 s', at: Date.now(), b: 'x' })); w.history.replaceState(null, '', '#products'); T('Guard.start()');
  check('after a crash Mars opens on the home page, calm', w.location.hash === '#overview' && T('reduced()') === true && !!w.localStorage.getItem('af.crash'), w.location.hash);
  w.dispatchEvent(new w.Event('pagehide')); check('a normal close leaves no crash note', !w.localStorage.getItem('af.alive')); }
check('no errors on the page', !errors.length, errors);
console.log(fails ? fails + ' failed' : 'all passed'); w.close(); process.exit(fails ? 1 : 0);
