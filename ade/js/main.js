import { SHOP as S } from '../content.js?v=c3984c5b';
import { PARTS, diff, fromUrl, quote, room, toUrl, wan } from './quote.js?v=c3984c5b';
import { Jobs } from './job.js?v=c3984c5b';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let box; try { box = localStorage; box.getItem('x'); } catch { box = { getItem: () => null, setItem() {} }; }
const jobs = new Jobs(S, box), sel = fromUrl(S, location.search), V = new URL(import.meta.url).search;
const money = n => (n < 0 ? '−' : '') + 'NT$' + Math.abs(n).toLocaleString('en-US'), BIG = '(max-width:899px) 60vw, 66vw';
/* 一張浴室圖，原始尺寸 1440 × 1152。底下先墊 320 寬的簡圖（3～5 KB），清楚的到了就蓋上去 */
const small = n => `rooms/${n}-320.avif${V}`, big = n => `rooms/${n}-800.avif${V} 800w, rooms/${n}-1440.avif${V} 1440w`;
const pic = (n, alt, sizes = BIG, more = '') => `<img data-room="${n}" style="background-image:url(${small(n)})" srcset="${big(n)}" sizes="${sizes}" width="1440" height="1152" alt="${alt}" decoding="async" ${more}>`;
const words = s => `${S.wall[s.wall].name}的牆、${S.floor[s.floor].name}的地板、${S.bath[s.bath].name}、${S.basin[s.basin].name}`;

/* 換圖：先出簡圖再補清楚的；舊的留在下面不會閃白；連點只看最後一次，前一張沒抓完就不抓了 */
const view = $('.pic'), frame = $('.view'), weak = $('.weak'); let turn = 0, top = $('img', view), slow, fast = false, tapped = -9999;
const rough = im => { im.dataset.rough = 1; im.removeAttribute('srcset'); im.src = small(im.dataset.room); };
const nap = ms => new Promise(f => setTimeout(f, ms)), ready = im => im.complete && im.naturalWidth > 0;
const watch = () => { clearTimeout(slow); weak.hidden = true; frame.classList.remove('wait'); if (!ready(top)) slow = setTimeout(() => frame.classList.add('wait'), 400); };
const say = t => { clearTimeout(slow); frame.classList.remove('wait'); weak.textContent = t; weak.hidden = false; };
async function show() {
  const me = ++turn, n = room(sel), t = document.createElement('div'), s = new Image(), rush = performance.now() - tapped < 600; tapped = performance.now(); halt(n);
  $$('img', view).forEach(o => o.classList.contains('hold') ? (rough(o), o.remove()) : !ready(o) && rough(o));
  s.fetchPriority = 'high'; s.src = small(n);
  t.innerHTML = pic(n, `浴室：${words(sel)}`, BIG, 'fetchpriority="high" class="hold"').replace(' srcset=', ' data-set='); const im = top = t.firstChild; view.append(im); watch();
  const reveal = () => {
    if (me !== turn || !im.classList.contains('hold')) return; const old = $$('img', view).filter(o => o !== im); im.classList.remove('hold');
    if (calm) old.forEach(o => o.remove()); else { im.classList.add('in'); im.addEventListener('animationend', () => old.forEach(o => o.remove()), { once: true }); }
  };
  im.addEventListener('load', reveal, { once: true }); await Promise.all([s.decode().then(reveal, () => {}), rush && !fast && nap(200)]); /* 正在連點就等一下，免得白抓 */
  if (me === turn) im.srcset = im.dataset.set;
}
/* 抓失敗：隔一下自動再試一次，還是不行就留著簡圖 */
document.addEventListener('error', ({ target: im }) => {
  if (!im.dataset?.room) return; const d = im.dataset;
  if (d.rough) { if (im === top) say('網路斷了，圖還沒換。點一下再試'); }
  else if (!d.again) { d.again = 1; setTimeout(() => { if (im.isConnected && !d.rough) im.srcset = im.srcset; }, 1200); }
  else rough(im);
}, true);
view.addEventListener('load', e => { if (e.target !== top) return; if (top.dataset.rough) say('網路不穩，先看簡圖。點一下再試'); else { watch(); near(); } }, true);
weak.addEventListener('click', show); addEventListener('online', () => { if (!weak.hidden) show(); });
/* 先抓「再點一下會變成的」那幾間的簡圖；網路夠快才連清楚的一起抓 */
const warm = new Map(), save = navigator.connection?.saveData;
const ahead = (s, full) => { const n = room(s); return Promise.all((full ? [n, n + '+'] : [n]).map(k => {
  if (!warm.has(k)) { const i = new Image(); i.fetchPriority = 'low'; warm.set(k, { i, end: new Promise(f => { i.onload = f; i.onerror = () => { warm.delete(k); f(); }; }) }); if (k === n) i.src = small(n); else { i.sizes = BIG; i.srcset = big(n); } }
  return warm.get(k).end; })); };
/* 點下去了：還沒抓完的預抓先停，把網路讓給這一張；等它好了會再接著抓 */
const halt = n => { for (const [k, { i }] of [...warm]) if (!i.complete && k !== n && k !== n + '+') { warm.delete(k); i.onerror = i.onload; i.removeAttribute('srcset'); i.src = ''; i.onload(); } };
const near = () => Promise.all(save ? [] : PARTS.flatMap(p => KEYS[p].filter(k => k !== sel[p]).map(k => ahead({ ...sel, [p]: k }))));

