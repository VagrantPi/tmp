/* 現場結帳端：出攤 → 賣 → 收攤，三步都是左邊照片、右邊一張紙。規則都在 stall.js。 */
import { iso, due, paid } from './stall.js?v=4fdf87a2';
import { almanac, tally } from './report.js?v=4fdf87a2';
import { crowd } from './seed.js?v=4fdf87a2';
import { $, advice, books, chips, date, dow, esc, grand, hhmm, leaf, money, patch, photo, say, sheet, shop, step, wire } from './ui.js?v=4fdf87a2';
const top = $('.top'), body = $('.wares .body'), slip = $('.slip');
/* 這一單存在這個分頁，不小心重新整理也不會不見 */
const blank = () => ({ lines: {}, cut: null, step: 'pick', got: '' }); let cart = blank(), done = null, popped = '', up = false;
/* fix 是正在改的那一單 { no, lines, cut, how, toss }；改的時候 cart 先放著，改完再接著結 */
let fix = null;
try { const x = JSON.parse(sessionStorage.getItem('libailiu.cart') || '{}'); cart = { ...blank(), ...x.cart }; fix = x.fix || null; } catch { /* 不能存就算了 */ }
const keep = () => { try { sessionStorage.setItem('libailiu.cart', JSON.stringify({ cart, fix })); } catch { /* 不能存就算了 */ } };
/* 出攤和收攤時填的數字，還沒按確定之前只在畫面上 */
let plan = null, close = null, again = false, extra = null;
const stage = () => books.live ? (close ? 'close' : 'sell') : (!again && books.s.fairs.some(f => f.shut && f.date === books.today) ? 'after' : 'start');
const work = () => fix || cart, order = () => fix && books.sales(books.live?.id).find(o => o.no === fix.no && !o.void), had = id => order()?.lines.find(l => l.sku === id)?.q || 0;
const bill = () => books.price(work().lines, work().cut, fix ? Object.fromEntries(order().lines.map(l => [l.sku, l.price])) : {});
/* 攤位上還能拿幾個；改單時，原本就在這單裡的拿掉了還可以加回來 */
const left = id => books.level(id).stall.q - (cart.lines[id] || 0) - (fix ? Math.max(0, (fix.lines[id] || 0) - had(id)) : 0), room = id => left(id) > 0 || (!!fix && (fix.lines[id] || 0) < had(id));

