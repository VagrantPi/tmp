import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.window = {}; new Function(fs.readFileSync(new URL('../content.js', import.meta.url), 'utf8'))(); const SHOP = window.SHOP;
const { open, total, iso } = await import('../js/stock.js'); const { Desk, owed, paid, returned, byShop } = await import('../js/desk.js'); const { report, rows, slow, spans, plus, worth, salesCsv, stockCsv, billsCsv } = await import('../js/report.js'); const { seed } = await import('../js/seed.js'); const { table } = await import('../js/intake.js');
const T0 = +new Date(2026, 11, 29, 14, 30), DAY = 864e5, mem = () => { const v = {}; return { getItem: k => v[k] ?? null, setItem: (k, x) => { v[k] = String(x); }, removeItem: k => { delete v[k]; }, v }; };
const mk = (first = {}, clock = { t: T0 }) => { const b = new Desk(SHOP, mem(), { now: () => clock.t, seed: b => { for (const [k, [q, cost]] of Object.entries(first)) b.post(k, q, 'open', '', { cost }); } }); b.clock = clock; return b; };
const demo = (t = T0) => new Desk(SHOP, mem(), { now: () => t, seed }), S = (who, ...lines) => ({ who, from: '電話', lines: lines.map(([sku, q, price = 100]) => ({ sku, q, price })) });
const ok = r => { assert.equal(r.stop, undefined, r.stop); return r; };

