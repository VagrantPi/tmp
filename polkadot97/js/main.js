import { SHOP as S } from '../content.js?v=eff60f45';
import { FINGER, mirror, nameOf, parse, row, same, shuffle, write } from './hand.js?v=eff60f45';
import { createView, nt } from './view.js?v=eff60f45';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], V = new URL(import.meta.url).search;
const view = createView(S, id => `tips/${id}.avif${V}`), { nail, todo } = view;
let hand = parse(S, new URLSearchParams(location.search).get('h')), at = 2, tab = 'a';
const photo = (id, alt, sizes, more = 'loading="lazy"') => `<img src="photos/${id}-360.avif${V}" srcset="photos/${id}-360.avif${V} 360w, photos/${id}-800.avif${V} 800w, photos/${id}-1280.avif${V} 1280w" sizes="${sizes}" width="800" height="800" alt="${alt}" decoding="async" ${more}>`;
addEventListener('error', e => { if (e.target.matches?.('.nail img')) e.target.remove(); }, true);

$$('.ribbon, .todo').forEach(e => { e.hidden = !S.draft; });
$('.status').textContent = S.open ? S.place : S.status;

/* 十根手指 */
let solid = null;
const hands = $('.hands'); hands.innerHTML = view.hands(hand); const fgs = $$('.fg', hands); fgs.forEach((b, i) => { b.dataset.id = hand[i]; });
function paint(pop = []) {
  fgs.forEach((b, i) => { if (b.dataset.id !== hand[i]) { b.dataset.id = hand[i]; b.innerHTML = nail(hand[i]); } b.setAttribute('aria-pressed', i === at); b.setAttribute('aria-label', `${FINGER[i]}，現在是${nameOf(S, hand[i])}${i === at ? '，再按一次看 3D' : ''}`); b.classList.toggle('pop', pop.includes(i)); });
  solid?.update(hand, at, pop);
  $('.hint').textContent = view.hint(hand, at);
  $$('.chip').forEach(c => { const on = c.dataset.id === hand[at]; c.dataset.name ??= c.getAttribute('aria-label'); c.setAttribute('aria-pressed', on); c.setAttribute('aria-label', c.dataset.name + (on ? '，再按一次看 3D' : '')); });
  $('.cost').innerHTML = view.cost(hand);
  $('.goods [data-mine]')?.replaceChildren(...new DOMParser().parseFromString(hand.map(id => nail(id)).join(''), 'text/html').body.children);
  const u = new URL(location.href); if (write(hand) === S.first) u.searchParams.delete('h'); else u.searchParams.set('h', write(hand)); try { history.replaceState(history.state, '', u); } catch { /* 有些瀏覽器會限制次數 */ }
}
addEventListener('popstate', () => paint());   /* 關視窗會退回上一筆網址，把現在這一手寫回去 */
const put = (next, pop) => { hand = next; paint(pop ?? hand.map((_, i) => i)); };
/* 用鍵盤移動時，別讓焦點躲在固定住的手或價格列底下 */
$('.pick').addEventListener('focusin', ({ target: t }) => { if (!t.matches(':focus-visible') || innerWidth > 959) return; const r = (t.closest('label') || t).getBoundingClientRect(), a = $('.stage').getBoundingClientRect().bottom + 8, z = $('.bar').getBoundingClientRect().top - 8, d = r.top < a ? r.top - a : r.bottom > z ? r.bottom - z : 0; if (d) scrollBy({ top: d, behavior: 'instant' }); });
hands.addEventListener('click', e => { const b = e.target.closest('.fg'); if (!b) return; const i = +b.dataset.at; if (i === at) look(b, hand, i); else { at = i; paint(); } });

/* 甲片盤 */
const tray = () => { $('.tray').innerHTML = view.tray(tab); paint(); };
$(`.maker .tabs [value=${tab}]`).checked = true; /* 重新整理時瀏覽器會記住上次選的 */
$('.maker .tabs').addEventListener('change', e => { tab = e.target.value; tray(); });
$('.tray').addEventListener('click', e => {
  const c = e.target.closest('.chip'), r = e.target.closest('[data-row]');
  if (c) { const id = c.dataset.id, ids = [...new Set($$('.chip').map(x => x.dataset.id))]; if (id === hand[at]) look(c, ids, ids.indexOf(id)); else put(hand.with(at, id), [at]); } else if (r) { const x = row(r.dataset.row); put([...x, ...[...x].reverse()]); }
});
const flash = (b, t) => { b.dataset.was ??= b.textContent; b.textContent = t; clearTimeout(b.timer); b.timer = setTimeout(() => { b.textContent = b.dataset.was; }, 2200); };
export const copy = async (b, t) => { try { await navigator.clipboard.writeText(t); flash(b, '複製好了'); } catch { flash(b, '沒複製成功'); } };
$('.tools').addEventListener('click', e => {
  const b = e.target.closest('button'), t = b?.dataset.tool;
  if (t === 'same') { if (same(hand)) flash(b, '已經一樣了'); else put(mirror(hand, at)); } else if (t === 'random') put(shuffle(S)); else if (t === 'link') copy(b, location.href.split('#')[0]);
});

