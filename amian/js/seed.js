/* 示範資料：過去 60 天的訂單、進貨、報價和收款，同一天打開永遠排出同一份。姓名都是假的。
   期初庫存由「想要剩幾件」倒推，所以進出加起來一定等於櫃上的數字。 */
import { iso, total } from './stock.js?v=37e6a8eb';
const DAY = 864e5, FAMILY = '林陳黃張李王吳劉蔡楊許鄭謝洪郭邱曾廖賴徐周葉蘇莊呂江何蕭';
/* 現在櫃上要剩幾件；沒列的隨機給，都在安全量以上 */
const LEFT = { 'BD-D-PE': 4, 'BD-D-SE': 0, 'BD-S-DO': 2, 'BD-Q-HA': 3, 'BD-D-GI': 9, 'QL-S-SE': 2, 'QL-D-SE': 5, 'PC-ST': 3, 'DV-D-CO': 1, 'PD-Q-CO': 2, 'PL-H-CO': 1, 'PL-M-CO': 8, 'PC-PE': 9 };
/* 還沒出的訂單：[幾小時前, 姓名, 從哪來, 備註, 貨號*件數…] */
const NOW = [[46, '沈小姐', '電話', '月底前要', 'DV-D-CO*2'], [30, '鍾先生', '平台', '', 'BD-D-SE*1', 'PC-SE*2'], [22, '杜太太', '平台', '', 'BD-D-PE*1', 'PC-PE*2'], [19, '彭小姐', '平台', '送禮，請附提袋', 'QL-S-SE*1'], [17, '魏先生', '電話', '', 'PL-M-CO*2'], [15, '翁小姐', '平台', '', 'BD-Q-HA*1', 'PD-Q-CO*1']];

/* 熟客：[名稱, 出貨後幾天內付] */
const PEOPLE = [['半山民宿', 30], ['海線客棧', 30], ['晴天月子中心', 14], ['沈小姐', 0], ['魏先生', 0]];
/* 熟客的大單：[幾天前, 誰, 打幾折, 有沒有先報價, 品項, 收款 [幾天前, 收多少（全部是 0）]] */
const BIG = [[-52, 1, 0.9, true, ['BD-D-HA*6', 'PC-HA*12'], [-25, 0]], [-38, 2, 0.9, false, ['QL-S-GI*8', 'PD-S-CO*8'], [-10, 5000]], [-20, 3, 1, false, ['DV-S-CO*4', 'PL-L-CO*4'], null], [-12, 1, 0.9, true, ['PD-D-CO*6', 'PL-M-CO*6'], null]];
/* 沒成交和還在談的報價：[幾天前, 誰, 打幾折, 有效幾天, 沒成交, 備註, 品項] */
const TALK = [[-30, 3, 0.9, 14, true, '', ['BD-S-PE*10']], [-12, 2, 0.9, 14, false, '分兩次送也可以', ['BD-S-GI*12', 'PC-GI*12']], [-2, 3, 0.8, 14, false, '新館開幕用', ['BD-S-HA*12', 'QL-S-HA*12', 'PC-HA*12']]];
/* 退貨：[買的那天, 退的那天, 姓名, 可以再賣, 原因, 品項] */
const BACK = [[-14, -9, '范先生', true, '尺寸買錯', 'BD-D-ST*1'], [-10, -6, '石小姐', false, '車線脫落', 'BD-D-DO*1']];