test('客戶：名稱要填、不能重複，可以改', () => {
  const b = mk(); const { id } = ok(b.keep({ name: ' 半山民宿 ', days: 30 })); assert.equal(b.person(id).name, '半山民宿'); assert.match(b.keep({ name: '半山民宿' }).stop, /已經有/); assert.match(b.keep({ name: ' ' }).stop, /要填/); assert.ok(b.keep({ name: 'x', days: -1 }).stop); ok(b.keep({ id, name: '半山民宿', days: 14 })); assert.equal(b.person(id).days, 14); assert.equal(b.s.people.length, 1);
});
test('手動開單：散客、熟客、順便新增客戶；錯的擋掉而且什麼都不留', () => {
  const b = mk({ 'PC-PE': [9, 50] }); let r = ok(b.sell(S(0, ['PC-PE', 2], ['PC-PE', 1], ['PC-PE', 1, 90]))); assert.equal(b.order(r.no).name, '現場客人'); assert.deepEqual(b.order(r.no).lines.map(l => [l.q, l.price]), [[3, 100], [1, 90]]);
  r = ok(b.sell({ ...S(0, ['PC-PE', 1]), fresh: { name: '新客', days: 14 } })); assert.equal(b.person(b.order(r.no).who).days, 14);
  const n = b.s.orders.length; for (const d of [S(0), S(0, ['PC-PE', 0]), S(0, ['PC-PE', 1.5]), S(0, ['PC-PE', 1, NaN]), S(0, ['XX', 1]), S(99, ['PC-PE', 1]), { ...S(0, ['PC-PE', 0]), fresh: { name: '不該留下' } }]) assert.ok(b.sell(d).stop); assert.equal(b.s.orders.length, n); assert.equal(b.s.people.length, 1);
});
test('改訂單：庫存跟著變；出過貨、平台的不能改', () => {
  const b = mk({ 'PC-PE': [9, 50], 'PC-SE': [9, 50] }), { no } = b.sell(S(0, ['PC-PE', 5])); ok(b.amend(no, { lines: [{ sku: 'PC-SE', q: 2, price: 100 }] })); assert.deepEqual([b.level('PC-PE').free, b.level('PC-SE').free], [9, 7]); b.ship([no]); assert.match(b.amend(no, { lines: [{ sku: 'PC-SE', q: 1, price: 100 }] }).stop, /不能改/);
  const p = b.take([{ ref: 'A', from: '平台', at: T0, name: 'x', note: '', lines: [{ sku: 'PC-PE', q: 1, price: 100 }] }]).nos[0]; assert.ok(b.amend(p, { lines: [{ sku: 'PC-PE', q: 2, price: 100 }] }).stop);
});
test('報價：改內容、過期、成交變訂單；成交後訂單改了，報價單不變', () => {
  const b = mk({ 'PC-PE': [40, 50] }), who = b.keep({ name: '民宿', days: 30 }).id; assert.match(b.offer({ ...S(0, ['PC-PE', 1]), days: 7 }).stop, /選客戶/); const { no } = ok(b.offer({ ...S(who, ['PC-PE', 10, 90]), days: 7 })); assert.equal(b.quote(no).until, '2027-01-05'); assert.equal(b.level('PC-PE').free, 40, '報價不佔庫存');
  ok(b.offer({ ...S(who, ['PC-PE', 12, 88]), days: 7 }, no)); assert.equal(b.s.quotes.length, 1); b.clock.t += 8 * DAY; assert.ok(b.stale(b.quote(no))); const o = b.order(ok(b.win(no)).no); assert.deepEqual([o.from, o.quote, o.who, total(o)], ['報價', no, who, 1056]); assert.equal(b.level('PC-PE').free, 28); assert.ok(b.win(no).stop); assert.ok(b.lose(no).stop); assert.ok(b.offer({ ...S(who, ['PC-PE', 1]), days: 7 }, no).stop); assert.ok(!b.stale(b.quote(no)));
  ok(b.amend(o.no, { lines: [{ sku: 'PC-PE', q: 1, price: 88 }] })); assert.equal(b.quote(no).lines[0].q, 12); assert.deepEqual([1, 9, 10, 29, 30, 99].map(n => b.rate(n)), [1, 1, 0.9, 0.9, 0.8, 0.8]);
  assert.deepEqual(b.gain([{ sku: 'PC-PE', q: 10, price: 80 }]), { get: 800, cost: 500, gain: 300, rate: 0.375 });
});
test('收款：出貨才算欠，照付款天數算晚幾天，從最早的開始沖，不能多收', () => {
  const b = mk({ 'PC-PE': [40, 50] }), who = b.keep({ name: '民宿', days: 30 }).id, a = b.sell(S(who, ['PC-PE', 3])).no; assert.equal(b.bills().length, 0); assert.ok(b.bill(b.order(a)).wait); b.ship([a]); assert.deepEqual([b.bill(b.order(a)).due, b.bill(b.order(a)).late], ['2027-01-28', 0]);
  b.clock.t += 5 * DAY; const c = b.sell(S(who, ['PC-PE', 2])).no; b.ship([c]); b.clock.t += 27 * DAY; assert.equal(b.bill(b.order(a)).late, 2); assert.equal(b.about(who).owe, 500); assert.equal(b.about(who).late, 2);
  assert.match(b.collect([c, a], 501, '現金').stop, /最多收 NT\$500/); for (const x of [0, -5, 1.5, NaN]) assert.ok(b.collect([a], x, '現金').stop); const r = ok(b.collect([c, a], 350, '轉帳')); assert.deepEqual([r.clear, r.left], [1, 150]); assert.deepEqual([owed(b.order(a)), owed(b.order(c))], [0, 150]); ok(b.collect([c], 150, '現金')); assert.ok(b.collect([a, c], 1, '現金').stop); assert.equal(b.bills().length, 0);
});
test('散客當場收：隔天就算晚；先付訂金再取消，會提醒退錢', () => {
  const b = mk({ 'PC-PE': [9, 50] }), a = b.sell(S(0, ['PC-PE', 1])).no; b.ship([a]); assert.equal(b.bill(b.order(a)).late, 0); b.clock.t += DAY; assert.equal(b.bill(b.order(a)).late, 1);
  const c = b.sell(S(0, ['PC-PE', 2])).no; ok(b.collect([c], 120, '現金')); assert.equal(b.bills().length, 1); b.cancel(c); const x = b.bills()[0]; assert.deepEqual([x.o.no, x.back, x.amt], [c, true, 120]); assert.equal(ok(b.refund(c, '現金')).amt, 120); assert.ok(b.refund(c, '現金').stop); assert.equal(paid(b.order(c)), 0);
});
test('退貨：成本用當初出貨的，全部退完剛好歸零；有瑕疵的不回櫃上', () => {
  const b = mk({ 'PC-PE': [3, 100] }), a = b.sell(S(0, ['PC-PE', 7, 320])).no; b.ship([a], true); const { no } = b.place('loom', [{ sku: 'PC-PE', q: 10, cost: 133 }]); b.receive(no, { 'PC-PE': 10 }); b.ship([a]); const cost = 300 + 532, left = b.level('PC-PE').amt; assert.equal(left, 1330 - 532);
  assert.match(b.takeBack(a, [{ i: 0, q: 8, ok: true }]).stop, /最多退 7/); assert.ok(b.takeBack(a, [{ i: 0, q: 0, ok: true }]).stop); assert.ok(b.takeBack(a, [{ i: 3, q: 1, ok: true }]).stop); ok(b.takeBack(a, [{ i: 0, q: 2, ok: true }])); ok(b.takeBack(a, [{ i: 0, q: 1, ok: true }])); ok(b.takeBack(a, [{ i: 0, q: 4, ok: true }])); assert.equal(b.level('PC-PE').amt, left + cost); assert.equal(b.level('PC-PE').on, 13); assert.ok(b.takeBack(a, [{ i: 0, q: 1, ok: true }]).stop); assert.equal(owed(b.order(a)), 0);
  const c = b.sell(S(0, ['PC-PE', 2, 320])).no; b.ship([c]); ok(b.collect([c], 640, '現金')); const on = b.level('PC-PE').on, r = ok(b.takeBack(c, [{ i: 0, q: 1, ok: false, why: '破洞' }])); assert.equal(b.level('PC-PE').on, on); assert.equal(r.owed, -320); assert.ok(b.bills()[0].back);
});
test('退回來的貨會讓等貨的訂單可以出；還沒出的不能退', () => {
  const b = mk({ 'PC-PE': [2, 100] }), a = b.sell(S(0, ['PC-PE', 2])).no, c = b.sell(S(0, ['PC-PE', 1])).no; assert.match(b.takeBack(a, [{ i: 0, q: 1, ok: true }]).stop, /最多退 0/); b.ship([a]); assert.deepEqual(b.takeBack(a, [{ i: 0, q: 1, ok: true }]).freed, [c]); assert.equal(b.level('PC-PE').sold, 1);
});
test('報表：營業額、退貨、成本照當時的算，期間切開加起來一樣', () => {
  const b = mk({ 'PC-PE': [10, 100] }), a = b.sell(S(0, ['PC-PE', 4, 300], ['PC-PE', 1, 250])).no; b.ship([a]); b.clock.t += 5 * DAY; b.takeBack(a, [{ i: 0, q: 1, ok: true }, { i: 1, q: 1, ok: false, why: '髒了' }]);
  const all = report(b, '2026-12-01', '2027-01-31'); assert.deepEqual([all.sales, all.off, all.net, all.cost, all.gain, all.pieces, all.backs, all.count], [1450, 550, 900, 400, 500, 5, 2, 1]);
  const dec = report(b, '2026-12-01', '2026-12-31'), jan = report(b, '2027-01-01', '2027-01-31'); assert.deepEqual([dec.sales, dec.off, dec.gain], [1450, 0, 950]); assert.equal(dec.gain + jan.gain, all.gain); assert.equal(all.days.length, 62); assert.equal(all.days.reduce((n, d) => n + d.amt, 0), 1450);
});
test('期間：跨年、月初、二月', () => {
  assert.deepEqual(spans('2027-01-03').last.slice(1), ['2026-12-01', '2026-12-31']); assert.deepEqual(spans('2028-03-01').last.slice(1), ['2028-02-01', '2028-02-29']); assert.deepEqual(spans('2027-01-01').month.slice(1), ['2027-01-01', '2027-01-01']); assert.equal(plus('2026-12-31', 1), '2027-01-01'); assert.equal(spans('2026-12-29').long[1], '2026-10-31');
});
test('CSV：Excel 開得起來、加總等於報表、名字不會變成公式', () => {
  const b = demo(), [, from, to] = spans(b.today()).long, r = report(b, from, to), t = table(salesCsv(b, from, to)); assert.equal(t[0].cells[0], '日期'); const col = k => t.slice(1).reduce((n, x) => n + Number(x.cells[t[0].cells.indexOf(k)]), 0); assert.equal(col('金額'), r.net); assert.equal(col('成本'), r.cost); assert.equal(col('毛利'), r.gain);
  const s = table(stockCsv(b)); assert.equal(s.length, 41); assert.equal(s.slice(1).reduce((n, x) => n + Number(x.cells[8]), 0), worth(b)); assert.equal(table(billsCsv(b)).length - 1, b.bills().filter(x => !x.back).length);
  const e = mk({ 'PC-PE': [9, 50] }); e.ship([e.sell({ ...S(0, ['PC-PE', 1]), name: '=HYPERLINK("http://x","a"),b' }).no]); assert.equal(table(salesCsv(e, '2026-12-01', '2026-12-31'))[1].cells[4], `'=HYPERLINK("http://x","a"),b`); assert.ok(salesCsv(e, '2026-12-01', '2026-12-31').startsWith('\uFEFF'));
});
test('示範資料：有欠款、有逾期、有在談的報價、有退貨，報表數字合理', () => {
  for (const t of [T0, +new Date(2026, 11, 31, 0, 5), +new Date(2027, 2, 1, 23, 55)]) {
    const b = demo(t), B = b.bills(); assert.equal(B.length, 3); assert.equal(B.filter(x => x.late).length, 2); assert.equal(B.filter(x => x.back).length, 0); assert.equal(b.s.quotes.filter(q => !q.won && !q.lost).length, 2); assert.equal(b.s.quotes.filter(b.stale, b).length, 0); assert.equal(b.s.orders.filter(o => o.backs).length, 2);
    for (const q of b.s.quotes) if (q.won) { const o = b.order(q.won); assert.equal(o.quote, q.no); assert.ok(q.at < o.at); assert.equal(total(o), total(q)); }
    const [, from, to] = spans(b.today()).long, r = report(b, from, to); assert.ok(r.rate > 0.45 && r.rate < 0.6, `毛利率 ${r.rate}`); assert.ok(slow(b).length >= 3); assert.ok(b.s.orders.every(o => o.at <= t && (o.pays || []).every(p => p.at <= t)));
  }
});
