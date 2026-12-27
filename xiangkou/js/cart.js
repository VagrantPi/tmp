/* 購物袋和訂單：只管資料，不碰畫面。存在同一個瀏覽器。
   一筆是 { id, color, size, n }；同一件不同色、不同尺寸分開算。
   訂單只留門市或縣市，不留姓名、手機、Email 和地址。 */
export const FLOW = { store: ['packing', 'sent', 'arrived', 'done'], home: ['packing', 'sent', 'done'] };
const GONE = ['void', 'back'], STATES = ['wait', 'packing', 'sent', 'arrived', 'done', ...GONE];
export class Cart {
  constructor(shop, store) { this.shop = shop; this.store = store; this.read(); }
  read() {
    let d = {}; try { d = JSON.parse(this.store.getItem('xiangkou')) || {}; } catch { /* 壞掉或不能存就當空的 */ }
    const arr = v => Array.isArray(v) ? v : [], ok = l => l && this.has(l) && Number.isInteger(l.n) && l.n > 0;
    // 舊版訂單只有「超商／宅配」，沒有進度：當成已經拿到的
    this.orders = arr(d.orders).filter(o => o && o.no && arr(o.items).length && o.items.every(ok)).map(o => ({ off: 0, points: 0, paid: true, place: '', ...o, way: o.way === 'store' ? 'seven' : o.way, state: STATES.includes(o.state) ? o.state : 'done' })).filter(o => this.shop.ship[o.way]);
    this.items = []; for (const l of arr(d.items).filter(ok)) { const n = Math.min(l.n, this.cap(l)); if (n) this.items.push({ id: l.id, color: l.color, size: l.size, n }); }
  }
  save() { try { this.store.setItem('xiangkou', JSON.stringify({ items: this.items, orders: this.orders })); } catch { /* 無痕模式存不了也能用 */ } }
  good(id) { return this.shop.goods.find(g => g.id === id); }
  has(l) { const g = this.good(l.id); return !!g && !!g.colors[l.color] && g.sizes.includes(l.size); }
  same(a, b) { return a.id === b.id && a.color === b.color && a.size === b.size; }
  /* 庫存＝商品資料裡的件數，扣掉還算數的訂單 */
  stock(l) {
    const g = this.good(l.id), used = this.orders.reduce((s, o) => GONE.includes(o.state) ? s : s + o.items.reduce((t, i) => this.same(i, l) ? t + i.n : t, 0), 0);
    return Math.max(0, g.colors[l.color][3][g.sizes.indexOf(l.size)] - used);
  }
  cap(l) { return Math.min(this.stock(l), this.shop.max); }
  find(l) { return this.items.find(i => this.same(i, l)); }
  n(l) { return this.find(l)?.n || 0; }
  /* 改成 n 件，回傳實際的件數；超過庫存就停在庫存 */
  set(l, n) {
    if (!this.has(l)) return 0;
    n = Math.max(0, Math.min(this.cap(l), n)); const i = this.find(l);
    if (i) i.n = n; else if (n) this.items.push({ id: l.id, color: l.color, size: l.size, n });
    this.items = this.items.filter(i => i.n); this.save(); return n;
  }
  /* 再加 k 件，回傳真的加進去幾件 */
  add(l, k = 1) { const was = this.n(l); return Math.max(0, this.set(l, was + k) - was); }
  get pieces() { return this.items.reduce((s, l) => s + l.n, 0); }
  sum(items = this.items) { return items.reduce((s, l) => s + l.n * this.good(l.id).price, 0); }
  fee(way, items = this.items) { return !items.length || this.sum(items) >= this.shop.free ? 0 : this.shop.ship[way][1]; }
  /* 折扣碼：{ code, off, free } 或 { error } */
  coupon(text) {
    const code = String(text || '').trim().toUpperCase(), c = Object.hasOwn(this.shop.codes, code) && this.shop.codes[code];
    if (!code) return { error: '先輸入折扣碼' }; if (!c) return { error: '沒有這組折扣碼' };
    if (this.sum() < (c.min || 0)) return { error: `滿 NT$${c.min.toLocaleString('en-US')} 才能用` };
    return { code, off: c.off || 0, free: !!c.free };
  }
  /* 一次算好：商品、折扣、點數、運費、總共 */
  bill({ way, code, points = 0 }) {
    const sum = this.sum(), c = code ? this.coupon(code) : {}, off = c.error ? 0 : c.off || 0, fee = c.free ? 0 : this.fee(way);
    return { sum, off, points, fee, total: Math.max(0, sum - off - points) + fee };
  }
  /* 成立訂單。pay 是付款方式，paid 表示已經付好；ATM 還沒轉的先等 */
  send({ way, place = '', pay = '', paid = false, code = '', points = 0, invoice = '' }, now = Date.now()) {
    if (!this.items.length || !this.shop.ship[way]) return null;
    const b = this.bill({ way, code, points }), used = code ? this.coupon(code).code || '' : '';
    const o = { no: 'XK' + String(1001 + this.orders.length), at: now, way, place, pay, paid, invoice, code: used, off: b.off, points, fee: b.fee, state: pay === 'atm' && !paid ? 'wait' : 'packing', items: this.items };
    this.items = []; this.orders = [...this.orders, o]; this.save(); return o;
  }
  total(o) { return Math.max(0, this.sum(o.items) - o.off - o.points) + o.fee; }
  order(no) { return this.orders.find(o => o.no === no); }
  flow(o) { return FLOW[o.way === 'home' ? 'home' : 'store']; }
  /* 示範用：往下一步 */
  next(no) {
    const o = this.order(no); if (!o) return false;
    if (o.state === 'wait') { o.state = 'packing'; o.paid = true; this.save(); return true; }
    const f = this.flow(o), i = f.indexOf(o.state); if (i < 0 || i === f.length - 1) return false;
    o.state = f[i + 1]; if (o.state === 'sent') o.track = 'DEMO' + o.no.slice(2) + (o.swap ? 'B' : 'A'); if (o.state === 'done') o.paid = true; this.save(); return true;
  }
  /* 還沒寄出才能取消；拿到了才能退貨 */
  cancel(no) { return this.end(no, ['wait', 'packing'], 'void'); }
  giveBack(no) { return this.end(no, ['done'], 'back'); }
  end(no, from, to) { const o = this.order(no); if (!o || !from.includes(o.state)) return false; o.state = to; this.save(); return true; }
  /* 換尺寸：拿到了、新尺寸有貨才行；換好重新出貨 */
  swap(no, i, size) {
    const o = this.order(no), l = o?.items[i]; if (!l || o.state !== 'done' || l.size === size) return false;
    const to = { ...l, size }; if (!this.has(to) || this.stock(to) < l.n) return false;
    l.size = size; o.swap = true; o.state = 'packing'; delete o.track; this.save(); return true;
  }
}
