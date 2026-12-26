/* 點單資料。畫面只透過這裡讀寫，之後接後端時換掉 storage 即可。 */
export class Cart {
  constructor(shop, storage) {
    this.items = new Map(shop.menu.flatMap(g => g.items).map(i => [i.id, i]));
    this.max = shop.maxEach; this.tables = shop.tables; this.storage = storage;
    this.lines = new Map(); this.table = 0;            // table 0＝外帶
    try {
      const s = JSON.parse(storage?.getItem('dingbo.cart') || '{}');
      for (const [id, l] of Object.entries(s.lines || {})) {
        const n = Math.min(this.max, Math.floor(Number(l.qty)));
        if (this.can(id) && n > 0) this.lines.set(id, { qty: n, spicy: !!l.spicy });
      }
      this.setTable(s.table);
    } catch { /* 存檔壞掉就從空單開始 */ }
  }
  can(id) { const i = this.items.get(id); return !!i && !i.soldOut; }
  qty(id) { return this.lines.get(id)?.qty || 0; }
  spicy(id) { return !!this.lines.get(id)?.spicy; }
  add(id) {
    if (!this.can(id) || this.qty(id) >= this.max) return false;
    const l = this.lines.get(id); if (l) l.qty++; else this.lines.set(id, { qty: 1, spicy: false });
    this.save(); return true;
  }
  remove(id) {
    const l = this.lines.get(id); if (!l) return false;
    if (--l.qty === 0) this.lines.delete(id);
    this.save(); return true;
  }
  toggleSpicy(id) {
    const l = this.lines.get(id); if (!l || !this.items.get(id).spicy) return false;
    l.spicy = !l.spicy; this.save(); return true;
  }
  setTable(t) {
    const n = Number(t); if (!Number.isInteger(n) || n < 0 || n > this.tables) return false;
    this.table = n; this.save(); return true;
  }
  get count() { let n = 0; for (const l of this.lines.values()) n += l.qty; return n; }
  get total() { let n = 0; for (const [id, l] of this.lines) n += l.qty * this.items.get(id).price; return n; }
  save() {
    try { this.storage?.setItem('dingbo.cart', JSON.stringify({ table: this.table, lines: Object.fromEntries(this.lines) })); } catch { /* 無痕模式可能不給存 */ }
  }
}
