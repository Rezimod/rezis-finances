// Made-up records and the list of windows for tools/preview.html (looking at every form and pop-up without real data).
// Nothing here comes from the shop: the people, phones, orders and amounts are invented.
(function (root) {
  const day = n => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const at = (n, h) => { const d = new Date(day(n) + 'T' + String(h || 13).padStart(2, '0') + ':20:00'); return new Date(Math.min(d, Date.now() - 6e4)).toISOString(); };
  const pic = (c, k) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="${c}"/>${k}</svg>`);
  const moon = pic('#1d2250', '<circle cx="100" cy="100" r="58" fill="#f2e6c4"/><circle cx="82" cy="84" r="12" fill="#dccf9f"/><circle cx="120" cy="116" r="16" fill="#dccf9f"/>');
  const tel = pic('#e9e6f7', '<path d="M40 110l96-50 18 34-96 50z" fill="#4a3aa8"/><path d="M96 118l-26 60M104 118l26 60M100 118v60" stroke="#2b2360" stroke-width="7"/>');
  const sat = pic('#0f1430', '<circle cx="100" cy="100" r="38" fill="#e2b878"/><ellipse cx="100" cy="100" rx="78" ry="20" fill="none" stroke="#c9a46c" stroke-width="9"/>');
  const map = pic('#142a4a', '<circle cx="100" cy="92" r="60" fill="none" stroke="#fff" stroke-width="3"/><path d="M70 80l28 20 30-28M98 100l-8 34" stroke="#fff" stroke-width="3" fill="none"/>');
  const docs = [], put = (c, id, d) => docs.push({ c, id, d });
  const D1 = day(-60);
  [['2001', 'მთვარის სანათი 15 სმ', 'სანათები', 14, 22, 9.4, 39, moon], ['2002', 'ტელესკოპი 70/400 შტატივით', 'ტელესკოპები', 3, 18, 138, 355, tel], ['2003', 'ტელესკოპი 80/600 დიდი შტატივით და ორი ოკულარით', 'ტელესკოპები', 1, 6, 205, 499, tel],
    ['2004', 'სატურნის ჭაღი', 'სანათები', 2, 4, 88, 216, sat], ['2005', 'ვარსკვლავური რუკა A3', 'საჩუქრები', 40, 0, 12, 55, map], ['2006', 'Cosmonaut Projector', 'პროექტორები', 9, 15, 21.95, 65, null], ['2007', 'მზის სისტემის 3D პაზლი', 'სათამაშო', 0, 8, 15, 45, sat], ['2008', 'მთვარის სანათი 15 სმ', 'სანათები', 3, 0, 9, 39, moon]]
    .forEach(([b, n, cat, qs, qw, cost, price, img]) => put('catalog', b, { b, n, cat, q: qs, qs, qw, min: 2, cost, price, sold: 11, img, hidden: false, vat: 'დაუბეგრავი', countedAt: D1 }));
  put('catalog', '2007', Object.assign({}, docs.find(x => x.id === '2007').d, { sale: 39 }));
  // supplier orders and shipments
  const L = (n, sku, q, p, w) => ({ n, sku: sku || '', q, p, w: w || 0 });
  put('ships', 'o1', { kind: 'order', date: day(-34), supplier: 'Shenzhen Sample Lighting Co.', platform: 'Alibaba', ref: '20418-77', cur: 'USD', fx: 2.71, lines: [L('Moon lamp 15 cm', '2001', 60, 4.6, .4), L('Saturn chandelier, black', '2004', 6, 31, 2.2), L('Solar system 3D puzzle', '', 40, 3.1, .3)], fee: 14.3, shipFee: 22, shipId: 's1', paid: true, note: '' });
  put('ships', 'o2', { kind: 'order', date: day(-30), supplier: 'Sample Optics Factory', platform: '1688', ref: 'FO-5521', cur: 'CNY', fx: .38, lines: [L('Telescope 70/400', '2002', 20, 210, 3)], fee: 0, shipFee: 60, shipId: 's1', note: '' });
  put('ships', 'o3', { kind: 'order', date: day(-6), supplier: 'Sample Gifts Ltd', platform: 'Alibaba', ref: 'G-118', cur: 'USD', fx: 2.71, lines: [L('Cosmonaut projector', '2006', 50, 8.4, .5)], fee: 0, shipFee: 0, shipId: '', note: '' });
  put('ships', 'o4', { kind: 'order', date: day(-6), supplier: 'Sample Gifts Ltd', platform: 'Alibaba', ref: 'G-118', cur: 'USD', fx: 2.71, lines: [L('Planet keychain set', '', 100, .7, .05)], fee: 0, shipFee: 0, shipId: '', note: '' });
  put('ships', 'o5', { kind: 'order', date: day(-80), supplier: 'Sample Toys', platform: 'Alibaba', ref: 'T-9', cur: 'USD', fx: 2.7, lines: [L('Wooden planets', '2007', 25, 5.5, .6), L('Night light, moon', '', 30, 3.2, .2)], fee: 0, shipFee: 0, shipId: 's2', paid: true });
  put('ships', 's1', { forwarder: 'Sample Cargo', mode: 'air', origin: 'China', track: '', date: day(-13), shippedAt: day(-13), status: 'transit', arrivedAt: '', kg: '', freight: 480, freightCur: 'USD', freightFx: 2.71, customs: 0, vat: 312.4, local: 60, other: 0, basis: 'auto', personal: false, note: '' });
  put('ships', 's2', { forwarder: 'Sample Cargo', mode: 'air', origin: 'China', track: 'SC-20417', date: day(-60), shippedAt: day(-52), customsAt: day(-42), arrivedAt: day(-41), status: 'arrived', kg: 38, freight: 260, freightCur: 'USD', freightFx: 2.7, customs: 25, vat: 180, local: 40, other: 15, basis: 'weight' });
  put('ships', 's3', { forwarder: 'Sample Freight', mode: 'land', origin: 'Turkey', date: day(-20), status: 'collecting', freightCur: 'USD', freightFx: 2.71 });
  // expenses
  const tx = (id, d) => put('tx', id, Object.assign({ month: d.date.slice(0, 7), account: 'bog', cur: 'GEL', source: 'manual', note: '' }, d));
  tx('t1', { date: day(-33), cat: 'goods_import', gel: 1650, vendor: 'Shenzhen Sample Lighting Co.', cur: 'USD', orig: 608, fx: 2.7138, orderId: 'o1', receipt: 'receipt-608.pdf' });
  tx('t2', { date: day(-5), cat: 'goods_import', gel: 1140, vendor: 'ALIBABA.COM SINGAPORE', note: 'ბარათით გადახდა' });
  tx('t3', { date: day(-12), cat: 'freight', gel: 1300, vendor: 'Sample Cargo', account: 'tbc' });
  tx('t4', { date: day(-2), cat: 'packaging', gel: 100, vendor: 'ქაღალდის პარკები', account: 'cash' });
  tx('t5', { date: day(-1), cat: 'ads', gel: 240, vendor: 'Facebook' });
  // sales
  const ln = (b, n, q, p, d) => ({ b, n, q, p, d: d || 0 });
  const pos = (id, d) => put('pos', id, Object.assign({ id, status: 'ok', shift: null, receipt: false, change: 0, disc: 0, note: '', user: { id: 'u1', name: 'კონსულტანტი' } }, d));
  pos('p1', { src: 'mars', ch: 'delivery', no: 601, at: at(0, 12), day: day(0), lines: [ln('2002', 'ტელესკოპი 70/400 შტატივით', 1, 355), ln('2001', 'მთვარის სანათი 15 სმ', 2, 39)], sub: 433, ship: 7, total: 440, cash: 440, pay: 'cod', paid: false, note: 'დარეკეთ მიტანამდე ერთი საათით ადრე', dl: { name: 'ნიმუში კლიენტი', phone: '555000111', addr: 'თბილისი, ნიმუშის ქუჩა 12, ბინა 34', fee: 7, st: 'ready', log: [{ st: 'new', at: at(0, 11), by: 'Mars' }, { st: 'ready', at: at(0, 12), by: 'კონსულტანტი' }] }, comments: [{ at: at(0, 12), by: 'კონსულტანტი', t: 'შეფუთულია, კურიერი 5-ზე მოვა' }] });
  pos('p2', { ch: 'shop', no: 602, at: at(0, 10), day: day(0), lines: [ln('2005', 'ვარსკვლავური რუკა A3', 1, 55), ln('2006', 'Cosmonaut Projector', 1, 65, 5)], sub: 115, total: 115, cash: 120, change: 5, pay: 'cash', paid: true });
  pos('p3', { src: 'mars', ch: 'wolt', no: 603, at: at(-1, 17), day: day(-1), lines: [ln('2004', 'სატურნის ჭაღი', 1, 240)], sub: 240, total: 240, cash: 240, pay: 'wolt', paid: true });
  pos('p4', { ch: 'shop', no: 604, at: at(-1, 15), day: day(-1), lines: [ln('2001', 'მთვარის სანათი 15 სმ', 1, 39)], sub: 39, total: 39, pay: 'pos', status: 'void', voidWhy: 'ორჯერ ჩაიწერა', voidBy: { name: 'კონსულტანტი' }, voidAt: at(-1, 16) });
  pos('p5', { src: 'mars', ch: 'delivery', no: 605, at: at(-2, 14), day: day(-2), lines: [ln(null, 'პლანეტების ბრელოკი', 3, 12), ln('2005', 'ვარსკვლავური რუკა A3', 1, 55)], sub: 91, ship: 10, total: 101, cash: 101, pay: 'bog', paid: true, dl: { name: 'ნიმუში კლიენტი', phone: '555000111', addr: 'ქუთაისი, ნიმუშის ქუჩა 5', fee: 10, st: 'done', log: [] } });
  pos('p6', { ch: 'shop', no: 606, at: at(0, 9), day: day(0), shift: 'k1', lines: [ln('2003', 'ტელესკოპი 80/600', 1, 500)], sub: 500, total: 500, cash: 350, pay: 'split', parts: { cash: 350, personal: 150 }, paid: true });
  // corporate, loan, personal
  put('corp', 'c1', { day: day(-5), at: at(-5), client: { name: 'შპს ნიმუში კომპანია', tin: '400000000' }, invoice: 'INV-0012', due: day(6), sup: 'Sample Supplier', note: 'მიტანა ოფისში', lines: [{ b: null, n: 'პროექტორი დინამიკით', q: 60, p: 75, c: 38.33, from: 'buy' }, { b: '2006', n: 'Cosmonaut Projector', q: 10, p: 55, from: 'wh' }], total: 5050, paid: false, pay: 'pending', status: 'ok', stocked: { 'wh|2006': 10 } });
  put('loan', 'l1', { date: day(-9), kind: 'spend', pot: 'tbc', purpose: 'dev', gel: 1200, what: 'ნიმუში დეველოპერი', note: '' });
  put('nw', 'w1', { kind: 'recv', name: 'ნიმუში მოვალე', amount: 850, cur: 'GEL', due: day(20), note: '' });
  put('nw', 'w2', { kind: 'biz', name: 'ნიმუში ბიზნესი', amount: 120000, cur: 'USD', share: 60, note: '' });
  // register shift, a receipt of goods, a store check
  put('shift', 'k1', { id: 'k1', user: { id: 'u1', name: 'კონსულტანტი' }, device: 'd', day: day(0), openedAt: at(0, 11), openCash: 70, moves: [], closedAt: null });
  put('shift', 'r1', { id: 'r1', kind: 'receive', at: at(-1, 12), from: 'wh', user: { id: 'u1', name: 'კონსულტანტი' }, status: 'ok', lines: [{ b: '2001', n: 'მთვარის სანათი 15 სმ', q: 12, s: 2, w: 34 }, { b: '2003', n: 'ტელესკოპი 80/600 დიდი შტატივით და ორი ოკულარით', q: 1, s: 0, w: 7 }] });
  put('shift', 'n1', { id: 'n1', kind: 'count', user: { id: 'u1', name: 'კონსულტანტი' }, day: day(-3), startedAt: at(-3, 12), finishedAt: at(-3, 15), finishedBy: 'კონსულტანტი', items: ['2001', '2002', '2003', '2005'], lines: { 2001: { q: 13, e: 14, t: at(-3, 13), u: 'კონსულტანტი' }, 2002: { q: 3, e: 3, t: at(-3, 13), u: 'კონსულტანტი' }, 2005: { q: 42, e: 40, t: at(-3, 14), u: 'კონსულტანტი' } } });
  put('rem', 'm1', { kind: 'own', t: 'დაურეკე გადამზიდს', note: 'ტვირთის თარიღი', at: day(1) + 'T12:00', rep: '' });
  put('cfg', 'main', { fx: 2.71, regFrom: day(-40).slice(0, 7), whCount: { startedAt: at(-1, 10) }, pos: { users: [{ id: 'u1', name: 'კონსულტანტი', pin: '' }, { id: 'u2', name: 'მენეჯერი', pin: '', admin: true }] } });

  const PACK = "{title:'sample.xlsx',ships:[{id:'zs1',forwarder:'Sample Cargo',origin:'China',date:'" + day(-13) + "',status:'transit'}],orders:[{id:'zo1',supplier:'Sample Gifts Ltd',date:'" + day(-6) + "',ref:'G-118',cur:'USD',fx:2.7,shipId:'zs1',lines:[{n:'Cosmonaut projector',q:50,p:8.4}]}]}";
  // [key, what it is, how to open it]. '#main' windows are forms on a page.
  const mars = [
    ['ship', 'ტვირთი · რედაქტირება', "shipModal('s1')"], ['shipNew', 'ტვირთი · ახალი', 'shipModal()'], ['order', 'მომწოდებლის შეკვეთა', "orderModal('o1')"], ['orderNew', 'მომწოდებლის ახალი შეკვეთა', 'orderModal(null)'],
    ['addOrders', 'შეკვეთების დამატება ტვირთში', "addOrdersModal('s1')"], ['put', 'ტვირთში გაერთიანება', "putModal(['o3','o4'])"], ['merge', 'ერთ შეკვეთად გაერთიანება', "mergeModal(['o3','o4'])"], ['pack', 'იმპორტის ჩატვირთვა', 'packModal(' + PACK + ')'],
    ['payOrder', 'გადახდა · შეკვეთა', "payModal({orderId:'o1'})"], ['payShip', 'გადახდა · ტვირთი', "payModal({shipId:'s1'})"], ['linkOrder', 'ბანკის გადახდის მიბმა', "linkModal({orderId:'o2'})"], ['linkShip', 'ბანკის გადახდის მიბმა · ტვირთი', "linkModal({shipId:'s1'})"],
    ['stock', 'ტვირთი მარაგში', "stockShipModal('s2')"], ['wayLink', 'პროდუქტთან დაკავშირება', "wayLinkModal({sku:'2001',item:'Moon lamp 15 cm',qty:60,land:700,refs:[{}]})"], ['wayLink0', 'დაუკავშირებელი', "wayLinkModal({sku:'',item:'Solar system puzzle',qty:40,land:500,refs:[{},{}]})"],
    ['orderView', 'შეკვეთის დეტალები', "orderView('p1')"], ['orderEdit', 'შეკვეთის რედაქტირება', "custOrderModal('p1')"], ['orderSplit', 'შეკვეთა · ნაღდი + გადარიცხვა', "custOrderModal('p6')"], ['orderVoid', 'შეკვეთის გაუქმება', "orderVoid('p1')"], ['receipt', 'ქვითარი', "storeOrderModal('p2')"], ['receiptVoid', 'გაუქმებული ქვითარი', "storeOrderModal('p4')"],
    ['customer', 'კლიენტი', "custModal('555000111')"], ['linkOld', 'ხაზების დაკავშირება', 'linkOldModal()'], ['sale', 'შეკვეთა ცხრილიდან', "saleModal([...S.sales.keys()].sort().pop()+':0')"],
    ['prod', 'პროდუქტი', "prodView('2007')"], ['prodEdit', 'პროდუქტის რედაქტირება', "catEditModal('2002')"], ['prodNew', 'ახალი პროდუქტი', 'catEditModal(null)'], ['prodPic', 'სურათის არჩევა', "catPickModal('2006')"], ['dup', 'დუბლიკატები', 'dupModal()'],
    ['corp', 'კორპორატიული', "cpView('c1')"], ['corpEdit', 'კორპორატიული · რედაქტირება', "cpForm('c1')"], ['loan', 'სესხი', "loanModal('l1')"], ['nwRecv', 'პირადი აქტივი · დებიტორი', "nwModal('w1')"], ['nwBiz', 'პირადი აქტივი · ბიზნესი', "nwModal('w2')"],
    ['recv', 'მიღება', "rvModal('r1')"], ['recvEdit', 'მიღების რედაქტირება', "rvEdit('r1')"], ['check', 'აღწერა', "rcModal('n1')"], ['count', 'დათვლა', "wcSheet('2003')"], ['countEnd', 'დათვლის დასრულება', 'wcFinishModal()'],
    ['rem', 'შეხსენება', "remForm('m1')"], ['remStock', 'მარაგის შეხსენება', "remStock({t:'მარაგი მთავრდება',list:['2003','2007']})"], ['plan', 'თვის გეგმა', "remAct('rm_plan',document.createElement('button'))"], ['optimo', 'Optimo ფაილი', "opPreview([{kind:'stock',file:'stock.xlsx',items:[['1','a','b',3,1,10,20,'']]},{kind:'sales',file:'sales.xlsx',from:'2026-11-01',to:'2026-11-30',rows:[['1','a',3,10,60,0]]}],[])"],
    ['pay', 'გადახდის მეთოდები', "actDeep('pay')"], ['items', 'გაყიდვადი', "actDeep('items')"], ['cats', 'ხარჯი კატეგორიებით', "actDeep('cats')"], ['cal', 'კალენდარი', "actDeep('cal')"],
    ['search', 'ძებნა', "openSearch('მთვარ')"], ['add', 'დამატება', 'openActions()'], ['dates', 'თარიღის არჩევა', "S.view!=='overview'?go('overview'):0;setTimeout(openPicker,150)"],
    ['ofNew', 'ახალი შეკვეთა (გვერდი)', "S.of=ofNew({phone:'555000111',name:'ნიმუში კლიენტი',addr:'თბილისი, ნიმუშის ქუჩა 12',lines:[{b:'2002',n:'ტელესკოპი 70/400 შტატივით',q:1,p:355},{b:null,n:'პლანეტების ბრელოკი',q:2,p:12}]});S.ord.tab='new';go('orders')", '#main'], ['expense', 'ხარჯი (გვერდი)', "S.draft=null;go('add')", '#main'],
  ];
  const OC = "P.shift.set('n2',{id:'n2',kind:'count',device:'d',user:P.user,day:today(),startedAt:new Date().toISOString(),items:['2001','2002','2003'],lines:{2001:{q:13,e:14,t:new Date().toISOString(),u:'კონსულტანტი'}}});";
  // the same for the till (app=store)
  const store = [
    ['fn', 'ფუნქციები', 'funcMenu()'], ['edit', 'შეკვეთის რედაქტირება', "dlEditModal(P.pos.get('p1'))"], ['prod', 'პროდუქტის რედაქტირება', "adminEdit('2002')"], ['cm', 'კომენტარი', "cmModal('p1')"],
    ['payOne', 'გადახდა', "P.cart.lines=[{b:'2003',n:'ტელესკოპი',q:1,p:500,d:0}];act('pay')", 1], ['paySplit', 'გადახდა · ნაღდი + სხვა', "P.cart.lines=[{b:'2003',n:'ტელესკოპი',q:1,p:500,d:0}];act('pay');act('splitOn');P.pay.cash='350';P.pay.splitCard='personal';render()", 1], ['paySplit0', 'გადახდა · არჩევამდე', "P.cart.lines=[{b:'2003',n:'ტელესკოპი',q:1,p:500,d:0}];act('pay');act('splitOn');P.pay.cash='350';render()", 1],
    ['void', 'შეკვეთის გაუქმება', "dlAct('dlVoid',{dataset:{id:'p1'}})"],
    ['pic', 'პროდუქტის სურათი', "prodPicModal(P.pos.get('p1'),1)"], ['hist', 'ისტორია', 'history()'], ['rec', 'ქვითარი', "orderView('p2')"], ['open', 'ცვლის დაწყება', 'shiftOpenModal()'],
    ['close', 'ცვლის დასრულება', 'shiftCloseModal(true,true)'], ['closeOrd', 'ღია შეკვეთები', 'shiftCloseModal(true,false)'], ['report', 'ცვლის ნავაჭრი', 'shiftReport()'], ['cash', 'თანხის გაცემა', "cashMove('out')"],
    ['stale', 'წინა ცვლა', "staleShiftModal(P.shift.get('k1'),false)"], ['unfin', 'დაუსრულებელი', 'unfinishedPop(openOrders())'], ['sug', 'შეთავაზებები', 'suggestPop(items().slice(0,4))'],
    ['count', 'დათვლა', OC + "countModal('2002')"], ['countRes', 'დათვლა · შედეგი', OC + "countModal('2002');cmEntry('9');cmSave()"], ['countEnd', 'აღწერის დასრულება', OC + 'countFinishModal()'], ['countHist', 'წინა აღწერები', 'countHistory()'],
    ['rcvQ', 'მიღება · რაოდენობა', "P.rcv.lines=[{b:'2001',n:'მთვარის სანათი',q:4}];rcvQtyModal(0)"], ['rcvOk', 'მიღების დადასტურება', "P.rcv.from='wh';P.rcv.lines=[{b:'2001',n:'მთვარის სანათი',q:4}];rcvConfirm()"], ['rcvHist', 'წინა მიღებები', 'rcvHistory()'], ['rcvView', 'მიღება', "rcvView('r1')"],
  ];
  root.MARS_PREVIEW = { docs, mars, store, day };
})(typeof window !== 'undefined' ? window : globalThis);
