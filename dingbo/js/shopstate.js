/* 店家當天的狀態：哪些賣完、有沒有暫停接單、關帳紀錄。賣完和暫停只算當天，隔天回到菜單原本的設定。 */
export class ShopState {
  constructor(shop, storage, now = () => Date.now()) { this.items = new Map(shop.menu.flatMap(g => g.items).map(i => [i.id, i])); this.storage = storage; this.now = now; this.s = {}; this.load(); }
  load() { try { const s = JSON.parse(this.storage?.getItem('dingbo.shop') ?? 'null'); if (s && typeof s === 'object') this.s = s; else if (this.storage) this.s = {}; } catch { this.s = {}; } return this; }
  save() { try { this.storage?.setItem('dingbo.shop', JSON.stringify(this.s)); } catch { /* 無痕模式可能不給存 */ } }
  day() { return new Date(this.now()).toDateString(); }
  today() { return this.s.day === this.day() ? this.s : {}; }
  out(id) { return this.today().out?.[id] ?? !!this.items.get(id)?.soldOut; }
  get paused() { return !!this.today().paused; }
  put(change) { this.load(); const t = this.today(); this.s = { closes: this.s.closes, day: this.day(), out: t.out, paused: t.paused, ...change(t) }; this.save(); }
  setOut(id, v) { if (this.items.has(id)) this.put(t => ({ out: { ...t.out, [id]: !!v } })); }
  pause(v) { this.put(() => ({ paused: !!v })); }
  get closes() { return Array.isArray(this.s.closes) ? this.s.closes : []; }
  close(c) { this.put(() => ({ closes: [...this.closes.filter(x => x.day !== c.day), c].slice(-60) })); }
}
