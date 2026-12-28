import { SHOP as S } from '../content.js?v=3c87a6e3';
import { PARTS, diff, fromUrl, quote, room, toUrl, wan } from './quote.js?v=3c87a6e3';
import { Jobs } from './job.js?v=3c87a6e3';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let box; try { box = localStorage; box.getItem('x'); } catch { box = { getItem: () => null, setItem() {} }; }
const jobs = new Jobs(S, box), sel = fromUrl(S, location.search), V = new URL(import.meta.url).search;
const money = n => (n < 0 ? '−' : '') + 'NT$' + Math.abs(n).toLocaleString('en-US'), BIG = '(max-width:899px) 60vw, 66vw';
/* 一張浴室圖。原始尺寸 1440 × 1152 */
const pic = (n, alt, sizes = BIG, more = 'loading="lazy"') => `<img src="rooms/${n}-800.avif${V}" srcset="rooms/${n}-800.avif${V} 800w, rooms/${n}-1440.avif${V} 1440w" sizes="${sizes}" width="1440" height="1152" alt="${alt}" decoding="async" ${more}>`;
const words = s => `${S.wall[s.wall].name}的牆、${S.floor[s.floor].name}的地板、${S.bath[s.bath].name}、${S.basin[s.basin].name}`;

/* 換圖：新的抓好才淡入，舊的留在下面，不會閃白；連點只看最後一次 */
const view = $('.pic'); let turn = 0;
view.innerHTML = pic(room(sel), `浴室：${words(sel)}`, BIG, 'fetchpriority="high"');
async function show() {
  const me = ++turn, t = document.createElement('div'); t.innerHTML = pic(room(sel), `浴室：${words(sel)}`, BIG, 'fetchpriority="high"'); const im = t.firstChild;
  view.classList.add('wait');
  try { await im.decode(); } catch { if (me === turn) { view.classList.remove('wait'); $('.cap').textContent = '這張圖沒抓到，再點一次試試'; } return; }
  if (me !== turn) return; view.classList.remove('wait'); const old = $$('img', view); view.append(im);
  if (calm) old.forEach(o => o.remove()); else { im.classList.add('in'); im.addEventListener('animationend', () => old.forEach(o => o.remove()), { once: true }); }
}
/* 手指碰到就先抓，點下去時多半已經好了 */
const warm = new Set(), ahead = s => { const n = room(s); if (warm.has(n)) return; warm.add(n); const i = new Image(); i.sizes = BIG; i.srcset = `rooms/${n}-800.avif${V} 800w, rooms/${n}-1440.avif${V} 1440w`; };

const NAME = { wall: '牆磚', floor: '地磚', bath: '洗澡的地方', basin: '洗手台' }, parts = $('.parts'), KEYS = Object.fromEntries(PARTS.map(p => [p, Object.keys(S[p])]));
parts.innerHTML = PARTS.map(p => `<fieldset class="n${KEYS[p].length}"><legend>${NAME[p]}</legend><div class="sw">${KEYS[p].map((k, i) => `<label><input type="radio" name="${p}" value="${k}"${sel[p] === k ? ' checked' : ''}><span><i class="${p}" style="--i:${i}"></i><b>${S[p][k].name}</b><small></small></span></label>`).join('')}</div><p class="say"></p></fieldset>`).join('');
const over = e => { const i = e.target.closest?.('label')?.querySelector('input'); if (i) ahead({ ...sel, [i.name]: i.value }); };
parts.addEventListener('pointerover', over); parts.addEventListener('pointerdown', over);
parts.addEventListener('change', e => { sel[e.target.name] = e.target.value; paint(); show(); });

