// The products list without a browser: Mars in jsdom on made-up products. The list must come in short cards (a very tall
// card can stay empty in Safari on an iPhone), grow while scrolling, and search, filter and open a product as before.
//   npm i jsdom (in any folder)   JSDOM=<that folder>/node_modules/jsdom node astroman/tools/check-products-node.mjs
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); const { JSDOM, VirtualConsole } = req(process.env.JSDOM ? path.resolve(process.env.JSDOM) : 'jsdom');
const DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), J = JSON.stringify, wait = t => new Promise(r => setTimeout(r, t));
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
  w.matchMedia = q => ({ matches: /max-width/.test(q), addListener() {}, addEventListener() {}, removeEventListener() {} }); w.scrollTo = () => {}; w.IntersectionObserver = IO; w.ResizeObserver = class { observe() {} disconnect() {} }; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.localStorage.setItem('af.backend', J({ u: 'https://fake.test/exec', k: 'k' })); } });
const w = dom.window, T = s => w.eval(s), all = s => [...w.document.querySelectorAll(s)], $ = s => w.document.querySelector(s);
for (let i = 0; i < 100 && !(() => { try { return T('S.catalog.size') === N; } catch (e) { return false; } })(); i++) await wait(50);
T(`go('products')`); await wait(100);
const rows = () => all('.pr2').length, names = () => all('.pr2').map(x => x.dataset.b), cards = () => all('.pgrp').map(x => x.querySelectorAll('.pr2').length);
check('opens with the header and 30 rows', rows() === 30 && /პროდუქცია/.test($('.pprod h2').textContent) && $('.pprod h2').textContent.includes(String(N)), [rows(), $('.pprod h2')?.textContent]);
const near = () => { const o = seen.filter(x => x.el && x.el.id === 'psMore').pop(); if (o) o.cb([{ isIntersecting: true }]); return !!o; };
check('scrolling adds the next card', near() && rows() === 60 && Math.max(...cards()) === 30, cards());
$('[data-act="psMore"]').click(); check('so does the button', rows() === 90, cards());
T('render()'); check('an update in the background keeps what was open', rows() === 90, cards());
near(); check('the last card ends the list, every product once', rows() === N && !$('#psMore') && new Set(names()).size === N, cards());
check('no card holds more than 30 products', Math.max(...cards()) === 30, cards());
all('.pr2')[95].click(); await wait(50); check('a product from a later card opens', !!$('#modalRoot .modal') && $('#modalRoot').textContent.includes('Item 95')); T('closeModal()');
const q = $('#psQ'); q.value = 'Item 9'; q.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(400); check('search finds by name', rows() === 11 && !$('#psMore'), names());
T(`S.prod.sq='';render()`); check('back to the first card after a search', rows() === 30);
const im = $('.prI img'); im.dispatchEvent(new w.Event('error')); check('a picture that fails shows the initials', all('.prI .ph').length > 0 && !im.isConnected);
check('store and warehouse numbers', T(`(()=>{const x=S.catalog.get('1000');return [catLive(x),whQ(x),splitQ(x).av].join()})()`) === '10,1,11', T(`(()=>{const x=S.catalog.get('1000');return [catLive(x),whQ(x),splitQ(x).av].join()})()`));
check('the backup file carries every collection', T(`(()=>{S.counts.set('c',{id:'c'});S.rem.set('r',{id:'r'});const k=new Set(backupDocs().map(x=>x.c));return ['catalog','pos','shift','cfg','counts','rem'].every(x=>k.has(x))})()`));
check('no errors on the page', !errors.length, errors);
console.log(fails ? fails + ' failed' : 'all passed'); w.close(); process.exit(fails ? 1 : 0);
