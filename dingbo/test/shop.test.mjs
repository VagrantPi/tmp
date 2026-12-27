import test from 'node:test'; import assert from 'node:assert/strict';
import { SHOP } from '../content.js'; import { Cart, Orders, net, sameDay } from '../js/order.js'; import { ShopState } from '../js/shopstate.js'; import { summary, drawer, bills, csv } from '../js/report.js'; import { sample } from '../js/sample.js';
const mem = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; } });
const T = new Date(2026, 11, 27, 12, 30).getTime(), DAY = 864e5;
function set() { const s = mem(), o = new Orders(SHOP, s), put = (pay, opt, ...ids) => { const c = new Cart(SHOP, null); c.setTable(opt.table || 0); ids.forEach(i => c.add(i)); return o.place(c, pay, { at: T, ...opt }); }; return { s, o, put }; }
test('號碼每天從 101 開始，跨日同號不會搞混', () => {
  const { o, put } = set(); const a = put('line', { at: T - DAY }, 'lurou'), b = put('counter', {}, 'pidan'); assert.deepEqual([a.no, b.no], [101, 101]); assert.notEqual(a.key, b.key);
  o.call(a.key); assert.deepEqual(o.list.map(x => x.state), ['ready', 'cooking']); assert.equal(o.find(101).key, b.key);
});
test('收款：合併收、不能重複收、線上的本來就收了', () => {
  const { o, put } = set(); const a = put('counter', { table: 3 }, 'lurou'), b = put('counter', { table: 3, party: a.party }, 'pidan'), c = put('line', { table: 3, off: 12, party: a.party }, 'qingcai'); assert.equal(c.paid.how, 'line'); assert.equal(o.parties(3).length, 1); assert.equal(o.leave(3, a.party), false);
  assert.equal(o.settle([a.key, c.key]), null); assert.equal(o.find(a.key).paid, null); assert.equal(o.settle([a.key, b.key], 'cash', T), 95); assert.equal(o.settle([a.key]), null); assert.equal(o.settle([], 'cash'), null); assert.equal(o.settle([b.key], '亂寫'), null);
  assert.equal(o.at(3).length, 3); assert.equal(o.leave(3, a.party), false); for (const x of [a, b, c]) o.call(x.key); assert.equal(o.leave(3, a.party), true); assert.equal(o.at(3).length, 0);
});
test('改單：未收才能改，舊菜維持原價，加了就回廚房', () => {
  const { o, put } = set(); const a = put('counter', { table: 2 }, 'lurou', 'pidan'), b = put('line', {}, 'lurou'); o.find(a.key).items[0].price = 40; o.save(); o.call(a.key); o.finish(a.key);
  assert.equal(o.revise(b.key, [{ id: 'lurou', qty: 2 }]), null); assert.equal(o.revise(a.key, []), null); assert.equal(o.revise(a.key, [{ id: 'x', qty: 1 }]), null);
  let r = o.revise(a.key, [{ id: 'lurou', qty: 1 }]); assert.deepEqual([r.total, r.state, r.table], [40, 'done', 2]);
  r = o.revise(a.key, [{ id: 'lurou', qty: 1 }, { id: 'congyou', qty: 2 }]); assert.deepEqual([r.total, r.state, r.items.map(l => l.ok)], [130, 'cooking', [true, false]]);
});
test('作廢：不算營業額，已收的列出要退多少，之後不能再動', () => {
  const { o, put } = set(); const a = put('jko', { off: 15 }, 'hongshao'), b = put('counter', {}, 'lurou'); assert.equal(o.void(a.key, '點錯了', T).void.back, 145); assert.equal(o.void(b.key, '客人不要了', T).void.back, 0);
  assert.equal(o.void(a.key, 'x'), null); assert.equal(o.call(a.key), null); assert.equal(o.settle([b.key]), null); const r = summary(o.list, T); assert.deepEqual([r.sales, r.count, r.voids.length, r.voidSum], [0, 0, 2, 190]);
});
test('報表：折抵、未收、跨日收款', () => {
  const { o, put } = set(); put('line', { off: 12 }, 'hongshao'); const b = put('counter', { from: 'counter' }, 'lurou'); const y = put('counter', { at: T - DAY }, 'pidan'); let r = summary(o.list, T);
  assert.deepEqual([r.sales, r.gross, r.off, r.owe, r.oweCount], [148, 160, 12, 45, 1]); o.settle([b.key, y.key], 'cash', T); r = summary(o.list, T); assert.deepEqual([r.sales, r.owe, r.cash, r.from.counter.sum, r.avg], [243, 0, 95, 45, 81]); assert.equal(summary(o.list, T - DAY).sales, 0);
});
test('找零與關帳', () => { assert.deepEqual(bills(95), [95, 100, 500, 1000]); assert.deepEqual(bills(500), [500, 1000]); assert.deepEqual(bills(1230), [1230, 1300, 1500, 2000]); assert.deepEqual(drawer(3000, 1200, 4150), { want: 4200, diff: -50 }); });
test('示範資料：每天加總都對得起來，不會有未來的單，可以清掉', () => {
  for (const now of [new Date(2026, 11, 27, 2).getTime(), T, new Date(2026, 11, 27, 23).getTime()]) {
    const { o, put } = set(); const mine = put('line', { at: now }, 'lurou'); const S = sample(SHOP, now, d => sameDay(d, now) ? o.next(now) : 101); assert.deepEqual(S, sample(SHOP, now, d => sameDay(d, now) ? o.next(now) : 101)); o.mix(S); assert.ok(o.list.length <= 600); assert.equal(o.list.length, S.length + 1); assert.equal(new Set(o.list.map(x => x.key)).size, o.list.length);
    assert.ok(o.list.every(x => x.at <= now && (!x.paid || x.paid.at <= now)));
    for (let b = 0; b < 7; b++) { const r = summary(o.list, now - b * DAY), add = L => L.reduce((n, x) => n + x, 0); assert.equal(add(r.hours), r.sales); assert.equal(add(Object.values(r.ways).map(x => x.sum)), r.sales); assert.equal(add(Object.values(r.from).map(x => x.sum)), r.sales); assert.equal(add(r.dishes.map(x => x.sum)) - r.off, r.sales); if (b) assert.ok(r.count > 35 && r.oweCount === 0, `${r.count} ${r.oweCount}`); }
    o.unmix(); assert.deepEqual(o.list.map(x => x.key), [mine.key]);
  }
});
test('賣完與暫停：兩邊同步、隔天恢復、單子上的會拿掉、送不出去', () => {
  let now = T; const s = mem(), a = new ShopState(SHOP, s, () => now), b = new ShopState(SHOP, s, () => now), c = new Cart(SHOP, s, b), o = new Orders(SHOP, s); assert.equal(b.out('niudu'), true); c.add('lurou'); c.add('lurou'); c.add('pidan');
  a.setOut('lurou', true); a.setOut('niudu', false); a.pause(true); a.close({ day: '2026-12-27' }); b.load(); assert.deepEqual([b.out('lurou'), b.out('niudu'), b.paused, b.closes.length], [true, false, true, 1]); assert.equal(o.place(c, 'line'), null); assert.deepEqual(c.prune(), [['lurou', 2]]); assert.equal(c.total, 50); assert.equal(c.add('lurou'), false);
  now += DAY; assert.deepEqual([b.out('lurou'), b.out('niudu'), b.paused, b.closes.length], [false, true, false, 1]); assert.equal(new ShopState(SHOP, mem({ 'dingbo.shop': '{壞' })).out('niudu'), true);
});
test('CSV：每張一列，實收加總等於營業額，逗號不會錯位', () => {
  const { o, put } = set(); put('line', { off: 12 }, 'hongshao', 'pidan'); put('counter', {}, 'lurou'); o.void(put('px', {}, 'lurou').key, '點錯,重來', T); const t = csv(o.list, T, i => o.items.get(i).name, h => h); assert.ok(t.startsWith('\ufeff日期')); const L = t.trim().split('\r\n'); assert.equal(L.length, 4); assert.equal(L.slice(1).reduce((n, l) => n + +l.split(',')[8], 0), summary(o.list, T).sales); assert.ok(L[3].includes('"點錯,重來"'));
});
const marks = (o, t) => o.parties(t).map(p => p.mark + ':' + p.orders.map(x => x.no).join('+'));
test('共桌：各組分開收、分開走，字母不變，走掉的字母可以給新的人', () => {
  const { o, put } = set(); const a = put('counter', { table: 5 }, 'lurou'), b = put('counter', { table: 5 }, 'pidan'), a2 = put('counter', { table: 5, party: a.party }, 'qingcai'); assert.deepEqual(marks(o, 5), ['A:101+103', 'B:102']);
  o.settle([a.key, a2.key]); assert.equal(o.find(b.key).paid, null); assert.equal(o.leave(5, a.party), false); o.call(a.key); o.call(a2.key); assert.equal(o.leave(5, '沒有這組'), false); assert.equal(o.leave(5, a.party), true); assert.deepEqual(marks(o, 5), ['B:102']); assert.equal(o.find(b.key).state, 'cooking');
  assert.equal(put('line', { table: 5 }, 'lurou').mark, 'A'); assert.equal(put('line', { table: 0 }, 'lurou').mark, '');
});
test('移動：整組換桌、併進別組、單張、改外帶，都能復原，報表不變', () => {
  const { s, o, put } = set(); const a = put('counter', { table: 5 }, 'lurou'), b = put('line', { table: 5, off: 12 }, 'pidan'), b2 = put('counter', { table: 5, party: b.party }, 'lurou'), c = put('counter', { table: 8 }, 'qingcai'); o.call(b.key); const before = JSON.stringify(summary(o.list, T)), snap = () => [5, 8, 0].map(t => marks(o, t).join(' '));
  let w = o.move([b.key, b2.key], 8); assert.deepEqual(snap(), ['A:101', 'A:104 B:102+103', '']); assert.equal(o.find(b.key).state, 'ready'); assert.equal(o.find(b.key).first, 5); assert.equal(o.undo(w), true); assert.deepEqual(snap(), ['A:101 B:102+103', 'A:104', '']);
  w = o.move([b.key, b2.key], 8, c.party); assert.deepEqual(snap(), ['A:101', 'A:102+103+104', '']); o.undo(w); assert.deepEqual(snap(), ['A:101 B:102+103', 'A:104', '']);
  w = o.move([b2.key], 5); assert.deepEqual(snap(), ['A:101 B:102 C:103', 'A:104', '']); o.undo(w); w = o.move([a.key], 5, b.party); assert.deepEqual(snap(), ['B:101+102+103', 'A:104', '']); o.undo(w); assert.deepEqual(snap(), ['A:101 B:102+103', 'A:104', '']);
  w = o.move([b.key, b2.key], 0); assert.equal(o.parties(0).length, 2); assert.deepEqual(marks(o, 5), ['A:101']); o.undo(w); assert.deepEqual(snap(), ['A:101 B:102+103', 'A:104', '']); assert.equal(JSON.stringify(summary(o.list, T)), before);
  w = o.move([a.key], 8); const d = put('counter', { table: 5 }, 'lurou'); assert.equal(d.mark, 'A'); assert.equal(o.undo(w), true); assert.equal(o.find(a.key).mark, 'C');
  assert.deepEqual(new Orders(SHOP, s).list, o.list);
});
test('不能移：不合法的桌子、作廢、已離開、結束的外帶、不存在的組', () => {
  const { o, put } = set(); const a = put('line', { table: 2 }, 'lurou'), v = put('line', { table: 2 }, 'lurou'), t = put('line', {}, 'lurou'); o.void(v.key, 'x'); o.call(t.key); o.finish(t.key);
  for (const x of [[[a.key], 9], [[a.key], -1], [[a.key], 1.5], [[], 3], [['沒有'], 3], [[v.key], 3], [[a.key, v.key], 3], [[t.key], 3], [[a.key], 3, '沒有'], [[a.key], 2, a.party], [[a.key], 0, a.party]]) assert.equal(o.move(...x), null, JSON.stringify(x));
  const w = o.move([a.key], 3); o.call(a.key); o.leave(3, o.find(a.key).party); assert.equal(o.move([a.key], 4), null); assert.equal(o.undo(w), false);
});
test('舊版的單沒有分組，同桌算一組；示範資料會有共桌，字母不重複', () => {
  const old = [101, 102].map(no => ({ no, at: T + no, table: 4, total: 45, off: 0, pay: 'line', items: [{ id: 'lurou', qty: 1, price: 45 }] })), o = new Orders(SHOP, mem({ 'dingbo.orders': JSON.stringify(old) })); assert.deepEqual(marks(o, 4), ['A:101+102']);
  const now = new Date(2026, 11, 27, 12, 50).getTime(); o.mix(sample(SHOP, now, () => 201)); let most = 0; for (let t = 1; t <= 8; t++) { const P = o.parties(t); most = Math.max(most, P.length); assert.equal(new Set(P.map(p => p.mark)).size, P.length, `${t}`); } assert.ok(most >= 2);
});
