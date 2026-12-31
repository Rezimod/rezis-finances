// What the owner should be reminded about, worked out from the Mars records.
// Loaded by Mars (window.MarsRem) and by the notification sender in push/api, so both always agree.
// Contains no business data. Times are Tbilisi (UTC+4, no daylight saving).
(function (root) {
  const DAY = 864e5, TZ = 4 * 36e5;
  const num = v => +v || 0;
  const tb = at => new Date(at + TZ).toISOString();          // Tbilisi wall clock as an ISO string
  const add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
  const gap = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY);
  const monthLater = (d, n) => { const [y, m, x] = d.split('-').map(Number); const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)); return new Date(Date.UTC(y, m - 1 + n, Math.min(x, last.getUTCDate()))).toISOString().slice(0, 10); };
  const gel = n => Math.round(num(n)).toLocaleString('en-US') + ' ₾';
  const KA = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
  const dKa = d => +d.slice(8, 10) + ' ' + KA[+d.slice(5, 7) - 1].slice(0, 3);
  const inDays = n => n < 0 ? 'ვადა გავიდა ' + -n + ' დღის წინ' : n === 0 ? 'დღეს' : n === 1 ? 'ხვალ' : n + ' დღეში';
  const names = (list, n = 3) => list.slice(0, n).join(', ') + (list.length > n ? ' +' + (list.length - n) : '');

  const GROUPS = [['own', 'ჩემი შეხსენებები'], ['orders', 'შეკვეთები'], ['shop', 'მაღაზია და სალარო'], ['money', 'ფული და გადასახადები'], ['import', 'იმპორტი'], ['stock', 'მარაგი და ფასები']];
  const REPEAT = [['', 'ერთხელ'], ['day', 'ყოველდღე'], ['week', 'ყოველკვირა'], ['month', 'ყოველთვე']];

  const val = m => [...m.values()].filter(Boolean);
  const orderDay = o => o.day || String(o.at || '').slice(0, 10);
  const live = o => o.lines && o.status !== 'void';
  const who = o => ((o.dl || o.cust || {}).name) || (o.no ? '№' + o.no : 'შეკვეთა');
  const real = s => !s.kind && s.openedAt;

  // Same count as availQ() in Mars: store since the last count, plus the warehouse since it was set.
  function availability(D) {
    const sales = new Map(), recv = new Map(), put = (m, b, x) => (m.get(b) || m.set(b, []).get(b)).push(x);
    val(D.pos).filter(live).forEach(o => o.lines.forEach(l => put(sales, String(l.b), { at: String(o.at || ''), day: o.day || '', q: num(l.q) })));
    val(D.shift).filter(r => r.kind === 'receive' && r.status !== 'void' && Array.isArray(r.lines)).forEach(r => { const at = String(r.at || ''), day = at ? tb(Date.parse(at)).slice(0, 10) : ''; r.lines.forEach(l => put(recv, String(l.b), { at, day, wh: r.from === 'wh', q: Math.max(0, num(l.q)) })); });
    const sum = (L, since, ok) => (L || []).reduce((a, x) => (ok && !ok(x)) || (since && (since.length > 10 ? x.at < since : x.day < since)) ? a : a + x.q, 0);
    return x => {
      const b = String(x.b), c = String(x.countedAt || ''), w = [String(x.qwT || ''), String(x.qwAt || '')].sort().pop();
      return (x.qs != null ? num(x.qs) : num(x.q)) - sum(sales.get(b), c) + sum(recv.get(b), c) + num(x.qw) - sum(recv.get(b), w, r => r.wh);
    };
  }

  // Couriers barely run over New Year, so Dec 31 to Jan 7 never makes an order late.
  const holiday = d => d.slice(5) === '12-31' || (d.slice(5, 7) === '01' && +d.slice(8) <= 7);
  const waited = (from, to) => { let n = 0; for (let d = add(from, 1); d <= to && n < 400; d = add(d, 1)) if (!holiday(d)) n++; return n; };

  // A delivery day agreed with the customer, read from the order's note ("მიტანა 9 იანვარს", "delivery 9 Jan"): the last such
  // day named that is still ahead.
  const MON = [['იანვ', 'jan'], ['თებ', 'feb'], ['მარტ', 'mar'], ['აპრ', 'apr'], ['მაის', 'may'], ['ივნ', 'jun'], ['ივლ', 'jul'], ['აგვ', 'aug'], ['სექტ', 'sep'], ['ოქტ', 'oct'], ['ნოემ', 'nov'], ['დეკ', 'dec']];
  function agreedDay(o, today) {
    const t = [o.note, (o.dl || {}).note].concat((o.comments || []).map(c => c.t)).filter(Boolean).join(' \n ').toLowerCase();
    let best = '';
    for (const x of t.matchAll(/(\d{1,2})\s*[-–]?\s*(?:ში|ს)?\s*(იანვ|თებ|მარტ|აპრ|მაის|ივნ|ივლ|აგვ|სექტ|ოქტ|ნოემ|დეკ|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/g)) {
      const dd = +x[1], mm = MON.findIndex(p => p.includes(x[2])); if (dd < 1 || dd > 31) continue;
      let y = +orderDay(o).slice(0, 4); let d = y + '-' + String(mm + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
      if (d < orderDay(o) && gap(d, orderDay(o)) > 180) d = (y + 1) + d.slice(4);
      if (d > today && gap(today, d) <= 60 && d > best) best = d;
    }
    return best;
  }

  // Products already ordered or on the way, so a sold-out one needs no new order.
  function onTheWay(D, today) {
    const m = new Map(), into = new Map(); val(D.catalog).forEach(x => (x.merged || []).forEach(b => into.set(String(b), String(x.b))));
    val(D.ships).forEach(s => {
      if (s.personal) return;
      const ship = s.kind === 'order' && s.shipId ? D.ships.get(String(s.shipId)) : null, at = ship || s;
      if (at.stocked || at.status === 'arrived') return;
      if (s.kind === 'order' && !ship && !(s.date && gap(s.date, today) <= 120)) return;
      const L = s.kind === 'order' ? s.lines || [] : [{ sku: s.sku, q: s.qty }];
      L.forEach(l => { const b = String(l.sku || ''); if (b && num(l.q) > 0) { const k = into.get(b) || b; m.set(k, (m.get(k) || 0) + num(l.q)); } });
    });
    return m;
  }

  // Orders sorted by what is left to do with each. An order is in one group only, and in none once it is finished.
  function orderWork(D, now) {
    const today = tb(now).slice(0, 10), W = { pack: [], planned: [], back: [], courier: [], onway: [], packed: [], pickup: [], pay: [] };
    val(D.pos).filter(live).forEach(o => {
      const st = (o.dl || {}).st, d = orderDay(o);
      // Paid and to be collected in the shop: the customer comes for it, nothing to send or chase
      if ((st === 'new' || st === 'ready') && o.dl.pick && o.paid !== false) { W.pickup.push({ o, n: waited(d, today) }); return; }
      if (st === 'new') { const at = agreedDay(o, today); if (at && gap(today, at) > 1) W.planned.push({ o, at }); else W.pack.push({ o, n: waited(d, today) }); return; }
      if (st === 'out') {
        const last = (o.comments || [])[(o.comments || []).length - 1], log = ((o.dl || {}).log || []).filter(x => x.st === 'out').pop();
        const since = log && log.at ? tb(Date.parse(log.at)).slice(0, 10) : d, n = waited(since, today);
        if (last && /გააუქმ|გაუქმ|უკან|დაბრუნ/.test(last.t || '')) W.back.push({ o, n }); else (n > 3 ? W.courier : W.onway).push({ o, n });
        return;
      }
      if (st === 'ready') { W.packed.push({ o, n: waited(d, today) }); return; }
      // Delivered, or sold with nothing to deliver, and the money is still out
      if (o.paid === false && (st === 'done' || waited(d, today) >= 3)) W.pay.push({ o, n: waited(d, today) });
    });
    Object.values(W).forEach(L => L.sort((a, b) => orderDay(a.o).localeCompare(orderDay(b.o)) || num(a.o.no) - num(b.o.no)));
    return W;
  }

  // Every reminder that is true at `now`. `info` is only good to know: it is shown apart and never counted as something to do. {k: stable id, g: group, lvl: bad|warn|info, t, s, go, id, push: tell at once, done: can be ticked off}
  function auto(D, now) {
    const clock = tb(now), today = clock.slice(0, 10), hm = clock.slice(11, 16), month = today.slice(0, 7), dom = +today.slice(8);
    const out = [], say = (g, k, lvl, t, s, x) => out.push({ g, k, lvl, t, s: s || '', ...x });
    const cfg = D.cfg || {};

    const orders = val(D.pos).filter(live), W = orderWork(D, now), sum = L => L.reduce((a, x) => a + num(x.o.total), 0);
    const ref = o => who(o) + (o.no && who(o) !== '№' + o.no ? ' №' + o.no : ''), dd = n => n + ' დღე';
    const go = (L, t) => L.length === 1 ? { go: 'order', id: L[0].o.id } : { go: 'orders', ids: L.map(x => x.o.id), label: t };
    const put = (k, lvl, L, t, s) => { if (L.length) say('orders', k, lvl, t, s, go(L, t)); };
    put('orders.pay', 'bad', W.pay, gel(sum(W.pay)) + ' ასაღებია', W.pay.length + ' მიტანილი შეკვეთა · ' + names(W.pay.map(x => ref(x.o) + ' ' + gel(x.o.total))));
    put('orders.pack', W.pack.some(x => x.n > 2) ? 'bad' : 'warn', W.pack, W.pack.length + ' შეკვეთა შესაფუთია', gel(sum(W.pack)) + ' · ' + names(W.pack.map(x => ref(x.o))));
    put('orders.late', 'warn', W.courier, W.courier.length + ' შეკვეთა დიდხანს არის კურიერთან', 'შეამოწმე, მივიდა თუ არა · ' + names(W.courier.map(x => ref(x.o) + ' (' + dd(x.n) + ')')));
    put('orders.back', 'warn', W.back, W.back.length + ' გაუქმებული შეკვეთა კურიერთანაა', 'უკან უნდა დაბრუნდეს · ' + names(W.back.map(x => ref(x.o))));
    put('orders.planned', 'info', W.planned, W.planned.length + ' შეკვეთა დათქმულ დღეს ელოდება', names(W.planned.map(x => ref(x.o) + ' (' + dKa(x.at) + ')')));
    put('orders.onway', 'info', W.onway, W.onway.length + ' შეკვეთა კურიერთანაა', names(W.onway.map(x => ref(x.o))));
    put('orders.pickup', 'info', W.pickup, W.pickup.length + ' გადახდილ შეკვეთას მაღაზიიდან წაიღებენ', names(W.pickup.map(x => ref(x.o))));
    // A comment is news about an order: it goes once the order is finished or somebody has moved the order on since.
    orders.forEach(o => { const c = (o.comments || [])[(o.comments || []).length - 1], dl = o.dl || {}; if (!c || c.by === 'Mars' || now - Date.parse(c.at) >= 2 * DAY || !dl.st || dl.st === 'done' || (dl.log || []).some(x => x.at > c.at)) return;
      say('orders', 'comment.' + o.id + '.' + c.at, 'info', 'კომენტარი: ' + who(o), (c.by ? c.by + ': ' : '') + c.t, { go: 'order', id: o.id, push: true, done: true }); });

    const shifts = val(D.shift).filter(real);
    if (!/^01-0[12]$/.test(today.slice(5)) && hm >= '11:30' && hm < '20:30' && !shifts.some(s => s.day === today)) say('shop', 'shift.open.' + today, 'bad', 'მაღაზიაში ცვლა არ გახსნილა', 'ცვლა 11:00-ზე უნდა დაწყებულიყო', { go: 'store', push: true, done: true });
    shifts.filter(s => !s.closedAt && s.day <= today && gap(s.day, today) <= 7 && (s.day < today || hm >= '21:00')).forEach(s => say('shop', 'shift.close.' + s.id, 'bad', 'ცვლა არ დახურულა', ((s.user || {}).name || 'სალარო') + ' · ' + dKa(s.day), { go: 'store', push: true, done: true }));
    shifts.filter(s => s.closedAt && s.expected != null && now - Date.parse(s.closedAt) < 2 * DAY && Math.abs(num(s.closeCash) - num(s.expected)) >= 1).forEach(s => { const d = num(s.closeCash) - num(s.expected); say('shop', 'cash.' + s.id, Math.abs(d) >= 20 ? 'bad' : 'info', 'სალაროში ' + (d > 0 ? 'ზედმეტია ' : 'აკლია ') + gel(Math.abs(d)), ((s.user || {}).name || '') + ' · ' + dKa(s.day) + (s.diffNote ? ' · ' + s.diffNote : ''), { go: 'store', push: true, done: true }); });

    const tx = val(D.tx);
    if (dom >= 10 && dom <= 15) say('money', 'tax.' + month, dom >= 14 ? 'bad' : 'warn', 'დეკლარაცია და დღგ — 15-მდე', inDays(15 - dom) + ' · დღგ, საშემოსავლო, საპენსიო', { go: 'expenses', done: true });
    const rent = (cfg.fixed || []).find(f => f.cat === 'rent' && (!f.from || f.from <= month));
    if (rent && dom >= 8 && !tx.some(t => t.cat === 'rent' && (t.date || '').startsWith(month))) say('money', 'rent.' + month, dom > 10 ? 'bad' : 'warn', 'ქირა ' + gel(rent.gel) + ' — გადახდა არ ჩანს', KA[+month.slice(5) - 1] + ' · თუ გადახდილია, ჩაწერე ხარჯებში', { go: 'expenses', done: true });
    const repay = val(D.loan).filter(e => e.kind === 'repay' && e.date), lastR = repay.map(e => e.date).sort().pop();
    if (lastR) { const next = monthLater(lastR, 1), n = gap(today, next); if (n <= 5) say('money', 'loan.' + next, n <= 1 ? 'bad' : 'warn', 'სესხის გადახდა — ' + dKa(next), inDays(n) + ' · ბოლოს იყო ' + gel(repay.filter(e => e.date === lastR).reduce((a, e) => a + num(e.gel), 0)), { go: 'loan', done: true }); }
    const asOf = ['bog', 'tbc'].map(a => (cfg.balances || {})[a]).filter(b => b && b.asOf).map(b => b.asOf).sort()[0];
    if (asOf && gap(asOf, today) >= 10) say('money', 'bank.stale', gap(asOf, today) >= 20 ? 'bad' : 'warn', 'ბანკის ნაშთი ' + gap(asOf, today) + ' დღისაა', 'ბოლოს ' + dKa(asOf) + '. ატვირთე ამონაწერი, რომ თანხები ზუსტი იყოს', { go: 'bank' });
    val(D.corp).filter(o => live(o) && !o.paid).forEach(o => { const due = o.due || add(o.day, 5), n = gap(today, due); if (n <= 3) say('money', 'corp.' + o.id, n < 0 ? 'bad' : 'warn', ((o.client || {}).name || 'კომპანია') + ' — ' + gel(o.total) + ' ასაღებია', (o.due ? 'ვადა: ' + inDays(n) : gap(o.day, today) + ' დღეა გადაუხდელი') + (o.invoice ? ' · ' + o.invoice : ''), { go: 'corp', id: o.id }); });
    val(D.nw).filter(x => x.kind === 'recv' && x.due && gap(today, x.due) <= 3).forEach(x => say('money', 'recv.' + x.id + '.' + x.due, 'warn', (x.name || 'ვალი') + ' — დასაბრუნებელია', inDays(gap(today, x.due)), { go: 'worth', done: true }));

    const ships = val(D.ships).filter(s => s.kind !== 'order' && !s.personal);
    const eta = s => { if (s.eta) return s.eta; if (!s.shippedAt || !s.forwarder) return ''; const same = t => String(t.forwarder || '').trim().toLowerCase() === String(s.forwarder).trim().toLowerCase();
      const trips = m => ships.filter(t => t.status === 'arrived' && t.shippedAt && t.arrivedAt && same(t) && (!m || !t.mode || t.mode === m)).map(t => gap(t.shippedAt, t.arrivedAt)).filter(n => n >= 0 && n < 200).sort((a, b) => a - b);
      const L = trips(s.mode).length ? trips(s.mode) : trips(''); return L.length ? add(s.shippedAt, L[Math.floor(L.length / 2)]) : ''; };
    ships.filter(s => s.status === 'transit' || s.status === 'customs').forEach(s => { const e = eta(s), n = e ? gap(today, e) : null, w = s.shippedAt ? gap(s.shippedAt, today) : 0;
      if (s.status === 'customs') say('import', 'ship.' + s.id + '.customs', 'warn', (s.forwarder || 'ტვირთი') + ' — საბაჟოზეა', w ? w + ' დღეა გზაში' : '', { go: 'ship', id: s.id });
      else if (n != null && n <= 2) say('import', 'ship.' + s.id, n < 0 ? 'bad' : 'warn', (s.forwarder || 'ტვირთი') + (n < 0 ? ' — აგვიანებს' : ' — ჩამოდის'), 'მოსალოდნელი: ' + (s.eta ? '' : '~') + dKa(e) + ' · ' + w + ' დღეა გზაში', { go: 'ship', id: s.id });
      else if (n == null && w >= 21) say('import', 'ship.' + s.id, 'warn', (s.forwarder || 'ტვირთი') + ' — ' + w + ' დღეა გზაში', 'მიუთითე ჩამოსვლის თარიღი', { go: 'ship', id: s.id }); });
    ships.filter(s => s.status === 'arrived' && !s.stocked && s.arrivedAt && gap(s.arrivedAt, today) <= 30 && gap(s.arrivedAt, today) >= 0).forEach(s => say('import', 'stockin.' + s.id, 'warn', (s.forwarder || s.item || 'ტვირთი') + ' — მარაგში არ არის აყვანილი', 'ჩამოვიდა ' + dKa(s.arrivedAt.slice(0, 10)), { go: 'ship', id: s.id }));

    const avail = availability(D), sold = new Map(), from = add(today, -30), gone = new Set((cfg.catalogDeleted || []).map(String));
    val(D.catalog).forEach(x => (x.merged || []).forEach(b => gone.add(String(b))));
    orders.filter(o => orderDay(o) > from).forEach(o => o.lines.forEach(l => { if (l.b) sold.set(String(l.b), (sold.get(String(l.b)) || 0) + num(l.q)); }));
    const best = val(D.catalog).filter(x => x.b && !x.mto && !x.hidden && !gone.has(String(x.b)) && (sold.get(String(x.b)) || 0) >= 3).map(x => ({ x, n: sold.get(String(x.b)), a: avail(x) })).sort((p, q) => q.n - p.n);
    const way = onTheWay(D, today), need = best.filter(p => !(way.get(String(p.x.b)) > 0)), none = need.filter(p => p.a <= 0), low = need.filter(p => p.a > 0 && p.a / (p.n / 30) < 7);
    const coming = best.filter(p => p.a <= 0 && way.get(String(p.x.b)) > 0);
    if (none.length) say('stock', 'stock.none', 'bad', none.length + ' გაყიდვადი პროდუქტი გათავდა და შეკვეთილი არ არის', names(none.map(p => p.x.n + ' (' + p.n + ' ც/თვე)')), { go: 'products', list: none.map(p => p.x.b) });
    if (low.length) say('stock', 'stock.low', 'warn', low.length + ' პროდუქტი ერთ კვირაში გათავდება', names(low.map(p => p.x.n + ' — დარჩა ' + p.a)), { go: 'products', list: low.map(p => p.x.b) });
    if (coming.length) say('stock', 'stock.coming', 'info', coming.length + ' გათავებული პროდუქტი უკვე შეკვეთილია', names(coming.map(p => p.x.n + ' — მოდის ' + way.get(String(p.x.b)))), { go: 'products', list: coming.map(p => p.x.b) });
    const blind = new Map(); let rev = 0;
    orders.filter(o => orderDay(o).startsWith(month)).forEach(o => o.lines.forEach(l => { const x = l.b && D.catalog.get(String(l.b)); if (l.b && !(num(l.q) * num(l.p) <= 0) && !(x && num(x.cost) > 0)) { blind.set(l.b || l.n, l.n); rev += num(l.q) * num(l.p); } }));
    if (blind.size) say('stock', 'cost.missing', 'info', blind.size + ' გაყიდულ პროდუქტს თვითღირებულება აკლია', gel(rev) + ' გაყიდვა მოგებაში შეფასებით ითვლება', { go: 'costs' });
    return out;
  }

  // The owner's own reminders: rem/<id> {kind:'own', t, note, at:'YYYY-MM-DDTHH:00' (Tbilisi), rep, doneAt}
  function nextAt(at, rep, now) {
    const clock = tb(now).slice(0, 16), h = at.slice(10); let d = at.slice(0, 10), n = 0;
    do { n++; d = rep === 'day' ? add(at.slice(0, 10), n) : rep === 'week' ? add(at.slice(0, 10), 7 * n) : monthLater(at.slice(0, 10), n); } while (d + h <= clock);
    return d + h;
  }
  const own = D => val(D.rem).filter(r => r.kind === 'own' && !r.doneAt && r.at).sort((a, b) => a.at.localeCompare(b.at));
  const dueOwn = (D, now) => own(D).filter(r => r.at <= tb(now).slice(0, 16)).map(r => ({ g: 'own', k: 'own.' + r.id + '.' + r.at, own: r.id, lvl: 'bad', t: r.t, s: dKa(r.at) + ', ' + r.at.slice(11) + (r.note ? ' · ' + r.note : ''), push: true }));

  const RANK = { bad: 0, warn: 1, info: 2 };
  function due(D, now) {
    const today = tb(now).slice(0, 10), snooze = (D.rem.get('snooze') || {}).map || {}, off = (D.rem.get('prefs') || {}).off || {};
    return dueOwn(D, now).concat(auto(D, now)).filter(r => !off[r.g] && !(snooze[r.k] > today)).sort((a, b) => RANK[a.lvl] - RANK[b.lvl] || (a.g === 'own' ? 0 : 1) - (b.g === 'own' ? 0 : 1));
  }

  // What to send now. `sent` = {id: ISO time}. One morning list, one evening result, and only urgent things in between.
  function messages(D, now, sent) {
    const clock = tb(now), today = clock.slice(0, 10), h = +clock.slice(11, 13), list = due(D, now), out = [];
    const n = list.filter(r => r.lvl !== 'info').length;
    const urgent = list.filter(r => r.push && !sent[r.k]);
    if (h >= 10 && h < 14 && !sent['am.' + today] && n) {
      const top = list.filter(r => r.lvl !== 'info');
      out.push({ ids: ['am.' + today].concat(urgent.map(r => r.k)), title: 'დღეს ' + n + ' საქმეა', body: top.slice(0, 4).map(r => '• ' + r.t).join('\n') + (n > 4 ? '\n+ კიდევ ' + (n - 4) : ''), badge: n });
    } else urgent.forEach(r => out.push({ ids: [r.k], title: r.t, body: r.s, badge: n }));
    if (h >= 21 && !sent['pm.' + today] && !((D.rem.get('prefs') || {}).off || {}).evening) {
      const of = d => val(D.pos).concat(val(D.corp)).filter(o => live(o) && o.day === d), T = of(today), Y = of(add(today, -1)), s = L => L.reduce((a, o) => a + num(o.total), 0);
      const pack = val(D.pos).filter(o => live(o) && o.dl && o.dl.st === 'new').length;
      out.push({ ids: ['pm.' + today], title: 'დღის გაყიდვები: ' + gel(s(T)), body: T.length + ' შეკვეთა · გუშინ ' + gel(s(Y)) + (pack ? '\n' + pack + ' შეკვეთა შესაფუთია' : ''), badge: n });
    }
    return out;
  }

  function fromDocs(docs) {
    const D = {}; ['pos', 'shift', 'catalog', 'tx', 'corp', 'loan', 'ships', 'nw', 'rem'].forEach(c => D[c] = new Map());
    docs.forEach(x => { if (x.c === 'cfg' && x.id === 'main') D.cfg = x.d; else if (D[x.c]) D[x.c].set(String(x.id), { id: String(x.id), ...x.d }); });
    return D;
  }
  root.MarsRem = { auto, due, orderWork, onTheWay, agreedDay, own, nextAt, messages, fromDocs, availability, GROUPS, REPEAT, tb, add, gap, dKa, inDays };
})(globalThis);
