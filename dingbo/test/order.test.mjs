import test from 'node:test'; import assert from 'node:assert/strict';
import { SHOP } from '../content.js'; import { Cart } from '../js/order.js';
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
