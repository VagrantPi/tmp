/* 擺攤的規則：只管資料，不碰畫面。現場結帳端和後台都用這一份。
   沒有「現在幾個」這種欄位，只有一筆筆進出（moves），件數和成本都由進出加總，所以每個數字都查得到來源。
   一筆進出 { at, sku, in, q, amt, why, fair, no }：in 是在哪裡（home 家裡、stall 攤位），q 進為正、出為負，amt 是這幾個的成本，fair 是哪一場，no 是哪一單。
   why：open 期初、bake 烤好、move 帶去攤位或帶回家、sell 賣出、void 取消、try 試吃、toss 報廢、count 盤點、miss 收攤時對不上。
   一場擺攤 { id, date, place, fee, float, open, shut, till }：open 開始賣的時間，shut 收攤的時間，till 收攤時錢盒裡數到多少。
   一單 { no, fair, at, lines: [{ sku, q, price }], off, why, how, got, void }：off 是折掉多少，why 是怎麼折的。 */
const DAY = 864e5, KEY = 'libailiu', two = n => String(n).padStart(2, '0');
export const iso = at => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const plus = (day, n) => { const d = new Date(`${day}T12:00`); d.setDate(d.getDate() + n); return iso(+d); };
/* 不合規則時丟這個，訊息直接給人看 */
export class Stop extends Error {}
const whole = (n, max = 9999) => Number.isInteger(n) && n >= 0 && n <= max;
const good = s => !!s && s.v === 1 && Number.isInteger(s.rev) && ['goods', 'moves', 'fairs', 'sales'].every(k => Array.isArray(s[k])) && s.goods.length > 0;
export const due = o => o.lines.reduce((n, l) => n + l.q * l.price, 0) - o.off;
export const pieces = o => o.lines.reduce((n, l) => n + l.q, 0);

export class Stall {
  constructor(shop, store, { now = () => Date.now(), seed = null } = {}) { this.shop = shop; this.store = store; this.now = now; this.seed = seed; this.read(); }
  blank() { return { v: 1, rev: 0, goods: this.shop.goods.map(({ id, name, price, cost, days }) => ({ id, name, price, cost, days })), moves: [], fairs: [], sales: [], n: { fair: 0, sale: 0, good: 0 } }; }
  fresh() { this.s = this.blank(); this.lv = null; this.seed?.(this); this.s.rev = 0; this.lv = null; }
  /* 每次要改之前都先重讀，結帳端和後台才不會互相蓋掉。raw 是上次讀寫的原文，沒變就不用重新解析。存不進去時就只用手上這份 */
  read() {
    if (this.stuck) return;
    let raw, d; try { raw = this.store.getItem(KEY); if (raw && raw === this.raw) return; d = JSON.parse(raw); } catch { d = null; }
    if (good(d)) { this.s = d; this.lv = null; this.raw = raw; } else { this.raw = null; if (!this.s || this.s.rev) this.fresh(); }
  }
  save() { const raw = JSON.stringify(this.s); try { this.store.setItem(KEY, raw); this.raw = raw; } catch { this.stuck = true; this.raw = null; } }
  reset() { this.stuck = false; this.back = null; this.fresh(); this.s.rev = 1; this.save(); }
  /* 所有改動都走這裡：中途不合規則就整個還原，回傳 { stop: 原因 } */
  change(fn) {
    this.read(); const before = this.raw ?? JSON.stringify(this.s); let r;
    try { r = fn(this.s) || {}; } catch (e) { this.s = JSON.parse(before); this.lv = null; if (e instanceof Stop) return { stop: e.message }; throw e; }
    this.s.rev++; this.back = { before, rev: this.s.rev }; this.save(); return r;
  }
  /* 復原剛剛那一步；中間又有別的改動就不行 */
  undo() {
    this.read(); if (this.back?.rev !== this.s.rev) return false;
    const rev = this.s.rev; this.s = JSON.parse(this.back.before); this.s.rev = rev + 1; this.back = null; this.lv = null; this.save(); return true;
  }

