import test from 'node:test'; import assert from 'node:assert/strict';
import { SHOP } from '../content.js'; import { Cart, Orders } from '../js/order.js';
const mem = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; } });
test('加減份數與總價', () => {
  const c = new Cart(SHOP, mem()); c.add('lurou'); c.add('lurou'); c.add('qingcai');
  assert.equal(c.total, 130); assert.equal(c.count, 3);
  c.remove('lurou'); assert.equal(c.total, 85); c.remove('lurou'); assert.equal(c.remove('lurou'), false); assert.equal(c.total, 40);
});
test('售完、不存在、超過上限都不能加', () => {
  const c = new Cart(SHOP, mem()); assert.equal(c.add('niudu'), false); assert.equal(c.add('x'), false);
  for (let i = 0; i < 30; i++) c.add('qingcai'); assert.equal(c.qty('qingcai'), 20);
});
test('辣只能用在有點的麵', () => {
  const c = new Cart(SHOP, mem()); assert.equal(c.toggleSpicy('hongshao'), false); c.add('hongshao'); assert.equal(c.toggleSpicy('hongshao'), true); assert.equal(c.spicy('hongshao'), true);
  c.add('pidan'); assert.equal(c.toggleSpicy('pidan'), false);
});
test('桌號要合法', () => {
  const c = new Cart(SHOP, mem()); assert.equal(c.setTable('5'), true);
  for (const t of ['9', '-1', 'abc', '1.5', undefined]) assert.equal(c.setTable(t), false);
  assert.equal(c.table, 5);
});
test('重新整理後還在，壞資料不會壞掉', () => {
  const s = mem(); const a = new Cart(SHOP, s); a.setTable(3); a.add('qingcai'); const b = new Cart(SHOP, s); assert.equal(b.total, 40); assert.equal(b.table, 3);
  assert.equal(new Cart(SHOP, mem({ 'dingbo.cart': '{壞' })).count, 0);
  assert.equal(new Cart(SHOP, mem({ 'dingbo.cart': '{"lines":{"niudu":{"qty":2},"lurou":{"qty":-3},"qingcai":{"qty":999}}}' })).count, 20);
});
test('送單：記下內容、清空、連按只算一筆、號碼連續', () => {
  const s = mem(), c = new Cart(SHOP, s), o = new Orders(SHOP, s); assert.equal(o.place(c, 'line'), null);
  c.setTable(5); c.add('hongshao'); c.toggleSpicy('hongshao'); c.add('lurou'); c.add('lurou');
  const a = o.place(c, 'line', { off: 12 }); assert.deepEqual([a.no, a.total, a.off, a.table, a.items.length, a.items[0].spicy], [101, 250, 12, 5, 2, true]);
  assert.equal(c.count, 0); assert.equal(o.place(c, 'line'), null); assert.equal(o.list.length, 1);
  c.add('pidan'); assert.equal(o.place(c, 'jko').no, 102);
  const again = new Orders(SHOP, s); assert.deepEqual(again.list, o.list); assert.equal(new Cart(SHOP, s).count, 0); assert.equal(new Cart(SHOP, s).table, 5);
});
test('點單紀錄壞掉也不會壞，只留最近 600 筆', () => {
  for (const bad of ['{壞', '{}', 'null', '[null,{"no":1}]', '[{"no":1,"at":1,"table":0,"total":5,"off":0,"pay":"line","items":[{"id":"x","qty":1,"price":1}]}]']) assert.equal(new Orders(SHOP, mem({ 'dingbo.orders': bad })).list.length, 0);
  const s = mem(), c = new Cart(SHOP, s), o = new Orders(SHOP, s); for (let i = 0; i < 605; i++) { c.add('pidan'); o.place(c, 'px'); } assert.equal(o.list.length, 600); assert.equal(o.list.at(-1).no, 705);
});
test('店家：劃掉、叫號、再叫、退回、完成', () => {
  const s = mem(), c = new Cart(SHOP, s), o = new Orders(SHOP, s); c.add('lurou'); c.add('pidan'); o.place(c, 'counter');
  assert.equal(o.finish(101), null); assert.equal(o.strike(101, 9), null); assert.equal(o.strike(101, 1).items[1].ok, true); assert.equal(o.strike(101, 1).items[1].ok, false);
  assert.equal(o.call(101, 50).state, 'ready'); assert.equal(o.strike(101, 0), null); assert.equal(o.call(101, 50).called, 51); assert.equal(o.back(101).state, 'cooking'); assert.equal(o.back(101), null);
  o.call(101); assert.equal(o.finish(101).state, 'done'); assert.equal(o.call(101), null); assert.equal(o.back(101).state, 'ready'); assert.equal(o.call(999), null);
});
test('兩個分頁同時開著，不會互相蓋掉', () => {
  const s = mem(), guest = new Orders(SHOP, s), shop = new Orders(SHOP, s), c = new Cart(SHOP, s);
  c.add('pidan'); guest.place(c, 'line'); shop.call(101); c.add('lurou'); assert.equal(guest.place(c, 'jko').no, 102);
  assert.deepEqual(shop.load().map(o => [o.no, o.state]), [[101, 'ready'], [102, 'cooking']]);
});
test('舊版存的點單沒有狀態，當作準備中', () => {
  const o = new Orders(SHOP, mem({ 'dingbo.orders': '[{"no":101,"at":1,"table":0,"total":45,"off":0,"pay":"line","items":[{"id":"lurou","qty":1,"price":45}]}]' })); assert.equal(o.list[0].state, 'cooking');
});
