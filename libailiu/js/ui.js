/* 結帳端和後台共用的畫面零件：日曆紙、照片、加減鈕、提示、視窗、重畫。規則都在 stall.js。 */
import { Stall } from './stall.js?v=4fdf87a2';
import { seed } from './seed.js?v=4fdf87a2';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* 瀏覽器不給存的時候，就放在記憶體裡，關掉就沒了 */
let box; try { box = localStorage; box.getItem('x'); } catch { const m = new Map(); box = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; }
export const shop = window.SHOP, books = new Stall(shop, box, { seed });

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => Math.abs(Math.round(n)).toLocaleString('en-US'), money = n => `${n < 0 ? '−' : ''}NT$${num(n)}`, grand = n => `${n < 0 ? '−' : ''}<i class="cur">NT$</i>${num(n)}`;
const noon = day => new Date(`${day}T12:00`); export const dow = day => noon(day).getDay(), week = day => `星期${'日一二三四五六'[dow(day)]}`, date = day => `${+day.slice(5, 7)}/${+day.slice(8)}（${'日一二三四五六'[dow(day)]}）`;
export const hhmm = at => { const d = new Date(at); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
/* 新商品還沒放照片時，先放一個空盤子 */
export const PLATE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#f2d8bf" d="M0 0h64v64H0z"/><circle cx="32" cy="32" r="21" fill="#fff"/><circle cx="32" cy="32" r="13" fill="none" stroke="#efdcc6" stroke-width="1.5"/></svg>')}`, picture = g => g?.img || (/^new/.test(g?.id) ? PLATE : `photos/${g?.id}.webp`);
export const photo = (id, cls = '') => { const g = books.good(id); return `<img${cls ? ` class="${cls}"` : ''} src="${esc(picture(g || { id }))}" alt="" width="640" height="640" decoding="async">`; };
export const step = (id, n, label, { min = 0, max = 999 } = {}) => `<span class="step"><button type="button" data-do="less:${id}" aria-label="${label}少一個" ${n <= min ? 'disabled' : ''}>−</button><input type="text" inputmode="numeric" maxlength="4" data-num="${id}" value="${n}" aria-label="${label}幾個"><button type="button" data-do="plus:${id}" aria-label="${label}多一個" ${n >= max ? 'disabled' : ''}>＋</button></span>`;
export const chips = (list, now, d) => `<div class="chips" role="group">${list.map(([k, t]) => `<button type="button" data-do="${d}:${esc(k)}" aria-pressed="${k === now}">${t}</button>`).join('')}</div>`;

/* 一張日曆紙。平日黑字、星期六綠、星期日紅；下面放宜忌或其他內容 */
export const advice = a => `<div class="advice"><p class="yes"><b>宜</b>${a.yes.map(([t, why]) => `<span>${t}<small>${why}</small></span>`).join('') || '<span>照這次帶<small>沒有提早賣完的</small></span>'}</p><p class="no"><b>忌</b>${a.no.map(([t, why]) => `<span>${t}<small>${why}</small></span>`).join('') || '<span>沒有<small>數量帶得剛剛好</small></span>'}</p></div>`;
export const leaf = (day, inside = '', tag = 'div', more = '') => `<${tag} class="leaf d${dow(day)}"${more}><p class="ym"><span>${+day.slice(0, 4)} 年</span><span>${+day.slice(5, 7)} 月</span></p><p class="num">${+day.slice(8)}</p><p class="dow">${week(day)}</p>${inside}</${tag}>`;

/* 重畫：只改有變的地方，照片不會閃，捲到哪、游標在哪也不會跑掉。data-key 不同就整個換掉，動畫才會重播；打到一半的字不會被清掉 */
export function patch(el, html) { const t = document.createElement('template'); t.innerHTML = html; sync(el, t.content); }
function sync(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => {
    const o = A[i]; if (!o) { a.append(n); return; } if (o.nodeName !== n.nodeName || o.dataset?.key !== n.dataset?.key) { o.replaceWith(n); return; } if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; } if (n.nodeType !== 1) return;
    const kept = o.getAttribute('value') === n.getAttribute('value') && !('num' in o.dataset || 'till' in o.dataset);
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && name !== 'open') o.removeAttribute(name); for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    if (o.nodeName === 'INPUT') { if (!kept && o.type !== 'file' && o.value !== n.value) o.value = n.value; return; } sync(o, n);
  });
  A.slice(B.length).forEach(x => x.remove());
}

/* 做完一件事，下面出現一句話；按錯可以復原，go 是接下來可以做的事。視窗開著時寫在視窗裡 */
const toast = $('.toast'); let timer = 0;
export const hush = () => { clearTimeout(timer); try { toast.hidePopover(); } catch { toast.classList.remove('show'); } };
export function say(text, { back = false, go = null, bad = false } = {}) {
  const html = `<span>${text}</span>${go ? `<button type="button" data-do="${go[1]}">${go[0]}</button>` : ''}${back ? '<button type="button" data-do="undo">復原</button>' : ''}`, msg = $('.sheet[open] .msg'); if (msg) { msg.className = `msg${bad ? ' bad' : ''}`; msg.innerHTML = html; msg.scrollIntoView({ block: 'nearest' }); return; }
  toast.className = `toast${bad ? ' bad' : ''}`; toast.innerHTML = html; try { toast.hidePopover(); toast.showPopover(); } catch { toast.classList.add('show'); } clearTimeout(timer); timer = setTimeout(hush, bad ? 7000 : 6000);
}

