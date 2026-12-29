import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.window = {}; new Function(fs.readFileSync(new URL('../content.js', import.meta.url), 'utf8'))(); const SHOP = window.SHOP;
const { Books, open, total, iso } = await import('../js/stock.js'); const { table, decode, guess, read, settle, sample } = await import('../js/intake.js'); const { seed } = await import('../js/seed.js'); const { Desk } = await import('../js/desk.js');
const T0 = +new Date(2026, 11, 29, 14, 30), mem = () => { const v = {}; return { getItem: k => v[k] ?? null, setItem: (k, x) => { v[k] = String(x); }, removeItem: k => { delete v[k]; }, v }; };
/* 空的帳本，可以先放期初；demo 是帶示範資料的 */
const mk = (first = {}, store = mem(), now = () => T0) => new Books(SHOP, store, { now, seed: b => { for (const [k, [q, cost]] of Object.entries(first)) b.post(k, q, 'open', '', { cost }); } });
const demo = (store = mem(), now = () => T0) => new Desk(SHOP, store, { now, seed });
let at = T0 - 1e7; const O = (ref, ...lines) => ({ ref, from: '平台', at: at += 1000, name: '測試', note: '', lines: lines.map(([sku, q, price = 100]) => ({ sku, q, price })) });
/* 帳對不對：每個貨號的件數不會是負的，沒有庫存就沒有金額，出貨件數和訂單一致，到貨件數和進貨單一致 */
function sound(b) {
  const sum = (f, k) => b.s.moves.filter(f).reduce((n, m) => n + m[k], 0);
  for (const id of b.skus.keys()) {
    let on = 0; for (const m of b.s.moves) if (m.sku === id) { on += m.q; assert.ok(on >= 0, `${id} 變成負的`); assert.ok(Number.isInteger(m.amt)); }
    const x = b.level(id); assert.equal(x.on, on); assert.equal(x.amt, sum(m => m.sku === id, 'amt')); assert.ok(x.amt >= 0); if (!on) assert.equal(x.amt, 0); assert.equal(x.free, x.on - x.held);
    assert.equal(0 - sum(m => m.sku === id && m.why === 'out', 'q'), b.s.orders.flatMap(o => o.lines).filter(l => l.sku === id).reduce((n, l) => n + l.out, 0));
    assert.equal(sum(m => m.sku === id && m.why === 'back', 'q'), b.s.orders.flatMap(o => (o.backs || []).filter(r => r.ok && o.lines[r.i].sku === id)).reduce((n, r) => n + r.q, 0));
    assert.equal(sum(m => m.sku === id && m.why === 'in', 'q'), b.s.buys.flatMap(o => o.lines).filter(l => l.sku === id).reduce((n, l) => n + l.got, 0));
  }
}

