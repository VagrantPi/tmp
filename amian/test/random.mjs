/* 隨機亂按：由 random-*.test.mjs 帶不同的亂數種子進來，分成兩個檔案才能同時跑 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.window = {}; new Function(fs.readFileSync(new URL('../content.js', import.meta.url), 'utf8'))(); const SHOP = window.SHOP;
const { open, total, iso } = await import('../js/stock.js'); const { Desk, owed, paid, returned, byShop } = await import('../js/desk.js'); const { report, rows, slow, spans, plus, worth, salesCsv, stockCsv, billsCsv } = await import('../js/report.js'); const { seed } = await import('../js/seed.js'); const { table } = await import('../js/intake.js');
const T0 = +new Date(2026, 11, 29, 14, 30), DAY = 864e5, mem = () => { const v = {}; return { getItem: k => v[k] ?? null, setItem: (k, x) => { v[k] = String(x); }, removeItem: k => { delete v[k]; }, v }; };
const mk = (first = {}, clock = { t: T0 }) => { const b = new Desk(SHOP, mem(), { now: () => clock.t, seed: b => { for (const [k, [q, cost]] of Object.entries(first)) b.post(k, q, 'open', '', { cost }); } }); b.clock = clock; return b; };
const demo = (t = T0) => new Desk(SHOP, mem(), { now: () => t, seed }), S = (who, ...lines) => ({ who, from: '電話', lines: lines.map(([sku, q, price = 100]) => ({ sku, q, price })) });
const ok = r => { assert.equal(r.stop, undefined, r.stop); return r; };


export function run(seeds) {
for (const start of seeds) test(`隨機亂按 500 次，錢和貨都對得上（${start}）`, () => {
  let r = start; const rnd = n => { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor(r / 65536) % n; }, any = l => l[rnd(l.length)], b = demo(), clock = { t: T0 }; b.now = () => clock.t; const ids = [...b.skus.keys()], did = {};
  const cart = () => Array.from({ length: 1 + rnd(3) }, () => { const sku = any(ids); return { sku, q: 1 + rnd(5), price: 50 + rnd(2000) }; });
  for (let i = 0; i < 500; i++) {
    clock.t += rnd(6) * 36e5; const o = any(b.s.orders.filter(o => b.can(o))), d = any(b.s.orders.filter(x => x.lines.some(l => l.out > (l.back || 0)))), q = any(b.s.quotes.filter(q => !q.won && !q.lost)), who = rnd(2) ? any(b.s.people).id : 0, k = rnd(11); let x;
    if (k === 0) x = b.sell({ who, from: '電話', lines: cart() }); else if (k === 1) x = o && b.amend(o.no, { lines: cart() }); else if (k === 2) x = b.offer({ who: any(b.s.people).id, days: 1 + rnd(20), lines: cart() }, rnd(3) ? undefined : q?.no); else if (k === 3) x = q && (rnd(4) ? b.win(q.no) : b.lose(q.no));
    else if (k === 4) { const L = b.s.orders.filter(o => owed(o) > 0).slice(0, 1 + rnd(3)); x = L.length && b.collect(L.map(o => o.no), 1 + rnd(3000), '現金'); } else if (k === 5) { const y = b.bills().find(z => z.back); x = y && b.refund(y.o.no, '現金'); }
    else if (k === 6) x = d && b.takeBack(d.no, d.lines.map((l, i) => ({ i, q: rnd(l.out - (l.back || 0) + 1), ok: !!rnd(2) }))); else if (k === 7) x = b.ready().length && b.ship(b.ready().map(z => z.no)); else if (k === 8) x = o && (rnd(3) ? b.ship([o.no], true) : b.cancel(o.no));
    else if (k === 9) { const L = b.suggest().filter(z => z.vendor === 'loom').slice(0, 5); x = L.length && b.place('loom', L.map(z => ({ sku: z.id, q: z.q, cost: 100 + rnd(900) }))); } else { const p = any(b.s.buys.filter(open)); x = p && b.receive(p.no, Object.fromEntries(p.lines.map(l => [l.sku, rnd(l.q - l.got + 1)]))); }
    if (x && !x.stop) did[k] = (did[k] || 0) + 1; if (rnd(12) === 0) b.undo();
  }
  assert.equal(Object.keys(did).length, 11, JSON.stringify(did));
  for (const o of b.s.orders) { for (const l of o.lines) assert.ok(l.out <= l.q && (l.back || 0) <= l.out); assert.equal(returned(o), o.lines.reduce((n, l) => n + (l.back || 0) * l.price, 0)); if (!byShop(o)) assert.equal(owed(o), 0); for (const [i] of o.lines.entries()) { const cost = -b.s.moves.filter(m => m.why === 'out' && m.ref === o.no && m.i === i).reduce((n, m) => n + m.amt, 0), gone = (o.backs || []).filter(z => z.i === i).reduce((n, z) => n + z.cost, 0); assert.ok(gone <= cost && gone >= 0); } }
  for (const id of ids) { const x = b.level(id); assert.ok(x.on >= 0 && x.amt >= 0); if (!x.on) assert.equal(x.amt, 0); }
  /* 報表和帳本各算各的，要一樣：期初 + 進貨 + 盤點 − 賣掉的成本 = 現在的庫存金額 */
  const R = report(b, '2026-01-01', '2030-12-31'), into = b.s.moves.filter(m => ['open', 'in', 'count'].includes(m.why)).reduce((n, m) => n + m.amt, 0); assert.equal(into - R.cost, worth(b)); assert.equal(R.sales, b.s.orders.flatMap(o => o.lines).reduce((n, l) => n + l.out * l.price, 0)); assert.equal(R.off, b.s.orders.reduce((n, o) => n + returned(o), 0));
  const done = b.s.orders.filter(o => byShop(o) && !o.void), all = b.s.orders.filter(byShop); assert.equal(all.reduce((n, o) => n + owed(o), 0), done.reduce((n, o) => n + total(o) - returned(o), 0) - all.reduce((n, o) => n + paid(o), 0));
});
}