  get today() { return iso(this.now()); }
  good(id) { return this.s.goods.find(g => g.id === id); }
  get goods() { return this.s.goods.filter(g => !g.hide); }
  fair(id) { return this.s.fairs.find(f => f.id === id); }
  /* 正在擺的那一場；一次只會有一場 */
  get live() { return this.s.fairs.find(f => f.open && !f.shut); }
  /* 今天排好、還沒開始的那一場 */
  get next() { return this.s.fairs.find(f => !f.open && f.date === this.today); }
  sales(id) { return this.s.sales.filter(o => o.fair === id); }

  /* 某個商品在家裡和攤位上各有幾個、值多少 */
  level(id) {
    if (!this.lv) { this.lv = new Map(); for (const m of this.s.moves) { const x = this.at(m.sku)[m.in]; x.q += m.q; x.amt += m.amt; } }
    return this.at(id);
  }
  at(id) { let x = this.lv.get(id); if (!x) this.lv.set(id, x = { home: { q: 0, amt: 0 }, stall: { q: 0, amt: 0 } }); return x; }
  /* 記一筆進出。沒給 amt 就用現在的平均成本。金額都是整數；最後一個出去時把剩下的金額一起帶走，所以沒有東西就一定沒有金額 */
  post(sku, where, q, why, { amt, at = this.now(), fair, no } = {}) {
    if (!q) return 0; const g = this.good(sku); if (!g) throw new Stop('找不到這個商品');
    const x = this.level(sku)[where]; if (x.q + q < 0) throw new Stop(`${g.name}在${where === 'home' ? '家裡' : '攤位上'}只有 ${x.q} 個`);
    const v = (amt ?? (x.q + q === 0 ? -x.amt : Math.round(q * (x.q ? x.amt / x.q : g.cost)))) || 0;
    this.s.moves.push({ at, sku, in: where, q, amt: v, why, ...(fair ? { fair } : {}), ...(no ? { no } : {}) }); x.q += q; x.amt += v; return v;
  }

  /* 手上的分別是哪天烤的：都先賣舊的，所以剩下的一定是最近烤的那幾批。last 是最後可以賣的那天 */
  batches(id) {
    const x = this.level(id), g = this.good(id), out = []; let n = x.home.q + x.stall.q;
    for (let i = this.s.moves.length - 1; i >= 0 && n > 0; i--) { const m = this.s.moves[i]; if (m.sku !== id || (m.why !== 'bake' && m.why !== 'open')) continue; const q = Math.min(n, m.q), day = iso(m.at); n -= q; const b = out.at(-1); if (b?.day === day) b.q += q; else out.push({ day, q, last: plus(day, g.days - 1) }); }
    if (n > 0) { const b = out.at(-1); if (b) b.q += n; else out.push({ day: this.today, q: n, last: this.today }); }
    return out.reverse();
  }
  /* 到了某一天還有幾個可以賣 */
  fine(id, day = this.today) { return this.batches(id).filter(b => b.last >= day).reduce((n, b) => n + b.q, 0); }
  /* 家裡已經過期、該丟的 */
  stale(id) { const x = this.level(id); return Math.min(x.home.q, x.home.q + x.stall.q - this.fine(id)); }

