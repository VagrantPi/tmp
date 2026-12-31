/* 擺攤的規則：只管資料，不碰畫面。現場結帳端和後台都用這一份。
   沒有「現在幾個」這種欄位，只有一筆筆進出（moves），件數和成本都由進出加總，所以每個數字都查得到來源。
   一筆進出 { at, sku, in, q, amt, why, fair, no }：in 是在哪裡（home 家裡、stall 攤位），q 進為正、出為負，amt 是這幾個的成本，fair 是哪一場，no 是哪一單。
   原料的進出（stock）是另外一本 { at, mat, q, amt, why }：open 期初、buy 買進、bake 烤掉、count 盤點、miss 帳上不夠但東西都烤出來了，先補記。烤好時照配方扣原料，扣掉的錢就是商品的成本。
   why：open 期初、bake 烤好、move 帶去攤位或帶回家、sell 賣出、void 取消、try 試吃、toss 報廢、count 盤點、miss 收攤時對不上。
   一場擺攤 { id, date, place, fee, float, open, shut, till }：open 開始賣的時間，shut 收攤的時間，till 收攤時錢盒裡數到多少。
   一單 { no, fair, at, lines: [{ sku, q, price }], off, why, cut, how, got, void, log }：off 是折掉多少，why 是怎麼折的，cut 是另外給的折扣，how 是一開始怎麼付的。
   log 是結完帳之後改過什麼，一次一筆 { at, q: { 商品: 多或少幾個 }, amt, by, how, cut, toss }：amt 正的是再收、負的是退，by 是用什麼收或退；how 是 [按錯的, 改成的]。 */
const DAY = 864e5, KEY = 'libailiu', two = n => String(n).padStart(2, '0');
export const iso = at => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const plus = (day, n) => { const d = new Date(`${day}T12:00`); d.setDate(d.getDate() + n); return iso(+d); };
/* 不合規則時丟這個，訊息直接給人看 */
export class Stop extends Error {}
const whole = (n, max = 9999) => Number.isInteger(n) && n >= 0 && n <= max;
const good = s => !!s && s.v === 2 && Number.isInteger(s.rev) && ['mats', 'goods', 'stock', 'moves', 'fairs', 'sales'].every(k => Array.isArray(s[k])) && s.goods.length > 0;
export const due = o => o.lines.reduce((n, l) => n + l.q * l.price, 0) - o.off;
/* 這一單實際上用什麼付了多少：一開始付的，加上後來補收和退的。加起來一定等於這一單的錢，取消的單子就是 0 */
export const paid = o => { const log = o.log || [], m = { [o.how]: (o.void ? 0 : due(o)) - log.reduce((n, x) => n + x.amt, 0) }; for (const x of log) if (x.amt) m[x.by] = (m[x.by] || 0) + x.amt; for (const k of Object.keys(m)) if (!m[k]) delete m[k]; return m; };
export const pieces = o => o.lines.reduce((n, l) => n + l.q, 0);

export class Stall {
  constructor(shop, store, { now = () => Date.now(), seed = null } = {}) { this.shop = shop; this.store = store; this.now = now; this.seed = seed; this.read(); }
  blank() { return { v: 2, rev: 0, mats: this.shop.mats.map(m => ({ ...m })), goods: this.shop.goods.map(({ id, name, price, cost, days, batch, uses }) => ({ id, name, price, days, ...(uses ? { batch, uses: { ...uses } } : { cost }) })), stock: [], moves: [], fairs: [], sales: [], n: { fair: 0, sale: 0, good: 0, mat: 0 } }; }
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
  level(id) { this.load(); return this.at(id); }
  load() {
    if (this.lv) return; this.lv = new Map(); this.rw = new Map(); for (const m of this.s.moves) { const x = this.at(m.sku)[m.in]; x.q += m.q; x.amt += m.amt; }
    for (const m of this.s.stock) { const x = this.jar(m.mat); x.q += m.q; x.amt += m.amt; }
  }
  at(id) { let x = this.lv.get(id); if (!x) this.lv.set(id, x = { home: { q: 0, amt: 0 }, stall: { q: 0, amt: 0 } }); return x; }
  /* 記一筆進出。沒給 amt 就用現在的平均成本。金額都是整數；最後一個出去時把剩下的金額一起帶走，所以沒有東西就一定沒有金額 */
  post(sku, where, q, why, { amt, at = this.now(), fair, no } = {}) {
    if (!q) return 0; const g = this.good(sku); if (!g) throw new Stop('找不到這個商品');
    const x = this.level(sku)[where]; if (x.q + q < 0) throw new Stop(`${g.name}在${where === 'home' ? '家裡' : '攤位上'}只有 ${x.q} 個`);
    const v = (amt ?? (x.q + q === 0 ? -x.amt : Math.round(q * (x.q ? x.amt / x.q : this.cost(sku))))) || 0;
    this.s.moves.push({ at, sku, in: where, q, amt: v, why, ...(fair ? { fair } : {}), ...(no ? { no } : {}) }); x.q += q; x.amt += v; return v;
  }