/* 配色和帳本分開存；<head> 裡那一行會先套上，開頁才不會閃一下 */
const HUE = 'libailiu.theme', root = document.documentElement, plain = shop.themes[0][0]; let hue = plain;
const dress = k => { hue = shop.themes.some(([t]) => t === k) ? k : plain; root.dataset.theme = hue; $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--main').trim(); };
const wear = k => { dress(k); try { box.setItem(HUE, hue); } catch { /* 存不下就只換這一頁 */ } };

/* 視窗：body 是一個回傳內容的函式，按了加減會重畫 */
const dlg = $('.sheet'); let paint = null;
export const sheet = {
  get open() { return dlg.open; }, draw() { if (paint && dlg.open) patch($('.in', dlg), paint()); },
  show(title, body, cls = '') { hush(); paint = body; dlg.className = `sheet ${cls}`; dlg.innerHTML = `<div class="bar"><h2 id="sheet-title">${title}</h2><button type="button" class="x" data-do="close" aria-label="關閉">✕</button></div><div class="in">${body()}</div><p class="msg" role="status"></p>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; },
  close() { if (dlg.open) dlg.close(); paint = null; },
};
dlg.addEventListener('click', e => { if (e.target === dlg) sheet.close(); }); dlg.addEventListener('close', () => { paint = null; });

/* 兩端都有的按鈕，再加上各自的。data-do="動作:參數"。draw 是整頁重畫，nums 收加減和打字的數字 */
export function wire(DO, draw, nums) {
  Object.assign(DO, {
    close: () => sheet.close(), undo: () => { const ok = books.undo(); hush(); draw(); say(ok ? '復原了' : '後來又有別的變動，不能復原了', { bad: !ok }); },
    reset: () => sheet.show('要重設示範資料嗎？', () => '<p class="lead">你加的商品、場次、結過的單和選的配色都會清掉，回到一開始的樣子。後台和結帳端會一起重設。</p><div class="acts"><button type="button" class="btn red" data-do="wipe">重設</button><button type="button" class="btn alt" data-do="close">不要，留著</button></div>'),
    wipe: () => { books.reset(); wear(plain); DO.forget?.(); sheet.close(); draw(); say('回到一開始的示範資料了'); },
    colors: () => sheet.show('換配色', () => `<p class="lead">點一個就換，結帳端和後台會一起變。</p><div class="themes" role="group" aria-label="配色">${shop.themes.map(([k, name, id]) => `<button type="button" data-do="wear:${k}" data-theme="${k}" aria-pressed="${k === hue}"><i></i>${photo(id)}<b>${name}</b><small>${k === hue ? '現在用的' : '換這個'}</small></button>`).join('')}</div>`),
    wear: k => { wear(k); sheet.draw(); },
    credits: () => sheet.show('照片來源', () => `<p class="lead">商品照片都是別人授權可以使用的作品，裁成了正方形。</p><ul class="credits">${shop.credits.map(([n, by, lic, url]) => `<li><b>${n}</b><span><a href="${url}" target="_blank" rel="noopener">${esc(by)}</a>，<a href="${shop.licenses[lic]}" target="_blank" rel="noopener">${lic}</a></span></li>`).join('')}</ul>`),
    less: id => nums(id, -1), plus: id => nums(id, 1),
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const [d, ...rest] = b.dataset.do.split(':'); if (d !== 'undo' && !(['next', 'add', 'plus', 'less'].includes(d) && !$('[data-do=undo]', toast))) hush(); if (held && b === held.b && held.did) return; DO[d]?.(rest.join(':'), b, e); });
  /* 加減鈕按住不放會一直加 */
  let held = null; const stop = () => { if (held) { clearInterval(held.t); const h = held; setTimeout(() => { if (held === h) held = null; }); } };
  document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-do^="plus:"],[data-do^="less:"]'); if (!b || b.disabled) return; const h = held = { b, did: false }; h.t = setTimeout(() => { h.t = setInterval(() => { if (!b.isConnected || b.disabled) { clearInterval(h.t); return; } h.did = true; const [d, id] = b.dataset.do.split(':'); DO[d](id, b); }, 90); }, 420); });
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, stop); document.addEventListener('contextmenu', e => { if (e.target.closest('.step,.good')) e.preventDefault(); });
  document.addEventListener('focusin', e => { if (e.target.matches('[data-num]')) e.target.select(); });
  document.addEventListener('change', e => { const i = e.target.closest('[data-num]'); if (i) nums(i.dataset.num, 0, /^\d{1,5}$/.test(i.value.trim()) ? +i.value : 0); });
  /* 另一端改了資料，這裡跟著更新 */
  const look = () => dress(box.getItem(HUE)), fresh = () => { look(); books.read(); draw(); sheet.draw(); }; look(); addEventListener('storage', e => { if (!e.key || e.key === 'libailiu') fresh(); else if (e.key === HUE) { look(); sheet.draw(); } }); addEventListener('pageshow', e => { if (e.persisted) fresh(); });
}