test('貨號：40 個，價錢依尺寸，沒有尺寸或只有一種花色也對', () => {
  const b = mk(); assert.equal(b.skus.size, 40); const k = b.skus.get('BD-D-PE'); assert.equal(k.name, '大紅牡丹床包組 雙人'); assert.equal(k.price, 1580); assert.equal(b.skus.get('PC-PE').name, '大紅牡丹枕套'); assert.equal(b.skus.get('PL-M-CO').name, '乳膠枕 中枕');
});
test('接單先保留，出貨才扣庫存', () => {
  const b = mk({ 'PC-PE': [10, 100] }); b.take([O('a', ['PC-PE', 3])]); let x = b.level('PC-PE'); assert.deepEqual([x.on, x.held, x.free], [10, 3, 7]);
  b.ship([1001]); x = b.level('PC-PE'); assert.deepEqual([x.on, x.held, x.free], [7, 0, 7]); assert.ok(b.order(1001).done); assert.match(b.ship([1001]).stop, /變動/); sound(b);
});
test('移動平均成本：進價變了，出過的貨不變；出完沒有殘留金額', () => {
  const b = mk({ 'PC-PE': [3, 100] }); b.take([O('a', ['PC-PE', 1]), O('b', ['PC-PE', 12])]); b.ship([1001]); assert.equal(b.s.moves.at(-1).amt, -100);
  const { no } = b.place('loom', [{ sku: 'PC-PE', q: 10, cost: 133 }]); b.receive(no, { 'PC-PE': 10 }); assert.equal(b.level('PC-PE').amt, 200 + 1330); assert.equal(b.level('PC-PE').avg, 1530 / 12);
  assert.equal(b.s.moves[1].amt, -100); b.ship([1002]); assert.deepEqual([b.level('PC-PE').on, b.level('PC-PE').amt], [0, 0]); sound(b);
});
test('不夠的先給先下單的人；缺貨不能整張出，可以先出有的', () => {
  const b = mk({ 'PC-PE': [3, 100], 'PC-SE': [5, 100] }), late = O('late', ['PC-PE', 2]), early = { ...O('early', ['PC-PE', 2], ['PC-SE', 1]), at: T0 - 9e8 }; b.take([late, early]);
  const e = b.has('early'), l = b.has('late'), plan = b.share(); assert.ok(plan.get(e).ready); assert.deepEqual([plan.get(l).ready, plan.get(l).lack], [false, 1]);
  const before = JSON.stringify(b.s.moves); assert.match(b.ship([e.no, l.no]).stop, /還缺 1 件/); assert.equal(JSON.stringify(b.s.moves), before, '一張不行就全部不動');
  assert.equal(b.ship([l.no], true).n, 1); const o = b.has('late'); assert.ok(open(o)); assert.equal(o.lines[0].out, 1); assert.match(b.cancel(o.no).stop, /退貨/); sound(b);
});
test('同一張訂單只收一次；取消後庫存放回來', () => {
  const b = mk({ 'PC-PE': [3, 100] }); assert.deepEqual(b.take([O('a', ['PC-PE', 2])]).nos, [1001]); const r = b.take([O('a', ['PC-PE', 2]), O('b', ['PC-PE', 1])]); assert.deepEqual([r.nos.length, r.skipped], [1, 1]); assert.match(b.take([O('a', ['PC-PE', 2])]).stop, /沒有新的/);
  b.cancel(1001); assert.equal(b.level('PC-PE').free, 2); assert.match(b.take([O('a', ['PC-PE', 2])]).stop, /沒有新的/); sound(b);
});
test('分批到貨：不能多收，剩下的可以不等，會說哪些訂單可以出了', () => {
  const b = mk({ 'PC-PE': [1, 100] }); b.take([O('a', ['PC-PE', 4])]); const { no } = b.place('loom', [{ sku: 'PC-PE', q: 6, cost: 130 }, { sku: 'PC-SE', q: 0, cost: 130 }]); assert.equal(b.buy(no).lines.length, 1); assert.equal(b.buy(no).eta, '2027-01-03'); assert.equal(b.level('PC-PE').coming, 6);
  assert.match(b.receive(no, { 'PC-PE': 7 }).stop, /只差 6 件/); let r = b.receive(no, { 'PC-PE': 2 }); assert.deepEqual([r.n, r.left, r.freed], [2, 4, []]); r = b.receive(no, { 'PC-PE': 1 }); assert.deepEqual(r.freed, [1001]); assert.equal(b.level('PC-PE').coming, 3);
  b.shut(no); assert.equal(b.level('PC-PE').coming, 0); assert.match(b.receive(no, { 'PC-PE': 1 }).stop, /結束/); sound(b);
});
test('進貨單擋掉：空的、別家的、不是整數、重複', () => {
  const b = mk(); for (const L of [[], [{ sku: 'PD-D-CO', q: 1, cost: 1 }], [{ sku: 'PC-PE', q: 1.5, cost: 1 }], [{ sku: 'PC-PE', q: -1, cost: 1 }], [{ sku: 'PC-PE', q: 1, cost: NaN }], [{ sku: 'PC-PE', q: 1, cost: 1 }, { sku: 'PC-PE', q: 2, cost: 1 }]]) assert.ok(b.place('loom', L).stop); assert.equal(b.s.buys.length, 0); assert.equal(b.s.rev, 0);
});
test('盤點：差額記一筆，查得到每次進出', () => {
  const b = mk({ 'PC-PE': [5, 100] }); b.count('PC-PE', 3, '少兩件'); assert.equal(b.level('PC-PE').amt, 300); b.count('PC-PE', 4); assert.equal(b.level('PC-PE').amt, 400); assert.ok(b.count('PC-PE', 4).stop); assert.ok(b.count('PC-PE', -1).stop); assert.deepEqual(b.trail('PC-PE').map(m => m.on), [4, 3, 5]); sound(b);
});
test('補貨建議：扣掉已接單的、算進在路上的、湊整箱', () => {
  const b = mk({ 'PC-PE': [6, 100], 'PC-SE': [5, 100] }), of = id => b.suggest().find(k => k.id === id); assert.equal(of('PC-PE'), undefined); assert.equal(of('PC-SE'), undefined);
  b.take([O('a', ['PC-PE', 8])]); assert.equal(of('PC-PE').have, -2); assert.equal(of('PC-PE').q, 12); b.place('loom', [{ sku: 'PC-PE', q: 12, cost: 130 }]); assert.equal(of('PC-PE'), undefined);
});
test('復原：只能復原最後一步，別的分頁改過就不行', () => {
  const m = mem(), a = mk({ 'PC-PE': [5, 100] }, m); a.take([O('a', ['PC-PE', 1])]); const b = mk({}, m); assert.equal(b.s.orders.length, 1, '另一個分頁看得到');
  a.ship([1001]); assert.ok(a.undo()); assert.equal(a.level('PC-PE').on, 5); assert.ok(open(a.order(1001))); assert.equal(a.undo(), false); a.ship([1001]); b.count('PC-PE', 1); assert.equal(a.undo(), false); sound(a);
});
test('存檔壞掉、品項換過、不能存，都還能用', () => {
  for (const bad of ['{', 'null', '{"rev":1}', '{"rev":3,"moves":[{"sku":"沒有了"}],"orders":[],"buys":[]}']) { const m = mem(); m.v.amian = bad; assert.equal(mk({ 'PC-PE': [5, 100] }, m).level('PC-PE').on, 5); }
  const b = mk({ 'PC-PE': [5, 100] }, { getItem: () => null, setItem() { throw new Error('滿了'); }, removeItem() {} }); b.count('PC-PE', 2); b.count('PC-PE', 1); assert.equal(b.level('PC-PE').on, 1); b.reset(); assert.equal(b.level('PC-PE').on, 5);
});