  /* 原料：家裡有多少、值多少；unit 是一單位多少錢，用平均的，沒有了就照一包的價錢算 */
  mat(id) { return this.s.mats.find(m => m.id === id); }
  jar(id) { this.load(); let x = this.rw.get(id); if (!x) this.rw.set(id, x = { q: 0, amt: 0 }); return x; }
  unit(id) { const x = this.jar(id), m = this.mat(id); return x.q ? x.amt / x.q : m.price / m.pack; }
  /* 一個商品的成本：照配方和原料現在的價錢算，沒有配方就用自己填的 */
  cost(id) { const g = this.good(id); return g.uses ? Math.round(Object.entries(g.uses).reduce((n, [m, q]) => n + q * this.unit(m), 0) / g.batch) : g.cost; }
  /* 記一筆原料進出，規則和 post 一樣：金額是整數，用完時把剩下的金額一起帶走 */
  put(id, q, why, { amt, at = this.now() } = {}) {
    if (!q) return 0; const m = this.mat(id); if (!m) throw new Stop('找不到這個原料'); const x = this.jar(id); if (x.q + q < 0) throw new Stop(`${m.name}只剩 ${x.q} ${m.unit}`);
    const v = (amt ?? (x.q + q === 0 ? -x.amt : Math.round(q * this.unit(id)))) || 0; this.s.stock.push({ at, mat: id, q, amt: v, why }); x.q += q; x.amt += v; return v;
  }
  /* 烤這些要用哪些原料。list 是 { 商品: 幾個 }，回傳 { 原料: { n: 總共用多少, by: [[商品, 用多少]] } }，總數進位成整數 */
  recipe(list) {
    const out = {}; for (const [id, q] of Object.entries(list)) { const g = this.good(id); if (q > 0 && g?.uses) for (const [m, per] of Object.entries(g.uses)) { const x = out[m] ??= { n: 0, by: [] }; x.by.push([id, q * per / g.batch]); } }
    for (const x of Object.values(out)) x.n = Math.ceil(x.by.reduce((n, [, q]) => n + q, 0) - 1e-6); return out;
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
  bake(list, at) { return this.change(() => this._bake(list, at)); }
  _bake(list, at = this.now()) {
    let n = 0; for (const [id, q] of Object.entries(list)) { if (!whole(q)) throw new Stop('數量要填整數'); if (q && !this.good(id)) throw new Stop('找不到這個商品'); n += q; } if (!n) throw new Stop('還沒填烤了幾個');
    /* 照配方扣原料。帳上不夠也讓它過，東西都烤出來了：少的先補記一筆，扣完是 0，lack 是哪幾樣要盤點。每樣原料的錢照用量分給各個商品，加起來一塊錢都不差 */
    const cost = {}, lack = []; for (const [m, { n: need, by }] of Object.entries(this.recipe(list))) {
      const short = need - this.jar(m).q; if (short > 0) { this.put(m, short, 'miss', { at }); lack.push(m); }
      const amt = -this.put(m, -need, 'bake', { at }), all = by.reduce((a, [, q]) => a + q, 0); let run = 0, gone = 0; for (const [id, q] of by) { run += q; const upto = Math.round(amt * run / all); cost[id] = (cost[id] || 0) + upto - gone; gone = upto; }
    }
    for (const [id, q] of Object.entries(list)) if (q) { const g = this.good(id); this.post(id, 'home', q, 'bake', { amt: g.uses ? cost[id] || 0 : q * g.cost, at }); }
    return { n, lack };
  }
  toss(id, q) { return this.change(() => { if (!whole(q) || !q) throw new Stop('數量要填整數'); this.post(id, 'home', -q, 'toss'); return { n: q }; }); }
  /* 把家裡過期的一次丟掉 */
  tossStale() { return this.change(() => { let n = 0; for (const g of this.s.goods) { const q = this.stale(g.id); if (q) { this.post(g.id, 'home', -q, 'toss'); n += q; } } if (!n) throw new Stop('沒有過期的'); return { n }; }); }
  count(id, real) { return this.change(() => { if (!whole(real)) throw new Stop('數量要填整數'); const d = real - this.level(id).home.q; if (!d) throw new Stop('和系統的數字一樣，不用改'); this.post(id, 'home', d, 'count'); return { d }; }); }

  /* 後台：買原料。list 是 { 原料: 幾包 }，price 是這次一包多少錢，填了就當作以後的價錢 */
  buy(list, price = {}) {
    return this.change(() => {
      let n = 0, amt = 0; for (const [id, k] of Object.entries(list)) {
        const m = this.mat(id); if (!m) throw new Stop('找不到這個原料'); if (!whole(k, 999)) throw new Stop('買幾包要填整數'); if (price[id] != null) { if (!whole(price[id], 99999)) throw new Stop('價錢要填整數'); m.price = price[id]; } if (k) { amt += this.put(id, k * m.pack, 'buy', { amt: k * m.price }); n++; }
      }
      if (!n) throw new Stop('還沒填買了幾包'); return { n, amt };
    });
  }
  /* 原料盤點：量到剩多少就改成多少 */
  weigh(id, real) { return this.change(() => { if (!whole(real, 999999)) throw new Stop('數量要填整數'); const d = real - this.jar(id).q; if (!d) throw new Stop('和系統的數字一樣，不用改'); this.put(id, d, 'count'); return { d }; }); }
  /* 新增或修改原料。單位新增後就不能改，不然以前的數字會看不懂 */
  stockup(x) {
    return this.change(s => {
      const name = String(x.name || '').trim().slice(0, 10), by = String(x.by || '').trim().slice(0, 2) || '包'; if (!name) throw new Stop('要填原料名稱'); if (!whole(x.pack, 99999) || !x.pack) throw new Stop('一包有多少，要填 1 以上的整數'); if (!whole(x.price, 99999)) throw new Stop('價錢要填整數');
      if (s.mats.some(m => m.id !== x.id && m.name === name)) throw new Stop('已經有同名的原料了'); let m = this.mat(x.id); if (!m) { if (!this.shop.units.includes(x.unit)) throw new Stop('要選單位'); const k = ++s.n.mat; s.mats.push(m = { id: `mat${k}`, unit: x.unit, full: x.pack * 3, color: `hsl(${k * 67 % 360} 45% 68%)` }); } Object.assign(m, { name, by, pack: x.pack, price: x.price }); return { id: m.id };
    });
  }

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
    let n = 0, tossed = 0; const morning = {};
    for (const g of this.s.goods) { const q = this.stale(g.id); if (q) { this.post(g.id, 'home', -q, 'toss', { at }); tossed += q; } }
    for (const [id, q] of Object.entries(pack)) {
      if (!whole(q)) throw new Stop('數量要填整數'); if (q > this.level(id).home.q) morning[id] = q - this.level(id).home.q; }
    const { n: baked, lack } = Object.keys(morning).length ? this._bake(morning, at) : { n: 0, lack: [] };
    for (const [id, q] of Object.entries(pack)) {
      if (!q) continue; this.post(id, 'stall', q, 'move', { amt: -this.post(id, 'home', -q, 'move', { at, fair: f.id }), at, fair: f.id }); n += q;
    }
    if (!n) throw new Stop('還沒選要帶什麼'); return { n, baked, tossed, lack };
  }
  /* 擺攤中途補貨 */
  more(pack) { return this.change(() => { if (!this.live) throw new Stop('現在沒有在擺攤'); return this._bring(this.live, pack); }); }
  taste(id) { return this.change(() => { const f = this.live; if (!f) throw new Stop('現在沒有在擺攤'); this.post(id, 'stall', -1, 'try', { fair: f.id }); }); }

