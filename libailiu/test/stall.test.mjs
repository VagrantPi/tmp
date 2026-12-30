import test from 'node:test'; import assert from 'node:assert/strict'; import { DAY, SHOP, Stall, T0, demo, due, go, iso, mem, mk, ok, plus, sound } from './kit.mjs';

test('示範資料：帳對得起來，同一天每次都一樣，任何一天打開都有今天這一場', () => {
  const b = demo(); sound(b); assert.deepEqual(b.s, demo().s); assert.equal(b.live, undefined); assert.ok(b.s.fairs.filter(f => f.shut).length >= 16);
  for (let d = 0; d < 14; d++) { const x = demo(T0 + d * DAY); sound(x); assert.equal(x.next.date, iso(T0 + d * DAY)); assert.ok(x.s.moves.every(m => m.at < T0 + d * DAY)); assert.ok(x.s.fairs.filter(f => !f.open).length === 5); }
});
test('出攤：從家裡搬到攤位；帶得比家裡多，多的算早上剛烤好', () => {
  const b = mk({ scone: 5, cookie: 10 }), r = go(b, { scone: 8, cookie: 4 }); assert.deepEqual([r.n, r.baked, r.tossed], [12, 3, 0]); assert.equal(b.level('scone').stall.q, 8); assert.equal(b.level('scone').home.q, 0); assert.equal(b.level('cookie').home.q, 6); assert.equal(b.live.float, 1000); sound(b);
  assert.match(b.start({ place: 'x', fee: 0, float: 0, pack: { scone: 1 } }).stop, /還有一場/); assert.equal(b.s.fairs.length, 1);
});
test('出攤：今天排好的那場可以臨時改市集，不會變成兩場', () => {
  const b = mk({ scone: 5 }); const { id } = ok(b.plan({ date: b.today, place: '甲市集', fee: 300 })); assert.equal(b.next.id, id); const r = ok(b.start({ place: '乙市集', fee: 800, float: 0, pack: { scone: 1 } })); assert.equal(r.id, id); assert.deepEqual([b.live.place, b.live.fee], ['乙市集', 800]); assert.equal(b.s.fairs.length, 1);
});
test('過期的在出攤時先丟掉，不會帶去賣', () => {
  const b = mk({ scone: 6, cookie: 6 }); b.clock.t += DAY; assert.equal(b.stale('scone'), 0); b.clock.t += DAY; assert.equal(b.stale('scone'), 6); assert.equal(b.stale('cookie'), 0); assert.equal(b.fine('scone'), 0);
  const r = go(b, { scone: 4, cookie: 6 }); assert.deepEqual([r.tossed, r.baked], [6, 4]); assert.deepEqual(b.batches('scone'), [{ day: iso(b.clock.t), q: 4, last: plus(iso(b.clock.t), 1) }]); sound(b);
});
test('先賣舊的：手上剩的是最近烤的那幾批', () => {
  const b = mk({ madeleine: 10 }); b.clock.t += DAY; ok(b.bake({ madeleine: 5 })); assert.deepEqual(b.batches('madeleine').map(x => x.q), [10, 5]); go(b, { madeleine: 15 }); ok(b.sell({ lines: { madeleine: 12 }, how: 'LINE Pay' })); assert.deepEqual(b.batches('madeleine').map(x => x.q), [3]); assert.equal(b.fine('madeleine', plus(b.today, 4)), 3); assert.equal(b.fine('madeleine', plus(b.today, 5)), 0);
});
test('算錢：小點每 6 個折 50，可以再打折，不會折到變負的', () => {
  const b = mk(); assert.equal(b.price({ cookie: 5 }).total, 300); assert.equal(b.price({ cookie: 3, macaron: 2, madeleine: 1 }).total, 310); assert.equal(b.price({ cookie: 13 }).total, 13 * 60 - 100); assert.equal(b.price({ cookie: 6, scone: 1 }, { pct: 10 }).total, 380 - 38); assert.deepEqual(b.price({ scone: 1 }, { off: 500 }), { lines: [{ sku: 'scone', q: 1, price: 70 }], sum: 70, off: 70, why: [['折扣', 70]], total: 0, n: 1 }); assert.equal(b.price({}).total, 0);
});
test('結帳：扣攤位的貨、算找零；錢不夠、貨不夠、付款方式不對都擋下來，而且什麼都沒變', () => {
  const b = mk({ scone: 3 }); assert.match(b.sell({ lines: { scone: 1 }, how: '現金', got: 100 }).stop, /要先出攤/); go(b, { scone: 3 }); const before = JSON.stringify(b.s);
  for (const [x, why] of [[{ lines: { scone: 1 }, how: '現金', got: 50 }, /還差 20 元/], [{ lines: { scone: 1 }, how: '現金' }, /要填收了多少/], [{ lines: { scone: 4 }, how: 'LINE Pay' }, /攤位上只有 3 個/], [{ lines: {}, how: 'LINE Pay' }, /還沒有東西/], [{ lines: { scone: 1.5 }, how: 'LINE Pay' }, /整數/], [{ lines: { scone: 1 }, how: '刷臉' }, /付款/], [{ lines: { scone: 1 }, cut: { off: -5 }, how: 'LINE Pay' }, /折扣/], [{ lines: { nope: 1 }, how: 'LINE Pay' }, /找不到/]]) { assert.match(b.sell(x).stop, why); assert.equal(JSON.stringify(b.s), before); }
  const r = ok(b.sell({ lines: { scone: 2 }, how: '現金', got: 500 })); assert.deepEqual([r.total, r.back], [140, 360]); assert.equal(b.level('scone').stall.q, 1); assert.equal(b.till(b.live), 1140); sound(b);
});
test('取消一單：東西照原本的成本回來，錢盒該有的錢也扣回去；收攤後不能取消', () => {
  const b = mk({ scone: 3 }); go(b, { scone: 3 }); const x = b.level('scone').stall.amt, a = ok(b.sell({ lines: { scone: 3 }, how: '現金', got: 210 })); assert.equal(b.level('scone').stall.amt, 0); assert.ok(b.carried(b.live.id).get('scone').out);
  assert.deepEqual(ok(b.void(a.no)), { total: 210, how: '現金' }); assert.equal(b.level('scone').stall.q, 3); assert.equal(b.level('scone').stall.amt, x); assert.equal(b.till(b.live), 1000); assert.equal(b.carried(b.live.id).get('scone').out, 0); assert.match(b.void(a.no).stop, /已經取消/);
  const c = ok(b.sell({ lines: { scone: 1 }, how: 'LINE Pay' })); ok(b.shut({ till: 1000 })); assert.match(b.void(c.no).stop, /已經收攤/); sound(b);
});
test('收攤：少的記成對不上，報廢的不回家，錢盒算出差多少，攤位清空', () => {
  const b = mk({ scone: 10, cookie: 10, pound: 5 }); go(b, { scone: 10, cookie: 10, pound: 5 }); ok(b.sell({ lines: { scone: 4, cookie: 6 }, how: '現金', got: 1000 })); ok(b.taste('cookie')); assert.deepEqual(b.wrap().map(x => [x.sku, x.left, x.toss]), [['scone', 6, true], ['cookie', 3, false], ['pound', 5, true]]);
  assert.match(b.shut({ left: { scone: 1.5 }, till: 0 }).stop, /整數/); assert.match(b.shut({}).stop, /錢盒/); const r = ok(b.shut({ left: { cookie: 2 }, toss: ['scone'], till: 1580 })); assert.equal(r.diff, 1580 - 1000 - (280 + 360 - 50)); assert.equal(b.live, undefined);
  const c = b.carried(r.id); assert.deepEqual([c.get('scone').tossed, c.get('scone').home, c.get('cookie').miss, c.get('cookie').tried, c.get('cookie').home, c.get('pound').home], [6, 0, -1, 1, 2, 5]); assert.equal(b.level('cookie').home.q, 2); assert.equal(b.level('scone').home.q, 0); sound(b);
});
test('收攤時數到比帳上多，也記得進去；試吃和中途補貨都算這一場的', () => {
  const b = mk({ scone: 4 }); go(b, { scone: 2 }); ok(b.sell({ lines: { scone: 2 }, how: 'LINE Pay' })); assert.match(b.taste('scone').stop, /只有 0 個/); const r = ok(b.more({ scone: 3 })); assert.deepEqual([r.n, r.baked], [3, 1]); assert.equal(b.carried(b.live.id).get('scone').brought, 5); const { id } = ok(b.shut({ left: { scone: 4 }, till: 1000 })); assert.equal(b.carried(id).get('scone').miss, 1); assert.equal(b.level('scone').home.q, 4); sound(b);
});
test('撐不到下一場的預設報廢；下一場排得近就帶回家', () => {
  const b = mk({ brownie: 6 }); go(b, { brownie: 6 }); assert.equal(b.wrap()[0].toss, true); ok(b.plan({ date: plus(b.today, 3), place: '近的', fee: 0 })); assert.equal(b.after(b.today), plus(b.today, 3)); assert.equal(b.wrap()[0].toss, false);
});
test('建議帶幾個：照同一個市集最近的銷售，提早賣完的多抓一點，沒紀錄就用設定的', () => {
  const b = mk(); assert.equal(b.suggest('甲').scone, 20); const day = (sold, brought) => { ok(b.start({ place: '甲', fee: 0, float: 0, pack: { scone: brought } })); ok(b.sell({ lines: { scone: sold }, how: 'LINE Pay' })); ok(b.shut({ till: 0 })); b.clock.t += 7 * DAY; }; day(8, 12); assert.equal(b.suggest('甲').scone, 8); day(12, 12); assert.equal(b.suggest('甲').scone, Math.ceil((8 + 15) / 2)); assert.equal(b.suggest('沒去過').scone, 12); assert.equal(b.suggest('甲').cookie, 30);
});
test('排場次：同一天只排一場，過去的不能排，開始了不能取消', () => {
  const b = mk({ scone: 2 }), d = plus(b.today, 5), { id } = ok(b.plan({ date: d, place: '甲', fee: 100 })); assert.match(b.plan({ date: d, place: '乙', fee: 0 }).stop, /已經排了/); assert.match(b.plan({ date: plus(b.today, -1), place: '乙', fee: 0 }).stop, /過了/); assert.match(b.plan({ date: '', place: '乙', fee: 0 }).stop, /日期/); assert.match(b.plan({ date: d, place: ' ', fee: 0 }).stop, /名稱/); assert.match(b.plan({ date: d, place: '乙', fee: 1.5 }).stop, /攤租/);
  ok(b.drop(id)); assert.equal(b.s.fairs.length, 0); const r = go(b, { scone: 1 }); assert.match(b.drop(r.id).stop, /不能取消/);
});
test('商品：可以新增、改價、下架；舊的帳不跟著變', () => {
  const b = mk({ scone: 4 }); go(b, { scone: 4 }); ok(b.sell({ lines: { scone: 1 }, how: 'LINE Pay' })); ok(b.keep({ id: 'scone', name: '司康', price: 99, cost: 50, days: 2 })); assert.equal(due(b.s.sales[0]), 70); assert.equal(b.price({ scone: 1 }).total, 99); assert.equal(b.carried(b.live.id).get('scone').cost, 20);
  assert.match(b.hide('scone').stop, /收攤後/); const { id } = ok(b.keep({ name: '可麗露', price: 85, cost: 25, days: 1, img: 'data:,x' })); assert.equal(b.good(id).img, 'data:,x'); ok(b.keep({ id, name: '可麗露', price: 90, cost: 25, days: 1 })); assert.equal(b.good(id).img, 'data:,x'); assert.match(b.keep({ name: '司康', price: 1, cost: 0, days: 1 }).stop, /同名/); assert.match(b.keep({ name: 'x', price: 0, cost: 0, days: 1 }).stop, /售價/); assert.match(b.keep({ name: 'x', price: 1, cost: 0, days: 0 }).stop, /幾天/);
  ok(b.hide(id)); assert.ok(!b.goods.some(g => g.id === id)); ok(b.hide(id, false)); assert.ok(b.goods.some(g => g.id === id)); sound(b);
});
test('家裡的盤點和報廢', () => { const b = mk({ scone: 5 }); ok(b.count('scone', 3)); ok(b.toss('scone', 1)); assert.equal(b.level('scone').home.q, 2); assert.match(b.count('scone', 2).stop, /一樣/); assert.match(b.toss('scone', 9).stop, /只有 2 個/); assert.match(b.tossStale().stop, /沒有過期/); assert.match(b.bake({}).stop, /還沒填/); assert.deepEqual(b.trail('scone').map(m => [m.why, m.q, m.on]), [['toss', -1, 2], ['count', -2, 3], ['bake', 5, 5]]); sound(b); });
test('結帳端和後台各開一個：都看得到對方剛改的，復原不會蓋掉別人的', () => {
  const store = mem(), a = mk({ scone: 9 }, store); go(a, { scone: 9 }); const z = new Stall(SHOP, store, { now: () => T0 }); assert.equal(z.live.id, a.live.id); ok(z.keep({ id: 'scone', name: '司康', price: 80, cost: 20, days: 2 })); const r = ok(a.sell({ lines: { scone: 1 }, how: 'LINE Pay' })); assert.equal(r.total, 80); assert.equal(z.undo(), false); z.read(); assert.equal(z.s.sales.length, 1); ok(z.bake({ cookie: 3 })); assert.equal(z.undo(), true); assert.equal(z.level('cookie').home.q, 0); a.read(); assert.equal(a.s.sales.length, 1); sound(z);
});
test('存的資料壞掉就用示範資料；不能存也還能用；重設會回到一開始', () => {
  for (const bad of ['{', '{}', 'null', '{"v":1,"rev":2}', '[]']) { const s = mem(); s.setItem('libailiu', bad); assert.ok(new Stall(SHOP, s, { now: () => T0, seed: b => { b._bake({ scone: 1 }); } }).level('scone').home.q === 1); }
  const b = new Stall(SHOP, { getItem: () => null, setItem() { throw new Error('滿了'); } }, { now: () => T0, seed: b => { b._bake({ scone: 1 }); } }); ok(b.bake({ scone: 4 })); b.read(); assert.equal(b.level('scone').home.q, 5); b.reset(); assert.equal(b.level('scone').home.q, 1);
});
test('示範用的一批客人：帳一樣對得起來，賣光了就說沒東西賣', async () => {
  const { crowd } = await import('../js/seed.js'), b = demo(); assert.match(b.sell({ lines: { scone: 1 }, how: 'LINE Pay' }).stop, /要先出攤/); ok(b.start({ place: b.next.place, fee: b.next.fee, float: 2000, pack: b.suggest(b.next.place) })); let n = 0; for (let i = 0; i < 12 && b.goods.some(g => b.level(g.id).stall.q); i++) { const r = ok(crowd(b, 15)); n += r.n; sound(b); } assert.equal(b.sales(b.live.id).length, n); assert.equal(b.goods.reduce((q, g) => q + b.level(g.id).stall.q, 0), 0); ok(b.shut({ till: b.till(b.live) })); sound(b);
});
