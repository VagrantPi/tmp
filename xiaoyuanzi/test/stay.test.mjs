import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.window = {}; new Function(fs.readFileSync(new URL('../content.js', import.meta.url), 'utf8'))(); const Y = window.YARD;
const { Stay, plus, nights, each, month, nextMonth, day } = await import('../js/stay.js');
const mem = (v = {}) => ({ getItem: k => v[k] ?? null, setItem: (k, x) => { v[k] = x; }, v });
const mk = (t = '2027-03-01', m = mem()) => { const s = new Stay(Y, m, t); s.busy = () => 0; return s; };
const B = { pet: '豆漿', size: 's', room: 'std', from: '2027-03-08', to: '2027-03-10' };
test('日期：跨月、跨年、閏年、月曆格子', () => {
  assert.equal(plus('2026-12-31', 1), '2027-01-01'); assert.equal(nights('2028-02-28', '2028-03-01'), 2); assert.deepEqual(each('2027-01-30', '2027-02-02'), ['2027-01-30', '2027-01-31', '2027-02-01']);
  const m = month('2027-02'); assert.equal(m.filter(Boolean).length, 28); assert.equal(m.findIndex(Boolean), 1); assert.equal(nextMonth('2026-12'), '2027-01'); assert.equal(nextMonth('2027-01', -1), '2026-12'); assert.equal(day('2027-01-01'), '1/1（五）');
});
test('價錢：晚數、房型、第二隻、加購', () => {
  assert.equal(mk().price(B).total, 1400); assert.equal(mk().price({ ...B, room: 'yard', count: 2, extra: ['walk', 'bath', 'ride'] }).total, 1400 + 800 + 1120 + 300 + 1000 + 400);
});
test('連假只加那幾晚，離開那天不算', () => {
  assert.equal(mk().price({ ...B, from: '2026-12-30', to: '2027-01-03' }).total, 2800 + 600); assert.equal(mk().price({ ...B, from: '2026-12-30', to: '2026-12-31' }).total, 700);
});
test('住滿七晚房價九折，加購不打折', () => {
  assert.equal(mk().price({ ...B, to: '2027-03-14' }).total, 4200); assert.equal(mk().price({ ...B, to: '2027-03-15', extra: ['bath'] }).total, 4410 + 500);
});
test('滿房不能訂；有人離開那天可以接著入住', () => {
  const s = mk(); for (let i = 0; i < 5; i++) assert.ok(s.add(B)); assert.equal(s.add(B), null); assert.equal(s.free('std', '2027-03-09'), 0);
  assert.ok(s.add({ ...B, from: '2027-03-10', to: '2027-03-11' })); assert.ok(s.rooms('s', B.from, B.to).includes('big')); assert.ok(!s.rooms('s', B.from, B.to).includes('std'));
});
test('體型要對：貓只能住貓咪房，大狗不能住一般房', () => { const s = mk(); assert.deepEqual(s.fits('cat'), ['cat']); assert.equal(s.add({ ...B, size: 'l' }), null); assert.equal(s.add({ ...B, size: 'cat' }), null); });
test('不能訂過去、太遠或太久', () => {
  const s = mk(); assert.equal(s.add({ ...B, from: '2027-02-27', to: '2027-03-02' }), null); assert.equal(s.canIn('s', '2027-06-29'), false); assert.equal(s.canIn('s', '2027-06-28'), true); assert.equal(s.until('s', '2027-03-08'), '2027-04-07'); assert.equal(s.add({ ...B, to: B.from }), null);
});
test('改日期：不被自己擋住、重算價錢、回到待確認', () => {
  const s = mk(); let b; for (let i = 0; i < 5; i++) b = s.add(B); const c = s.add({ ...B, from: '2027-03-20', to: '2027-03-21' }); assert.equal(s.move(c.no, B.from, B.to), false); assert.equal(c.from, '2027-03-20'); s.next(b.no); assert.ok(s.move(b.no, '2027-03-08', '2027-03-09')); assert.equal(b.price, 700); assert.equal(b.state, 'wait');
});
test('取消後空房放出來；入住後不能取消', () => {
  const s = mk(), b = s.add(B), n = s.free('std', B.from); assert.ok(s.cancel(b.no)); assert.equal(s.free('std', B.from), n + 1); assert.equal(s.cancel(b.no), false);
  const c = s.add(B); s.next(c.no); s.next(c.no); assert.equal(c.state, 'in'); assert.equal(s.cancel(c.no), false); s.next(c.no); assert.equal(s.next(c.no), false);
});
test('示範房況：固定、不超過間數、未來都訂得到', () => {
  const s = new Stay(Y, mem(), '2027-01-01'); let full = 0, all = 0;
  for (const d of each('2027-01-01', '2027-04-30')) for (const k of Object.keys(Y.room)) { const b = s.busy(k, d); assert.equal(b, s.busy(k, d)); assert.ok(b >= 0 && b <= Y.room[k].n); all++; if (b === Y.room[k].n) full++; }
  assert.ok(full / all > .03 && full / all < .35, String(full / all)); for (const z of Object.keys(Y.size)) assert.ok(each('2027-01-01', '2027-04-30').filter(d => s.any(z, d)).length > 80, z);
});
test('重新整理還在；壞資料不會當掉；不存飼主資料', () => {
  const m = mem(), s = mk('2027-03-01', m); s.add({ ...B, owner: '王小明', phone: '0900000000' }); assert.equal(mk('2027-03-01', m).list.length, 1); assert.ok(!/王小明|0900000000/.test(JSON.stringify(m.v)));
  assert.equal(mk('2027-03-01', mem({ xiaoyuanzi: '{壞' })).list.length, 0); assert.equal(mk('2027-03-01', mem({ xiaoyuanzi: '{"list":[{"no":"x"},null]}' })).list.length, 0);
});