  /* 算一單多少錢。lines 是 { 商品: 幾個 }，cut 是另外給的折扣：{ off: 元 } 或 { pct: 折掉百分之幾 }；old 是改單時原本的單價，不跟著後來的改價變 */
  price(lines, cut, old = {}) {
    const L = Object.entries(lines).filter(([, q]) => q > 0).map(([sku, q]) => ({ sku, q, price: old[sku] ?? this.good(sku)?.price ?? 0 })), sum = L.reduce((n, l) => n + l.q * l.price, 0), D = this.shop.deal, why = [];
    const times = D ? Math.floor(L.filter(l => D.of.includes(l.sku)).reduce((n, l) => n + l.q, 0) / D.n) : 0; let off = Math.min(sum, times * (D?.off || 0)); if (off) why.push([D.name, off]);
    const hand = cut ? Math.min(sum - off, cut.pct ? Math.round((sum - off) * cut.pct / 100) : cut.off || 0) : 0; if (hand > 0) { why.push([cut.name || '折扣', hand]); off += hand; }
    return { lines: L, sum, off, why, total: sum - off, n: L.reduce((n, l) => n + l.q, 0) };
  }
  _check(lines, cut) { if (Object.values(lines).some(q => !whole(q))) throw new Stop('數量要是整數'); if (cut && !whole(cut.pct ?? cut.off, cut.pct == null ? 99999 : 100)) throw new Stop('折扣要填整數'); }
  sell(x) { return this.change(() => this._sell(x)); }
  _sell({ lines, cut, how, got }, at = this.now()) {
    const f = this.live; if (!f) throw new Stop('要先出攤才能結帳'); this._check(lines, cut);
    const p = this.price(lines, cut); if (!p.n) throw new Stop('這一單還沒有東西'); if (!this.shop.ways.includes(how)) throw new Stop('不能用這種方式付款');
    const cash = how === '現金'; if (cash && !whole(got, 999999)) throw new Stop('要填收了多少'); if (cash && got < p.total) throw new Stop(`還差 ${p.total - got} 元`);
    const no = ++this.s.n.sale; for (const l of p.lines) this.post(l.sku, 'stall', -l.q, 'sell', { at, fair: f.id, no });
    this.s.sales.push({ no, fair: f.id, at, lines: p.lines, off: p.off, ...(p.off ? { why: p.why.map(w => w[0]).join('、') } : {}), ...(cut ? { cut } : {}), how, ...(cash ? { got } : {}) }); return { no, total: p.total, back: cash ? got - p.total : 0 };
  }
  /* 改一單：lines 和 cut 是改完的樣子，how 是這單到底用什麼付的，by 是差額用什麼收或退，toss 是拿回來的報廢，不放回攤位。
     原本就有的照當時的單價，新加的照現在的；拿回來的照賣出去時的成本。全部拿掉就是取消。收攤之後就不能改了 */
  fix(no, x) { return this.change(() => this._fix(no, x)); }
  void(no, by, toss) { return this.fix(no, { lines: {}, by, toss }); }
  _fix(no, { lines, cut = null, how, by, toss = false }, at = this.now()) {
    const s = this.s, o = s.sales.find(x => x.no === no); if (!o || o.void) throw new Stop('這一單已經取消了'); if (o.fair !== this.live?.id) throw new Stop('那一場已經收攤，不能改了'); how ??= o.how; by ??= how;
    this._check(lines, cut); for (const k of [how, by]) if (!this.shop.ways.includes(k)) throw new Stop('不能用這種方式付款');
    const p = this.price(lines, cut, Object.fromEntries(o.lines.map(l => [l.sku, l.price]))), none = !p.n, amt = (none ? 0 : p.total) - due(o), q = {}, recut = !none && JSON.stringify(cut) !== JSON.stringify(o.cut ?? null);
    for (const l of o.lines) q[l.sku] = -l.q; for (const l of p.lines) q[l.sku] = (q[l.sku] || 0) + l.q; for (const k of Object.keys(q)) if (!q[k]) delete q[k];
    if (!Object.keys(q).length && how === o.how && !recut) throw new Stop('還沒有改');
    for (const [sku, d] of Object.entries(q)) {
      if (d > 0) { this.post(sku, 'stall', -d, 'sell', { at, fair: o.fair, no }); continue; }
      const L = s.moves.filter(m => m.no === no && m.sku === sku), out = -L.reduce((n, m) => n + m.q, 0), cost = -L.reduce((n, m) => n + m.amt, 0), v = out === -d ? cost : Math.round(cost * -d / out);
      this.post(sku, 'stall', -d, 'void', { at, amt: v, fair: o.fair, no }); if (toss) this.post(sku, 'stall', d, 'toss', { at, amt: -v, fair: o.fair });
    }
    const e = { at, q, amt, ...(amt ? { by } : {}), ...(how !== o.how ? { how: [o.how, how] } : {}), ...(recut ? { cut: true } : {}), ...(toss && Object.values(q).some(d => d < 0) ? { toss: true } : {}) }; (o.log ??= []).push(e); o.how = how;
    if (none) o.void = at; else { o.lines = p.lines; o.off = p.off; if (p.off) o.why = p.why.map(w => w[0]).join('、'); else delete o.why; if (cut) o.cut = cut; else delete o.cut; }
    return { ...e, none, total: none ? 0 : p.total };
  }

