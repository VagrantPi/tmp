import test from 'node:test'; import assert from 'node:assert/strict';
import { SHOP } from '../content.js'; import { Cart } from '../js/order.js';
const mem = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; } });
test('加減份數與總價', () => {
  const c = new Cart(SHOP, mem()); c.add('mifen-s'); c.add('mifen-s'); c.add('tofu');
  assert.equal(c.total, 90); assert.equal(c.count, 3);
  c.remove('mifen-s'); assert.equal(c.total, 55); c.remove('mifen-s'); assert.equal(c.remove('mifen-s'), false); assert.equal(c.total, 20);
});
test('售完、不存在、超過上限都不能加', () => {
  const c = new Cart(SHOP, mem()); assert.equal(c.add('dachang'), false); assert.equal(c.add('x'), false);
  for (let i = 0; i < 30; i++) c.add('egg'); assert.equal(c.qty('egg'), 20);
});
test('辣只能用在有點的麵', () => {
  const c = new Cart(SHOP, mem()); assert.equal(c.toggleSpicy('noodle-s'), false); c.add('noodle-s'); assert.equal(c.toggleSpicy('noodle-s'), true); assert.equal(c.spicy('noodle-s'), true);
  c.add('tofu'); assert.equal(c.toggleSpicy('tofu'), false);
});
test('桌號要合法', () => {
  const c = new Cart(SHOP, mem()); assert.equal(c.setTable('5'), true);
  for (const t of ['9', '-1', 'abc', '1.5', undefined]) assert.equal(c.setTable(t), false);
  assert.equal(c.table, 5);
});
test('重新整理後還在，壞資料不會壞掉', () => {
  const s = mem(); const a = new Cart(SHOP, s); a.setTable(3); a.add('tea'); const b = new Cart(SHOP, s); assert.equal(b.total, 25); assert.equal(b.table, 3);
  assert.equal(new Cart(SHOP, mem({ 'wuhua.cart': '{壞' })).count, 0);
  assert.equal(new Cart(SHOP, mem({ 'wuhua.cart': '{"lines":{"dachang":{"qty":2},"tea":{"qty":-3},"egg":{"qty":999}}}' })).count, 20);
});