  /* 建議帶幾個：看最近三場同一個市集（沒去過就看最近三場）。提早賣完的，表示還能再賣，多抓四分之一 */
  suggest(place) {
    const done = this.s.fairs.filter(f => f.shut).sort((a, b) => b.shut - a.shut), same = done.filter(f => f.place === place), use = (same.length ? same : done).slice(0, 3).map(f => this.carried(f.id));
    return Object.fromEntries(this.goods.map(g => { const l = use.map(c => c.get(g.id)).filter(c => c?.brought); return [g.id, l.length ? Math.ceil(l.reduce((n, c) => n + (c.out ? c.sold * 1.25 : c.sold), 0) / l.length) : this.shop.goods.find(x => x.id === g.id)?.pack ?? 10]; }));
  }
  /* 一場裡每個商品的來去：帶了幾個、賣幾個、試吃、對不上、報廢、帶回家；out 是賣完的時間 */
  carried(id) {
    const out = new Map(); let on = new Map();
    for (const m of this.s.moves) {
      if (m.fair !== id || m.in !== 'stall') continue; let c = out.get(m.sku); if (!c) out.set(m.sku, c = { sku: m.sku, brought: 0, sold: 0, tried: 0, miss: 0, tossed: 0, home: 0, cost: 0, waste: 0, out: 0 });
      const n = (on.get(m.sku) || 0) + m.q; on.set(m.sku, n);
      if (m.why === 'move') { if (m.q > 0) c.brought += m.q; else c.home -= m.q; } else if (m.why === 'sell' || m.why === 'void') { c.sold -= m.q; c.cost -= m.amt; } else { if (m.why === 'try') c.tried -= m.q; else if (m.why === 'toss') c.tossed -= m.q; else c.miss += m.q; c.waste -= m.amt; }
      c.out = n === 0 && (m.why === 'sell' || m.why === 'try') ? m.at : n > 0 ? 0 : c.out;
    }
    return out;
  }

  /* 後台：烤好入庫、報廢、盤點，都是家裡的 */
  bake(list, at) { return this.change(() => ({ n: this._bake(list, at) })); }
  _bake(list, at = this.now()) {
    let n = 0; for (const [id, q] of Object.entries(list)) { if (!whole(q)) throw new Stop('數量要填整數'); if (q) { this.post(id, 'home', q, 'bake', { amt: q * this.good(id).cost, at }); n += q; } }
    if (!n) throw new Stop('還沒填烤了幾個'); return n;
  }
  toss(id, q) { return this.change(() => { if (!whole(q) || !q) throw new Stop('數量要填整數'); this.post(id, 'home', -q, 'toss'); return { n: q }; }); }
  /* 把家裡過期的一次丟掉 */
  tossStale() { return this.change(() => { let n = 0; for (const g of this.s.goods) { const q = this.stale(g.id); if (q) { this.post(g.id, 'home', -q, 'toss'); n += q; } } if (!n) throw new Stop('沒有過期的'); return { n }; }); }
  count(id, real) { return this.change(() => { if (!whole(real)) throw new Stop('數量要填整數'); const d = real - this.level(id).home.q; if (!d) throw new Stop('和系統的數字一樣，不用改'); this.post(id, 'home', d, 'count'); return { d }; }); }

