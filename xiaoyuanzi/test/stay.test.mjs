import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.window = {}; new Function(fs.readFileSync(new URL('../content.js', import.meta.url), 'utf8'))(); const Y = window.YARD;
const { Stay, plus, nights, each, month, nextMonth, monthsOn, day, off } = await import('../js/stay.js'); const { seed } = await import('../js/seed.js'); const { report, people, csv } = await import('../js/report.js');
const mem = (v = {}) => ({ getItem: k => v[k] ?? null, setItem: (k, x) => { v[k] = x; }, v });
const mk = (t = '2027-03-01', m = mem(), s = null) => new Stay(Y, m, t, s);
const B = { pet: '豆漿', size: 's', room: 'std', from: '2027-03-08', to: '2027-03-10' };
test('日期：跨月、跨年、閏年、月曆格子', () => {
  assert.equal(plus('2026-12-31', 1), '2027-01-01'); assert.equal(nights('2028-02-28', '2028-03-01'), 2); assert.deepEqual(each('2027-01-30', '2027-02-02'), ['2027-01-30', '2027-01-31', '2027-02-01']);
  const m = month('2027-02'); assert.equal(m.filter(Boolean).length, 28); assert.equal(m.findIndex(Boolean), 1); assert.equal(nextMonth('2026-12'), '2027-01'); assert.equal(nextMonth('2027-01', -1), '2026-12'); assert.equal(day('2027-01-01'), '1/1（五）');
  assert.equal(monthsOn('2026-12-28', 3), '2027-03-28'); assert.equal(monthsOn('2026-11-30', 3), '2027-02-28');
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
test('每晚都有空、但不是同一間，就不能連住', () => {
  const s = mk(); for (let u = 0; u < 5; u++) s.add({ ...B, unit: u, from: u % 2 ? '2027-03-08' : '2027-03-09', to: u % 2 ? '2027-03-09' : '2027-03-10' });
  assert.ok(s.free('std', '2027-03-08') > 0 && s.free('std', '2027-03-09') > 0); assert.equal(s.open('std', '2027-03-08', '2027-03-10'), false);
});
test('體型要對：貓只能住貓咪房，大狗不能住一般房', () => { const s = mk(); assert.deepEqual(s.fits('cat'), ['cat']); assert.equal(s.add({ ...B, size: 'l' }), null); assert.equal(s.add({ ...B, size: 'cat' }), null); });
test('最多三個月：可以從今天住到三個月後，多一天就不行', () => {
  const s = mk(); assert.equal(s.last(), '2027-06-01'); assert.equal(s.until('s', '2027-03-01'), '2027-06-01'); assert.equal(s.add({ ...B, from: '2027-03-01', to: '2027-06-02' }), null); const b = s.add({ ...B, from: '2027-03-01', to: '2027-06-01' }); assert.equal(nights(b.from, b.to), 92);
  assert.equal(s.add({ ...B, from: '2027-02-27', to: '2027-03-02' }), null); assert.equal(s.canIn('s', '2027-06-01'), false); assert.equal(s.canIn('s', '2027-05-31'), true); assert.equal(s.add({ ...B, to: B.from }), null);
});
test('改日期：不被自己擋住、重算價錢、回到待確認', () => {
  const s = mk(); let b; for (let i = 0; i < 5; i++) b = s.add(B); const c = s.add({ ...B, from: '2027-03-20', to: '2027-03-21' }); assert.equal(s.move(c.no, B.from, B.to), false); assert.equal(s.find(c.no).from, '2027-03-20'); s.next(b.no); assert.ok(s.move(b.no, '2027-03-08', '2027-03-09')); assert.equal(s.find(b.no).price, 700); assert.equal(s.find(b.no).state, 'wait');
});
test('取消後空房放出來；入住後不能取消', () => {
  const s = mk(), b = s.add(B), n = s.free('std', B.from); assert.ok(s.cancel(b.no)); assert.equal(s.free('std', B.from), n + 1); assert.equal(s.cancel(b.no), false);
  const c = s.add(B); s.next(c.no); s.next(c.no); assert.equal(s.find(c.no).state, 'in'); assert.equal(s.cancel(c.no), false); s.next(c.no); assert.equal(s.next(c.no), false);
});
test('店家：換房要合體型又有空、收過錢不改價、復原', () => {
  const s = mk(), b = s.add(B), c = s.add({ ...B, by: 'tel' }); assert.equal(c.state, 'ok'); assert.equal(s.place(b.no, { room: 'std', unit: c.unit }), false); assert.equal(s.place(b.no, { room: 'cat' }), false);
  const old = structuredClone(s.find(b.no)); assert.ok(s.place(b.no, { room: 'yard', unit: 1 })); assert.equal(s.find(b.no).price, 2200); assert.ok(s.undo(old)); assert.equal(s.find(b.no).room, 'std'); assert.equal(s.find(b.no).price, 1400);
  assert.ok(s.pay(b.no, 'cash')); assert.equal(s.pay(b.no, 'cash'), false); s.place(b.no, { room: 'yard' }); assert.equal(s.find(b.no).price, 1400);
  assert.ok(s.refuse(b.no)); const r = structuredClone(s.find(b.no)); assert.equal(s.refuse(c.no), false); assert.equal(s.pay(b.no, 'cash'), false); assert.equal(s.place(r.no, { room: 'std' }), false);
});
test('復原取消時，房間被別人訂走就不行', () => {
  const s = mk(), b = s.add({ ...B, unit: 0 }), old = structuredClone(b); s.cancel(b.no); s.add({ ...B, unit: 0 }); assert.equal(s.undo(old), false); assert.equal(s.find(b.no).state, 'cancel');
});
test('停收和改價，客人那邊馬上跟著變；聯絡簿只有住宿中能寫', () => {
  const m = mem(), shop = mk(undefined, m), web = mk(undefined, m); shop.close({ room: '', from: '2027-03-08', to: '2027-03-08' }); web.read(); assert.equal(web.canIn('s', '2027-03-08'), false); assert.equal(web.until('s', '2027-03-05'), '2027-03-08'); assert.equal(web.add(B), null);
  shop.reopen(shop.shut[0].id); shop.setPrice({ 'size.s': 800, 'room.big': 0 }); const b = web.add(B); assert.equal(b.price, 1600); assert.equal(Y.size.s[2], 700);
  shop.read(); assert.equal(shop.write(b.no, { word: '好' }), false); shop.next(b.no); shop.next(b.no); assert.ok(shop.write(b.no, { word: '好' })); web.read(); assert.equal(web.find(b.no).log['2027-03-01'].word, '好');
});
test('示範資料：不重疊、三個月內都訂得到、今天有人來有人走', () => {
  for (const t of ['2026-12-28', '2027-01-31', '2027-02-28', '2027-06-15']) {
    const s = mk(t, mem(), seed), seen = new Set(), who = []; assert.ok(s.list.length > 120 && s.list.length < 500, String(s.list.length));
    for (const b of s.list) if (!off(b)) { assert.ok(Y.room[b.room].for.includes(b.size), b.no); for (const d of each(b.from, b.to)) { const k = b.room + b.unit + d; assert.ok(!seen.has(k), k); seen.add(k); const p = b.owner + b.pet + d; assert.ok(!who.includes(p), p); who.push(p); } }
    for (const z of Object.keys(Y.size)) assert.equal(s.until(z, t), s.last(), `${t} ${z}`);
    const L = s.list; assert.equal(L.filter(b => b.guest >= 0).length, 5); assert.ok(L.some(b => b.state === 'in' && b.to === t)); assert.ok(L.some(b => b.state === 'ok' && b.from === t)); assert.ok(L.filter(b => b.state === 'wait').length >= 2); assert.ok(L.every(b => b.state !== 'out' || b.to <= t)); assert.ok(L.every(b => b.state !== 'ok' || b.from >= t));
    assert.deepEqual(mk(t, mem(), seed).list, L);
  }
});
test('隔天重排示範資料，自己訂的留著、不撞房', () => {
  const m = mem(), s = mk('2027-03-01', m, seed), b = s.add({ ...B, room: s.rooms('s', B.from, B.to)[0] }), t = mk('2027-03-02', m, seed), seen = new Set(); assert.ok(t.find(b.no)); assert.equal(t.mine.length, 1);
  for (const x of t.list) if (!off(x)) for (const d of each(x.from, x.to)) { const k = x.room + x.unit + d; assert.ok(!seen.has(k), k); seen.add(k); }
});
test('報表：收入、晚數、還沒收；取消和等確認不算', () => {
  const s = mk('2027-03-01'), go = (b, n) => { for (let i = 0; i < n; i++) s.next(b.no); }, a = s.add({ ...B, from: '2027-03-01', to: '2027-03-03', extra: ['bath'] }), b = s.add({ ...B, from: '2027-03-30', to: '2027-04-02' }), c = s.add(B), d = s.add(B); go(a, 3); s.pay(a.no, 'line'); go(b, 1); s.cancel(d.no); assert.ok(c);
  const r = report(s, '2027-03'); assert.equal(r.got, 1900); assert.equal(r.nights, 4); assert.equal(r.cancel, 1); assert.equal(Object.fromEntries(r.ways).line, 1900); assert.equal(Object.fromEntries(r.extra).bath, 1); assert.equal(report(s, '2027-04').nights, 1);
  go(c, 3); assert.equal(report(s, '2027-03').owe, 1400); assert.ok(csv(s, r).includes('"合計","1900"')); s.find(a.no).pet = '=1+1'; assert.ok(csv(s, report(s, '2027-03')).includes(`"'=1+1"`));
});
test('客人名單：同一位飼主的同一隻算一位', () => {
  const s = mk('2026-12-28', mem(), seed), p = people(s); assert.equal(p.reduce((n, x) => n + x.list.length, 0), s.list.length); assert.ok(p.some(x => x.times > 1)); assert.ok(p[0].here);
});
test('舊資料補房號；壞資料不會當掉；不存飼主資料', () => {
  const m = mem(), s = mk('2027-03-01', m); s.add({ ...B, owner: '王小明', phone: '0900000000' }); assert.equal(mk('2027-03-01', m).list.length, 1); assert.ok(!/王小明|0900000000/.test(JSON.stringify(m.v)));
  const o = mk('2027-03-01', mem({ xiaoyuanzi: JSON.stringify({ list: [{ no: 'Y2001', ...B, count: 1, extra: [], state: 'wait', price: 1400 }] }) })); assert.equal(o.mine.length, 1); assert.equal(o.list[0].unit, 0);
  assert.equal(mk('2027-03-01', mem({ xiaoyuanzi: '{壞' })).list.length, 0); assert.equal(mk('2027-03-01', mem({ xiaoyuanzi: '{"list":[{"no":"x"},null]}' })).list.length, 0);
});
