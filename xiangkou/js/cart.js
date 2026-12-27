/* 購物袋：只管資料，不碰畫面。存在同一個瀏覽器。
   一筆是 { id, color, size, n }；同一件不同色、不同尺寸分開算。 */
export class Cart {
  constructor(shop, store) { this.shop = shop; this.store = store; this.read(); }
  read() {
    let d = {}; try { d = JSON.parse(this.store.getItem('xiangkou')) || {}; } catch { /* 壞掉或不能存就當空的 */ }
    const arr = v => Array.isArray(v) ? v : [], ok = l => l && this.has(l) && Number.isInteger(l.n) && l.n > 0;
    this.items = arr(d.items).filter(ok).map(l => ({ ...l, n: Math.min(l.n, this.cap(l)) })).filter(l => l.n);
    this.orders = arr(d.orders).filter(o => o && o.no && this.shop.ship[o.way] && arr(o.items).length && o.items.every(ok));
  }
  save() { try { this.store.setItem('xiangkou', JSON.stringify({ items: this.items, orders: this.orders })); } catch { /* 無痕模式存不了也能用 */ } }
  good(id) { return this.shop.goods.find(g => g.id === id); }
  has(l) { const g = this.good(l.id); return !!g && !!g.colors[l.color] && g.sizes.includes(l.size); }
  stock(l) { const g = this.good(l.id); return g.colors[l.color][3][g.sizes.indexOf(l.size)]; }
  cap(l) { return Math.min(this.stock(l), this.shop.max); }
  find(l) { return this.items.find(i => i.id === l.id && i.color === l.color && i.size === l.size); }
  n(l) { return this.find(l)?.n || 0; }
  /* 改成 n 件，回傳實際的件數；超過庫存就停在庫存 */
  set(l, n) {
    if (!this.has(l)) return 0;
    n = Math.max(0, Math.min(this.cap(l), n)); const i = this.find(l);
    if (i) i.n = n; else if (n) this.items.push({ id: l.id, color: l.color, size: l.size, n });
    this.items = this.items.filter(i => i.n); this.save(); return n;
  }
  add(l) { const was = this.n(l); return this.set(l, was + 1) > was; }
  get pieces() { return this.items.reduce((s, l) => s + l.n, 0); }
  sum(items = this.items) { return items.reduce((s, l) => s + l.n * this.good(l.id).price, 0); }
  fee(way, items = this.items) { return !items.length || this.sum(items) >= this.shop.free ? 0 : this.shop.ship[way][1]; }
  send(way, now = Date.now()) {
    if (!this.items.length || !this.shop.ship[way]) return null;
    const o = { no: 'XK' + String(1001 + this.orders.length), at: now, way, fee: this.fee(way), items: this.items }; this.orders = [...this.orders, o]; this.items = []; this.save(); return o;
  }
}
