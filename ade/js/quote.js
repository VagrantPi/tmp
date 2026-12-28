/* 估價：只算錢，不碰畫面。sel 是 { wall, floor, bath, basin, size, age, pipe, lift } */
export const PARTS = ['wall', 'floor', 'bath', 'basin'];
export const room = s => PARTS.map(k => s[k]).join('-');
/* 把不認得的選項換回預設，網址亂改也不會壞 */
export function clean(S, s = {}) {
  const o = { ...S.first }; for (const k of PARTS) if (Object.hasOwn(S[k], s[k])) o[k] = s[k];
  if (Object.hasOwn(S.sizes, s.size)) o.size = +s.size; if (Object.hasOwn(S.ages, s.age)) o.age = s.age;
  for (const k of ['pipe', 'lift']) if (typeof s[k] === 'boolean') o[k] = s[k]; return o;
}
export function quote(S, s) {
  const w = S.work, by = ([a, b]) => a + b * s.size, L = [];
  L.push(['拆除、清運', by(w.strip) + (s.lift ? 0 : w.stairs)], ['水電', w.water + (s.pipe ? w.pipe : 0)], ['防水', by(w.coat)], ['貼磚工錢', by(w.tile) + S.ages[s.age][1]]);
  L.push([`牆磚：${S.wall[s.wall].name}`, S.wall[s.wall].rate * s.size], [`地磚：${S.floor[s.floor].name}`, S.floor[s.floor].rate * s.size]);
  L.push([S.bath[s.bath].name, S.bath[s.bath].price], [S.basin[s.basin].name, S.basin[s.basin].price], ['馬桶', w.toilet], ['安裝、燈具、收尾', w.fit]);
  const total = sum(L); return { lines: L, total, lo: half(total * S.range[0]), hi: half(total * S.range[1]) };
}
export const sum = l => l.reduce((n, x) => n + x[1], 0);
/* 四捨五入到半萬，不給假精準的數字 */
const half = n => Math.round(n / 5000) * 5000;
export const wan = n => String(+(n / 1e4).toFixed(1));
/* 換成這個選項會多多少或少多少 */
export const diff = (S, s, part, key) => quote(S, { ...s, [part]: key }).total - quote(S, s).total;
/* 選好的搭配寫進網址，再讀回來 */
export const toUrl = s => `r=${room(s)}&s=${s.size}&a=${s.age}&p=${+s.pipe}&l=${+s.lift}`;
export function fromUrl(S, q) {
  const p = new URLSearchParams(q), [wall, floor, bath, basin] = (p.get('r') || '').split('-'), b = k => ({ 1: true, 0: false })[p.get(k)];
  return clean(S, { wall, floor, bath, basin, size: p.get('s'), age: p.get('a'), pipe: b('p'), lift: b('l') });
}
