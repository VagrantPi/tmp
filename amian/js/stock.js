/* 庫存、訂單、進貨的規則：只管資料，不碰畫面。
   沒有「現在幾件」這種欄位，只有一筆筆進出（moves），件數和金額都由進出加總，所以每個數字都查得到來源。
   一筆進出 { at, sku, q, amt, why, ref, i }：q 進為正、出為負；amt 是這幾件的成本。出貨時照當下的平均成本算好記下來，之後進價變了也不會改到舊的。
   why：open 期初、in 進貨、out 出貨、back 退貨、count 盤點。出貨和退貨的 ref 是訂單編號，i 是訂單的第幾行。
   一張訂單 { no, from, ref, at, name, note, lines: [{ sku, q, price, out }], done, void }：out 是已經出了幾件。
   一張進貨單 { no, vendor, at, eta, lines: [{ sku, q, cost, got }], done, shut }：got 是已經到了幾件，shut 是剩下的不等了。 */
const DAY = 864e5, KEY = 'amian', two = n => String(n).padStart(2, '0');
export const iso = at => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
/* 不合規則時丟這個，訊息直接給人看 */
export class Stop extends Error {}
const whole = n => Number.isInteger(n) && n >= 0 && n <= 99999;
/* 存的資料能不能用：格式要對，而且每個貨號都還在（換過品項的話，舊的示範資料就不要了） */
const good = (s, skus, like) => !!s && typeof s === 'object' && Number.isInteger(s.rev) && Object.entries(like).every(([k, v]) => !Array.isArray(v) || Array.isArray(s[k])) && [...s.moves, ...[...s.orders, ...s.buys, ...(s.quotes || [])].flatMap(x => x.lines)].every(l => skus.has(l.sku));

/* 把品項、尺寸、花色攤開成一個個貨號 */
export function skus(shop) {
  const out = new Map();
  for (const [g, G] of Object.entries(shop.goods)) for (const z of G.sizes.length ? G.sizes : ['']) for (const c of G.cloth) {
    const id = [g, z, c].filter(Boolean).join('-'), of = v => typeof v === 'object' ? v[z] : v;
    out.set(id, { id, good: g, size: z, cloth: c, name: `${G.cloth.length > 1 ? shop.cloth[c] : ''}${G.name}${z ? ` ${shop.sizes[z]}` : ''}`, price: of(G.price), cost: of(G.cost), low: of(G.low), vendor: G.from });
  }
  return out;
}

export class Books {
  constructor(shop, store, { now = () => Date.now(), seed = null } = {}) { this.shop = shop; this.store = store; this.now = now; this.seed = seed; this.skus = skus(shop); this.read(); }
  blank() { return { rev: 0, moves: [], orders: [], buys: [], map: {}, did: {}, n: { order: 1000, buy: 100 } }; }
  fresh() { this.s = this.blank(); this.lv = null; this.seed?.(this); this.s.rev = 0; this.s.did = {}; this.lv = null; }
  /* 每次要改之前都先重讀，兩個分頁才不會互相蓋掉。存不進去時就只用手上這份 */
  read() {
    if (this.stuck) return;
    let d; try { d = JSON.parse(this.store.getItem(KEY)); } catch { d = null; }
    if (good(d, this.skus, this.blank())) { this.s = d; this.lv = null; } else if (!this.s || this.s.rev) this.fresh();
  }
  save() { try { this.store.setItem(KEY, JSON.stringify(this.s)); } catch { this.stuck = true; } }
  reset() { try { this.store.removeItem(KEY); } catch { /* 不能存就算了 */ } this.stuck = false; this.back = null; this.fresh(); }
  /* 所有改動都走這裡：中途不合規則就整個還原，回傳 { stop: 原因 } */
  change(fn) {
    this.read(); const before = JSON.stringify(this.s); let r;
    try { r = fn(this.s) || {}; } catch (e) { this.s = JSON.parse(before); this.lv = null; if (e instanceof Stop) return { stop: e.message }; throw e; }
    this.s.rev++; this.back = { before, rev: this.s.rev }; this.lv = null; this.save(); return r;
  }
  /* 復原剛剛那一步；中間又有別的改動就不行 */
  undo() {
    this.read(); if (this.back?.rev !== this.s.rev) return false;
    const rev = this.s.rev; this.s = JSON.parse(this.back.before); this.s.rev = rev + 1; this.back = null; this.lv = null; this.save(); return true;
  }

