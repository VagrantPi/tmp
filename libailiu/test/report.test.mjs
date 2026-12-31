import test from 'node:test'; import assert from 'node:assert/strict'; import { DAY, R, SHOP, T0, demo, go, mem, mk, ok, plus, sound } from './kit.mjs';
test('一場的帳：收入 − 成本 − 損耗 − 攤租 ± 錢盒差額', () => {
  const b = mk({ scone: 10, cookie: 12 }); go(b, { scone: 10, cookie: 12 }); ok(b.sell({ lines: { cookie: 6 }, how: '現金', got: 400 })); ok(b.sell({ lines: { scone: 3 }, cut: { off: 10 }, how: 'LINE Pay' })); const v = ok(b.sell({ lines: { scone: 2 }, how: '街口支付' })); ok(b.void(v.no)); ok(b.taste('cookie')); ok(b.shut({ toss: ['scone'], till: 1290 }));
  const t = R.tally(b, b.s.fairs[0]); assert.deepEqual([t.gross, t.off, t.sales, t.cost, t.waste, t.fee, t.diff, t.gain, t.count, t.voids, t.q], [570, 60, 510, 6 * 17 + 3 * 20, 17 + 7 * 20, 500, -20, 510 - 162 - 157 - 500 - 20, 2, 1, 9]); assert.deepEqual(t.ways, { 現金: 310, 'LINE Pay': 200 }); sound(b);
});
test('期間：不在擺攤時丟掉的也算損耗；市集照平均一場賺多少排；沒收攤的不排名', () => {
  const b = mk({ scone: 10 }); ok(b.toss('scone', 2)); const p0 = R.period(b, b.today, b.today); assert.deepEqual([p0.waste, p0.gain, p0.fairs.length], [40, -40, 0]); assert.equal(R.period(b, plus(b.today, 1), plus(b.today, 9)).waste, 0);
  const day = (place, q) => { ok(b.start({ place, fee: 0, float: 0, pack: { scone: q } })); ok(b.sell({ lines: { scone: q }, how: 'LINE Pay' })); ok(b.shut({ till: 0 })); b.clock.t += 6e4; }; day('甲', 2); day('甲', 4); day('乙', 5); const p = R.period(b, b.today, b.today); assert.deepEqual(p.places.map(x => [x.place, x.n, x.each]), [['乙', 1, 250], ['甲', 2, 150]]); go(b, { scone: 1 }); assert.equal(R.period(b, b.today, b.today).places.length, 2); assert.equal(R.period(b, b.today, b.today).fairs.length, 4);
});
test('宜忌：提早賣完的宜多帶，剩三成以上的忌帶太多，錢盒不對要提醒', () => {
  const b = mk({ scone: 10, pound: 8, basque: 4 }); go(b, { scone: 10, pound: 8, basque: 4 }); ok(b.sell({ lines: { basque: 4, pound: 3, scone: 9 }, how: 'LINE Pay' })); b.clock.t += 36e5; ok(b.shut({ till: 950 })); const a = R.almanac(b, R.tally(b, b.s.fairs[0])); assert.deepEqual(a.yes.map(x => x[0]), ['多帶巴斯克蛋糕', '顧好上午 10 點']); assert.deepEqual(a.no.map(x => x[0]), ['帶太多檸檬磅蛋糕', '急著找錢']); assert.equal(R.oclock(12), '中午 12 點'); assert.equal(R.clock(T0 + 3 * 36e5), '下午 1:30');
});
test('下一場要烤什麼：到那天還能賣的才算', () => {
  const b = mk({ scone: 6, cookie: 6 }); ok(b.plan({ date: plus(b.today, 3), place: '甲', fee: 0 })); const n = Object.fromEntries(R.needs(b, b.s.fairs[0]).map(g => [g.id, [g.want, g.have, g.q]])); assert.deepEqual(n.scone, [20, 0, 20]); assert.deepEqual(n.cookie, [30, 6, 24]);
});
test('接下來每一場：前面的場次先拿走家裡的，後面的才不會少算；要買幾包照配方算', () => {
  const b = mk({ cookie: 40 }, mem(), SHOP); ok(b.plan({ date: plus(b.today, 2), place: '甲', fee: 0 })); ok(b.plan({ date: plus(b.today, 1), place: '乙', fee: 0 })); const A = R.ahead(b), c = x => x.goods.find(g => g.id === 'cookie'); assert.deepEqual(A.map(x => x.fair.place), ['乙', '甲']); assert.deepEqual(A.map(x => [c(x).have, c(x).q]), [[40, 0], [10, 20]]);
  const s = Object.fromEntries(R.supply(b, { cookie: 20, brownie: 6 }).map(m => [m.id, [m.need, m.packs]])); assert.deepEqual(s.butter, [280, 1]); assert.deepEqual(s.egg, [4, 1]); assert.deepEqual(s.choco, [300, 1]); assert.deepEqual(s.milk, [0, 0]); ok(b.buy({ butter: 1 })); assert.equal(R.supply(b, { cookie: 20 }).find(m => m.id === 'butter').lack, 0);
});
test('CSV：金額加起來等於收入，市集名稱不會被當成公式', () => {
  const b = demo(), [, from, to] = R.spans(b.today).long, raw = R.salesCsv(b, from, to), rows = raw.trim().split('\r\n'), p = R.period(b, from, to); assert.ok(raw.startsWith('\uFEFF日期,')); assert.equal(rows.slice(1).reduce((n, l) => n + Number(l.split(',').at(-2)), 0), p.sales); const f = R.fairsCsv(b, from, to).trim().split('\r\n'); assert.equal(f.length - 1, p.fairs.length); assert.equal(f.slice(1).reduce((n, l) => n + Number(l.split(',').at(-1)), 0), p.gain + (p.waste - p.fairs.reduce((n, t) => n + t.waste, 0)));
  const c = mk({ scone: 1 }); ok(c.start({ place: '=1+1', fee: 0, float: 0, pack: { scone: 1 } })); assert.match(R.fairsCsv(c, c.today, c.today), /,'=1\+1,/); assert.deepEqual(R.spans('2027-01-05').last, ['上個月', '2026-12-01', '2026-12-31']);
});
