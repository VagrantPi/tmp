import { TINY } from './tiny.js?v=64da60be';
import { Stay, day, plus } from './stay.js?v=64da60be';
import { seed } from './seed.js?v=64da60be';
import { calendar } from './cal.js?v=64da60be';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let box; try { box = localStorage; box.getItem('x'); } catch { box = { getItem: () => null, setItem() {} }; }
const stay = new Stay(window.YARD, box, undefined, seed), Y = stay.y, money = n => (n < 0 ? '−' : '') + 'NT$' + Math.abs(n).toLocaleString('en-US'), V = new URL(import.meta.url).search;
const cut = g => `<picture><source type="image/avif" srcset="photos/${g.img}-360.avif${V} 1x, photos/${g.img}-720.avif${V} 2x"><img alt="" src="photos/${g.img}.webp${V}" width="${TINY[g.img][0]}" height="${TINY[g.img][1]}" decoding="async" fetchpriority="high"></picture>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const photo = (n, sizes, extra = 'loading="lazy"') => `<picture><source type="image/avif" sizes="${sizes}" srcset="photos/${n}-480.avif${V} 480w, photos/${n}-900.avif${V} 900w"><img alt="" src="photos/${n}.webp${V}" width="900" height="675" decoding="async" ${extra} style="background-image:url(data:image/webp;base64,${TINY[n]})"></picture>`;

/* 今天住在這裡的：站在矮牆後面，點哪一隻就看牠的聯絡簿 */
const crew = $('.crew'), note = $('.note');
crew.innerHTML = Y.guests.map((g, i) => `<button type="button" style="--h:${g.h}" aria-pressed="false" aria-label="看${g.name}今天的聯絡簿" data-i="${i}">${cut(g)}<b>${g.name}</b></button>`).join('');
let who = 0;
function meet(i) {
  who = i; const G = Y.guests[i], t = stay.today, g = { ...G, ...stay.list.find(b => b.guest === i)?.log?.[t] }; $$('button', crew).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  note.innerHTML = `<p class="who"><b>${g.name}</b>${g.kind}<br>${g.d[0] ? `${day(plus(t, -g.d[0]))}來的` : '今天剛來'}，${day(plus(t, g.d[1]))}回家</p><dl><div><dt>吃飯</dt><dd>${esc(g.eat)}</dd></div><div><dt>散步</dt><dd>${g.walk ? +g.walk + ' 次' : /貓/.test(g.kind) ? '貓不用散步' : '今天沒有散步'}</dd></div><div><dt>玩什麼</dt><dd>${esc(g.play)}</dd></div></dl><p class="word">${esc(g.word)}</p>`;
}
crew.addEventListener('click', e => { const b = e.target.closest('button'); if (b) meet(+b.dataset.i); });
meet(0);
/* 照片到了才從牆後站起來，每隻只動一次 */
$$('img', crew).forEach((im, i) => im.decode().catch(() => {}).then(() => setTimeout(() => im.classList.add('up'), calm ? 0 : i * 70)));

/* 預約：一塊做完，價錢跟著變 */
const pick = { size: 's', count: 1, room: '', from: '', to: '', extra: [] }, steps = $('.steps'), sum = $('.sum'), dock = $('.dock'), wide = matchMedia('(min-width:1200px)');
const radio = (name, v, on, html, off) => `<label class="opt"><input type="radio" name="${name}" value="${v}"${on ? ' checked' : ''}${off ? ' disabled' : ''}><span>${html}</span></label>`;
steps.innerHTML = `<fieldset><legend>誰要來住？</legend><div class="opts four">${Object.entries(Y.size).map(([k, s]) => radio('size', k, k === pick.size, `<b>${s[0]}</b><small>${s[1]}</small><small data-p="size.${k}"></small>`)).join('')}</div><div class="opts two">${radio('count', 1, true, '<b>一隻</b>')}${radio('count', 2, false, `<b>兩隻住一起</b><small>第二隻 ${Y.second * 10} 折</small>`)}</div></fieldset>
  <fieldset><legend>哪幾天？</legend><p class="hint">最多可以住三個月。現在可以訂到 ${stay.last().slice(0, 4)} 年 ${day(stay.last())}。</p><div class="cal"></div></fieldset><fieldset class="rooms" tabindex="-1"><legend>住哪一間？</legend><div class="opts"></div></fieldset>
  <fieldset><legend>要加什麼嗎？</legend><div class="opts">${Object.entries(Y.extra).map(([k, x]) => `<label class="opt tick"><input type="checkbox" name="extra" value="${k}"><span><b>${x.name}</b><small data-p="extra.${k}"></small></span></label>`).join('')}</div></fieldset>`;
let cal; const makeCal = () => { cal = calendar($('.cal', steps), stay, { ...pick, months: wide.matches ? 2 : 1, change(a, b) { pick.from = a; pick.to = b; paint(); } }); };
function paint() {
  const { size, from, to } = pick, ok = from && to ? stay.rooms(size, from, to) : stay.fits(size); if (!ok.includes(pick.room)) pick.room = ok[0] || '';
  $('.rooms .opts', steps).innerHTML = stay.fits(size).map(k => { const r = Y.room[k], left = from && to ? stay.left(k, from, to).length : -1; return radio('room', k, k === pick.room, `<b>${r.name}</b><small>${r.say}</small><small class="r">${r.add ? `一晚加 ${money(r.add)}` : '不加價'}${left === 0 ? '，這幾天滿了' : left > 0 && left < 3 ? `，剩 ${left} 間` : ''}</small>`, left === 0); }).join('');
  const go = from && to && pick.room, p = go && stay.price(pick);
  sum.innerHTML = go ? `<h3>${day(from)}<br>到 ${day(to)}</h3><p>${Y.size[size][0]}${pick.count > 1 ? '兩隻' : ''}，${Y.room[pick.room].name}</p>${p.lines.map(l => `<p class="line"><span>${l[0]}</span><span>${money(l[1])}</span></p>`).join('')}<p class="line total"><span>${p.nights} 晚總共</span><b>${money(p.total)}</b></p><button type="button" class="btn go">填資料，付款</button><p class="tiny">用 LINE Pay、街口支付或全支付，付完就訂好。</p>` : `<h3>選好入住和離開的日子，這裡就會算好價錢。</h3><p>標「滿」的日子沒有空房。連假每晚多 ${Y.holiday.add} 元，標在日期下面。</p>`;
  dock.hidden = !go; dock.innerHTML = go ? `<p><b>${money(p.total)}</b>${p.nights} 晚</p><button type="button" class="btn go">填資料，付款</button>` : '';
}
steps.addEventListener('change', e => { const { name, value } = e.target; if (name === 'extra') pick.extra = $$('[name=extra]:checked', steps).map(x => x.value); else if (name) pick[name] = name === 'count' ? +value : value; if (name === 'size') cal.size(value); paint(); if (name === 'room') $(`[name=room][value=${value}]`, steps).focus({ preventScroll: true }); });
makeCal(); paint(); wide.addEventListener('change', makeCal);
/* 手機的下方價錢列：只在預約那一段出現，不蓋住其他內容 */
new IntersectionObserver(([x]) => dock.classList.toggle('show', x.isIntersecting), { rootMargin: '-40% 0px -20% 0px' }).observe($('.bookgrid'));

/* 聯絡簿 */
const tabs = $('.tabs'), shots = $('.shots'), days = [...new Set(Y.album.map(a => a.day))];
function flip(d) { $$('button', tabs).forEach(b => b.setAttribute('aria-pressed', +b.dataset.day === d)); shots.innerHTML = Y.album.filter(a => a.day === d).map(a => `<figure>${photo(a.img, '(max-width:699px) 100vw, 33vw')}<figcaption><b>${a.time}</b>${a.say}</figcaption></figure>`).join(''); }
tabs.innerHTML = days.map(d => `<button type="button" data-day="${d}">${['今天', '昨天', '前天'][d] || day(plus(stay.today, -d))}</button>`).join('');
tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) flip(+b.dataset.day); }); if (days.length) flip(days[0]);

/* 價格、常見問題、照片來源 */
/* 店家端改了價格，這裡跟著換，已經選好的不會不見 */
function prices() {
  $$('[data-p]', steps).forEach(e => { const [a, k] = e.dataset.p.split('.'); e.textContent = a === 'size' ? `一晚 ${money(Y.size[k][2])}` : `${money(Y.extra[k].price)}${Y.extra[k].per === 'night' ? '／晚' : ''}`; });
  $('.pgrid').innerHTML = `<table><caption>一般房或貓咪房，一晚</caption>${Object.values(Y.size).map(s => `<tr><th scope="row">${s[0]}<small>${s[1]}</small></th><td>${money(s[2])}</td></tr>`).join('')}</table>
  <ul><li><b>大房間、院子房</b>一晚加 ${Y.room.big.add} 元、${Y.room.yard.add} 元</li><li><b>兩隻住一起</b>第二隻 ${Y.second * 10} 折</li><li><b>住滿 ${Y.long.nights} 晚</b>房價 ${Y.long.off * 10} 折</li><li><b>連假</b>每晚加 ${Y.holiday.add} 元</li><li><b>都包含了</b>兩餐（自備飼料）、每天散步兩次、聯絡簿和照片</li></ul>`;
}
prices();
$('.qs').innerHTML = Y.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
$('.credit').innerHTML = `<p>狗的照片大多來自 <a href="https://www.shopify.com/stock-photos">Burst</a>，依 <a href="https://www.shopify.com/stock-photos/licenses/shopify-some-rights-reserved">Burst 授權</a>使用；標 CC0 的來自 rawpixel。都經過裁切或去背。照片裡的動物和攝影師與本站無關。</p><ul>${Y.credit.map(c => `<li><a href="${c[1]}">${c[0]}</a></li>`).join('')}</ul>`;

/* 填資料、我的預約：用到才載入，失敗下次再試 */
let mod = null; const ctx = { Y, stay, photo, esc, pick, money, form: $('.form'), mine: $('.mine'), changed() { cal.clear(); pick.from = pick.to = ''; paint(); }, repaint() { cal.draw(); paint(); } };
const load = () => mod ||= import('./book.js?v=64da60be').then(m => m.createBook(ctx)).catch(e => { mod = null; throw e; });
document.addEventListener('click', async e => {
  const b = e.target.closest('.go, .mybtn'); if (!b || b.closest('dialog')) return; const was = b.textContent;
  try { const m = await load(); b.matches('.go') ? m.fill() : m.list(); } catch { b.textContent = '沒載入，再按一次'; setTimeout(() => { b.textContent = was; }, 2500); }
});
/* 店家端改了什麼，這邊馬上跟著變 */
async function sync() { stay.read(); meet(who); prices(); if (pick.from && pick.to && !stay.rooms(pick.size, pick.from, pick.to).length) { cal.clear(); pick.from = pick.to = ''; } ctx.repaint(); if (mod) (await mod).sync(); }
addEventListener('storage', e => { if (!e.key || e.key === 'xiaoyuanzi') sync(); }); addEventListener('pageshow', e => { if (e.persisted) sync(); });
if ('requestIdleCallback' in window) addEventListener('load', () => requestIdleCallback(() => load().catch(() => {}))); 
