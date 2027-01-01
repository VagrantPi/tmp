/* 所有視窗：作品、客製詢問、預約、穿戴甲、傳到 LINE。填的資料只在記憶體裡，不存檔、不送到任何伺服器。 */
import { FINGER } from './hand.js?v=eff60f45';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), phone = /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const iso = (add = 0) => { const d = new Date(); d.setDate(d.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function createBox(ctx) {
  const { S, V, nail, photo, todo, nt, copy, box } = ctx, { asAsk, asBook, asHand, asNotice, asOrder, chat, CHECK, orderSum, sizeText } = ctx.L, url = location.href;
  const blank = () => ({ work: '', theme: S.themes[0], count: '十指都畫', length: S.lengths[0], date: '', note: '', off: 'no', style: 'hand', times: [0, 1, 2].map(() => ({ date: '', part: S.hours[0] })), item: 'mine', fit: 'mm', mm: Array(10).fill(''), ship: 'store', name: '', phone: '', place: '' });
  let f = blank(), view = '', text = '', guard = false, back = null, last = '';
  const opts = (k, name, list) => `<fieldset><legend>${name}</legend><div class="opts">${list.map(([v, t]) => `<label><input type="radio" name="${k}" value="${v}"${f[k] === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`, twin = a => a.map(x => [x, x]);
  const err = k => `<p class="err" id="e-${k}" role="alert"></p>`, field = (k, name, more = '') => `<div class="fld"><label for="f-${k}">${name}</label><input id="f-${k}" name="${k}" value="${esc(f[k])}" aria-describedby="e-${k}" ${more}>${err(k)}</div>`, note = ph => `<div class="fld"><label for="f-note">補充（可不填）</label><textarea id="f-note" name="note" maxlength="300" placeholder="${ph}">${esc(f.note)}</textarea></div>`;
  const item = () => S.press.items.find(i => i.id === f.item), its = () => item().hand?.split('-') ?? ctx.hand, form = (h, body, go) => `<form class="in" novalidate><h2 id="box-h" tabindex="-1">${h}</h2>${body}<button class="btn">${go}</button></form>`, ten = h => `<div class="ten">${h.map(id => nail(id)).join('')}</div>`;
  const money = () => { const s = orderSum(S, f); return s.total == null ? `NT$??? ${todo()}` : `${nt(s.total)}（含運費 ${nt(s.fee)}）`; };
  const RULER = `<svg viewBox="0 0 96 104" width="96" height="104" aria-hidden="true"><path d="M20 104V46a28 28 0 0 1 56 0v58z" fill="#f4cdb8"/><rect x="28" y="24" width="40" height="52" rx="19" fill="#fff9f5"/><path d="M28 50h40" stroke="#b3423f" stroke-width="3"/><path d="M34 44l-6 6 6 6M62 44l6 6-6 6" fill="none" stroke="#b3423f" stroke-width="3"/></svg>`;
  const PAGE = {
    work: () => { const w = S.works.find(x => x.id === f.work); return `<div class="big">${photo(w.id, w.name, '(min-width:620px) 560px, 100vw', '')}</div><div class="in"><h2 id="box-h" tabindex="-1">${w.name}</h2><p>${w.say}</p><button type="button" class="btn" data-go="ask">想做類似的</button></div>`; },
    ask: () => { const w = S.works.find(x => x.id === f.work); return form('詢問客製款', `${w ? `<p>參考作品：${w.name}</p>` : ''}${opts('theme', '想畫什麼？', twin(S.themes))}${opts('count', '想畫幾指？', twin(['2 到 4 指', '5、6 指', '十指都畫', '還沒決定']))}${opts('length', '指甲長度', twin(S.lengths))}<div class="fld"><label for="f-date">希望哪天前做好（可不填）</label><input id="f-date" type="date" name="date" min="${iso(1)}" value="${f.date}"></div>${note('例如角色名字、想要的顏色')}<p class="tiny">圖片請等一下直接傳在 LINE 聊天室，網站沒辦法代傳。</p>`, '下一步，看訊息'); },
    book: () => form('選時間', `<fieldset aria-describedby="e-times"><legend>最多選三個方便的時間</legend>${f.times.map((t, i) => `<div class="time"><span>第 ${i + 1} 順位</span><input type="date" data-date="${i}" min="${iso(1)}" value="${t.date}" aria-label="第 ${i + 1} 順位日期"><select data-part="${i}" aria-label="第 ${i + 1} 順位時段">${S.hours.map(h => `<option${h === t.part ? ' selected' : ''}>${h}</option>`).join('')}</select></div>`).join('')}${err('times')}</fieldset>${opts('style', '想做什麼款式？', [['hand', '剛剛配的那一手'], ['own', '自己帶圖'], ['talk', '想先討論']])}${opts('off', '手上有舊的凝膠要卸嗎？', [['no', '沒有'], ['yes', '要卸甲']])}${note('例如第一次做、指甲很短')}<p class="tiny">收到 LINE 回覆才算約好。</p>`, '下一步，看訊息'),
    size: () => form(`訂穿戴甲：${item().name}`, `${ten(its())}${opts('fit', '尺寸', [['mm', '自己量'], ...twin(S.press.sizes)])}${f.fit === 'mm' ? `<div class="guide">${RULER}<p>用軟尺或紙條貼著指甲，量最寬的地方，單位是 mm。每個人十指都不一樣，兩手都要量。</p></div><div>${[0, 5].map(a => `<p class="tiny">${a ? '右手' : '左手'}</p><div class="mm">${f.mm.slice(a, a + 5).map((v, i) => `<label>${FINGER[a + i].slice(2)}<input inputmode="decimal" maxlength="4" data-mm="${a + i}" value="${esc(v)}" aria-label="${FINGER[a + i]}寬度，mm"></label>`).join('')}</div>`).join('')}${err('mm')}</div>` : `<p class="tiny">各尺寸的寬度 ${todo('尺寸表') || '可以用 LINE 詢問'}</p>`}${opts('length', '長度', twin(S.lengths))}`, '下一步，寄到哪裡'),
    ship: () => form('寄到哪裡？', `${opts('ship', '寄送方式', Object.entries(S.press.ship).map(([k, [n, fee]]) => [k, fee == null ? n : `${n} ${nt(fee)}`]))}${todo('寄送方式、運費')}${field('name', '收件人', 'autocomplete="name"')}${field('phone', '手機', 'inputmode="tel" autocomplete="tel"')}${f.ship === 'store' ? field('place', '取貨門市', 'placeholder="例如 7-11 某某門市" autocomplete="off"') : field('place', '地址', 'autocomplete="street-address"')}${note('例如想改的顏色')}<p class="tiny">這些只會放進你要傳的 LINE 訊息，網站不會存。</p>`, '下一步，確認'),
    sure: () => form('最後看一次', `<dl class="kv"><dt>款式</dt><dd>${item().name}</dd><dt>尺寸</dt><dd>${esc(sizeText(f))}</dd><dt>長度</dt><dd>${f.length}</dd><dt>寄送</dt><dd>${S.press.ship[f.ship][0]}<br>${esc(f.place)}</dd><dt>收件人</dt><dd>${esc(f.name)}<br>${esc(f.phone)}</dd><dt>總共</dt><dd>${money()}</dd><dt>製作</dt><dd>${S.press.days ? `約 ${S.press.days} 天` : `確認後告訴你 ${todo()}`}</dd></dl>`, '去付款（測試）'),
    pay: () => form('付款', `<p class="mock">這是測試畫面，不會收錢，也沒有連到任何銀行。</p><div class="pay"><p>金額</p><b>${money()}</b></div>`, '模擬付款完成'),
    send: () => `<div class="in"><h2 id="box-h" tabindex="-1">${back === 'pay' ? '把訂單傳到 LINE' : '傳到 LINE'}</h2>${back === 'pay' ? '<p class="mock">付款只是測試，沒有收錢。</p>' : ''}<p class="msg" tabindex="0">${esc(text)}</p>${phone ? `<div class="acts"><a class="btn" href="${esc(chat(S, text))}">打開 LINE</a><button type="button" class="btn alt" data-copy>複製文字</button></div><p class="tiny">文字會先填好，你在 LINE 按傳送才會送出。</p>` : `<div class="acts"><button type="button" class="btn" data-copy>複製文字</button></div><div class="qr"><img src="tips/line-qr.svg${V}" width="148" height="148" alt="加 LINE 好友的 QR Code"><p>用手機掃描加好友，再把文字貼上傳送。<br>LINE ID：${S.line}</p></div>`}</div>`,
  };
  /* 單片 3D：先放照片，立體的好了再蓋上去；不支援就留著照片 */
  let tip = { ids: [], i: 0 }, eye = null, kit = null, tries = 0, shown = 0;
  PAGE.tip = () => { const id = tip.ids[tip.i], on = id === ctx.worn; return `<div class="see"><div class="flat">${nail(id)}</div><p class="tiny wait3" role="status">立體的正在載入…</p></div><div class="in tipin"><div class="turn"><button type="button" data-step="-1" aria-label="上一片">‹</button><h2 id="box-h" tabindex="-1">${ctx.nameOf(id)}</h2><button type="button" data-step="1" aria-label="下一片">›</button></div><p class="tiny how" hidden>拖曳可以轉，兩指可以放大。正面是照片，側面、背面和高低是推算的示意。</p><div class="acts two"><button type="button" class="btn alt" data-zoom hidden>放大</button>${on ? `<p class="worn">${ctx.finger}正戴著這片</p>` : `<button type="button" class="btn" data-wear>換到${ctx.finger}</button>`}</div></div>`; };
  async function see(calm) {
    const me = ++shown, id = tip.ids[tip.i], here = () => me === shown && view === 'tip' && box.open; eye?.stop();
    try {
      if (!eye || eye.gone) { const r = tries ? `&r=${tries}` : ''; kit ||= await Promise.all([import('./nail3d.js?v=eff60f45' + r), import('../vendor/three.js?v=eff60f45' + r)]).catch(e => { tries++; throw e; }); if (!here()) return; const [m, three] = kit; eye = m.createViewer(three, ctx.src); eye.oncrash = () => { if (view === 'tip') flat(); }; }
      if (!await eye.show(id, calm) || !here()) return; const s = $('.see'); eye.canvas.setAttribute('role', 'img'); eye.canvas.setAttribute('aria-label', `${ctx.nameOf(id)}，立體的樣子，方向鍵可以轉`); s.append(eye.canvas); eye.start(); s.classList.add('solid'); $('.wait3').textContent = ''; $('.how').hidden = $('[data-zoom]').hidden = false;
    } catch (e) { console.info('單片 3D 沒有開：', e.message); if (here()) flat(); }
  }
  const flat = () => { eye?.canvas.remove(); $('.see')?.classList.remove('solid'); const w = $('.wait3'); if (w) w.textContent = '現在看不了立體的，先看照片'; };
  const X = '<button type="button" class="x" aria-label="關閉">✕</button>';
  function draw(v, keep) { if (v !== 'tip') { eye?.stop(); shown++; } const top = box.scrollTop; view = v; box.innerHTML = X + PAGE[v](); if (keep) { box.scrollTop = top; return; } box.scrollTop = 0; $('h2')?.focus({ preventScroll: true }); }
  const $ = s => box.querySelector(s), send = (t, from) => { text = t; back = from; draw('send'); };
  const BACK = { ask: () => f.work && S.works.some(w => w.id === f.work) ? 'work' : null, ship: () => 'size', sure: () => 'ship', pay: () => 'sure', send: () => ({ ask: 'ask', book: 'book' })[back] ?? null };
  function bad(k, el) { const say = k === 'times' ? CHECK.times(f.times, iso()) : k === 'place' ? CHECK[f.ship](f.place) : CHECK[k](f[k]); $(`#e-${k}`).textContent = say; el?.setAttribute('aria-invalid', !!say); return say ? el : null; }
  const NEXT = {
    ask: () => { const w = S.works.find(x => x.id === f.work); send(asAsk(S, { ...f, work: w ? `${w.name} https://www.instagram.com/p/${w.id}/` : '' }), 'ask'); },
    book: () => { const e = bad('times', $('[data-date="0"]')); e ? e.focus() : send(asBook(S, f, ctx.hand, url), 'book'); },
    size: () => { if (f.fit === 'mm') { const i = f.mm.findIndex(v => !(+v >= 5 && +v <= 25)), e = bad('mm', $(`[data-mm="${Math.max(i, 0)}"]`)); if (e) return e.focus(); } draw('ship'); },
    ship: () => { const e = ['name', 'phone', 'place'].map(k => bad(k, $(`[name=${k}]`))).filter(Boolean)[0]; e ? e.focus() : draw('sure'); },
    sure: () => draw('pay'), pay: () => send(asOrder(S, f, its(), url), 'pay'),
  };
  box.addEventListener('submit', e => { e.preventDefault(); NEXT[view]?.(); });
  box.addEventListener('input', ({ target: t }) => {
    if (t.dataset.date) f.times[t.dataset.date].date = t.value; else if (t.dataset.part) f.times[t.dataset.part].part = t.value; else if (t.dataset.mm) f.mm[t.dataset.mm] = t.value.trim(); else if (t.name in f) f[t.name] = t.value; else return;
    if (t.getAttribute('aria-invalid') === 'true') { t.removeAttribute('aria-invalid'); const k = t.dataset.mm ? 'mm' : t.dataset.date ? 'times' : t.name; $(`#e-${k}`).textContent = ''; }
    if (t.type === 'radio' && (t.name === 'fit' || t.name === 'ship')) { const { name, value } = t; if (name === 'ship') f.place = ''; draw(view, true); $(`[name=${name}][value="${value}"]`).focus({ preventScroll: true }); }
  });
  box.addEventListener('click', e => {
    const s = e.target.closest('[data-step]'), z = e.target.closest('[data-zoom]'); if (z) z.textContent = eye.zoom() ? '縮小' : '放大';
    if (s) { const d = s.dataset.step; tip.i = (tip.i + +d + tip.ids.length) % tip.ids.length; draw('tip', true); $(`[data-step="${d}"]`).focus({ preventScroll: true }); see(true); }
    if (e.target.closest('[data-wear]')) { ctx.wear(tip.ids[tip.i]); e.target.closest('[data-wear]').outerHTML = `<p class="worn" role="status" tabindex="-1">${ctx.finger}換上了</p>`; $('.worn').focus({ preventScroll: true }); }
  });
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('.x')) box.close(); else if (e.target.closest('[data-go]')) draw(e.target.closest('[data-go]').dataset.go); else if (e.target.closest('[data-copy]')) copy(e.target.closest('[data-copy]'), text); });
  /* 手機返回鍵、Esc：先退一步，退到底才關 */
  const arm = () => { if (!guard) { history.pushState({ box: 1 }, ''); guard = true; } }, step = () => { const b = BACK[view]?.(); if (b) draw(b); return !!b; };
  box.addEventListener('cancel', e => { if (step()) e.preventDefault(); });
  let leaving = null, left = null;   /* 關視窗時會退一步瀏覽紀錄，等它退完才能再開，不然新視窗會被一起關掉 */
  addEventListener('popstate', () => { if (left) { left(); left = null; return; } if (!guard) return; guard = false; if (box.open) { if (step()) arm(); else box.close(); } });
  box.addEventListener('close', () => { if (box.open) return; eye?.stop(); shown++; box.innerHTML = ''; if (guard) { guard = false; leaving = new Promise(r => { left = r; setTimeout(() => { left = null; r(); }, 600); }); history.back(); } });
  return { async open(k, id) {
    await leaving; if (box.open) return;
    if (k !== last) { f.note = ''; last = k; }
    if (k === 'tip') tip = id; else if (k === 'work') f.work = id; else if (k === 'ask') f.work = ''; else if (k === 'order') f.item = id;
    box.showModal(); arm(); if (k === 'hand') send(asHand(S, ctx.hand, url), 'hand'); else if (k === 'notice') send(asNotice(S), 'notice'); else draw(k === 'order' ? 'size' : k); if (k === 'tip') see();
  } };
}