  /* 錢盒裡該有多少：帶出門的零錢，加上收的現金，減掉退的現金 */
  till(f) { return f.float + this.sales(f.id).reduce((n, o) => n + (paid(o)['現金'] || 0), 0); }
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
      const name = String(x.name || '').trim().slice(0, 12); if (!name) throw new Stop('要填商品名稱'); if (!whole(x.price, 99999) || !x.price) throw new Stop('售價要填 1 元以上的整數'); const uses = Object.fromEntries(Object.entries(x.uses || {}).filter(([, q]) => q !== 0)), made = Object.keys(uses).length > 0;
      if (made) { if (!whole(x.batch, 999) || !x.batch) throw new Stop('配方一次做幾個，要填 1 以上的整數'); for (const [m, q] of Object.entries(uses)) { if (!this.mat(m)) throw new Stop('找不到這個原料'); if (!whole(q, 99999)) throw new Stop(`${this.mat(m).name}要填整數`); } } else if (!whole(x.cost, 99999)) throw new Stop('沒有配方的話，一個的成本要填整數'); if (!whole(x.days, 365) || !x.days) throw new Stop('可以賣幾天，要填 1 到 365');
      if (s.goods.some(g => g.id !== x.id && g.name === name)) throw new Stop('已經有同名的商品了'); let g = this.good(x.id); if (!g) s.goods.push(g = { id: `new${++s.n.good}` }); Object.assign(g, { name, price: x.price, days: x.days }, x.img ? { img: x.img } : {}); if (made) { Object.assign(g, { batch: x.batch, uses }); delete g.cost; } else { g.cost = x.cost; delete g.batch; delete g.uses; } return { id: g.id };
    });
  }
  hide(id, off = true) { return this.change(() => { const g = this.good(id); if (!g) throw new Stop('找不到這個商品'); if (off) { if (this.level(id).stall.q) throw new Stop('攤位上還有，收攤後再下架'); if (this.goods.length < 2) throw new Stop('至少要留一樣商品'); g.hide = true; } else delete g.hide; }); }
  /* 某個商品的進出，新的在前。帶去攤位和帶回家會記兩筆，只留家裡那筆 */
  trail(id) { let n = 0; return this.s.moves.filter(m => m.sku === id).map(m => { n += m.q; return { ...m, on: n }; }).filter(m => m.why !== 'move' || m.in === 'home').reverse(); }
}