test('切格子：引號、逗號、換行、空白列、列號', () => {
  assert.deepEqual(table('\uFEFFa,b\r\n"x, ""y""","1\n2"\r\n\r\nc,d'), [{ n: 1, cells: ['a', 'b'] }, { n: 2, cells: ['x, "y"', '1\n2'] }, { n: 5, cells: ['c', 'd'] }]); assert.deepEqual(table('a\tb,c\n1\t2')[0].cells, ['a', 'b,c']);
});
test('Big5 的 CSV 讀得懂，xlsx 會說不行', () => {
  assert.equal(decode(new Uint8Array([0xad, 0x71, 0xb3, 0xe6]).buffer), '訂單'); assert.equal(decode(new TextEncoder().encode('訂單').buffer), '訂單'); assert.equal(decode(new Uint8Array([0x50, 0x4b, 3, 4]).buffer), null);
});
test('從名稱認品項，不確定就不猜', () => {
  const g = t => guess(SHOP, mk().skus, t); assert.equal(g('【阿綿】純棉床包組 含枕套 大紅牡丹／雙人'), 'BD-D-PE'); assert.equal(g('床包 青海波 雙人加大'), 'BD-Q-SE'); assert.equal(g('床包式保潔墊 單人'), 'PD-S-CO'); assert.equal(g('枕頭套 霧灰素面'), 'PC-HA');
  for (const t of ['床包 雙人', '床包 青海波', '床包 青海波 綠格子 雙人', '紅花床組 雙人', '涼被 青海波 加大', '']) assert.equal(g(t), null, t);
});
test('讀匯出檔：欄位名稱和順序不同、全形數字、民國年、同一張合併', () => {
  const b = mk(), { orders, lost } = read('數量,商品名稱,商品選項貨號,訂單編號,收件人電話,收件人,售價,訂單成立日期\n２,枕套,pc-pe,A1,0900,王小姐,"NT$1,320",115/12/28\n1,枕套,PC-PE,A1,0900,王小姐,1320,115/12/28\n1,乳膠枕 中枕,,A2,0900,李先生,,2026-12-29 09:05', b);
  assert.deepEqual(lost, []); assert.equal(orders.length, 2); const [x, y] = orders.map(o => settle(o, b)); assert.deepEqual(x.lines, [{ sku: 'PC-PE', q: 3, price: 1320 }]); assert.equal(x.name, '王小姐'); assert.equal(iso(x.at), '2026-12-28'); assert.deepEqual(y.lines, [{ sku: 'PL-M-CO', q: 1, price: 1380 }]);
});
test('讀匯出檔：缺欄位、看不懂的數量、變成科學記號的編號，都講清楚', () => {
  const b = mk(); assert.deepEqual(read('姓名,品名\n王,枕套', b).lost, ['訂單編號', '數量']); assert.deepEqual(read('', b), { orders: [], lost: [] });
  const { orders } = read('訂單編號,貨號,數量\n1,PC-PE,1\n1,PC-SE,兩件\n2.61229E+11,PC-PE,1\n,PC-PE,1\n3,PC-PE,0', b); assert.match(orders[0].bad[0], /第 3 列的數量「兩件」/); assert.match(orders[1].bad[0], /科學|變成/); assert.match(orders[2].bad[0], /沒有訂單編號/); assert.equal(orders[3].bad.length, 1);
});
test('選過一次的名稱會記住', () => {
  const b = mk(), t = r => `訂單編號\t商品名稱\t規格\t數量\n${r}\t紅花床組\t雙人\t1`, [o] = read(t('A'), b).orders; assert.equal(o.lines[0].sku, null); o.lines[0].sku = 'BD-D-PE'; b.take([settle(o, b)], { [o.lines[0].raw]: 'BD-D-PE' }); assert.equal(read(t('B'), b).orders[0].lines[0].sku, 'BD-D-PE');
});