/* 作品、穿戴甲、預約 */
const radios = (name, list, on) => list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${t}</span></label>`).join('');
const wall = k => { $('.wall').innerHTML = S.works.filter(w => k === 'all' || w.kind === k).map(w => `<li><button type="button" data-open="work" data-id="${w.id}"><span class="ph">${photo(w.id, '', '(min-width:960px) 270px, (min-width:620px) 31vw, 46vw')}</span><b>${w.name}</b></button></li>`).join(''); };
$('.kinds').insertAdjacentHTML('beforeend', radios('kind', Object.entries(S.kinds), 'all')); $('.kinds').addEventListener('change', e => wall(e.target.value)); wall('all');
$('.own .shot').innerHTML = `<span class="ph">${photo('DV8BxzUETzn', '客人帶圖來做的生日派對款，每一指圖案都不同', '(min-width:620px) 46vw, 92vw')}</span>`;
$('.goods').innerHTML = S.press.items.map(i => `<li><div><div class="ten"${i.hand ? '' : ' data-mine'}>${(i.hand ? i.hand.split('-') : hand).map(id => nail(id, 1)).join('')}</div><b>${i.name}</b><p class="tiny">${nt(i.price)} ${i.price == null ? todo() : ''}</p></div><div class="acts"><button type="button" class="btn alt" data-see aria-label="${i.name}，逐片看 3D">逐片看 3D</button><button type="button" class="btn" data-open="order" data-id="${i.id}">訂這款</button></div></li>`).join('');
$('.slot').innerHTML = S.open ? `<p>選幾個方便的時間，用 LINE 確認後才算約好。</p>${S.place ? `<p>${S.place}</p>` : todo('地點')}<button type="button" class="btn" data-open="book">選時間</button>` : `<p>${S.status}。想第一時間知道，可以先留個訊息。</p>${todo('開放日期、地點')}<button type="button" class="btn" data-open="notice">開放時通知我</button>`;
$('.before').innerHTML = S.before.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
$('.links').innerHTML = `<a href="https://line.me/R/ti/p/${encodeURIComponent(S.line)}">LINE ${S.line}</a><a href="https://www.instagram.com/${S.ig}/">Instagram</a>`;
tray(); document.documentElement.className = '';

/* 視窗用到才載入，失敗下次再試 */
let mod = null, tries = 0; const ctx = { S, V, nail, photo, todo, nt, copy, box: $('.box'), nameOf: id => nameOf(S, id), get hand() { return hand; }, get finger() { return FINGER[at]; }, get worn() { return hand[at]; }, wear: id => put(hand.with(at, id), [at]), src: id => `tips/${id}.avif${V}` }, again = () => tries ? `&r=${tries}` : '';   /* 抓失敗的網址瀏覽器會記住，重試要換一個 */
const load = () => mod ||= Promise.all([import('./order.js?v=eff60f45' + again()), import('./line.js?v=eff60f45' + again())]).then(([m, L]) => { ctx.L = L; return m.createBox(ctx); }).catch(e => { mod = null; tries++; throw e; });
/* 點已經選好的那片，打開來看 3D */
async function look(b, ids, i) { b.classList.add('wait'); try { (await load()).open('tip', { ids: [...ids], i }); } catch (x) { console.warn(x); $('.hint').textContent = '3D 沒載入，再按一次'; } b.classList.remove('wait'); }
$('.goods').addEventListener('click', e => { const t = e.target.closest('.ten, [data-see]'); if (!t) return; const all = [...t.closest('li').querySelector('.ten').children], n = e.target.closest('.nail'), item = S.press.items[[...$('.goods').children].indexOf(t.closest('li'))]; look(t, item.hand ? item.hand.split('-') : hand, Math.max(0, all.indexOf(n))); });
document.addEventListener('click', async e => { const b = e.target.closest('[data-open]'); if (!b || b.closest('dialog')) return; try { (await load()).open(b.dataset.open, b.dataset.id); } catch (x) { console.warn(x); flash(b, '沒載入，再按一次'); } });
/* 立體的手最後才載，載不到就留用原本的手 */
async function three() {
  const q = new URLSearchParams(location.search).get('3d'); if (q !== '1') return;   // 手的樣子還沒定案，先只用原本的手；加 ?3d=1 才看得到
  try { const m = await import('./hand3d.js?v=eff60f45'), s = await m.create({ hands, fgs, src: id => `tips/${id}.avif${V}`, onfail: () => { solid = null; } }); s.live(() => hand, () => at); solid = s; await s.start(hand, at); } catch (e) { solid = null; console.info('立體的手沒有開：', e.message); }
}
/* 甲片都到了再抓字型；網路很慢就直接用手機的字，不搶流量 */
const font = (n, f) => new FontFace(n, `url(fonts/${f}.woff2${V})`).load().then(x => document.fonts.add(x)).catch(() => {});
const t0 = performance.now(), ready = () => Promise.all($$('.hands img').map(i => i.decode().catch(() => {})));
ready().then(async () => { const slow = performance.now() - t0 > 1500 || navigator.connection?.saveData; if (!slow) await Promise.all([font('Cherry Bomb One', 'logo'), font('Huninn', 'text')]); load().catch(() => {}); if (!slow) three(); });