  /* 每個貨號現在的狀況：on 櫃上、held 已接單還沒出、free 可賣、coming 在路上、sold 30 天賣出、amt 庫存金額、avg 平均成本 */
  level(id) {
    if (!this.lv) {
      this.lv = new Map([...this.skus.keys()].map(k => [k, { on: 0, amt: 0, held: 0, coming: 0, sold: 0 }])); const since = this.now() - 30 * DAY;
      for (const m of this.s.moves) { const x = this.lv.get(m.sku); if (!x) continue; x.on += m.q; x.amt += m.amt; if ((m.why === 'out' || m.why === 'back') && m.at >= since) x.sold -= m.q; }
      for (const o of this.s.orders) if (open(o)) for (const l of o.lines) this.lv.get(l.sku).held += l.q - l.out;
      for (const b of this.s.buys) if (open(b)) for (const l of b.lines) this.lv.get(l.sku).coming += l.q - l.got;
      for (const [k, x] of this.lv) { x.free = x.on - x.held; x.avg = x.on ? x.amt / x.on : this.skus.get(k).cost; }
    }
    return this.lv.get(id);
  }
  /* 記一筆進出。cost 是單價，amt 是總額，都沒給就用現在的平均成本。金額都是整數；最後一件出去時把剩下的金額一起帶走，所以沒有庫存就一定沒有金額 */
  post(sku, q, why, ref, { cost, amt: all, at = this.now(), i } = {}) {
    const x = this.level(sku), k = this.skus.get(sku); if (!x) throw new Stop('找不到這個品項');
    if (x.on + q < 0) throw new Stop(`${k.name}櫃上只有 ${x.on} 件`);
    const amt = all != null ? all : cost != null ? q * cost : x.on + q === 0 ? -x.amt : Math.round(q * (x.on ? x.amt / x.on : k.cost));
    this.s.moves.push({ at, sku, q, amt: amt || 0, why, ref, ...(i == null ? {} : { i }) }); x.on += q; x.amt += amt;
  }

  /* 櫃上的貨先給先下單的人。extra 是還沒匯入、想先試算的訂單。
     回傳 Map(訂單 → { ready, lines: [{ sku, need, have }], lack })，lack 是還缺幾件 */
  share(extra = []) {
    const pool = new Map(), out = new Map();
    for (const o of [...this.s.orders.filter(open), ...extra].sort((a, b) => a.at - b.at || (a.no ?? Infinity) - (b.no ?? Infinity) || 0)) {
      const lines = o.lines.map(l => { const left = pool.get(l.sku) ?? this.level(l.sku).on, need = l.q - (l.out || 0), have = Math.min(left, need); pool.set(l.sku, left - have); return { sku: l.sku, need, have }; });
      const lack = lines.reduce((n, l) => n + l.need - l.have, 0); out.set(o, { ready: !lack, lines, lack });
    }
    return out;
  }
  ready() { return [...this.share()].filter(([, x]) => x.ready).map(([o]) => o); }
  order(no) { return this.s.orders.find(o => o.no === no); }
  buy(no) { return this.s.buys.find(b => b.no === no); }
  has(ref) { return this.s.orders.find(o => o.ref === ref); }

  /* 收下匯入的訂單；同一個訂單編號只收一次。learn 是「平台上的名稱 → 貨號」，記起來下次自動認得 */
  take(list, learn = {}) {
    return this.change(s => {
      const nos = []; let skipped = 0;
      for (const o of [...list].sort((a, b) => a.at - b.at)) {
        if (this.has(o.ref)) { skipped++; continue; }
        if (!o.lines.length || o.lines.some(l => !this.skus.has(l.sku) || !whole(l.q) || !l.q || !whole(l.price))) throw new Stop(`訂單 ${o.ref} 的內容不完整`);
        s.orders.push({ no: ++s.n.order, from: o.from, ref: o.ref, at: o.at, name: o.name, note: o.note, lines: o.lines.map(l => ({ sku: l.sku, q: l.q, price: l.price, out: 0 })) }); nos.push(s.n.order);
      }
      if (!nos.length) throw new Stop('沒有新的訂單可以匯入');
      Object.assign(s.map, learn); s.did.take = true; return { nos, skipped };
    });
  }
  /* 出貨。預設要整張都有貨才出；part 是先出有的，剩下的繼續等 */
  ship(nos, part = false) {
    return this.change(s => {
      const plan = this.share(); let n = 0;
      for (const no of nos) {
        const o = this.order(no), x = plan.get(o); if (!x) throw new Stop('這張訂單剛剛有變動，請再看一次');
        if (!x.ready && !part) throw new Stop(`${o.name}的訂單還缺 ${x.lack} 件`);
        if (!x.lines.some(l => l.have)) throw new Stop('這張訂單現在沒有可以先出的');
        x.lines.forEach((l, i) => { if (l.have) { this.post(l.sku, -l.have, 'out', o.no, { i }); o.lines[i].out += l.have; n += l.have; } });
        if (o.lines.every(l => l.out === l.q)) o.done = this.now();
      }
      s.did.ship = true; return { n };
    });
  }
  cancel(no) {
    return this.change(() => {
      const o = this.order(no); if (!o || !open(o)) throw new Stop('這張訂單不能取消');
      if (o.lines.some(l => l.out)) throw new Stop('這張已經出過貨，要用退貨處理'); o.void = this.now();
    });
  }

