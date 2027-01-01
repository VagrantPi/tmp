/* 一手的資料和計價。只有計算，不碰畫面。一手＝10 個甲片代號：左手小指到拇指，再來右手拇指到小指。 */
export const FINGER = ['左手小指', '左手無名指', '左手中指', '左手食指', '左手拇指', '右手拇指', '右手食指', '右手中指', '右手無名指', '右手小指'];
export const tipsOf = (S, k) => S.sets[k].tips.map((_, i) => k + (i + 1));
export const valid = (S, id) => id === 'bear' || Object.hasOwn(S.plain, id) || (/^[a-z]\d+$/.test(id) && !!S.sets[id[0]]?.tips[id.slice(1) - 1] && !/^.0/.test(id));
export const isPlain = (S, id) => Object.hasOwn(S.plain, id);
export const nameOf = (S, id) => id === 'bear' ? S.bear : S.plain[id] ?? `${S.sets[id[0]].name}・${S.sets[id[0]].tips[id.slice(1) - 1]}`;
export const short = (S, id) => nameOf(S, id).split('・').pop();
export const parse = (S, text) => { const h = String(text ?? '').split('-'); return h.length === 10 && h.every(id => valid(S, id)) ? h : S.first.split('-'); };
export const write = h => h.join('-');
export const mirror = (h, from) => { const a = from < 5 ? h.slice(0, 5) : h.slice(5).reverse(); return [...a, ...[...a].reverse()]; };
export const same = h => h.slice(0, 5).every((id, i) => id === h[9 - i]);
export const row = first => Array.from({ length: 5 }, (_, i) => first[0] + (+first.slice(1) + i));

/* 隨機：同一個系列挑 5 指手繪，其餘單色，看起來才會搭 */
export function shuffle(S, rnd = Math.random) {
  const ks = Object.keys(S.sets), k = ks[Math.floor(rnd() * ks.length)], any = a => a[Math.floor(rnd() * a.length)], tone = { a: ['p1', 'p4', 'p5', 'p2'], b: ['p1', 'p2', 'p3', 'e1'], c: ['p1', 'p2', 'e4'] }[k] ?? Object.keys(S.plain), p = [any(tone), any(tone)];
  const at = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [rnd(), i]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(x => x[1]), bag = tipsOf(S, k).map(t => [rnd(), t]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return Array.from({ length: 10 }, (_, i) => at.includes(i) ? bag[at.indexOf(i) % bag.length] : p[i % 2]);
}

/* 價錢只照貼文寫過的算；沒寫過的配法回 { ask: 原因 }，不自己推估 */
export function price(S, h) {
  const P = S.price, drawn = h.filter(id => !isPlain(S, id)), n = drawn.length, bears = drawn.filter(id => id === 'bear').length, base = { n, bears };
  if (!Object.values(P.pick).some(Number.isFinite)) return { ...base, tbd: true, why: n ? `手繪 ${n} 指` : '全部單色或貓眼' };   // 價目還沒填
  for (const [f, v] of Object.entries(P.rows)) { const r = row(f).sort().join(); if ([h.slice(0, 5), h.slice(5)].every(x => [...x].sort().join() === r)) return { ...base, total: v, why: '整組款' }; }
  if (!n) return { ...base, ask: '全部單色或貓眼' };
  if (drawn.some(id => id !== 'bear' && !S.sets[id[0]].priced)) return { ...base, ask: '這個搭法還沒有公開價錢' };
  const both = n === 10 && same(h), p = both ? P.same : P.pick[n];
  if (!p) { const next = Object.keys(P.pick).map(Number).sort((a, b) => a - b).find(x => x > n); return { ...base, ask: `手繪 ${n} 指要另外報價`, tip: next && `手繪 ${next} 指是 NT$${P.pick[next].toLocaleString('en-US')}` }; }
  return { ...base, total: p + bears * P.bear, why: both ? '兩手一樣' : `手繪 ${n} 指` };
}
