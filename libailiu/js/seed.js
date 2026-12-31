/* 示範資料：過去八週的每一場，同一天打開永遠排出同一份。
   直接用 stall.js 的規則一場一場走過來：排場次、烤、出攤、賣、收攤，所以數字一定對得起來。 */
import { Stop, plus } from './stall.js?v=4fdf87a2';
/* 每個市集各有多少人想買、幾點到幾點；hot 是一天裡哪個時段人多 */
const CROWD = { 林蔭道市集: { much: 1.05, from: 11, hot: [2, 3, 4, 7, 9, 6, 3] }, 舊倉庫市集: { much: 1.3, from: 12, hot: [3, 5, 8, 9, 7, 5, 3] }, 午休快閃攤: { much: 0.5, from: 11, hot: [5, 9, 5, 2] } };
const WANT = { cinnamon: 19, lemontart: 14, basque: 9, brownie: 16, scone: 13, madeleine: 22, cookie: 30, macaron: 24, pound: 10 };
/* 天氣不好的那幾場，客人少很多：[幾週前, 星期幾] */
const RAIN = [[3, 0], [6, 6]];
export function seed(b) {
  const clock = b.now, today = b.today, { shop } = b; let r = 60606; const rnd = n => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
  const at = (day, h, m = 0) => { const d = new Date(`${day}T00:00`); d.setHours(h, m); return +d; }, dow = day => new Date(`${day}T12:00`).getDay(), spot = day => shop.places.find(p => p.days.includes(dow(day))), list = [];
  for (let d = -56; d < 0; d++) { const day = plus(today, d), w = dow(day), week = Math.floor(-d / 7); if (w === 6 || w === 0 || (w === 3 && week % 2)) list.push([day, week, w]); }
  /* 烤之前先去買：缺多少就買幾包。放得久的乾貨平常就備著（DRY），烤完至少剩那麼多；spare 是另外要留的，loose 裡的不買整包，剛好買到剩那麼多 */
  const DRY = { flour: 3500, sugar: 2600, choco: 1100, almond: 450, berry: 250, box: 180 }, shopFor = (bake, t, spare = {}, loose = {}) => { const R = b.recipe(bake); for (const m of b.s.mats) { const lack = (R[m.id]?.n || 0) + (loose[m.id] ?? (spare[m.id]?.n || 0) + (DRY[m.id] || 0)) - b.jar(m.id).q, q = m.id in loose ? lack : Math.ceil(lack / m.pack) * m.pack; if (lack > 0) b.put(m.id, q, 'buy', { amt: Math.round(q * m.price / m.pack), at: t - 4 * 36e5 }); } };
  for (const m of b.s.mats) b.put(m.id, m.pack, 'open', { amt: m.price, at: at(plus(list[0][0], -1), 9) });
  b.now = () => at(list[0][0], 0); for (const [day] of list) { const p = spot(day); b._plan({ date: day, place: p.name, fee: p.fee }); }

  list.forEach(([day, week, w], turn) => {
    const p = spot(day), c = CROWD[p.name], wet = RAIN.some(x => x[0] === week && x[1] === w) ? 0.55 : 1; let t = at(plus(day, -1), 20); b.now = () => t;
    /* 前一晚把不夠的烤好；過期的在出攤時會自己丟掉 */
    const ask = b.suggest(p.name), scale = turn ? 1 : c.much, pack = Object.fromEntries(Object.entries(ask).map(([id, q]) => [id, Math.max(3, Math.round(q * scale) + rnd(3) - 1)])), bake = {};
    for (const [id, q] of Object.entries(pack)) { const lack = q - Math.min(b.level(id).home.q, b.fine(id, day)); if (lack > 0) bake[id] = lack; } if (Object.keys(bake).length) { shopFor(bake, t); b._bake(bake, t); }
    t = at(day, c.from - 1, 40); b._start({ place: p.name, fee: p.fee, float: shop.float, pack }, t);
    /* 想買的東西洗牌，一個客人拿一到五個；賣完的就買不到 */
    const bag = Object.entries(WANT).flatMap(([id, n]) => Array(Math.max(1, Math.round(n * c.much * wet * (80 + rnd(41)) / 100))).fill(id)); for (let i = bag.length - 1; i > 0; i--) { const j = rnd(i + 1); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const guests = []; while (bag.length) guests.push(bag.splice(0, [1, 1, 2, 2, 2, 3, 3, 4, 6][rnd(9)]));
    const slots = c.hot.flatMap((n, i) => Array(n).fill(c.from + i)), when = guests.map(() => at(day, slots[rnd(slots.length)], rnd(60)) + rnd(60) * 1000).sort((x, y) => x - y), end = c.from + c.hot.length;
    guests.forEach((items, i) => {
      t = when[i]; const lines = {}; for (const id of items) if ((lines[id] || 0) < b.level(id).stall.q) lines[id] = (lines[id] || 0) + 1; if (!Object.keys(lines).length) return;
      const cut = t > at(day, end - 1, 20) ? { name: '收攤打 9 折', pct: 10 } : null, how = ['現金', '現金', '現金', 'LINE Pay', 'LINE Pay', '街口支付'][rnd(6)], { total } = b.price(lines, cut); b._sell({ lines, cut, how, got: [total, Math.ceil(total / 100) * 100, Math.ceil(total / 500) * 500][rnd(3)] }, t);
      if (i % 25 === 9 && b.level('cookie').stall.q) b.post('cookie', 'stall', -1, 'try', { fair: b.live.id });
    });
    t = at(day, end, 10); const left = {}, W = b.wrap(); if (turn % 5 === 2) { const x = W.find(x => x.left > 2); if (x) left[x.sku] = x.left - 1; }
    b._shut({ left, toss: W.filter(x => x.toss).map(x => x.sku), till: b.till(b.live) + ({ 3: -50, 8: 10, 13: -100 }[turn] || 0) }, t);
  });

  /* 今天這場和接下來兩個週末；昨晚烤到奶油和雞蛋快用完，檸檬塔和司康還差幾個 */
  let t = at(plus(today, -1), 21); b.now = () => t; const go = spot(today); b._plan({ date: today, place: go.name, fee: go.fee });
  for (let d = 1, n = 0; n < 4; d++) { const day = plus(today, d), w = dow(day); if (w === 6 || w === 0) { const p = spot(day); b._plan({ date: day, place: p.name, fee: p.fee }); n++; } }
  const ask = b.suggest(go.name), bake = {}, rest = {}; for (const g of b.goods) { const lack = ask[g.id] - Math.min(b.level(g.id).home.q, b.fine(g.id, today)) ; const wait = Math.min(Math.max(0, lack), { lemontart: 4, scone: 3 }[g.id] || 0); if (wait) rest[g.id] = wait; if (lack > wait) bake[g.id] = lack - wait; }
  shopFor(bake, t, b.recipe(rest), { butter: 60, egg: 2 }); b._bake(bake, t); b.now = clock;
}
/* 示範用：現場一次來 n 位客人，隨便買一到四個 */
export function crowd(b, n) {
  const rnd = k => Math.floor(Math.random() * k);
  return b.change(() => {
    let count = 0, total = 0; for (let i = 0; i < n; i++) {
      const lines = {}; for (let k = 1 + rnd(4); k > 0; k--) { const bag = b.goods.flatMap(g => Array(Math.max(0, b.level(g.id).stall.q - (lines[g.id] || 0))).fill(g.id)); if (bag.length) { const id = bag[rnd(bag.length)]; lines[id] = (lines[id] || 0) + 1; } }
      if (!Object.keys(lines).length) break; const p = b.price(lines), how = b.shop.ways[rnd(b.shop.ways.length)]; b._sell({ lines, how, got: p.total }); count++; total += p.total;
    }
    if (!count) throw new Stop('攤位上沒有東西可以賣了'); return { n: count, total };
  });
}