  /* 後台：排一場、取消還沒開始的 */
  plan(x) { return this.change(() => ({ id: this._plan(x).id })); }
  _plan({ date, place, fee }, f = null) {
    const name = String(place || '').trim().slice(0, 20); if (!name) throw new Stop('要填市集名稱'); if (!whole(fee, 99999)) throw new Stop('攤租要填整數，沒有就填 0');
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || Number.isNaN(+new Date(`${date}T12:00`))) throw new Stop('要選日期'); if (date < this.today) throw new Stop('這天已經過了');
    if (this.s.fairs.some(x => x !== f && x.date === date && !x.open)) throw new Stop('這天已經排了一場'); if (!f) this.s.fairs.push(f = { id: ++this.s.n.fair }); return Object.assign(f, { date, place: name, fee });
  }
  drop(id) { return this.change(s => { const f = this.fair(id); if (!f || f.open) throw new Stop('已經開始的不能取消'); s.fairs = s.fairs.filter(x => x !== f); }); }

  /* 出攤：把要帶的從家裡搬到攤位。家裡過期的先丟掉；帶的比家裡多，多的算早上剛烤好的 */
  start(x) { return this.change(() => this._start(x)); }
  _start({ place, fee, float, pack }, at = this.now()) {
    if (this.live) throw new Stop('還有一場沒收攤'); if (!whole(float, 99999)) throw new Stop('零錢要填整數'); if (!Object.values(pack).some(q => q > 0)) throw new Stop('還沒選要帶什麼');
    let f = this.next; if (f) this._plan({ date: f.date, place, fee }, f); else f = this._plan({ date: iso(at), place, fee }); f.float = float; f.open = at; const r = this._bring(f, pack, at); return { id: f.id, ...r };
  }
  _bring(f, pack, at = this.now()) {
    let n = 0, baked = 0, tossed = 0;
    for (const g of this.s.goods) { const q = this.stale(g.id); if (q) { this.post(g.id, 'home', -q, 'toss', { at }); tossed += q; } }
    for (const [id, q] of Object.entries(pack)) {
      if (!whole(q)) throw new Stop('數量要填整數'); if (!q) continue; const lack = q - this.level(id).home.q; if (lack > 0) { this._bake({ [id]: lack }, at); baked += lack; }
      this.post(id, 'stall', q, 'move', { amt: -this.post(id, 'home', -q, 'move', { at, fair: f.id }), at, fair: f.id }); n += q;
    }
    if (!n) throw new Stop('還沒選要帶什麼'); return { n, baked, tossed };
  }
  /* 擺攤中途補貨 */
  more(pack) { return this.change(() => { if (!this.live) throw new Stop('現在沒有在擺攤'); return this._bring(this.live, pack); }); }
  taste(id) { return this.change(() => { const f = this.live; if (!f) throw new Stop('現在沒有在擺攤'); this.post(id, 'stall', -1, 'try', { fair: f.id }); }); }

  /* 算一單多少錢。lines 是 { 商品: 幾個 }，cut 是另外給的折扣：{ off: 元 } 或 { pct: 折掉百分之幾 } */
  price(lines, cut) {
    const L = Object.entries(lines).filter(([, q]) => q > 0).map(([sku, q]) => ({ sku, q, price: this.good(sku)?.price ?? 0 })), sum = L.reduce((n, l) => n + l.q * l.price, 0), D = this.shop.deal, why = [];
    const times = D ? Math.floor(L.filter(l => D.of.includes(l.sku)).reduce((n, l) => n + l.q, 0) / D.n) : 0; let off = Math.min(sum, times * (D?.off || 0)); if (off) why.push([D.name, off]);
    const hand = cut ? Math.min(sum - off, cut.pct ? Math.round((sum - off) * cut.pct / 100) : cut.off || 0) : 0; if (hand > 0) { why.push([cut.name || '折扣', hand]); off += hand; }
    return { lines: L, sum, off, why, total: sum - off, n: L.reduce((n, l) => n + l.q, 0) };
  }
  sell(x) { return this.change(() => this._sell(x)); }
  _sell({ lines, cut, how, got }, at = this.now()) {
    const f = this.live; if (!f) throw new Stop('要先出攤才能結帳'); if (Object.values(lines).some(q => !whole(q))) throw new Stop('數量要是整數'); if (cut && !whole(cut.pct ?? cut.off, cut.pct == null ? 99999 : 100)) throw new Stop('折扣要填整數');
    const p = this.price(lines, cut); if (!p.n) throw new Stop('這一單還沒有東西'); if (!this.shop.ways.includes(how)) throw new Stop('不能用這種方式付款');
    const cash = how === '現金'; if (cash && !whole(got, 999999)) throw new Stop('要填收了多少'); if (cash && got < p.total) throw new Stop(`還差 ${p.total - got} 元`);
    const no = ++this.s.n.sale; for (const l of p.lines) this.post(l.sku, 'stall', -l.q, 'sell', { at, fair: f.id, no });
    this.s.sales.push({ no, fair: f.id, at, lines: p.lines, off: p.off, ...(p.off ? { why: p.why.map(w => w[0]).join('、') } : {}), how, ...(cash ? { got } : {}) }); return { no, total: p.total, back: cash ? got - p.total : 0 };
  }
  /* 取消一單：東西照原本的成本放回攤位，錢退給客人。收攤之後就不能取消了 */
  void(no) {
    return this.change(s => {
      const o = s.sales.find(x => x.no === no); if (!o || o.void) throw new Stop('這一單已經取消了'); if (o.fair !== this.live?.id) throw new Stop('那一場已經收攤，不能取消了');
      for (const m of s.moves.filter(m => m.no === no && m.why === 'sell')) this.post(m.sku, 'stall', -m.q, 'void', { amt: -m.amt, fair: o.fair, no }); o.void = this.now(); return { total: due(o), how: o.how };
    });
  }

  /* 錢盒裡該有多少：帶出門的零錢加上現金收入 */
  till(f) { return f.float + this.sales(f.id).filter(o => !o.void && o.how === '現金').reduce((n, o) => n + due(o), 0); }
  /* 下一場是哪天；沒有排就當作一個星期後 */
  after(date) { return this.s.fairs.filter(f => !f.open && f.date > date).map(f => f.date).sort()[0] || plus(date, 7); }
  /* 收攤時每樣東西的預設：剩下的照帳上的數字，撐不到下一場的就報廢 */
  wrap() {
    const f = this.live, day = this.after(this.today); return [...this.carried(f.id).values()].map(c => { const q = this.level(c.sku).stall.q; return { ...c, left: q, toss: q > 0 && Math.min(q, this.fine(c.sku, day)) * 2 < q }; });
  }
  /* 收攤：left 是數到剩幾個，toss 是哪些要報廢，till 是錢盒裡數到多少 */
  shut(x) { return this.change(() => this._shut(x)); }
  _shut({ left = {}, toss = [], till }, at = this.now()) {
    const f = this.live; if (!f) throw new Stop('現在沒有在擺攤'); if (!whole(till, 9999999)) throw new Stop('要填錢盒裡有多少'); const o = { at, fair: f.id };
    for (const c of this.carried(f.id).values()) {
      const x = this.level(c.sku).stall, n = left[c.sku] ?? x.q; if (!whole(n)) throw new Stop('數量要填整數'); this.post(c.sku, 'stall', n - x.q, 'miss', o); if (!n) continue;
      if (toss.includes(c.sku)) this.post(c.sku, 'stall', -n, 'toss', o); else this.post(c.sku, 'home', n, 'move', { ...o, amt: -this.post(c.sku, 'stall', -n, 'move', o) });
    }
    f.shut = at; f.till = till; return { id: f.id, diff: till - this.till(f) };
  }

  /* 後台：改商品或新增商品。以前賣掉的照當時的價格和成本，不會跟著變 */
  keep(x) {
    return this.change(s => {
      const name = String(x.name || '').trim().slice(0, 12); if (!name) throw new Stop('要填商品名稱'); if (!whole(x.price, 99999) || !x.price) throw new Stop('售價要填 1 元以上的整數'); if (!whole(x.cost, 99999)) throw new Stop('成本要填整數'); if (!whole(x.days, 365) || !x.days) throw new Stop('可以賣幾天，要填 1 到 365');
      if (s.goods.some(g => g.id !== x.id && g.name === name)) throw new Stop('已經有同名的商品了'); let g = this.good(x.id); if (!g) s.goods.push(g = { id: `new${++s.n.good}` }); Object.assign(g, { name, price: x.price, cost: x.cost, days: x.days }, x.img ? { img: x.img } : {}); return { id: g.id };
    });
  }
  hide(id, off = true) { return this.change(() => { const g = this.good(id); if (!g) throw new Stop('找不到這個商品'); if (off) { if (this.level(id).stall.q) throw new Stop('攤位上還有，收攤後再下架'); if (this.goods.length < 2) throw new Stop('至少要留一樣商品'); g.hide = true; } else delete g.hide; }); }
  /* 某個商品的進出，新的在前。帶去攤位和帶回家會記兩筆，只留家裡那筆 */
  trail(id) { let n = 0; return this.s.moves.filter(m => m.sku === id).map(m => { n += m.q; return { ...m, on: n }; }).filter(m => m.why !== 'move' || m.in === 'home').reverse(); }
}
