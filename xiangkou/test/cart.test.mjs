import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs'; import { Cart } from '../js/cart.js';
const shop = {
  free: 2000, max: 10, ship: { seven: ['7-ELEVEN', 60], fami: ['全家', 60], home: ['宅配', 100] }, codes: { OFF100: { off: 100, min: 1000 }, SHIP: { free: true } },
  goods: [{ id: 'a', price: 780, sizes: ['S', 'M'], colors: [['白', 0, 0, [2, 20]], ['黃', 0, 0, [0, 1]]] }, { id: 'b', price: 480, sizes: ['單一尺寸'], colors: [['白', 0, 0, [5]]] }],
};
const mem = (d = {}) => ({ d, getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }), A = (color, size) => ({ id: 'a', color, size }), B = { id: 'b', color: 0, size: '單一尺寸' };
const make = () => { const m = mem(); return [new Cart(shop, m), m]; };

test('加入、改數量、刪除；不同色、不同尺寸分開算', () => { const [c] = make(); assert.equal(c.add(A(0, 'M')), 1); c.add(A(0, 'M')); c.add(A(1, 'M')); c.add(A(0, 'S')); assert.equal(c.items.length, 3); assert.equal(c.pieces, 4); c.set(A(0, 'M'), 1); assert.equal(c.pieces, 3); c.set(A(0, 'S'), 0); assert.equal(c.items.length, 2); assert.equal(c.sum(), 1560); });
test('不能超過庫存和每筆上限，賣完不能加', () => { const [c] = make(); assert.equal(c.add(A(0, 'S'), 5), 2); assert.equal(c.add(A(0, 'S')), 0); assert.equal(c.n(A(0, 'S')), 2); assert.equal(c.add(A(1, 'S')), 0); assert.equal(c.set(A(0, 'M'), 99), 10); assert.equal(c.add({ id: 'x', color: 0, size: 'S' }), 0); assert.equal(c.add(A(5, 'S')), 0); });
test('運費：滿額免運，空的不收', () => { const [c] = make(); assert.equal(c.fee('seven'), 0); c.add(B); assert.equal(c.fee('seven'), 60); assert.equal(c.fee('fami'), 60); assert.equal(c.fee('home'), 100); c.set(A(0, 'M'), 2); assert.equal(c.sum(), 2040); assert.equal(c.fee('home'), 0); });
test('折扣碼：不分大小寫、有門檻、免運碼、亂打的不行', () => {
  const [c] = make(); c.add(A(0, 'M')); assert.match(c.coupon('off100').error, /1,000/); assert.ok(c.coupon('').error); assert.ok(c.coupon('nope').error); assert.ok(c.coupon('constructor').error);
  assert.deepEqual(c.bill({ way: 'home', code: 'ship' }), { sum: 780, off: 0, points: 0, fee: 0, total: 780 }); c.add(A(0, 'M'));
  assert.deepEqual(c.bill({ way: 'home', code: ' off100 ', points: 12 }), { sum: 1560, off: 100, points: 12, fee: 100, total: 1548 });
});
test('成立訂單：清空購物袋、編號往上加、重新整理還在、連按兩次只有一筆', () => {
  const [c, m] = make(); assert.equal(c.send({ way: 'seven' }), null); c.add(A(0, 'M'), 2); assert.equal(c.send({ way: 'nope' }), null);
  const o = c.send({ way: 'home', pay: 'card', paid: true, code: 'off100', place: '台北市' }, 1); assert.deepEqual([o.no, o.fee, o.off, o.code, o.state, c.pieces, c.total(o)], ['XK1001', 100, 100, 'OFF100', 'packing', 0, 1560]); assert.equal(c.send({ way: 'home' }), null);
  c.add(B); const d = new Cart(shop, m); assert.equal(d.pieces, 1); assert.equal(d.orders.length, 1); assert.equal(d.send({ way: 'seven' }, 2).no, 'XK1002');
});
test('庫存：買了就少，取消或退貨加回來', () => {
  const [c, m] = make(); c.add(A(0, 'S'), 2); const o = c.send({ way: 'seven', pay: 'cash' }); assert.equal(c.stock(A(0, 'S')), 0); assert.equal(c.add(A(0, 'S')), 0); assert.equal(new Cart(shop, m).stock(A(0, 'S')), 0);
  assert.ok(c.cancel(o.no)); assert.equal(c.stock(A(0, 'S')), 2); assert.equal(c.cancel(o.no), false); assert.equal(c.next(o.no), false);
});
test('進度：超商四步、宅配三步，取貨時才算付清，寄出後不能取消', () => {
  const [c] = make(), walk = way => { c.add(B); const o = c.send({ way, pay: 'cash' }), s = [o.state]; assert.equal(o.paid, false); while (c.next(o.no)) { s.push(o.state); if (o.state === 'sent') { assert.equal(c.cancel(o.no), false); assert.ok(o.track); } } assert.equal(o.paid, true); assert.ok(c.giveBack(o.no)); return s; };
  assert.deepEqual(walk('fami'), ['packing', 'sent', 'arrived', 'done']); assert.deepEqual(walk('home'), ['packing', 'sent', 'done']); assert.equal(c.stock(B), 5);
});
test('ATM：還沒轉先等，轉好才備貨，等的時候可以取消', () => { const [c] = make(); c.add(B); const o = c.send({ way: 'seven', pay: 'atm' }); assert.equal(o.state, 'wait'); assert.equal(c.stock(B), 4); c.next(o.no); assert.deepEqual([o.state, o.paid], ['packing', true]); c.add(B); const p = c.send({ way: 'seven', pay: 'atm' }); assert.ok(c.cancel(p.no)); });
test('換尺寸：拿到後、有貨才行，庫存跟著換', () => {
  const [c] = make(); c.add(A(0, 'M')); const o = c.send({ way: 'home', pay: 'card', paid: true }); assert.equal(c.swap(o.no, 0, 'S'), false); while (c.next(o.no)); assert.equal(c.swap(o.no, 0, 'M'), false); assert.ok(c.swap(o.no, 0, 'S'));
  assert.deepEqual([o.state, c.stock(A(0, 'S')), c.stock(A(0, 'M'))], ['packing', 1, 20]); c.add(A(1, 'M')); const p = c.send({ way: 'home', pay: 'card', paid: true }); while (c.next(p.no)); assert.equal(c.swap(p.no, 0, 'S'), false);
});
test('舊版訂單讀得到，壞掉的紀錄不會進來', () => {
  const old = new Cart(shop, mem({ xiangkou: '{"items":[],"orders":[{"no":"XK1001","at":1,"way":"store","fee":60,"items":[{"id":"b","color":0,"size":"單一尺寸","n":1}]}]}' })); assert.deepEqual([old.orders[0].way, old.orders[0].state, old.total(old.orders[0])], ['seven', 'done', 540]);
  for (const v of ['{', 'null', '{"items":[{"id":"a","color":9,"size":"M","n":1},{"id":"a","color":1,"size":"S","n":1}],"orders":[null,{"no":"1","way":"x","items":[]},{"no":"2","way":"x","items":[{"id":"b","color":0,"size":"單一尺寸","n":1}]}]}']) { const c = new Cart(shop, mem({ xiangkou: v })); assert.equal(c.pieces, 0); assert.equal(c.orders.length, 0); }
});
test('就算多傳了收件資料，也不會存下來', () => { const [c, m] = make(); c.add(B); c.send({ way: 'home', place: '台北市', name: '王小巷', phone: '0900000000', mail: 'demo@example.com', addr: '示範路 1 號' }); assert.doesNotMatch(m.d.xiangkou, /王小巷|0900000000|example|示範路/); });
test('商品資料：照片都在、庫存和尺寸數一致、每個尺寸都有尺寸表、搭配和門市都對得上', () => {
  const w = {}; new Function('window', readFileSync(new URL('../content.js', import.meta.url), 'utf8'))(w); const S = w.SHOP, ids = S.goods.map(g => g.id); assert.equal(new Set(ids).size, 12);
  for (const g of S.goods) {
    assert.ok(S.kinds.includes(g.kind)); assert.equal(g.pair.length, 3); for (const p of g.pair) assert.ok(ids.includes(p) && p !== g.id, g.id + p);
    for (const z of g.sizes) assert.equal(g.chart.rows[z].length, g.chart.cols.length, g.id + z);
    for (const [n, , f, k] of g.colors) { assert.equal(k.length, g.sizes.length, g.id + n); for (const x of ['.webp', '-480.avif', '-800.avif', '-1200.avif', '-z.webp', '-z-800.avif']) assert.ok(existsSync(new URL(`../photos/${f}${x}`, import.meta.url)), f + x); }
  }
  for (const k of S.kinds) assert.ok(S.goods.some(g => g.kind === k)); for (const c of Object.values(S.area)) for (const shops of Object.values(c)) assert.ok(shops.length >= 2);
});