const NAME = { wall: '牆磚', floor: '地磚', bath: '洗澡的地方', basin: '洗手台' }, parts = $('.parts'), KEYS = Object.fromEntries(PARTS.map(p => [p, Object.keys(S[p])]));
parts.innerHTML = PARTS.map(p => `<fieldset class="n${KEYS[p].length}"><legend>${NAME[p]}</legend><div class="sw">${KEYS[p].map((k, i) => `<label><input type="radio" name="${p}" value="${k}"${sel[p] === k ? ' checked' : ''}><span><i class="${p}" style="--i:${i}"></i><b>${S[p][k].name}</b><small></small></span></label>`).join('')}</div><p class="say"></p></fieldset>`).join('');
const over = e => { const i = e.target.closest?.('label')?.querySelector('input'); if (i) ahead({ ...sel, [i.name]: i.value }, fast); };
parts.addEventListener('pointerover', over); parts.addEventListener('pointerdown', over);
parts.addEventListener('change', e => { sel[e.target.name] = e.target.value; paint(); show(); });

/* 首頁已經先放了一張；網址不合規則時兩邊可能不同，以這裡為準 */
if (top?.dataset.room === room(sel)) { top.alt = `浴室：${words(sel)}`; if (top.complete && !top.naturalWidth) show(); else watch(); } else show();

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
let after; const slide = $('.slide'), WIDE = '(max-width:899px) 60vw, (max-width:1320px) 100vw, 1280px';
slide.innerHTML = `<div class="new"></div><div class="old"></div><span class="tag l">翻修前</span><span class="tag r">翻修後</span><input type="range" min="0" max="100" value="50" aria-label="拉動來比較翻修前後">`;
$('input', slide).addEventListener('input', e => slide.style.setProperty('--x', e.target.value + '%'));
const soon = (el, f) => new IntersectionObserver((x, o) => { if (x.some(i => i.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: '600px' }).observe(el);
let close = false; const newer = $('.new', slide); let last = '';
after = () => { if (!close || last === room(sel)) return; last = room(sel); newer.innerHTML = pic(last, `翻修後：${words(sel)}`, WIDE); };
soon(slide, () => { close = true; $('.old', slide).innerHTML = pic('stage-old', '翻修前：粉紅色舊磁磚、米色馬桶和舊浴缸', WIDE); after(); });

/* 施工：點哪一段，看那一段的樣子；最後一段就是你配的浴室 */
const steps = $('.steps'), stage = $('.stage'), tell = $('.tell'), next = $('.next'); let at = 0, seen = false;
export const stagePic = (k, s) => k === 'fit' ? room(s) : k === 'tile' ? `stage-tile-${s.wall}-${s.floor}` : `stage-${k}`;
steps.innerHTML = S.steps.map(([, n, d, t], i) => `<li><button type="button" data-i="${i}" aria-pressed="false"><b>${n}</b><span>${d} 天</span><small>${t}</small></button></li>`).join('');
const go = i => { at = i; tell.textContent = S.steps[i][3]; $$('button', steps).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); next.textContent = i < S.steps.length - 1 ? `下一步：${S.steps[i + 1][1]} ›` : '從頭再看一次'; if (seen) stage.firstChild.innerHTML = pic(stagePic(S.steps[i][0], sel), `${S.steps[i][1]}階段的浴室`, '(max-width:899px) 60vw, 640px'); };
steps.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { seen = true; go(+b.dataset.i); } }); go(0); next.addEventListener('click', () => { seen = true; go((at + 1) % S.steps.length); }); soon(stage, () => { seen = true; go(at); });
{ const old = after; after = () => { old(); if (at > 2) go(at); }; }

$('.care dl').innerHTML = S.care.map(([n, y]) => `<div><dt>${n}</dt><dd><b>${y}</b> 年</dd></div>`).join('');
$('.qs').innerHTML = S.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
paint();

/* 約丈量、我的工程：用到才載入，失敗下次再試 */
let mod = null; const ctx = { S, jobs, sel, money, pic, words, stagePic, form: $('.form'), mine: $('.mine') };
const load = () => mod ||= import('./book.js?v=c3984c5b').then(m => m.createBook(ctx)).catch(e => { mod = null; throw e; });
document.addEventListener('click', async e => {
  const b = e.target.closest('.go, .mine-btn'); if (!b || b.closest('dialog')) return; const was = b.textContent;
  try { const m = await load(); b.matches('.go') ? m.fill() : m.list(); } catch { b.textContent = '沒載入，再按一次'; setTimeout(() => { b.textContent = was; }, 2500); }
});
addEventListener('storage', async e => { if (e.key === 'ade' || e.key === null) { jobs.read(); if (mod) (await mod).sync(); } });
/* 首圖到了，先抓旁邊幾間的簡圖，再來才是字型和流程。首圖抓超過 0.8 秒就算很慢，這次直接用系統字，不讓 140 KB 的字型擋路 */
const font = (f, w) => new FontFace('AD', `url(fonts/${f}.woff2${V})`, { weight: w }).load().then(x => document.fonts.add(x)).catch(() => {});
let begun = false; const begin = async () => {
  if (begun) return; begun = true; const ms = performance.getEntriesByName(top.currentSrc)[0]?.duration ?? 9999; fast = ms < 350 && !save;
  await near(); do await nap(300); while (!ready(top) || performance.now() - tapped < 1200); /* 還在挑就先不抓 */
  if (ms < 800) await Promise.all([font('bold', '700'), font('text', '500')]);
  load().catch(() => {}); if (fast) KEYS.wall.forEach(k => ahead({ ...sel, wall: k }, true));
};
if (ready(top)) begin(); else { top.addEventListener('load', begin, { once: true }); setTimeout(begin, 4000); }
