/* 預購清單：只管資料，不碰畫面。存在同一個瀏覽器。 */
export class Cart {
  constructor(shop, store) { this.shop = shop; this.store = store; this.items = []; this.orders = []; this.read(); }
  read() {
    let d = {}; try { d = JSON.parse(this.store.getItem('sanshi')) || {}; } catch { /* 壞掉或不能存就當空的 */ }
    const ok = l => l && this.tee(l.id) && this.shop.sizes.includes(l.size) && Number.isInteger(l.n) && l.n > 0;
    this.items = (Array.isArray(d.items) ? d.items : []).filter(ok);
    this.orders = (Array.isArray(d.orders) ? d.orders : []).filter(o => o && o.no && Array.isArray(o.items) && o.items.every(ok));
  }
  save() { try { this.store.setItem('sanshi', JSON.stringify({ items: this.items, orders: this.orders })); } catch { /* 無痕模式存不了也能用 */ } }
  tee(id) { return this.shop.tees.find(t => t.id === id); }
  add(id, size) { return this.set(id, size, this.n(id, size) + 1); }
  n(id, size) { return this.items.find(l => l.id === id && l.size === size)?.n || 0; }
  set(id, size, n) {
    if (!this.tee(id) || !this.shop.sizes.includes(size)) return 0;
    n = Math.max(0, Math.min(10, n)); const l = this.items.find(l => l.id === id && l.size === size);
    if (l) l.n = n; else if (n) this.items.push({ id, size, n });
    this.items = this.items.filter(l => l.n); this.save(); return n;
  }
  get pieces() { return this.items.reduce((s, l) => s + l.n, 0); }
  get total() { return Cart.sum(this.items, this.shop); }
  static sum(items, shop) { return items.reduce((s, l) => s + l.n * shop.tees.find(t => t.id === l.id).price, 0); }
  /* 這款裡屬於我的每一件（先送出的在前），給 30 格用 */
  mine(id) { return [...this.orders.flatMap(o => o.items), ...this.items].filter(l => l.id === id).flatMap(l => Array(l.n).fill(l.size)); }
  count(id) { return this.tee(id).had + this.mine(id).length; }
  left(id) { return Math.max(0, this.shop.need - this.count(id)); }
  send(now = Date.now()) {
    if (!this.items.length) return null;
    const o = { no: '30-' + String(1001 + this.orders.length), at: now, items: this.items }; this.orders = [...this.orders, o]; this.items = []; this.save(); return o;
  }
}