/* 出攤 */
function planning() {
  if (plan) return plan; const p = books.next || shop.places.find(p => p.days.includes(dow(books.today))) || shop.places[0], place = p.place || p.name; return plan = { place, fee: p.fee, float: shop.float, pack: books.suggest(place) };
}
const spots = () => { const m = new Map(shop.places.map(p => [p.name, p.fee])); for (const f of books.s.fairs) m.set(f.place, f.fee); return m; };
const V = {
  start() {
    const p = planning(), n = Object.values(p.pack).reduce((a, q) => a + q, 0), all = books.goods.reduce((a, g) => a + (p.pack[g.id] || 0) * g.price, 0), last = books.s.fairs.filter(f => f.shut && f.place === p.place).at(-1), stale = books.s.goods.reduce((a, g) => a + books.stale(g.id), 0), lack = books.goods.reduce((a, g) => a + Math.max(0, (p.pack[g.id] || 0) - fresh(g.id)), 0);
    patch(top, head(`<h1 tabindex="-1">今天要帶什麼？</h1><span>數量已經照上次的銷售填好，不對再改。</span>`));
    patch(body, `<ul class="goods set">${books.goods.map(g => { const q = p.pack[g.id] || 0, have = fresh(g.id); return `<li class="good${q ? '' : ' off'}">${photo(g.id)}<div class="txt"><b>${esc(g.name)}</b><span>家裡有 ${have}${q > have ? `，<mark>要現烤 ${q - have}</mark>` : ''}</span></div>${step(g.id, q, esc(g.name))}</li>`; }).join('')}</ul>`);
    paper('出攤', `${leaf(books.today, last ? `<p class="from">上次去${esc(p.place)}，${date(last.date)}</p>${advice(almanac(books, tally(books, last)))}` : '')}
      <div class="fill"><h2>去哪裡擺？</h2>${chips([...spots()].slice(0, 6).map(([k, fee]) => [k, `${esc(k)}<small>攤租 ${money(fee)}</small>`]), p.place, 'place')}
      <h2>帶多少零錢？</h2>${chips([1000, 2000, 3000, 5000].map(n => [String(n), money(n)]), String(p.float), 'float')}</div>
      <div class="foot">${lack ? `<p>${lack} 個家裡沒有，算早上剛烤好的。</p>` : ''}${stale ? `<p>家裡有 ${stale} 個過期了，出攤時會先報廢。</p>` : ''}<p class="sum"><span>${n} 個全賣完</span><b>${grand(all)}</b></p><button type="button" class="btn go" data-do="start" ${n ? '' : 'disabled'}>開始賣</button></div>`);
  },
  /* 賣 */
  sell() {
    if (fix && !order()) { fix = null; keep(); } const f = books.live, L = books.sales(f.id).filter(o => !o.void), total = L.reduce((n, o) => n + due(o), 0), b = bill(), list = books.goods.filter(g => books.level(g.id).stall.q || books.carried(f.id).has(g.id));
    patch(top, `${head(`<h1 tabindex="-1">${esc(f.place)}</h1><span>${fix ? `正在改 ${hhmm(order().at)} 那一單` : f.date === books.today ? `今天賣了 <strong>${money(total)}</strong>` : `${date(f.date)}的攤還沒收，賣了 <strong>${money(total)}</strong>`}</span>`)}<nav class="tools" aria-label="擺攤工具"><button type="button" data-do="taste">試吃</button><button type="button" data-do="more">補貨</button><button type="button" data-do="orders">單子 ${L.length}</button><button type="button" class="main" data-do="closing">收攤</button></nav>`);
    patch(body, `<ul class="goods">${list.map(g => { const n = left(g.id), q = work().lines[g.id] || 0; return `<li><button type="button" class="good${n || q ? '' : ' gone'}" data-do="add:${g.id}" ${room(g.id) ? '' : 'disabled'} aria-label="${esc(g.name)}，${g.price} 元，剩 ${n} 個">${photo(g.id)}<span class="txt"><b>${esc(g.name)}</b><span>${money(g.price)}</span>${n ? (n <= shop.low ? `<mark>剩 ${n}</mark>` : `<span class="rest">剩 ${n}</span>`) : `<mark>${q ? '都在這單' : '賣完了'}</mark>`}</span>${q ? `<i class="badge" data-key="${popped === g.id ? q : ''}">${q}</i>` : ''}</button></li>`; }).join('')}</ul>`);
    slip.className = `slip sell${up ? ' up' : ''}`; slip.setAttribute('aria-label', fix ? '改單' : '這一單'); patch(slip, SLIP[fix ? 'fix' : done ? 'done' : cart.step](b));
  },
  /* 收攤 */
  close() {
    const f = books.live, W = books.wrap(), should = books.till(f), q = w => close.left[w.sku] ?? w.left, bad = w => close.toss[w.sku] ?? w.toss, L = books.sales(f.id).filter(o => !o.void), by = shop.ways.map(k => [k, books.sales(f.id).reduce((n, o) => n + (paid(o)[k] || 0), 0)]), diff = close.till == null ? null : close.till - should, home = W.filter(w => q(w) && !bad(w)).reduce((n, w) => n + q(w), 0), toss = W.filter(w => q(w) && bad(w)).reduce((n, w) => n + q(w), 0);
    patch(top, head(`<h1 tabindex="-1">數一數，剩幾個？</h1><span>先填好帳上該剩的，和箱子裡不一樣再改。</span>`));
    patch(body, `<ul class="goods set">${[...W].sort((a, z) => !a.left - !z.left).map(w => { const g = books.good(w.sku), n = q(w), d = n - w.left; return `<li class="good${n || w.left ? '' : ' off'}">${photo(w.sku)}<div class="txt"><b>${esc(g.name)}</b><span>帶 ${w.brought} 賣 ${w.sold}${w.tried ? ` 試吃 ${w.tried}` : ''}${d ? `，<mark>${d < 0 ? '少' : '多'} ${Math.abs(d)}</mark>` : ''}</span></div>${step(w.sku, n, `${esc(g.name)}剩`)}${n ? `<div class="either" role="group" aria-label="${esc(g.name)}剩下的"><button type="button" data-do="home:${w.sku}" aria-pressed="${!bad(w)}">帶回家</button><button type="button" data-do="bin:${w.sku}" aria-pressed="${bad(w)}">報廢</button></div>` : '<p class="sold">賣完了</p>'}</li>`; }).join('')}</ul>`);
    paper('收攤', `<div class="fill"><table class="ways"><caption>${L.length} 單，賣了 ${money(L.reduce((n, o) => n + due(o), 0))}</caption><tbody>${by.map(([k, n]) => `<tr><th scope="row">${k}</th><td>${money(n)}</td></tr>`).join('')}</tbody></table>
      <h2>錢盒裡有多少？</h2><p>零錢 ${money(f.float)} 加上收的現金，應該有 <b>${money(should)}</b>。</p><div class="till"><button type="button" class="btn alt" data-do="exact" aria-pressed="${diff === 0}">數過了，剛好</button><label>不一樣，填數到的<input type="text" inputmode="numeric" maxlength="7" data-till value="${diff ? close.till : ''}" placeholder="${should}"></label></div>${diff ? `<p><mark>${diff < 0 ? '少' : '多'} ${money(Math.abs(diff))}</mark>，會記在今天的帳上。</p>` : ''}</div>
      <div class="foot"><p>${home || toss ? [home ? `${home} 個帶回家` : '', toss ? `${toss} 個報廢` : ''].filter(Boolean).join('，') : '全部賣完了'}。${toss ? `下一場是 ${date(books.after(books.today))}，放不到的先選了報廢。` : ''}</p><button type="button" class="btn go" data-do="${diff == null ? 'count' : 'shut'}">${diff == null ? '數錢盒' : '收攤'}</button><button type="button" class="link" data-do="back">還沒要收，回去賣</button></div>`);
  },
  /* 收完了 */
  after() {
    const f = books.s.fairs.filter(f => f.shut && f.date === books.today).at(-1), t = tally(books, f), row = (k, n, small = '', f = money) => `<tr><th scope="row">${k}${small ? `<small>${small}</small>` : ''}</th><td>${f(n)}</td></tr>`;
    patch(top, head(`<h1 tabindex="-1">今天收攤了，辛苦了</h1><span>${esc(f.place)}，${hhmm(f.open)} 到 ${hhmm(f.shut)}</span>`));
    patch(body, `<div class="end"><table class="profit"><caption>這場賺多少</caption><tbody>${row('收入', t.sales, `${t.count} 單，${t.q} 個${t.off ? `，折扣 ${money(t.off)} 已經扣掉` : ''}`)}${row('賣掉的材料成本', -t.cost)}${row('試吃、報廢和對不上的', -t.waste)}${row('攤租', -t.fee)}${t.diff ? row('錢盒差額', t.diff) : ''}</tbody><tfoot>${row('這場賺', t.gain, '還沒扣自己的工錢和手續費', grand)}</tfoot></table>
      <div class="acts"><a class="btn go" href="admin.html">到後台看報表</a><button type="button" class="btn alt" data-do="again">今天再擺一場</button></div></div>`);
    paper('明天的建議', leaf(f.date, advice(almanac(books, t))));
  },
};
const fresh = id => books.level(id).home.q - books.stale(id);
const head = text => `<div class="who"><span class="mini d${dow(books.today)}" aria-hidden="true"><small>${+books.today.slice(5, 7)} 月</small>${+books.today.slice(8)}</span><div>${text}</div></div>`;
const paper = (label, html) => { slip.className = `slip ${stage()}`; slip.setAttribute('aria-label', label); patch(slip, html); };

