/* 客戶、報價、收款、退貨：在庫存規則（stock.js）上面多管人和錢，一樣不碰畫面。
   客戶 { id, name, phone, days }：days 是出貨後幾天內要付，0 是當場收。
   報價單 { no, who, at, until, lines: [{ sku, q, price }], note, won, lost }：won 是成交後的訂單編號。
   訂單多了 who 客戶、quote 從哪張報價來、pays [{ at, how, amt }]（退錢記成負的）、backs [{ at, i, q, amt, cost, ok, why }]。
   平台訂單由平台收錢和退錢，這裡不記收款，只記貨。 */
import { Books, Stop, iso, open, total } from './stock.js?v=37e6a8eb';
const DAY = 864e5, whole = n => Number.isInteger(n) && n >= 0 && n <= 9999999, sum = (l, k) => (l || []).reduce((n, x) => n + x[k], 0);
export const paid = o => sum(o.pays, 'amt'), returned = o => sum(o.backs, 'amt'), byShop = o => o.from !== '平台';
/* 還要收多少；負的是要退給客人 */
export const owed = o => byShop(o) ? (o.void ? 0 : total(o) - returned(o)) - paid(o) : 0;
const apart = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export class Desk extends Books {
  blank() { return { ...super.blank(), people: [], quotes: [], n: { order: 1000, buy: 100, quote: 500, person: 0 } }; }
  person(id) { return this.s.people.find(p => p.id === id); }
  quote(no) { return this.s.quotes.find(q => q.no === no); }
  today() { return iso(this.now()); }

  /* 一張訂單的帳：back 要退錢、wait 還沒出貨所以還不用收、due 哪天前要付、late 晚了幾天；沒有欠就是 null */
  bill(o) {
    const amt = owed(o); if (!amt) return null; if (amt < 0) return { amt: -amt, back: true, late: 0 }; if (!o.done) return { amt, wait: true, late: 0 };
    const due = iso(o.done + (this.person(o.who)?.days || 0) * DAY); return { amt, due, late: Math.max(0, apart(due, this.today())) };
  }
  /* 該收和該退的，最急的在前 */
  bills() { return this.s.orders.map(o => ({ o, ...this.bill(o) })).filter(b => b.amt && !b.wait).sort((a, b) => !!b.back - !!a.back || (a.due < b.due ? -1 : a.due > b.due ? 1 : a.o.no - b.o.no)); }
  about(id) {
    const L = this.s.orders.filter(o => o.who === id), B = L.map(o => this.bill(o)).filter(b => b && !b.wait);
    return { orders: L, count: L.filter(o => !o.void).length, bought: L.filter(o => !o.void).reduce((n, o) => n + total(o) - returned(o), 0), owe: B.reduce((n, b) => n + (b.back ? -b.amt : b.amt), 0), late: Math.max(0, ...B.map(b => b.late)), last: Math.max(0, ...L.map(o => o.at)) };
  }

  /* 收款：一次收好幾張時從最早的開始沖，不能多收 */
  collect(nos, amt, how) {
    return this.change(() => {
      const L = nos.map(no => this.order(no)).filter(o => o && owed(o) > 0).sort((a, b) => (a.done || Infinity) - (b.done || Infinity) || a.no - b.no), most = L.reduce((n, o) => n + owed(o), 0);
      if (!L.length) throw new Stop('這筆已經收清了'); if (!whole(amt) || !amt) throw new Stop('收多少要填整數'); if (amt > most) throw new Stop(`最多收 NT$${most.toLocaleString('en-US')}，不能多收`); if (!how) throw new Stop('選一下怎麼付的');
      let left = amt, clear = 0; for (const o of L) { const x = Math.min(left, owed(o)); if (!x) break; (o.pays ||= []).push({ at: this.now(), how, amt: x }); left -= x; if (!owed(o)) clear++; } return { amt, clear, left: most - amt };
    });
  }
  refund(no, how) { return this.change(() => { const o = this.order(no), x = o ? owed(o) : 0; if (x >= 0) throw new Stop('這張沒有要退的錢'); o.pays.push({ at: this.now(), how, amt: x }); return { amt: -x }; }); }

  /* 退貨。ok 的放回櫃上，成本用當初出貨時的；有瑕疵的不放回去，成本就算賠掉。
     分幾次退也一樣：全部退完時，放回的成本剛好等於當初出去的 */
  putBack(o, { i, q, ok, why = '' }, at = this.now()) {
    const l = o.lines[i], left = l ? l.out - (l.back || 0) : 0; if (!whole(q) || !q) throw new Stop('件數要填整數'); if (q > left) throw new Stop(`${this.skus.get(l?.sku)?.name || '這個品項'}最多退 ${left} 件`);
    const out = this.s.moves.filter(m => m.why === 'out' && m.ref === o.no && m.i === i), A = -sum(out, 'amt'), before = sum((o.backs || []).filter(b => b.i === i), 'cost'), cost = Math.max(0, q === left && l.out === l.q ? A - before : Math.min(A - before, Math.round(A / l.out * q)));
    if (ok) this.post(l.sku, q, 'back', o.no, { amt: cost, at, i }); l.back = (l.back || 0) + q; (o.backs ||= []).push({ at, i, q, amt: q * l.price, cost, ok: !!ok, why });
  }
  takeBack(no, list) {
    return this.change(() => {
      const o = this.order(no), L = list.filter(x => x.q !== 0); if (!o || !L.length) throw new Stop('還沒填要退幾件'); const was = new Set(this.ready().map(x => x.no)), before = returned(o);
      for (const x of L) this.putBack(o, x); return { n: sum(L, 'q'), amt: returned(o) - before, owed: owed(o), freed: this.ready().filter(x => !was.has(x.no)).map(x => x.no) };
    });
  }

  /* 客戶資料；name 不能重複，才不會記錯帳 */
  put({ id, name, phone = '', days = 0 }) {
    name = String(name || '').trim(); if (!name) throw new Stop('客戶名稱要填'); if (this.s.people.some(p => p.name === name && p.id !== id)) throw new Stop(`已經有「${name}」這位客戶了`); if (!whole(days)) throw new Stop('付款天數要填整數');
    const p = id ? this.person(id) : { id: ++this.s.n.person }; if (!id) this.s.people.push(p); Object.assign(p, { name, phone: String(phone).trim(), days }); return p;
  }
  keep(p) { return this.change(() => ({ id: this.put(p).id })); }

  /* 訂單和報價單的品項：一樣品項、一樣單價的合併 */
  tidy(list) {
    const L = []; for (const { sku, q, price } of list) { if (!this.skus.has(sku)) throw new Stop('有品項找不到'); if (!whole(q) || !q || !whole(price)) throw new Stop(`${this.skus.get(sku).name}的件數和單價要填整數`); const same = L.find(x => x.sku === sku && x.price === price); if (same) same.q += q; else L.push({ sku, q, price }); }
    if (!L.length) throw new Stop('還沒加品項'); return L;
  }
  buyer(d) { if (d.fresh) return this.put(d.fresh); if (d.who) { const p = this.person(d.who); if (!p) throw new Stop('找不到這位客戶'); return p; } return null; }
  add(d) {
    const lines = this.tidy(d.lines).map(l => ({ ...l, out: 0 })), p = this.buyer(d), no = ++this.s.n.order;
    this.s.orders.push({ no, from: d.from, ref: '', at: this.now(), ...(p ? { who: p.id } : {}), name: p?.name || String(d.name || '').trim() || '現場客人', note: String(d.note || '').trim(), lines, ...(d.quote ? { quote: d.quote } : {}) }); return no;
  }
  sell(d) { return this.change(() => ({ no: this.add(d) })); }
  /* 改訂單：出過貨就不能改；平台的要在平台上改，兩邊才會一樣 */
  can(o) { return !!o && open(o) && byShop(o) && !o.lines.some(l => l.out); }
  amend(no, d) { return this.change(() => { const o = this.order(no); if (!this.can(o)) throw new Stop('這張訂單不能改了'); o.lines = this.tidy(d.lines).map(l => ({ ...l, out: 0 })); o.note = String(d.note || '').trim(); return { no }; }); }

  /* 報價：days 天內有效。成交就變成訂單，之後訂單怎麼改，報價單都留著原本的內容 */
  offer(d, no) {
    return this.change(s => {
      const lines = this.tidy(d.lines), p = this.buyer(d); if (!p) throw new Stop('報價單要選客戶'); if (!whole(d.days) || !d.days) throw new Stop('有效天數要填整數'); let q = no && this.quote(no); if (no && (!q || q.won || q.lost)) throw new Stop('這張報價單已經結束了');
      if (!q) { q = { no: ++s.n.quote }; s.quotes.push(q); } Object.assign(q, { who: p.id, at: this.now(), until: iso(this.now() + d.days * DAY), lines, note: String(d.note || '').trim() }); return { no: q.no };
    });
  }
  win(no) { return this.change(() => { const q = this.quote(no); if (!q || q.won || q.lost) throw new Stop('這張報價單已經結束了'); q.won = this.add({ who: q.who, from: '報價', note: q.note, lines: q.lines, quote: no }); return { no: q.won }; }); }
  lose(no) { return this.change(() => { const q = this.quote(no); if (!q || q.won || q.lost) throw new Stop('這張報價單已經結束了'); q.lost = this.now(); }); }
  stale(q) { return !q.won && !q.lost && q.until < this.today(); }
  /* 買多少件打幾折 */
  rate(n) { return this.shop.bulk.find(([q]) => n >= q)?.[1] || 1; }
  /* 照現在的平均成本估毛利 */
  gain(lines) { const get = lines.reduce((n, l) => n + (l.q * l.price || 0), 0), cost = lines.reduce((n, l) => n + (l.q || 0) * this.level(l.sku).avg, 0); return { get, cost: Math.round(cost), gain: Math.round(get - cost), rate: get ? (get - cost) / get : 0 }; }
}
