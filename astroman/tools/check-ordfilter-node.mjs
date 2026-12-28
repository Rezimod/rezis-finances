// Filters of the register's orders board without a browser: runs the register's own script in a Node sandbox with a
// stubbed page and made-up orders, and checks what each filter shows. No real data, nothing is sent.
// Run from the repo root:  node astroman/tools/check-ordfilter-node.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const file = process.argv[2] || path.join(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), 'store/index.html');
const html = fs.readFileSync(file, 'utf8');
const start = html.lastIndexOf('<script>'); let js = html.slice(start + 8, html.indexOf('</script>', start));
js = js.replace(/\nconnect\(\);render\(\);\s*$/, '\n');
const X = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : X(), apply: () => X(), construct: () => X(), set: () => true });
const writes = [];
const ctx = { console, Date, Math, JSON, Map, Set, Promise, Intl, URL, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, encodeURIComponent, decodeURIComponent, escape, unescape, atob, btoa,
  document: X(), navigator: {}, location: { hash: '', protocol: 'file:', pathname: '/' }, history: X(), localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, matchMedia: () => X(), getSelection: () => X(), fetch: async (u, o) => { writes.push(o); return X(); } };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(js, ctx, { filename: 'register.js' });
const T = s => vm.runInContext(s, ctx);
let fails = 0; const check = (n, got, want) => { const a = JSON.stringify([...got].sort()), b = JSON.stringify([...want].sort()); console.log((a === b ? 'ok   ' : 'FAIL ') + n + (a === b ? '' : ' → ' + a + ' instead of ' + b)); if (a !== b) fails++; };
T(`var D=864e5,now=Date.now();function add(id,days,st,paid,pay,x={}){const at=new Date(now-days*D);P.pos.set(id,{id,no:P.pos.size+1,at:at.toISOString(),day:at.toLocaleDateString('sv'),device:x.web?'web':'d',ch:x.ch||'delivery',lines:[{b:'1',n:'lamp',q:1,p:30,d:0}],total:30,pay,paid,status:x.void?'void':'ok',dl:{name:x.name||id,phone:'555000001',addr:'a',st,pick:!!x.pick}})}
add('new1',0,'new',true,'bog');add('newCod',0,'new',false,'cod',{web:1});add('newWait',0,'new',false,'pending',{name:'Nino'});add('extra',0,'new',true,'extra',{ch:'extra'});
add('packed',1,'ready',true,'tbc',{pick:1});add('outCod',1,'out',false,'cod');add('outLate',3,'out',true,'bog');add('doneOwed',2,'done',false,'cod');add('done',5,'done',true,'bog');
add('void',2,'new',false,'pending',{void:1});add('oldDone',100,'done',true,'bog');add('oldOut',100,'out',false,'cod');
P.pos.set('shop',{id:'shop',no:99,at:new Date().toISOString(),lines:[],total:5,pay:'cash',status:'ok'});`);
const show = f => { T(`ordReset();Object.assign(P.ord,${JSON.stringify(f)})`); return JSON.parse(T('JSON.stringify(ordFilter(ordPool()).map(o=>o.id))')); };
const open = ['new1', 'newCod', 'newWait', 'extra', 'packed', 'outCod', 'outLate', 'doneOwed', 'oldOut'];
check('opens on every order that is not delivered or not paid, however old', show({}), open);
check('unpacked', show({ tab: 'new' }), ['new1', 'newCod', 'newWait', 'extra']);
check('packed', show({ tab: 'ready' }), ['packed']); check('with the courier', show({ tab: 'out' }), ['outCod', 'outLate', 'oldOut']);
check('delivered, last 90 days', show({ tab: 'done' }), ['doneOwed', 'done']); check('cancelled', show({ tab: 'void' }), ['void']);
check('all', show({ tab: 'all' }), [...open, 'done', 'void']);
check('unpaid', show({ pay: 'due' }), ['newCod', 'newWait', 'outCod', 'doneOwed', 'oldOut']);
check('unpaid, cash with the courier', show({ pay: 'cod' }), ['newCod', 'outCod', 'doneOwed', 'oldOut']); check('unpaid, waiting for a transfer', show({ pay: 'wait' }), ['newWait']);
check('paid', show({ pay: 'paid' }), ['new1', 'extra', 'packed', 'outLate']); check('a cancelled order is neither paid nor due', show({ tab: 'void', pay: 'due' }), []);
check('unpacked and unpaid', show({ tab: 'new', pay: 'due' }), ['newCod', 'newWait']);
check('website', show({ ch: 'web' }), ['newCod']); check('Extra', show({ ch: 'extra' }), ['extra']); check('today', show({ day: 'd0' }), ['new1', 'newCod', 'newWait', 'extra']);
check('late', show({ x: 'late' }), ['outLate', 'oldOut']); check('to be called', show({ x: 'call' }), ['newCod']); check('picks up in the store', show({ x: 'pick' }), ['packed']);
check('search inside a filter', show({ tab: 'new', q: 'nino' }), ['newWait']);
// the number on every button is the length of the list it leads to
const bad = JSON.parse(T(`(()=>{const bad=[],G=Object.keys(ORD_F);ORD_F.tab[1].forEach(([t])=>ORD_F.pay[1].forEach(([p])=>{ordReset();P.ord.tab=t;P.ord.pay=p;const pool=ordPool();G.forEach(g=>{const base=ordFilter(pool,g),was=P.ord[g];ORD_F[g][1].forEach(([k,,f])=>{const n=base.filter(f).length;P.ord[g]=k;if(ordFilter(ordPool()).length!==n)bad.push([t,p,g,k]);P.ord[g]=was})})}));return JSON.stringify(bad)})()`));
check('numbers on the buttons match the lists', bad.map(String), []);
check('nothing was written or sent', [writes.length, T('outbox.length')], [0, 0]);
console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
