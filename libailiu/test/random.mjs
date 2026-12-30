/* 隨機亂按：兩端輪流操作，錢和貨都要對得上。由 random-*.test.mjs 帶不同的亂數種子進來，分成兩個檔案才能同時跑 */
import test from 'node:test'; import assert from 'node:assert/strict'; import { SHOP, Stall, T0, mem, sound } from './kit.mjs';
export const run = (starts, times, first = null) => { for (const start of starts) test(`隨機亂按 ${times} 次，錢和貨都對得上（${start}）`, () => {
  let r = start; const rnd = n => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }, any = l => l[rnd(l.length)], store = mem(), clock = { t: T0 }, ends = [0, 1].map(() => new Stall(SHOP, store, { now: () => clock.t, seed: first })), did = {};
  const some = max => Object.fromEntries(Array.from({ length: 1 + rnd(4) }, () => [any(ends[0].goods).id, rnd(max)]));
  for (let i = 0; i < times; i++) {
    clock.t += rnd(40) * 6e4; if (rnd(25) === 0) clock.t += 864e5; const b = ends[rnd(2)]; b.read(); const k = rnd(24), live = b.live; let x, name;
    if (k < 10 && live) { name = 'sell'; x = b.sell({ lines: some(5), cut: any([null, null, { off: rnd(80) }, { pct: rnd(101) }]), how: any(SHOP.ways), got: rnd(1500) }); } else if (k < 12) { name = 'void'; x = b.void(b.s.n.sale - rnd(4)); } else if (k === 12) { name = 'taste'; x = b.taste(any(b.goods).id); } else if (k === 13) { name = 'more'; x = b.more(some(8)); }
    else if (k < 17) { name = 'start'; x = b.start({ place: any(['甲', '乙', '丙']), fee: rnd(900), float: rnd(3000), pack: some(20) }); } else if (k === 17) { name = 'shut'; if (live) { const W = b.wrap(); x = b.shut({ left: Object.fromEntries(W.map(w => [w.sku, Math.max(0, w.left + rnd(3) - 1)])), toss: W.filter(() => rnd(2)).map(w => w.sku), till: Math.max(0, b.till(live) + rnd(100) - 50) }); } }
    else if (k === 18) { name = 'bake'; x = b.bake(some(15)); } else if (k === 19) { name = 'toss'; x = rnd(2) ? b.tossStale() : b.toss(any(b.goods).id, rnd(4)); } else if (k === 20) { name = 'count'; x = b.count(any(b.goods).id, rnd(12)); } else if (k === 21) { name = 'keep'; const g = any(b.goods); x = b.keep({ ...g, price: 10 + rnd(200), cost: rnd(80) }); } else if (k === 22) { name = 'plan'; x = b.plan({ date: new Date(clock.t + rnd(9) * 864e5).toLocaleDateString('sv'), place: '丁', fee: 100 }); } else { name = 'undo'; x = b.undo() ? {} : { stop: 1 }; }
    if (x && !x.stop) did[name] = (did[name] || 0) + 1; if (i % 50 === 0) sound(b);
  }
  assert.equal(Object.keys(did).length, 12, JSON.stringify(did)); for (const b of ends) { b.read(); sound(b); }
}); };
