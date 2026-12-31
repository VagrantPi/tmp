/* 測試共用：店家設定、假的儲存空間、對帳 */
import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.window = {}; new Function(fs.readFileSync(new URL('../content.js', import.meta.url), 'utf8'))(); export const SHOP = window.SHOP;
/* PLAIN 是沒有配方、成本自己填的店，大部分的測試用這個，數字好算；和原料有關的用 SHOP */
const COST = { cinnamon: 38, lemontart: 46, basque: 52, brownie: 30, scone: 20, madeleine: 16, cookie: 17, macaron: 22, pound: 24 }; export const PLAIN = { ...SHOP, goods: SHOP.goods.map(({ uses, batch, ...g }) => ({ ...g, cost: COST[g.id] })) };
export const { Stall, due, iso, paid, pieces, plus } = await import('../js/stall.js'); export const { seed } = await import('../js/seed.js'); export const R = await import('../js/report.js');
export const T0 = +new Date(2026, 11, 30, 10, 30), DAY = 864e5, mem = () => { const v = {}; return { getItem: k => v[k] ?? null, setItem: (k, x) => { v[k] = String(x); }, removeItem: k => { delete v[k]; }, v }; };
/* mk 是空的帳本，home 是家裡先有幾個；clock.t 可以往前調 */
export const mk = (home = {}, store = mem(), shop = PLAIN) => { const clock = { t: T0 }, b = new Stall(shop, store, { now: () => clock.t, seed: Object.keys(home).length ? b => { b._bake(home); } : null }); b.clock = clock; return b; };
export const demo = (t = T0) => new Stall(SHOP, mem(), { now: () => t, seed }), ok = r => { assert.equal(r.stop, undefined, r.stop); return r; };
export const go = (b, pack, float = 1000) => ok(b.start({ place: '測試市集', fee: 500, float, pack }));
/* 帳對不對：任何時候都不會是負的，沒有東西就沒有金額，沒在擺攤時攤位是空的，每一單的數量和進出一致，烤進來的成本 = 賣掉 + 損耗 + 手上的 */
export function sound(b, pure = false) {
  const sum = (l, f) => l.reduce((n, x) => n + f(x), 0), on = {}, amt = {};
  for (const m of b.s.moves) { const k = `${m.sku} ${m.in}`; on[k] = (on[k] || 0) + m.q; amt[k] = (amt[k] || 0) + m.amt; assert.ok(on[k] >= 0, `${k} 變成負的`); assert.ok(amt[k] >= 0, `${k} 金額變成負的`); assert.ok(Number.isInteger(m.amt) && m.q !== 0); if (!on[k]) assert.equal(amt[k], 0); }
  let worth = 0; for (const g of b.s.goods) { const x = b.level(g.id); for (const w of ['home', 'stall']) { assert.equal(x[w].q, on[`${g.id} ${w}`] || 0); assert.equal(x[w].amt, amt[`${g.id} ${w}`] || 0); worth += x[w].amt; } if (!b.live) assert.equal(x.stall.q, 0); const n = sum(b.batches(g.id), y => y.q); assert.equal(n, x.home.q + x.stall.q); assert.ok(b.stale(g.id) >= 0 && b.stale(g.id) <= x.home.q); }
  assert.equal(sum(b.s.moves.filter(m => m.why === 'move'), m => m.q), 0); assert.equal(sum(b.s.moves.filter(m => m.why === 'move'), m => m.amt), 0);
  for (const o of b.s.sales) { const L = b.s.moves.filter(m => m.no === o.no); assert.equal(-sum(L, m => m.q) || 0, o.void ? 0 : pieces(o)); if (o.void) assert.equal(sum(L, m => m.amt), 0); assert.ok(o.off >= 0 && due(o) >= 0); assert.equal(sum(Object.values(paid(o)), x => x), o.void ? 0 : due(o)); }
  /* 原料：不會是負的，用完就沒有金額；扣掉的錢一塊不差地變成商品的成本 */
  const raw = {}; for (const m of b.s.stock) { const x = raw[m.mat] ??= { q: 0, amt: 0 }; x.q += m.q; x.amt += m.amt; assert.ok(x.q >= 0 && x.amt >= 0, `${m.mat} 變成負的`); assert.ok(Number.isInteger(m.q) && Number.isInteger(m.amt) && m.q !== 0); if (!x.q) assert.equal(x.amt, 0); }
  for (const m of b.s.mats) { const x = b.jar(m.id); assert.deepEqual([x.q, x.amt], [raw[m.id]?.q || 0, raw[m.id]?.amt || 0]); worth += x.amt; }
  const baked = sum(b.s.moves.filter(m => m.why === 'bake'), m => m.amt), used = -sum(b.s.stock.filter(m => m.why === 'bake'), m => m.amt), own = baked - used; assert.ok(own >= 0); if (b.shop === SHOP && !b.s.goods.some(g => g.id.startsWith("new")) && pure) assert.equal(own, 0);
  const into = own + sum(b.s.stock.filter(m => ['open', 'buy', 'miss'].includes(m.why)), m => m.amt), p = R.period(b, '2000-01-01', '2100-01-01'); assert.equal(into, p.cost + p.waste + worth);
  assert.equal(p.sales, sum(b.s.sales.filter(o => !o.void), due)); assert.equal(p.gain, p.sales - p.cost - p.waste - p.fee + p.diff); assert.equal(sum(Object.values(p.hours), x => x), p.sales); assert.equal(sum(Object.values(p.ways), x => x), p.sales); assert.equal(sum(p.goods, g => g.amt), p.gross);
}