  /* 建議補貨：可賣加上在路上的，低於安全量才列出來；補到夠賣一個月，湊成整箱 */
  suggest() {
    return [...this.skus.values()].map(k => {
      const x = this.level(k.id), have = x.free + x.coming, want = Math.max(k.low * 2, k.low + x.sold), pack = this.shop.vendors[k.vendor].pack;
      return { ...k, ...x, have, q: have < k.low ? Math.ceil((want - have) / pack) * pack : 0 };
    }).filter(k => k.q).sort((a, b) => a.have - a.low - (b.have - b.low));
  }
  place(vendor, lines) {
    return this.change(s => {
      const V = this.shop.vendors[vendor], L = lines.filter(l => l.q !== 0); if (!V || !L.length) throw new Stop('還沒選要進什麼貨');
      for (const l of L) if (this.skus.get(l.sku)?.vendor !== vendor || !whole(l.q) || !whole(l.cost)) throw new Stop('件數和進價要填整數');
      if (new Set(L.map(l => l.sku)).size !== L.length) throw new Stop('同一個品項填了兩次');
      const no = ++s.n.buy; s.buys.push({ no, vendor, at: this.now(), eta: iso(this.now() + V.days * DAY), lines: L.map(l => ({ sku: l.sku, q: l.q, cost: l.cost, got: 0 })) }); s.did.place = true; return { no };
    });
  }
  /* 到貨入庫，可以分批。freed 是因為這批貨而變成可以出貨的訂單 */
  receive(no, got) {
    return this.change(s => {
      const b = this.buy(no); if (!b || !open(b)) throw new Stop('這張進貨單已經結束了');
      const was = new Set(this.ready().map(o => o.no)); let n = 0;
      for (const l of b.lines) {
        const q = got[l.sku] ?? 0; if (!whole(q)) throw new Stop('件數要填整數'); if (q > l.q - l.got) throw new Stop(`${this.skus.get(l.sku).name}只差 ${l.q - l.got} 件，不能填 ${q}`);
        if (q) { this.post(l.sku, q, 'in', b.no, { cost: l.cost }); l.got += q; n += q; }
      }
      if (!n) throw new Stop('還沒填到了幾件'); if (b.lines.every(l => l.got === l.q)) b.done = this.now();
      s.did.receive = true; return { n, left: b.lines.reduce((t, l) => t + l.q - l.got, 0), freed: this.ready().filter(o => !was.has(o.no)).map(o => o.no) };
    });
  }
  /* 廠商補不齊，剩下的不等了 */
  shut(no) { return this.change(() => { const b = this.buy(no); if (!b || !open(b)) throw new Stop('這張進貨單已經結束了'); b.shut = this.now(); }); }
  /* 盤點：填實際數到幾件，差額記成一筆 */
  count(sku, real, note) {
    return this.change(() => { if (!whole(real)) throw new Stop('件數要填整數'); const d = real - this.level(sku).on; if (!d) throw new Stop('和系統的數字一樣，不用改'); this.post(sku, d, 'count', note); return { d }; });
  }
  /* 某個貨號的進出，新的在前，每筆帶著當時剩幾件 */
  trail(sku) { let on = 0; return this.s.moves.filter(m => m.sku === sku).map(m => ({ ...m, on: on += m.q })).reverse(); }
}
export const open = x => !x.done && !x.void && !x.shut;
export const total = o => o.lines.reduce((n, l) => n + l.q * (l.price ?? l.cost), 0);
export const pieces = o => o.lines.reduce((n, l) => n + l.q, 0);
