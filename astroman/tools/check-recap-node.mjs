// The summary window and the two profits without a browser: runs Mars's own script in a Node sandbox with a stubbed page,
// a fixed clock and made-up records. No real data.
// Run from the repo root:  node astroman/tools/check-recap-node.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const file = path.join(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), 'index.html');
const html = fs.readFileSync(file, 'utf8'); const start = html.indexOf('<script>', html.indexOf('<body'));
const js = html.slice(start + 8, html.indexOf('</script>', start)).replace(/\nboot\(\);\s*$/m, '\n');
const P = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : P(), apply: () => P(), construct: () => P(), set: () => true });
let now = '2030-05-20T12:00:00';
class Clock extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return +new Date(now); } }
const ctx = { console, Date: Clock, Math, JSON, Map, Set, Promise, setTimeout, clearTimeout, setInterval: () => 0, Intl, URL, Blob: function () {}, encodeURIComponent, decodeURIComponent, escape, unescape, btoa, atob, document: new Proxy({}, { get: () => P() }), navigator: { onLine: true }, location: { hash: '', protocol: 'https:', href: 'https://x/' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, requestAnimationFrame: () => 1, innerWidth: 390, isSecureContext: false, fetch: async () => ({}), history: P(), CSS: P(), getComputedStyle: () => P(), performance: { now: () => 0 }, MutationObserver: function () { return { observe() {} }; }, ResizeObserver: function () { return { observe() {} }; }, IntersectionObserver: function () { return { observe() {} }; }, Image: function () {}, FileReader: function () {}, Event: function () {}, CustomEvent: function () {} };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(js, ctx, { filename: 'mars.js' });
const T = s => vm.runInContext(s, ctx);
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' → ' + JSON.stringify(x))); if (!ok) fails++; };
const near = (a, b) => Math.abs(a - b) < 0.02;
// one 100 ₾ sale a day (cost 40) in April and up to today in May 2030; rent 300 paid on the 25th of April and not yet in May;
// a 50 ₾ ad on April 5 and April 28; May 2029 kept as one total on the last day
T(`['sales','pos','catalog','items','itemsYear','corp','ships','shift','tx','loan','nw','rules','optimo'].forEach(k=>{S[k]=new Map();S.loaded[k]=true});S.loaded.cfg=true;schedule=()=>{};
S.cfg={regFrom:'2030-04',fx:2.7,fixed:[{id:'r',label:'Rent',cat:'rent',gel:300,from:'2030-01',match:'',account:'bog'}],payAcct:{pos:'personal'},balances:{bog:{gel:1234,asOf:'2030-04-30'}}};
S.catalog.set('1',{id:'1',b:'1',n:'Test lamp',cost:40,price:100});
const sell=(d,i)=>S.pos.set('p'+d+i,{id:'p'+d+i,day:d,at:d+'T10:00:00Z',ch:'shop',pay:'pos',total:100,status:'ok',lines:[{b:'1',n:'Test lamp',q:1,p:100,d:0}]});
for(let i=1;i<=30;i++)sell('2030-04-'+String(i).padStart(2,'0'),0);for(let i=1;i<=20;i++)sell('2030-05-'+String(i).padStart(2,'0'),0);
const tx=(id,date,cat,gel)=>S.tx.set(id,{id,date,month:date.slice(0,7),cat,gel,account:'bog',cur:'GEL'});
tx('a','2030-04-25','rent',300);tx('b','2030-04-05','ads',50);tx('c','2030-04-28','ads',50);
S.sales.set('2029-05',{id:'2029-05',rows:Array.from({length:31},(_,i)=>({d:'2029-05-'+String(i+1).padStart(2,'0'),a:10,k:4,pay:'pos'}))});tx('d','2029-05-31','ads',62);
mergeRegisterSales();S.mc=new Map();`);
check('test categories exist', T(`!!CAT.rent&&!!CAT.ads&&CAT.rent.g==='opex'&&CAT.ads.g==='opex'`), T(`CATS.filter(c=>c.g==='opex').map(c=>c.id)`));
let X = T(`globalThis.X=recapModel('month');({sales:X.A.sales,net:X.A.net,gross:X.A.gross,ca:X.CA.sales,pa:X.PA.sales,paOpex:X.PA.opex,la:X.LA.sales,laOpex:X.LA.opex,lbl:X.R.label,cmp:X.R.cmpLbl})`);
check('opens on the current month and counts today', X.sales === 2000 && X.lbl.startsWith('1–20'), X);
check('net = sales − goods − costs, same as metrics()', near(X.net, 2000 - 800 - 300) && near(X.net, T(`metrics('2030-05').net`)), X);
check('compares finished days with the same days', X.ca === 1900 && X.pa === 1900 && X.cmp.startsWith('1–19'), X);
check('rent paid later still counts in the compared days, a later ad does not', near(X.paOpex, 350), X.paOpex);
check('a month kept as one total is shared over its days', X.la === 190 && near(X.laOpex, 62 * 19 / 31), X);
check('month list helpers still get whole months', T(`['2030-04','2030-05'].map(x=>metrics(x)).map(d=>d.sales).join()`) === '3000,2000' && T(`rangeAgg(['2030-04','2030-05']).A.sales`) === 5000 && T(`['2030-04','2030-05'].map(metrics).map(d=>d.sales).join()`) === '3000,2000');
const slides = T(`recapSlides(X).map(s=>s[1]).join('')`);
check('both profits are named', slides.includes('საოპერაციო მოგება') && slides.includes('სუფთა მოგება') && !slides.includes('წმინდა მოგება'));
check('the bank page shows the confirmed amount, never the running estimate', slides.includes('1,234 ₾') && !/NaN|undefined/.test(slides));
const days = T(`(()=>{const M=metrics('2030-04');let g=0,n=0;for(let i=1;i<=30;i++){const r=marsDayProfit(dayOf('2030-04-'+String(i).padStart(2,'0')),M,true);g+=r.value;n+=r.net}return {g,n,G:M.gross,N:M.net}})()`);
check('the days of a full month add up to the month', near(days.g, days.G) && near(days.n, days.N), days);
X = T(`globalThis.X=recapModel('year');({ms:X.R.ms.length,sales:X.A.sales,lbl:X.R.sub})`);
check('the year runs up to today', X.ms === 5 && X.sales === 5000 && X.lbl.includes('20'), X);
check('a finished month is compared whole', T(`recapModel('month','2030-04').A.sales`) === 3000);
now = '2030-05-01T09:00:00'; T(`S.mc=new Map()`);
check('on the 1st there is no comparison and nothing breaks', !/NaN|undefined/.test(T(`recapSlides(recapModel('month','2030-05')).map(s=>s[1]).join('')`)));
now = '2031-01-03T09:00:00'; T(`S.mc=new Map()`);
check('in January the year button is the year that ended', T(`recapModel('year').year`) === '2030');
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