export function seed(books) {
  const { s, skus, shop } = books, today = new Date(books.now()); today.setHours(0, 0, 0, 0); const T = +today; let r = 20261;
  const rnd = n => { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor(r / 65536) % n; };
  const day = (d, h) => { const x = new Date(T); x.setDate(x.getDate() + d); x.setHours(h, rnd(60)); return +x; };
  const bag = [...skus.values()].flatMap(k => Array({ BD: 3, QL: 2, PC: 2, DV: 3, PD: 2, PL: 4 }[k.good] * (k.size === 'D' ? 2 : 1)).fill(k.id));
  const who = name => PEOPLE.findIndex(p => p[0] === name) + 1, cart = (items, off = 1) => items.map(x => { const [sku, q] = x.split('*'); return { sku, q: +q, price: Math.round(skus.get(sku).price * off), out: 0 }; });
  const events = [], ref = (at, i) => `${iso(at).slice(2).replaceAll('-', '')}0${String(100 + i)}`;

  /* 過去的訂單：當天或隔天出貨 */
  for (let d = -60; d < 0; d++) for (let i = 0, n = 2 + rnd(3); i < n; i++) {
    const at = day(d, 9 + rnd(11)), web = rnd(4) > 0, ids = [...new Set(Array.from({ length: 1 + (rnd(3) === 0) }, () => bag[rnd(bag.length)]))];
    const o = { from: web ? '平台' : '電話', ref: web ? ref(at, i) : '', at, name: FAMILY[rnd(FAMILY.length)] + ['小姐', '先生', '太太'][rnd(3)], note: '', lines: ids.map(id => ({ sku: id, q: skus.get(id).good === 'PC' ? 2 : 1, price: skus.get(id).price, out: 0 })) };
    const sent = Math.min(day(d + rnd(2), 21), T - 36e5); events.push({ at, order: o }, { at: sent, ship: o }); if (!web) events.push({ at: sent + 1, pay: o, how: i % 2 ? '現金' : '轉帳' });
  }
  for (const [h, name, from, note, ...items] of NOW) { const at = books.now() - h * 36e5; events.push({ at, order: { from, ref: from === '平台' ? ref(at, 80 + h) : '', at, ...(who(name) ? { who: who(name) } : {}), name, note, lines: cart(items) } }); }
  for (const [d, id, off, asked, items, got] of BIG) {
    const at = day(d, 10), name = PEOPLE[id - 1][0], lines = cart(items, off), o = { from: asked ? '報價' : '電話', ref: '', at, who: id, name, note: '', lines }, sent = day(d + 1, 15); events.push({ at, order: o }, { at: sent, ship: o });
    if (asked) events.push({ at: day(d - 3, 14), offer: { who: id, days: 14, lines, note: '', to: o } }); if (got) events.push({ at: day(got[0], 13), pay: o, how: '轉帳', amt: got[1] });
  }
  for (const [d, id, off, days, lost, note, items] of TALK) events.push({ at: day(d, 14), offer: { who: id, days, lines: cart(items, off), note, ...(lost ? { lost: day(d + 9, 11) } : {}) } });
  for (const [d, b, name, ok, why, ...items] of BACK) { const at = day(d, 12), o = { from: '平台', ref: ref(at, 70), at, name, note: '', lines: cart(items) }; events.push({ at, order: o }, { at: day(d, 20), ship: o }, { at: day(b, 16), back: o, ok, why }); }

  /* 一個月前各進一次貨，件數挑到中間不會缺貨為止；剩下的算期初 */
  const outs = id => events.filter(e => e.ship || (e.back && e.ok)).flatMap(e => (e.ship || e.back).lines.filter(l => l.sku === id).map(l => ({ at: e.at, q: e.ship ? l.q : -l.q }))), first = {}, came = { loom: day(-33, 11), fill: day(-29, 11) }, lines = { loom: [], fill: [] };
  for (const k of skus.values()) {
    const o = outs(k.id), all = o.reduce((n, x) => n + x.q, 0), left = LEFT[k.id] ?? k.low + 1 + rnd(7), pack = shop.vendors[k.vendor].pack, early = o.filter(x => x.at < came[k.vendor]).reduce((n, x) => n + x.q, 0);
    const buy = Math.floor((left + all - early) / pack) * pack; first[k.id] = left + all - buy; if (buy) lines[k.vendor].push({ sku: k.id, q: buy, cost: k.cost, got: buy });
  }
  for (const v in lines) events.push({ at: came[v], buy: { vendor: v, at: came[v] - shop.vendors[v].days * DAY, eta: iso(came[v]), lines: lines[v], done: came[v] } });
  /* 今天會到的一張：冬被漲價了，到貨後平均成本會跟著變 */
  const sent = day(-3, 10); events.push({ at: sent, buy: { vendor: 'fill', at: sent, eta: iso(T), lines: [{ sku: 'DV-D-CO', q: 8, cost: 1460, got: 0 }, { sku: 'PL-H-CO', q: 4, cost: 640, got: 0 }] } });

  PEOPLE.forEach(([name, days], i) => books.put({ name, days, phone: `0900-000-${201 + i}` }));
  for (const [id, q] of Object.entries(first)) if (q) books.post(id, q, 'open', '', { cost: Math.round(skus.get(id).cost * 0.95), at: day(-61, 9) });
  for (const e of events.sort((a, b) => a.at - b.at)) {
    if (e.order) { e.order.no = ++s.n.order; s.orders.push(e.order); }
    if (e.ship) { e.ship.lines.forEach((l, i) => { books.post(l.sku, -l.q, 'out', e.ship.no, { at: e.at, i }); l.out = l.q; }); e.ship.done = e.at; }
    if (e.pay) (e.pay.pays ||= []).push({ at: e.at, how: e.how, amt: e.amt || total(e.pay) }); if (e.back) books.putBack(e.back, { i: 0, q: e.back.lines[0].q, ok: e.ok, why: e.why }, e.at);
    if (e.offer) { const { to, days, lines, ...q } = e.offer, no = ++s.n.quote; s.quotes.push({ no, at: e.at, until: iso(e.at + days * DAY), lines: lines.map(({ sku, q, price }) => ({ sku, q, price })), ...q }); if (to) to.quote = no; }
    if (e.buy) { const b = { no: ++s.n.buy, ...e.buy }; s.buys.push(b); if (b.done) for (const l of b.lines) books.post(l.sku, l.q, 'in', b.no, { cost: l.cost, at: e.at }); }
  }
  for (const o of s.orders) if (o.quote) s.quotes.find(q => q.no === o.quote).won = o.no;
}
