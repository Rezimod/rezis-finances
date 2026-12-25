// Corporate orders without a browser: runs Mars's own script in a Node sandbox with a stubbed page and a fake
// backend, then saves, edits, pays, cancels and restores a corporate order. No real data.
// Run from the repo root:  node astroman/tools/check-corp-node.mjs   (the browser test is check-corp.mjs)
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const file = process.argv[2] || path.join(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), 'index.html');
const html = fs.readFileSync(file, 'utf8');
const start = html.indexOf('<script>', html.indexOf('<body')) >= 0 ? html.indexOf('<script>', html.indexOf('<body')) : html.lastIndexOf('<script>');
let js = html.slice(start + 8, html.indexOf('</script>', start));
js = js.replace(/\nboot\(\);\s*$/m, '\n');
const P = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : P(), apply: () => P(), construct: () => P(), set: () => true });
const store = new Map();
const ctx = { console, Date, Math, JSON, Map, Set, Promise, setTimeout, clearTimeout, setInterval: () => 0, Intl, URL, Blob: function () {}, encodeURIComponent, decodeURIComponent, escape, unescape, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'),
  document: new Proxy({}, { get: (t, k) => k === 'querySelector' ? (sel => (ctx.__qs ? ctx.__qs(sel) : P())) : P() }), navigator: { onLine: true }, location: { hash: '', protocol: 'https:', href: 'https://x/' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, requestAnimationFrame: () => 1, innerWidth: 1300, isSecureContext: false, fetch: async () => ({}), history: P(), CSS: P(), getComputedStyle: () => P(), performance: { now: () => 0 }, MutationObserver: function(){ return { observe(){} } }, ResizeObserver: function(){ return { observe(){} } }, IntersectionObserver: function(){ return { observe(){} } }, Image: function(){}, FileReader: function(){}, Event: function(){}, CustomEvent: function(){} };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(js + '\n;globalThis.__S=S;', ctx, { filename: 'mars.js' });
const T = s => vm.runInContext(s, ctx);
let fails = 0; const check = (n, ok, x) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' → ' + JSON.stringify(x))); if (!ok) fails++; };
const near = (a, b) => Math.abs(a - b) < 0.02;
ctx.__store = store;
T(`
var m=today().slice(0,7), day=m+'-02';
S.cfg={regFrom:m,fx:2.7};
S.db={doc:p=>({set:async d=>{__store.set(p,JSON.parse(JSON.stringify(d)));const [c,id]=p.split('/');if(c==='catalog')S.catalog.set(id,{id,...d})}})};
S.catalog=new Map([['500',{id:'500',b:'500',n:'Star projector',qs:10,qw:25,qwT:'2020-01-01T00:00:00Z',countedAt:'2020-01-01T00:00:00Z',cost:20,price:65}],['600',{id:'600',b:'600',n:'Moon lamp',qs:8,qw:0,countedAt:'2020-01-01T00:00:00Z',cost:10,price:40}]]);
S.pos=new Map([['p1',{id:'p1',day,at:day+'T10:00:00Z',ch:'shop',pay:'pos',total:100,lines:[{b:'600',n:'Moon lamp',q:2,p:50,d:0}],status:'ok'}]]);
S.shift=new Map();S.corp=new Map();S.sales=new Map();
['sales','cfg','pos','catalog','items','itemsYear','corp','ships','shift','tx'].forEach(k=>S.loaded[k]=true);
toast=()=>{};var __mh='';modal=h=>{__mh=h};schedule=()=>{try{mergeRegisterSales()}catch(e){console.log('merge err',e)}S.mc=new Map()};
`);
// fill the form state and fake inputs
T(`var F={cpName:'Test Company',cpTin:'123',cpInv:'INV-1',cpDay:today(),cpDue:m+'-28',cpSup:'Supplier X',cpNote:''};
__qs=sel=>{const k=String(sel).replace('#','');return k in F?{value:F[k]}:null};
S.cp={id:null,lines:[{b:null,n:'Speaker projector special',q:'60',p:'75',c:'38.3333',from:'buy'},{b:'500',n:'Star projector',q:'10',p:'55',c:'',from:'wh'}]};`);
await T(`cpSave({disabled:false})`);
const corp = [...store].filter(([k]) => k.startsWith('corp/'));
check('saved one corp record', corp.length === 1, [...store.keys()]);
const [cid, o] = corp[0];
check('unpaid, pending, total 5050, own cost kept, stocked recorded', o.paid === false && o.pay === 'pending' && o.total === 5050 && near(o.lines[0].c, 38.33) && o.lines[0].from === 'buy' && o.stocked['wh|500'] === 10 && !o.lines[1].c, o);
check('warehouse 25 → 15 written to catalog with fresh qwT', store.get('catalog/500').qw === 15 && store.get('catalog/500').qwT > '2021', store.get('catalog/500'));
let r = JSON.parse(T(`S.corp=new Map([[${JSON.stringify(cid.split('/')[1])},{id:${JSON.stringify(cid.split('/')[1])},...__store.get(${JSON.stringify(cid)})}]]);mergeRegisterSales();S.mc=new Map();var M=metrics(m);JSON.stringify({sales:M.sales,cogs:M.cogs,row:S.sales.get(m).rows.find(r=>r.corp),wh:whQ(S.catalog.get('500')),st:catLive(S.catalog.get('500'))})`));
check('month sales 5150', near(r.sales, 5150), r.sales);
check('cogs = 60×38.33 + 10×20 + 2×10', near(r.cogs, 60 * 38.33 + 200 + 20), r.cogs);
check('row is corp, unpaid, client name', r.row.ch === 'corp' && r.row.paid === false && r.row.c === 'Test Company' && r.row.pay === 'pending', r.row);
check('warehouse live 15, store 10', r.wh === 15 && r.st === 10, r);
const card = T(`corpCard(m)`);
check('card shows client, total and unpaid', /Test Company/.test(card) && /5,050/.test(card) && /გადაუხდელი/.test(card) && /მხოლოდ შენ ხედავ/.test(card));
const cardId = cid.split('/')[1];
await T(`cpSet(${JSON.stringify(cardId)},{paid:true,paidAt:new Date().toISOString(),pay:'bog'},'x')`);
r = JSON.parse(T(`JSON.stringify(S.sales.get(m).rows.find(r=>r.corp))`));
check('paid by BOG shows in the month row', r.paid === true && r.pay === 'bog', r);
// edit 10 -> 8
T(`F.cpDay=S.corp.get(${JSON.stringify(cardId)}).day;S.cp={id:${JSON.stringify(cardId)},lines:S.corp.get(${JSON.stringify(cardId)}).lines.map(l=>({...l}))};S.cp.lines[1].q='8';`);
await T(`cpSave({disabled:false})`);
check('edit 10→8: warehouse 17, paid kept', store.get('catalog/500').qw === 17 && store.get(cid).paid === true && store.get(cid).stocked['wh|500'] === 8, { qw: store.get('catalog/500').qw, o: store.get(cid) });
await T(`cpSet(${JSON.stringify(cardId)},{status:'void'},'x')`);
r = JSON.parse(T(`S.mc=new Map();JSON.stringify({s:metrics(m).sales,wh:whQ(S.catalog.get('500'))})`));
check('void: warehouse back to 25, sale leaves the month', r.wh === 25 && near(r.s, 100), r);
await T(`cpSet(${JSON.stringify(cardId)},{status:'ok'},'x')`);
r = JSON.parse(T(`S.mc=new Map();JSON.stringify({s:metrics(m).sales,wh:whQ(S.catalog.get('500'))})`));
check('restore: 8 taken again, sale back', r.wh === 17 && near(r.s, 100 + 4500 + 440), r);
// sales page html
const sp = T(`S.month=m;S.salesCh='all';S.salesQ='';vSales()`);
check('sales page has a corporate tile and row opening the corporate order', /კორპორატიული/.test(sp) && /data-act="cp_open"/.test(sp) && /--n:4/.test(sp));
// month with no corp: 3 tiles
T(`S.corp.get(${JSON.stringify(cardId)}).status='void';mergeRegisterSales();S.mc=new Map()`);
check('month without corporate orders keeps 3 tiles', /--n:3/.test(T(`vSales()`)));
check('a typed name that only contains a catalog name is not linked to it', T(`cpMatch('Star projector with speaker')`) === null && T(`cpMatch('Star projector')`) === '500');
const reg = fs.readFileSync(file.replace(/index\.html$/, 'store/index.html'), 'utf8');
check('register never reads the corp collection', !/['"]corp['"]|corp\//.test(reg));
T(`S.corp.get(${JSON.stringify(cardId)}).status='ok';mergeRegisterSales();S.mc=new Map()`);
try{const ov=T(`marsDate=null;vOverview()`);check('main screen renders with the corporate card', /id="marsCorp"/.test(ov)&&/Test Company/.test(ov));}catch(e){check('main screen renders',false,String(e))}
T(`var __mh='';modal=h=>{__mh=h};cpPaint=()=>{}`);
try{T(`cpView(${JSON.stringify(cardId)})`);check('order window renders',/Test Company/.test(T('__mh'))&&/მოგება/.test(T('__mh')));}catch(e){check('order window renders',false,String(e))}
try{T(`cpForm(${JSON.stringify(cardId)})`);check('edit form renders',/cpName/.test(T('__mh'))&&/Test Company/.test(T('__mh')));}catch(e){check('edit form',false,String(e))}
console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
