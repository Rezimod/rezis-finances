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
const page = (mode, m) => T(`recapPage(recapModel('${mode}'${m ? `,'${m}'` : ''}))`), text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), clean = h => !/NaN|undefined|Infinity/.test(h);
const may = page('month');
check('both profits are named, with the month\'s own figures', may.includes('საოპერაციო მოგება') && may.includes('სუფთა მოგება') && text(may).includes('2,000 ₾') && text(may).includes('900 ₾') && clean(may));
check('bank balances are not shown', !may.includes('1,234'));
const days = T(`(()=>{const M=metrics('2030-04');let g=0,n=0;for(let i=1;i<=30;i++){const r=marsDayProfit(dayOf('2030-04-'+String(i).padStart(2,'0')),M,true);g+=r.value;n+=r.net}return {g,n,G:M.gross,N:M.net}})()`);
check('the days of a full month add up to the month', near(days.g, days.G) && near(days.n, days.N), days);
X = T(`globalThis.X=recapModel('year');({ms:X.R.ms.length,sales:X.A.sales,lbl:X.R.sub,rows:X.D.reduce((a,d)=>a+d.sales,0),net:X.A.net,netRows:X.D.reduce((a,d)=>a+d.net,0)})`);
check('the year runs up to today and equals its months', X.ms === 5 && X.sales === 5000 && X.lbl.includes('20') && near(X.sales, X.rows) && near(X.net, X.netRows), X);
check('a finished month is compared whole', T(`recapModel('month','2030-04').A.sales`) === 3000);
X = T(`recapModel('year').items`);
check('products of register months: pieces, sales and profit', X.rows.length === 1 && X.rows[0].q === 50 && near(X.rows[0].r, 5000) && near(X.rows[0].p, 3000), X);
T(`S.itemsYear.set('2030',{id:'2030',from:'2030-01',to:'2030-03',hasCost:true,revenue:100,cost:40,rows:[{c:'1',n:'Lamp, old name',q:1,r:100,k:40,p:60}]});S.mc=new Map()`);
X = T(`recapModel('year').items`); check('one product from two sources is one line', X.rows.length === 1 && X.rows[0].q === 51 && near(X.rows[0].p, 3060) && !X.miss.length, X);
T(`S.itemsYear.clear();S.mc=new Map()`);
// a loss, a product without a cost, and an unpaid sale are all said out loud
T(`tx('big','2030-04-10','rent',2500);S.tx.get('big').vendor='Big rent';S.pos.set('u',{id:'u',day:'2030-05-20',at:'2030-05-20T11:00:00Z',ch:'shop',pay:'pending',paid:false,total:70,status:'ok',lines:[{b:'',n:'Unknown',q:1,p:70,d:0}]});mergeRegisterSales();S.mc=new Map()`);
let P2 = T(`recapPoints(recapModel('month','2030-04'))`); check('a month with a loss says so', P2.bad.some(x => x.t.includes('ზარალით')), P2);
P2 = T(`recapPoints(recapModel('month'))`); check('money not received yet is a weak point', P2.bad.some(x => x.t.includes('70 ₾')), P2);
check('a product with no cost shows no profit', T(`recapModel('month').items.rows.find(r=>r.n==='Unknown').unk`) === 70 && clean(page('month')));
P2 = T(`recapPoints(recapModel('year'))`); check('the year names its best month and its loss', P2.good.some(x => x.t.includes('მაისი')||x.t.includes('აპრილი')) && P2.bad.some(x => x.t.includes('აპრილი')), P2);
// a month with hardly any records is a gap, not a bad month
T(`for(let k=1;k<=12;k++){const m='2028-'+String(k).padStart(2,'0');S.sales.set(m,{id:m,rows:Array.from({length:k===9?2:20},(_,i)=>({d:m+'-'+String(i+1).padStart(2,'0'),a:10,k:4,pay:'pos',p:'Lamp'}))})}
for(let k=1;k<=12;k++){const m='2029-'+String(k).padStart(2,'0');S.sales.set(m,{id:m,rows:Array.from({length:20},(_,i)=>({d:m+'-'+String(i+1).padStart(2,'0'),a:20,k:4,pay:'pos',p:'Lamp'}))})}S.mc=new Map()`);
X = T(`globalThis.X=recapModel('year','2029');({pairs:X.R.pairs,ca:X.CA.sales,pa:X.PA.sales,all:X.A.sales,skip:X.skipped})`);
check('a year is compared only over months both years have', X.pairs === 11 && X.ca === 4400 && X.pa === 2200 && X.all === 4800 && X.skip.join() === '2028-09', X);
check('a month with missing records draws no conclusions', T(`(()=>{const p=recapPoints(recapModel('month','2028-09'));return p.good.length+p.bad.length})()`) === 0 && page('month', '2028-09').includes('ნაკლულია'));
check('names typed in the order sheet stand in where there is no report', page('month', '2029-03').includes('Lamp') && page('month', '2029-03').includes('შეკვეთების ცხრილში'));
check('every month and year opens without an empty value', T(`dataYears().flatMap(y=>[recapPage(recapModel('year',y)),...yearMonths(y).map(m=>recapPage(recapModel('month',m)))]).every(h=>!/NaN|undefined|Infinity/.test(h))`));
now = '2030-05-01T09:00:00'; T(`S.mc=new Map()`);
check('on the 1st there is no comparison and nothing breaks', clean(page('month', '2030-05')) && clean(page('year')));
now = '2031-01-03T09:00:00'; T(`S.mc=new Map()`);
check('in January the year button is the year that ended', T(`recapModel('year').year`) === '2030' && T(`recapModel('year').R.live`) === false && T(`recapModel('year').R.ms.length`) === 12);
T(`S.pos.set('late',{id:'late',day:'2030-12-31',at:'2030-12-31T20:00:00Z',ch:'shop',pay:'pos',total:500,status:'ok',lines:[{b:'1',n:'Test lamp',q:5,p:100,d:0}]});mergeRegisterSales();S.mc=new Map()`);
check('a sale added after New Year still counts in the old year', T(`recapModel('year').D[11].sales`) === 500 && T(`recapModel('year').A.sales`) === T(`recapModel('year','2030').A.sales`));
check('the new year can be opened from its first day', T(`recapModel('year','2031').R.ms.join()`) === '2031-01' && clean(page('year', '2031')));
// ---- the stories: every screen of every year and month is written, and says the same figures as the summary ----
const last = "k=>JSON.parse(k.html.match(/stLast[^]*?data-s=\"([^\"]*)\"/)[1].replace(/&quot;/g,'\"')).pop()[2]";
const S1 = JSON.parse(T(`JSON.stringify(storyList().map(s=>{const X=recapModel(s.mode,s.m),D=storyDeck(X,s),l=D.find(d=>d.k==='profit'),f=${last};return {id:stId(s),k:D.map(d=>d.k),dur:D.every(d=>d.dur>3000&&d.dur<11000),bad:D.filter(d=>/NaN|undefined|Infinity|null/.test(d.html)).map(d=>d.k),gap:X.gap,end:l?f(l):null,net:Math.round(X.A.net),btn:D[D.length-1].html.includes('data-st="more"')}}))`));
check('there is a story for the year, for its months and for older years', S1[0].id === 'y2030' && S1.some(s => s.id === 'm2030-05') && S1.some(s => s.id === 'm2030-04') && S1.some(s => s.id === 'y2029'), S1.map(s => s.id));
check('every screen has its text and a sensible time', S1.every(s => s.dur && !s.bad.length), S1.filter(s => !s.dur || s.bad.length));
check('the last count ends on the pure profit', S1.every(s => s.gap || s.end === s.net), S1.filter(s => s.end !== s.net));
check('every story ends with the way to all figures', S1.every(s => s.btn && s.k[0] === 'open' && s.k[1] === 'sales'));
check('the year looks ahead, a month does not', S1[0].k.includes('end') && S1.every(s => s.id[0] === 'y' || !s.k.includes('end')));
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
