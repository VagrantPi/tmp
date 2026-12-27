/* 點單資料。畫面只透過這裡讀寫，之後接後端時換掉 storage 即可。 */
export class Cart {
  constructor(shop, storage, state) {                 // state：今天賣完的（shopstate.js），沒給就看菜單的 soldOut
    this.items = new Map(shop.menu.flatMap(g => g.items).map(i => [i.id, i])); this.state = state;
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
  can(id) { const i = this.items.get(id); return !!i && !(this.state ? this.state.out(id) : i.soldOut); }
  /* 拿掉剛剛賣完的，回傳拿掉了哪些 */
  prune() { const gone = [...this.lines.keys()].filter(id => !this.can(id)).map(id => [id, this.qty(id)]); for (const [id] of gone) this.lines.delete(id); if (gone.length) this.save(); return gone; }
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
  clear() { this.lines.clear(); this.save(); }
  get count() { let n = 0; for (const l of this.lines.values()) n += l.qty; return n; }
  get total() { let n = 0; for (const [id, l] of this.lines) n += l.qty * this.items.get(id).price; return n; }
  save() {
    try { this.storage?.setItem('dingbo.cart', JSON.stringify({ table: this.table, lines: Object.fromEntries(this.lines) })); } catch { /* 無痕模式可能不給存 */ }
  }
}

/* 送出的點單，客人和店家共用。place() 會清空購物車，所以連按兩次也只會有一筆。
   no 是每天從 101 開始的號碼；key 才是唯一的，跨日也不會重複。
   state：cooking 準備中、ready 叫號中、done 完成、void 作廢。called 是最近一次叫號的時間。
   from：qr 客人掃碼、counter 櫃檯點。paid：{ at, how }，還沒收是 null。left：這組客人離開了。
   party：同桌的哪一組，mark 是給人看的 A、B、C。who：哪一支手機點的。moved：最近一次移動。
   兩邊可能同時開著，所以每次寫入前都先讀最新的一份。接後端時換掉 load() 和 save()。 */
const whole = n => Number.isInteger(n) && n >= 0, KEEP = 600;
export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
export const net = o => o.total - o.off;
export const HOWS = ['cash', 'line', 'jko', 'px'];
export class Orders {
  constructor(shop, storage) {
    this.shop = shop; this.storage = storage; this.list = [];
    this.items = new Map(shop.menu.flatMap(g => g.items).map(i => [i.id, i])); this.load();
  }
  valid(o) { return o && whole(o.no) && whole(o.at) && whole(o.table) && whole(o.total) && whole(o.off) && this.shop.pays.includes(o.pay) && Array.isArray(o.items) && o.items.length > 0 && o.items.every(l => l && this.items.has(l.id) && whole(l.qty) && whole(l.price)); }
  /* 舊版存的單沒有後來加的欄位，在這裡補上 */
  full(o) {
    const paid = o.paid && whole(o.paid.at) && HOWS.includes(o.paid.how) ? o.paid : o.pay === 'counter' ? null : { at: o.at, how: o.pay };
    return { ...o, key: `${o.at}-${o.no}`, state: ['ready', 'done', 'void'].includes(o.state) ? o.state : 'cooking', called: whole(o.called) ? o.called : 0, from: o.from === 'counter' ? 'counter' : 'qr', paid, left: !!o.left, party: typeof o.party === 'string' ? o.party : o.table ? `t${o.table}` : `${o.at}-${o.no}`, mark: typeof o.mark === 'string' ? o.mark : o.table ? 'A' : '' };
  }
  load() {
    try {
      const raw = this.storage?.getItem('dingbo.orders'); if (raw == null) return this.list;
      const s = JSON.parse(raw); this.list = Array.isArray(s) ? s.filter(o => this.valid(o)).map(o => this.full(o)) : [];
    } catch { this.list = []; }
    return this.list;
  }
  save() { try { this.storage?.setItem('dingbo.orders', JSON.stringify(this.list)); } catch { /* 無痕模式可能不給存 */ } }
  next(at) { return this.list.reduce((n, o) => sameDay(o.at, at) ? Math.max(n, o.no) : n, 100) + 1; }
  place(cart, pay, { off = 0, at = Date.now(), demo = false, from = 'qr', party = null, who = '' } = {}) {
    if (!cart.count || [...cart.lines.keys()].some(id => !cart.can(id))) return null; this.load();
    const items = [...cart.lines].map(([id, l]) => ({ id, qty: l.qty, spicy: l.spicy, price: cart.items.get(id).price }));
    const no = this.next(at), t = cart.table; party ??= `p${at}-${no}`;
    const o = this.full({ no, at, table: t, pay, off, total: cart.total, items, from, party, mark: this.mark(t, party), ...(who && { who }), ...(demo && { demo }) });
    this.list = [...this.list, o].slice(-KEEP); this.save(); cart.clear(); return o;
  }
  /* k 是 key；給號碼的話，找最近那一張 */
  find(k) { return typeof k === 'number' ? this.list.filter(o => o.no === k).at(-1) : this.list.find(o => o.key === k); }
  edit(k, change) { this.load(); const o = this.find(k); if (!o || o.state === 'void' || change(o) === false) return null; this.save(); return o; }
  strike(k, i) { return this.edit(k, o => { const l = o.items[i]; if (!l || o.state !== 'cooking') return false; l.ok = !l.ok; }); }
  call(k, at = Date.now()) { return this.edit(k, o => { if (o.state === 'done') return false; o.state = 'ready'; o.called = Math.max(at, o.called + 1); }); }
  back(k) { return this.edit(k, o => { if (o.state === 'cooking') return false; o.state = o.state === 'done' ? 'ready' : 'cooking'; }); }
  finish(k) { return this.edit(k, o => { if (o.state !== 'ready') return false; o.state = 'done'; }); }
  /* 改單：只能改還沒收的。原有的菜維持當時的價格；加了東西就回到廚房，做好的部分先劃掉 */
  revise(k, lines) {
    return this.edit(k, o => {
      if (o.paid || !lines.length || lines.some(l => !this.items.has(l.id) || !whole(l.qty) || !l.qty)) return false;
      let more = false; const old = new Map(o.items.map(l => [l.id, l])), made = o.state !== 'cooking';
      o.items = lines.map(l => {
        const was = old.get(l.id), grew = !was || l.qty > was.qty || !!l.spicy !== !!was.spicy; more ||= grew;
        return { id: l.id, qty: l.qty, spicy: !!l.spicy, price: was?.price ?? this.items.get(l.id).price, ok: !grew && (made || !!was.ok) };
      });
      o.total = o.items.reduce((n, l) => n + l.qty * l.price, 0); if (more) o.state = 'cooking';
    });
  }
  /* 收款：可以一次收好幾張。有任何一張已經收過或作廢就整筆不收，避免重複收 */
  settle(keys, how = 'cash', at = Date.now()) {
    this.load(); const L = keys.map(k => this.find(k)); if (!L.length || !HOWS.includes(how) || L.some(o => !o || o.paid || o.state === 'void')) return null;
    for (const o of L) o.paid = { at, how }; this.save(); return L.reduce((n, o) => n + net(o), 0);
  }
  void(k, why, at = Date.now()) { return this.edit(k, o => { o.void = { at, why, back: o.paid ? net(o) : 0 }; o.state = 'void'; }); }
  /* 這張單還算在桌上嗎。內用到客人離開為止；外帶做完也收了就算結束 */
  open(o) { return o.state !== 'void' && (o.table ? !o.left : o.state !== 'done' || !o.paid); }
  at(t) { return this.list.filter(o => o.table === t && this.open(o)); }
  /* 同一桌可以有好幾組客人。同一桌、同一個 party 就是一組，mark 是 A、B、C，離開前不會變 */
  parties(t) {
    const m = new Map(); for (const o of this.at(t)) { if (!m.has(o.party)) m.set(o.party, { party: o.party, mark: o.mark, table: t, orders: [] }); m.get(o.party).orders.push(o); }
    return [...m.values()].sort((a, b) => a.mark.localeCompare(b.mark) || a.orders[0].at - b.orders[0].at);
  }
  /* 決定坐下來的字母：那一組已經在就跟著它，不然用想要的，被用走了就拿最前面沒人用的 */
  mark(t, party, want = '') {
    if (!t) return ''; const P = this.parties(t), same = P.find(p => p.party === party); if (same) return same.mark;
    const used = new Set(P.map(p => p.mark)); if (want && !used.has(want)) return want; return [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c => !used.has(c)) ?? 'Z';
  }
  /* 移動：換桌、換組都用這個。party 給目標那一組，不給就是自己一組。回傳復原要用的資料，不能移就回傳 null */
  move(keys, table, party = null, by = 'shop', now = Date.now()) {
    this.load(); const L = keys.map(k => this.find(k)); if (!L.length || !whole(table) || table > this.shop.tables || L.some(o => !o || !this.open(o))) return null;
    if (party !== null && (!table || !this.parties(table).some(p => p.party === party && p.orders.some(o => !L.includes(o))))) return null;
    const was = L.map(o => ({ key: o.key, table: o.table, party: o.party, mark: o.mark })); this.seat(L.map((o, i) => ({ o, table, party: party ?? `m${now}-${table ? L[0].no : L[i].no}`, want: '' })), by, now); return was;
  }
  undo(was, now = Date.now()) {
    this.load(); const L = was.map(w => ({ o: this.find(w.key), table: w.table, party: w.party, want: w.mark })); if (L.some(x => !x.o || !this.open(x.o))) return false;
    this.seat(L, 'shop', now); return true;
  }
  seat(L, by, now) {
    const from = L.map(x => x.o.table); for (const { o } of L) o.left = true, o.table ||= -1;        // 先全部離座，字母才不會跟自己衝突
    L.forEach(({ o, table, party, want }, i) => { const mark = this.mark(table, party, want); Object.assign(o, { table, party, mark, left: false, first: o.first ?? from[i], moved: { at: Math.max(now, (o.moved?.at ?? 0) + 1), by } }); });
    this.save();
  }
  /* 這組走了：還有沒收的、還在做的就不行。不影響同桌的別組 */
  leave(t, party) { this.load(); const L = this.at(t).filter(o => o.party === party); if (!t || !L.length || L.some(o => !o.paid || o.state === 'cooking')) return false; for (const o of L) { o.left = true; o.state = 'done'; } this.save(); return true; }
  /* 示範資料：放進去、清掉，都不動真的點的單 */
  mix(samples) {
    this.load(); const now = this.list.filter(o => this.open(o));
    this.list = [...this.list, ...samples.map(o => { o = this.full(o); if (this.open(o) && o.table && now.some(x => x.table === o.table && x.party !== o.party && x.mark === o.mark)) o.mark = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c => !now.some(x => x.table === o.table && x.mark === c)) ?? 'Z'; if (this.open(o)) now.push(o); return o; })].sort((a, b) => a.at - b.at).slice(-KEEP); this.save();
  }
  unmix() { this.load(); this.list = this.list.filter(o => !o.demo); this.save(); }
}