const ask = $('.ask'), yes = (name, q, a) => `<fieldset><legend>${q}</legend><div class="seg">${a.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${String(sel[name]) === String(v) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
ask.innerHTML = yes('size', '浴室多大？', Object.entries(S.sizes).sort((a, b) => a[0] - b[0]).map(([v, [n, s]]) => [v, `<b>${n}</b><small>${s}</small>`])) + yes('age', '房子幾年了？', Object.entries(S.ages).map(([v, [n]]) => [v, `<b>${n}</b>`])) + yes('pipe', '水管要一起換嗎？', [[true, '<b>要換</b>'], [false, '<b>先不換</b>']]) + '<p class="hint" role="status"></p>' + yes('lift', '有電梯嗎？', [[true, '<b>有</b>'], [false, '<b>沒有</b>']]);
ask.addEventListener('change', ({ target: t }) => { sel[t.name] = t.name === 'size' ? +t.value : t.name === 'age' ? t.value : t.value === 'true'; paint(); });

function paint() {
  const q = quote(S, sel), range = `${wan(q.lo)} 到 ${wan(q.hi)} 萬`;
  for (const p of PARTS) { const f = $(`[name=${p}]`, parts).closest('fieldset'); $('.say', f).textContent = S[p][sel[p]].say; $$('label', f).forEach((l, i) => { const d = diff(S, sel, p, KEYS[p][i]); $('small', l).textContent = KEYS[p][i] === sel[p] ? '已選' : d ? (d > 0 ? '多 ' : '少 ') + Math.abs(d).toLocaleString('en-US') : '同價'; }); }
  $('.cap').textContent = words(sel);
  $('.now').innerHTML = `<small>${S.sizes[sel.size][0]}，大概</small><b>${range}</b>`;
  $('.hint').textContent = sel.age === 'old' && !sel.pipe ? '超過 30 年的房子，建議水管一起換，不然以後要再敲一次。' : '';
  $('.sheet').innerHTML = `<h3><small>大概</small>${range}</h3>${q.lines.map(l => `<p class="line"><span>${l[0]}</span><span>${money(l[1])}</span></p>`).join('')}<p class="line sum"><span>加起來</span><b>${money(q.total)}</b></p><p class="tiny">示範估價。實際會因為現場狀況有多有少，丈量後才是正式報價。</p><button type="button" class="btn go">約丈量，不用錢</button><button type="button" class="link share">複製這間浴室的連結</button>`;
  try { history.replaceState(history.state, '', `?${toUrl(sel)}${location.hash}`); } catch { /* 有些瀏覽器會限制次數 */ }
  after?.();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('.share'); if (!b) return;
  try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}?${toUrl(sel)}`); b.textContent = '複製好了，可以貼給家人看'; } catch { b.textContent = '沒複製成功，請直接複製網址列'; }
});

/* 前後對照：右邊跟著上面配的那一間變 */
let after; const slide = $('.slide');
slide.innerHTML = `<div class="new"></div><div class="old">${pic('stage-old', '翻修前：粉紅色舊磁磚、米色馬桶和舊浴缸', '(max-width:1320px) 100vw, 1280px')}</div><span class="tag l">翻修前</span><span class="tag r">翻修後</span><input type="range" min="0" max="100" value="50" aria-label="拉動來比較翻修前後">`;
$('input', slide).addEventListener('input', e => slide.style.setProperty('--x', e.target.value + '%'));
let near = false; const newer = $('.new', slide); let last = '';
after = () => { if (!near || last === room(sel)) return; last = room(sel); newer.innerHTML = pic(last, `翻修後：${words(sel)}`, '(max-width:1320px) 100vw, 1280px', ''); };
new IntersectionObserver((x, o) => { if (x.some(i => i.isIntersecting)) { near = true; after(); o.disconnect(); } }, { rootMargin: '600px' }).observe(slide);

/* 施工：點哪一段，看那一段的樣子；最後一段就是你配的浴室 */
const steps = $('.steps'), stage = $('.stage'); let at = -1;
export const stagePic = (k, s) => k === 'fit' ? room(s) : k === 'tile' ? `stage-tile-${s.wall}-${s.floor}` : `stage-${k}`;
steps.innerHTML = S.steps.map(([, n, d, t], i) => `<li><button type="button" data-i="${i}" aria-pressed="false"><b>${n}</b><span>${d} 天</span><small>${t}</small></button></li>`).join('');
const go = i => { at = i; $$('button', steps).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); stage.innerHTML = pic(stagePic(S.steps[i][0], sel), `${S.steps[i][1]}階段的浴室`, '(max-width:899px) 60vw, 640px'); };
steps.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); }); go(2);
{ const old = after; after = () => { old(); if (at > 2) go(at); }; }

$('.care dl').innerHTML = S.care.map(([n, y]) => `<div><dt>${n}</dt><dd><b>${y}</b> 年</dd></div>`).join('');
$('.qs').innerHTML = S.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
paint();

/* 約丈量、我的工程：用到才載入，失敗下次再試 */
let mod = null; const ctx = { S, jobs, sel, money, pic, words, stagePic, form: $('.form'), mine: $('.mine') };
const load = () => mod ||= import('./book.js?v=3c87a6e3').then(m => m.createBook(ctx)).catch(e => { mod = null; throw e; });
document.addEventListener('click', async e => {
  const b = e.target.closest('.go, .mine-btn'); if (!b || b.closest('dialog')) return; const was = b.textContent;
  try { const m = await load(); b.matches('.go') ? m.fill() : m.list(); } catch { b.textContent = '沒載入，再按一次'; setTimeout(() => { b.textContent = was; }, 2500); }
});
addEventListener('storage', async e => { if (e.key === 'ade' || e.key === null) { jobs.read(); if (mod) (await mod).sync(); } });
/* 閒下來才先抓流程和磁磚的圖；省流量模式不抓 */
addEventListener('load', () => (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => { load().catch(() => {}); if (!navigator.connection?.saveData) KEYS.wall.forEach(k => ahead({ ...sel, wall: k })); }));