test('示範資料：帳對得上，每天任何時間打開都有故事可以走', () => {
  for (const t of [T0, +new Date(2026, 11, 31, 0, 5), +new Date(2027, 2, 1, 23, 55), +new Date(2028, 1, 29, 12)]) {
    const b = demo(mem(), () => t); sound(b); const plan = [...b.share().values()]; assert.equal(plan.filter(x => x.ready).length, 4); assert.equal(plan.filter(x => !x.ready).length, 2);
    assert.equal(b.s.buys.filter(open).length, 1); assert.equal(b.s.buys.find(open).eta, iso(t)); assert.ok(b.suggest().length >= 4 && b.suggest().length <= 12, `建議 ${b.suggest().length} 項`); assert.ok(b.s.moves.every(m => m.at <= t)); assert.equal(new Set(b.s.orders.map(o => o.ref).filter(Boolean)).size, b.s.orders.filter(o => o.ref).length);
  }
  assert.equal(JSON.stringify(demo().s), JSON.stringify(demo().s));
});
test('走一輪：匯入、出貨、補貨、到貨，等貨的變成可以出', () => {
  const b = demo(), first = read(sample(b), b).orders; assert.equal(first.filter(o => o.dup).length, 1); assert.equal(first.filter(o => !o.dup).length, 6); assert.equal(first.flatMap(o => o.lines).filter(l => !l.sku).length, 1);
  const learn = {}; for (const o of first) for (const l of o.lines) if (!l.sku) { l.sku = 'BD-D-PE'; learn[l.raw] = l.sku; }
  assert.equal(b.take(first.filter(o => !o.dup).map(o => settle(o, b)), learn).nos.length, 6); b.ship(b.ready().map(o => o.no)); assert.equal(b.ready().length, 0); sound(b);
  const due = b.s.buys.find(open), r = b.receive(due.no, Object.fromEntries(due.lines.map(l => [l.sku, l.q]))); assert.equal(r.freed.length, 1); const avg = b.level('DV-D-CO').avg; assert.ok(avg > 1380 && avg < 1460);
  for (const v in SHOP.vendors) { const L = b.suggest().filter(k => k.vendor === v); if (!L.length) continue; const { no } = b.place(v, L.map(k => ({ sku: k.id, q: k.q, cost: k.cost }))); b.receive(no, Object.fromEntries(L.map(k => [k.id, k.q]))); }
  assert.equal(b.suggest().length, 0); b.ship(b.ready().map(o => o.no)); assert.equal(b.s.orders.filter(open).length, 0); sound(b);
  for (let i = 0; i < 4; i++) { const again = read(sample(b), b).orders; assert.ok(again.some(o => o.dup)); assert.ok(again.some(o => !o.dup)); assert.ok(again.every(o => o.lines.every(l => l.sku)), '第二批全部認得'); b.take(again.filter(o => !o.dup).map(o => settle(o, b))); }
  sound(b);
});
for (const start of [7, 41, 306, 2027, 99991]) test(`隨機亂按 600 次，帳還是對得上（${start}）`, () => {
  let r = start; const rnd = n => { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor(r / 65536) % n; }; const b = demo(), ids = [...b.skus.keys()], any = l => l[rnd(l.length)]; let done = 0, stop = 0;
  for (let i = 0; i < 600; i++) {
    const o = any(b.s.orders.filter(open)), p = any(b.s.buys.filter(open)), v = any(Object.keys(SHOP.vendors)); let x;
    switch (rnd(8)) {
      case 0: case 1: x = b.take([{ ...O(`r${rnd(4000)}`, ...[...new Set([any(ids), any(ids)])].map(k => [k, 1 + rnd(4)])) }]); break;
      case 2: x = o && b.ship([o.no], !!rnd(2)); break; case 3: x = b.ready().length && b.ship(b.ready().map(q => q.no)); break; case 4: x = rnd(4) ? null : o && b.cancel(o.no); break;
      case 5: x = b.place(v, [...new Set([any(ids), any(ids), any(ids)])].filter(k => b.skus.get(k).vendor === v).map(k => ({ sku: k, q: 1 + rnd(20), cost: 100 + rnd(900) }))); break;
      case 6: x = p && (rnd(9) ? b.receive(p.no, Object.fromEntries(p.lines.map(l => [l.sku, rnd(l.q - l.got + 2)]))) : b.shut(p.no)); break; default: x = rnd(3) ? b.undo() && null : b.count(any(ids), rnd(15));
    }
    if (x?.stop) stop++; else if (x) done++; if (i % 100 === 99) sound(b);
  }
  assert.ok(done > 200 && stop > 20, `${done} 成功 ${stop} 擋下`);
});