/* 右邊那張紙在賣的時候的四種樣子：挑東西、收現金、等掃碼、收好了 */
const round = n => [n, Math.ceil(n / 100) * 100, Math.ceil(n / 500) * 500, Math.ceil(n / 1000) * 1000].filter((x, i, a) => a.indexOf(x) === i);
const SLIP = {
  pick(b) {
    const off = b.off ? '' : 'disabled'; return `<button type="button" class="peek" data-do="peek" aria-expanded="${up}"><span>${b.n ? `${b.n} 個` : '點照片加商品'}</span><b>${grand(b.total)}</b><em>${up ? '收起來' : '看這單'}</em></button>
      <div class="list"><div class="cap"><h2>這一單</h2>${b.n ? '<button type="button" class="link" data-do="clear">清空</button>' : ''}</div>${b.n ? `<ul>${b.lines.map(l => `<li><b>${esc(books.good(l.sku).name)}</b><small>${money(l.q * l.price)}</small>${step(l.sku, l.q, esc(books.good(l.sku).name), { max: books.level(l.sku).stall.q })}</li>`).join('')}</ul>` : `<p class="none">點${innerWidth < 700 ? '上面' : '左邊'}的照片，就會加到這裡。</p>${books.goods.some(g => left(g.id) > 0) ? '<button type="button" class="btn alt demo" data-do="crowd">示範用：一次來 15 位客人</button>' : ''}`}</div>
      <div class="foot">${b.why.map(([t, n]) => `<p class="off"><span>${t}</span><span>${money(-n)}</span></p>`).join('')}${b.n ? `<button type="button" class="link" data-do="cut">${cart.cut ? '改折扣' : '打折'}</button>` : ''}<p class="sum"><span>${b.n} 個${b.off ? `<s>${money(b.sum)}</s>` : ''}</span><b>${grand(b.total)}</b></p>
      <div class="pays"><button type="button" class="btn go" data-do="cash" ${b.n ? '' : 'disabled'}>收現金</button>${shop.ways.slice(1).map(w => `<button type="button" class="btn alt" data-do="scan:${w}" ${b.n ? '' : 'disabled'}>${w}</button>`).join('')}</div></div>`;
  },
  cash(b) {
    const got = cart.got === '' ? null : +cart.got, back = got == null ? 0 : got - b.total; return `<div class="list"><div class="cap"><h2>客人給多少？</h2><button type="button" class="link" data-do="pick">回上一步</button></div><p class="sum"><span>要收</span><b>${grand(b.total)}</b></p>
      <div class="quick">${round(b.total).map((n, i) => `<button type="button" class="btn alt" data-do="paid:${n}">${i ? money(n) : '剛好'}</button>`).join('')}</div>
      <p class="typed${got == null ? ' empty' : ''}"><span>${got == null ? '或自己按金額' : `收 ${money(got)}`}</span>${got == null ? '' : `<b>${back < 0 ? `<mark>還差 ${money(-back)}</mark>` : `找 ${money(back)}`}</b>`}</p>
      <div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0'].map(k => `<button type="button" data-do="key:${k}">${k}</button>`).join('')}<button type="button" data-do="key:x" aria-label="刪掉一個字">⌫</button></div></div>
      <div class="foot"><button type="button" class="btn go" data-do="paid:${got ?? ''}" ${got != null && back >= 0 ? '' : 'disabled'}>收下，找 ${money(Math.max(0, back))}</button></div>`;
  },
  scan(b) { return `<div class="list scan"><div class="cap"><h2>${cart.how}</h2><button type="button" class="link" data-do="pick">回上一步</button></div><p class="big">${grand(b.total)}</p><p>請客人掃攤位上的收款碼，看到手機跳出入帳通知再按。</p><p class="none">這是示範，不會真的收錢。</p></div><div class="foot"><button type="button" class="btn go" data-do="scanned">收到了</button></div>`; },
  done() { const d = done; return `<div class="list scan" data-key="${d.no}"><p class="ok">${d.how === '現金' ? (d.back ? '找客人' : '收剛好，不用找') : `${d.how} 收到了`}</p><p class="big">${grand(d.how === '現金' && d.back ? d.back : d.total)}</p><p>${d.how === '現金' ? `收 ${money(d.total + d.back)}，這單 ${money(d.total)}。` : ''}攤位的數量扣好了。</p></div><div class="foot"><button type="button" class="btn go" data-do="next">下一位</button><button type="button" class="link" data-do="edit:${d.no}">要改這一單</button></div>`; },
  /* 改單：跟結帳同一個畫面，多了原本幾個、拿回來的放哪裡、怎麼付的，最下面寫差額 */
  fix(b) {
    const o = order(), was = due(o), d = b.total - was, ids = [...new Set([...o.lines.map(l => l.sku), ...Object.keys(fix.lines)])], back = ids.reduce((n, id) => n + Math.max(0, had(id) - (fix.lines[id] || 0)), 0), moved = ids.some(id => had(id) !== (fix.lines[id] || 0)), any = moved || fix.how !== o.how || JSON.stringify(fix.cut || null) !== JSON.stringify(o.cut || null);
    const D = shop.deal, folds = l => D ? Math.floor(D.of.reduce((n, id) => n + (l[id] || 0), 0) / D.n) : 0, lost = folds(Object.fromEntries(o.lines.map(l => [l.sku, l.q]))) - folds(fix.lines), price = id => o.lines.find(l => l.sku === id)?.price ?? books.good(id).price, by = fix.how === '現金' ? ['現金'] : ['現金', fix.how];
    return `<button type="button" class="peek" data-do="peek" aria-expanded="${up}"><span>${d ? (d > 0 ? '再收' : '退') : '改單'}</span><b>${grand(d ? Math.abs(d) : b.total)}</b><em>${up ? '點照片加' : '看這單'}</em></button>
      <div class="list"><div class="cap"><h2>改 ${hhmm(o.at)} 的單</h2><button type="button" class="link" data-do="quit">不改了</button></div><ul>${ids.map(id => { const q = fix.lines[id] || 0, name = esc(books.good(id).name); return `<li><b>${name}</b><small>${money(q * price(id))}${q === had(id) ? '' : had(id) ? `，原本 ${had(id)} 個` : '，新加的'}</small>${step(id, q, name, { max: had(id) + books.level(id).stall.q - (cart.lines[id] || 0) })}</li>`; }).join('')}</ul>
      ${back ? `<div class="ask"><h3>拿回 ${back} 個</h3><div class="either" role="group" aria-label="拿回來的"><button type="button" data-do="bring:0" aria-pressed="${!fix.toss}">放回攤位</button><button type="button" data-do="bring:1" aria-pressed="${!!fix.toss}">報廢</button></div></div>` : ''}
      ${b.n ? `<div class="ask"><h3>付款</h3>${chips(shop.ways.map(w => [w, w]), fix.how, 'how')}</div>` : ''}</div>
      <div class="foot">${b.why.map(([t, n]) => `<p class="off"><span>${t}</span><span>${money(-n)}</span></p>`).join('')}${b.n && lost > 0 ? `<p class="off"><span>${folds(fix.lines) ? '優惠少折一次' : `不到 ${D.n} 個，優惠取消`}</span><span>+${money(lost * D.off)}</span></p>` : ''}${b.n ? `<p class="two"><button type="button" class="link" data-do="cut">${fix.cut ? '改折扣' : '補打折'}</button><button type="button" class="link" data-do="empty">整單取消</button></p>` : '<p>全部拿掉，就是取消這一單。</p>'}
      <p class="sum"><span>${d > 0 ? '要再收' : d ? '要退客人' : '這單'}${d && b.n ? `<small>${money(was)} 變成 ${money(b.total)}</small>` : ''}</span><b>${grand(d ? Math.abs(d) : b.total)}</b></p>
      <div class="pays">${d ? by.map((w, i) => `<button type="button" class="btn ${i ? 'alt' : 'go'}${by[1] ? ' half' : ''}" data-do="save:${w}">${w === '現金' ? `${d > 0 ? '收' : '退'}現金` : `${d > 0 ? '收' : '退'} ${w}`}${by[1] ? '' : ` ${money(Math.abs(d))}`}</button>`).join('') : `<button type="button" class="btn go" data-do="save:" ${any ? '' : 'disabled'}>${any ? '存起來，不用補也不用退' : '還沒有改'}</button>`}</div></div>`;
  },
};
/* 改了什麼，寫成一句話 */
const trace = (x, none) => [...(none ? [] : Object.entries(x.q)).map(([id, d]) => `${esc(books.good(id).name)} ${d > 0 ? '+' : '−'}${Math.abs(d)}`), x.toss ? '拿回來的報廢' : '', x.cut ? '改了折扣' : '', x.how ? `${x.how[0]}改成${x.how[1]}` : '', x.amt ? `${x.by === '現金' ? (x.amt > 0 ? '再收現金' : '退現金') : x.amt > 0 ? `用 ${x.by} 再收` : `從 ${x.by} 退`} ${money(Math.abs(x.amt))}` : ''].filter(Boolean).join('，');

const draw = () => { const s = stage(); document.body.dataset.stage = s; V[s](); popped = ''; };
/* 換到下一步時捲回最上面 */
const turn = () => { up = false; draw(); $('.wares').scrollTop = 0; slip.scrollTop = 0; scrollTo(0, 0); $('h1', top).focus({ preventScroll: true }); };
const finish = r => {
  if (r.stop) { say(esc(r.stop), { bad: true }); draw(); return; } const o = books.s.sales.at(-1); done = { ...r, how: o.how }; cart = blank(); keep(); up = true; draw();
  const low = o.lines.filter(l => { const q = books.level(l.sku).stall.q; return q <= shop.low && q + l.q > shop.low; }).map(l => { const q = books.level(l.sku).stall.q; return `${esc(books.good(l.sku).name)}${q ? `只剩 ${q} 個` : '賣完了'}`; }); if (low.length) say(low.join('，'), { go: ['補貨', 'more'] });
};
const fair = () => books.live?.id;
/* 早上現烤的，原料帳上不夠時提醒一下 */
const low = r => r.lack.length ? `。${r.lack.map(id => esc(books.mat(id).name)).join('、')}帳上不夠，記得盤點` : '';

const DO = {
  forget: () => { cart = blank(); fix = null; keep(); done = plan = close = extra = null; again = false; },
  place: k => { const [name, fee] = [...spots()].find(([n]) => n === k); plan = { ...plan, place: name, fee, pack: books.suggest(name) }; draw(); }, float: n => { plan.float = +n; draw(); },
  start: () => { const { pack, ...x } = plan, r = books.start({ ...x, pack: Object.fromEntries(Object.entries(pack).filter(([, q]) => q)) }); if (r.stop) { say(esc(r.stop), { bad: true }); return; } plan = null; again = false; cart = blank(); keep(); turn(); say(`出攤了，帶了 ${r.n} 個${low(r)}`, { back: true }); },
  add: id => { if (done) { done = null; up = false; } if (!room(id)) return; const w = work(); w.lines[id] = (w.lines[id] || 0) + 1; if (!fix) { cart.step = 'pick'; cart.got = ''; } popped = id; keep(); draw(); },
  peek: () => { up = !up; draw(); }, clear: () => { cart = blank(); up = false; keep(); draw(); }, pick: () => { cart.step = 'pick'; cart.got = ''; keep(); draw(); },
  cash: () => { if (bill().total === 0) { finish(books.sell({ lines: cart.lines, cut: cart.cut, how: '現金', got: 0 })); return; } cart.step = 'cash'; cart.got = ''; up = true; keep(); draw(); }, scan: how => { cart.step = 'scan'; cart.how = how; up = true; keep(); draw(); },
  key: k => { cart.got = k === 'x' ? cart.got.slice(0, -1) : String(+(cart.got + k)).slice(0, 6); keep(); draw(); }, paid: n => finish(books.sell({ lines: cart.lines, cut: cart.cut, how: '現金', got: +n })), scanned: () => finish(books.sell({ lines: cart.lines, cut: cart.cut, how: cart.how })),
  next: () => { done = null; up = false; draw(); },
  cut: () => sheet.show('這一單打折', () => { const c = work().cut, is = (k, n) => c?.[k] === n, on = (k, n, t) => `<button type="button" data-do="off:${k}:${n}:${t}" aria-pressed="${is(k, n)}">${t}</button>`; return `<div class="chips big" role="group">${[5, 10, 20].map(n => on('pct', n, { 5: '95 折', 10: '9 折', 20: '8 折' }[n])).join('')}${[10, 20, 50, 100].map(n => on('off', n, `少 ${n} 元`)).join('')}</div><form class="row" data-form="off"><label>少多少元<input type="text" name="n" inputmode="numeric" maxlength="5" autocomplete="off"></label><button class="btn alt">套用</button></form>${c ? '<button type="button" class="link" data-do="off">不打折了</button>' : ''}`; }),
  off: x => { const [k, n, t] = x.split(':'); work().cut = k ? { [k]: +n, name: t } : null; keep(); sheet.close(); draw(); },
  taste: () => sheet.show('拿一個試吃', () => `<p class="lead">點哪一樣，就從攤位扣一個，算在今天的成本。</p><ul class="goods small">${books.goods.filter(g => left(g.id) > 0).map(g => `<li><button type="button" class="good" data-do="tasted:${g.id}">${photo(g.id)}<span class="txt"><b>${esc(g.name)}</b><span class="rest">剩 ${left(g.id)}</span></span></button></li>`).join('')}</ul>`, 'wide'),
  tasted: id => { const r = books.taste(id); if (r.stop) { say(esc(r.stop), { bad: true }); return; } sheet.close(); draw(); say(`${esc(books.good(id).name)}拿 1 個試吃`, { back: true }); },
  more: () => { extra = {}; sheet.show('補貨到攤位', () => { const n = Object.values(extra).reduce((a, q) => a + q, 0), lack = books.goods.reduce((a, g) => a + Math.max(0, (extra[g.id] || 0) - fresh(g.id)), 0); return `<ul class="rows">${[...books.goods].sort((a, z) => books.level(a.id).stall.q - books.level(z.id).stall.q).map(g => { const q = books.level(g.id).stall.q; return `<li>${photo(g.id)}<p><b>${esc(g.name)}</b><span>攤位 ${q <= shop.low ? `<mark>${q}</mark>` : q}，家裡 ${fresh(g.id)}</span></p>${step(g.id, extra[g.id] || 0, esc(g.name))}</li>`; }).join('')}</ul><div class="acts stick">${lack ? `<p>${lack} 個家裡沒有，算剛烤好的。</p>` : ''}<button type="button" class="btn go" data-do="brought" ${n ? '' : 'disabled'}>補 ${n} 個</button></div>`; }); },
  brought: () => { const r = books.more(extra); if (r.stop) { say(esc(r.stop), { bad: true }); return; } sheet.close(); extra = null; draw(); say(`補了 ${r.n} 個到攤位${low(r)}`, { back: true }); },
  orders: () => sheet.show('今天的單子', () => { const L = books.sales(fair()).reverse(); return L.length ? `<ul class="orders">${L.map(o => `<li${o.void ? ' class="void"' : ''}><p><b>${hhmm(o.at)}</b><span>${o.lines.map(l => `${esc(books.good(l.sku).name)} ${l.q}`).join('、')}${o.off ? `<small>${esc(o.why)}，少 ${money(o.off)}</small>` : ''}</span>${(o.log || []).map(x => `<small>${o.void === x.at ? '取消' : '改過'}：${trace(x, o.void === x.at)}</small>`).join('')}</p><p class="amt"><b>${money(due(o))}</b><small>${o.void ? '取消了' : o.how}</small></p>${o.void ? '' : `<button type="button" class="btn alt" data-do="edit:${o.no}" aria-label="改 ${hhmm(o.at)} 的單，${money(due(o))}">改</button>`}</li>`).join('')}</ul>` : '<p class="none">還沒有人買。點照片開始結帳。</p>'; }),
  edit: no => { const o = books.sales(fair()).find(o => o.no === +no); if (!o || o.void) return; fix = { no: o.no, lines: Object.fromEntries(o.lines.map(l => [l.sku, l.q])), cut: o.cut || null, how: o.how, toss: false }; done = null; up = true; keep(); sheet.close(); draw(); slip.scrollTop = 0; $('h1', top).focus({ preventScroll: true }); },
  empty: () => { for (const id of Object.keys(fix.lines)) if (had(id)) fix.lines[id] = 0; else delete fix.lines[id]; keep(); draw(); }, quit: () => { fix = null; up = false; keep(); draw(); }, bring: x => { fix.toss = x === '1'; keep(); draw(); }, how: w => { fix.how = w; keep(); draw(); },
  save: by => { const { no, ...x } = fix, r = books.fix(no, { ...x, by: by || undefined }); if (r.stop) { say(esc(r.stop), { bad: true }); draw(); return; } fix = null; up = false; keep(); draw(); say(`${r.none ? '整單取消了' : '改好了'}：${trace(r, r.none)}`, { back: true }); },
  crowd: () => { const r = crowd(books, 15); if (r.stop) { say(esc(r.stop), { bad: true }); return; } up = false; draw(); const low = books.goods.filter(g => books.level(g.id).stall.q <= shop.low && books.carried(fair()).has(g.id)).length; say(`來了 ${r.n} 位客人，賣了 ${money(r.total)}${low ? `，有 ${low} 樣快賣完` : ''}`, low ? { go: ['補貨', 'more'] } : {}); },
  closing: () => { done = fix = null; keep(); close = { left: {}, toss: {}, till: null }; if (bill().n) say('還有一單沒結，收攤的話就不算了'); turn(); }, back: () => { close = null; turn(); },
  home: id => { close.toss[id] = false; draw(); }, bin: id => { close.toss[id] = true; draw(); }, exact: () => { close.till = books.till(books.live); draw(); },
  count: () => { const t = $('.till'); t.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); $('button', t).focus({ preventScroll: true }); say('數一數錢盒，剛好就按「數過了，剛好」'); },
  shut: () => { const W = books.wrap(), r = books.shut({ left: Object.fromEntries(W.map(w => [w.sku, close.left[w.sku] ?? w.left])), toss: W.filter(w => close.toss[w.sku] ?? w.toss).map(w => w.sku), till: close.till }); if (r.stop) { say(esc(r.stop), { bad: true }); return; } close = null; plan = null; cart = blank(); keep(); turn(); say('收攤了，後台看得到這場的帳', { back: true }); },
  again: () => { again = true; plan = null; turn(); },
};
/* 加減鈕：補貨視窗、這一單、出攤、收攤各自的數字。to 是直接打字填的 */
const nums = (id, d, to) => {
  const set = (o, now, max = 999) => { o[id] = Math.min(max, Math.max(0, to ?? now + d)); };
  if (sheet.open && extra) { set(extra, extra[id] || 0); sheet.draw(); return; } const s = stage();
  if (s === 'sell' && fix) { set(fix.lines, fix.lines[id] || 0, had(id) + books.level(id).stall.q - (cart.lines[id] || 0)); if (!fix.lines[id] && !had(id)) delete fix.lines[id]; keep(); } else if (s === 'sell') { set(cart.lines, cart.lines[id] || 0, books.level(id).stall.q); if (!cart.lines[id]) delete cart.lines[id]; if (!bill().n) { cart = blank(); up = false; } keep(); } else if (s === 'start') set(plan.pack, plan.pack[id] || 0); else if (s === 'close') set(close.left, close.left[id] ?? books.level(id).stall.q);
  draw();
};
wire(DO, draw, nums);
document.addEventListener('change', e => { if (e.target.matches('[data-till]')) { const v = e.target.value.replace(/[,\s]/g, ''); close.till = /^\d+$/.test(v) ? +v : null; draw(); } });
document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); const n = f.n.value.trim(); if (!/^\d+$/.test(n) || !+n) { say('要填 1 元以上的整數', { bad: true }); return; } DO.off(`off:${n}:少 ${n} 元`); });
/* 商品在後台下架或賣掉了，這一單裡超過的就拿掉 */
for (const id of Object.keys(cart.lines)) { const q = books.good(id) ? books.level(id).stall.q : 0; if (cart.lines[id] > q) { if (q) cart.lines[id] = q; else delete cart.lines[id]; } }
draw();
/* 過了午夜，日期跟著換 */
let day = books.today; setInterval(() => { if (books.today !== day) { day = iso(Date.now()); plan = null; draw(); } }, 3e4);
