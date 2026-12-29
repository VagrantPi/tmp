/* 約丈量、我的工程：按下去才用到。姓名、電話、地址只留在畫面上，不存檔、不送出。 */
import { quote, wan } from './quote.js?v=aa551e06';
import { day } from './job.js?v=aa551e06';
const HALF = { am: '上午', pm: '下午' }, STATE = { visit: '等丈量', quote: '等你看報價', redo: '店家修改中', work: '施工中', done: '完工，等你看過', care: '保固中', cancel: '取消了' };
const RULE = { slot: [v => !!v, '請選一個時間'], owner: [v => v.trim().length > 1, '請填名字，至少兩個字'], phone: [v => /^09\d{8}$/.test(v.replace(/[-\s]/g, '')), '手機要 09 開頭，共 10 碼'], place: [v => v.trim().length > 5, '請填地址，要到現場丈量'] };
const X = '<button type="button" class="x" aria-label="關閉">✕</button>', esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function createBook({ S, jobs, sel, money, pic, words, stagePic, form, mine }) {
  const f = { slot: '', ...S.demo }; let done = false, busy = false, guard = false, ask = '';
  const field = (k, name, more = '') => `<div class="fld"><label for="f-${k}">${name}</label><input id="f-${k}" name="${k}" value="${esc(f[k])}" autocomplete="off" aria-describedby="e-${k}" ${more}><p class="err" id="e-${k}" role="alert"></p></div>`;
  const row = l => `<p class="line"><span>${esc(l[0])}</span><span>${money(l[1])}</span></p>`;

  function fill() {
    done = false; const q = quote(S, sel); if (f.slot && !jobs.open(...f.slot.split('.'))) f.slot = '';
    form.innerHTML = `${X}<form novalidate><h2 tabindex="-1">約丈量</h2><p class="brief"><b>${words(sel)}</b><br>${S.sizes[sel.size][0]}，大概 ${wan(q.lo)} 到 ${wan(q.hi)} 萬</p>
      <fieldset class="slots" aria-describedby="e-slot"><legend>哪一天方便？</legend><div>${jobs.days().map(d => `<div class="d"><b>${day(d)}</b>${Object.entries(HALF).map(([h, t]) => { const ok = jobs.open(d, h), v = `${d}.${h}`; return `<label><input type="radio" name="slot" value="${v}"${ok ? '' : ' disabled'}${f.slot === v ? ' checked' : ''} aria-label="${day(d)}${t}${ok ? '' : '，約滿'}"><span>${ok ? t : '滿'}</span></label>`; }).join('')}</div>`).join('')}</div><p class="err" id="e-slot" role="alert"></p></fieldset>
      <div class="two">${field('owner', '怎麼稱呼')}${field('phone', '手機', 'inputmode="tel"')}</div>${field('place', '地址')}<p class="tiny">已經填好示範資料，請不要填真的。這三欄不會送出，也不會存下來。</p><button class="btn">送出</button></form>`;
    open(form);
  }
  form.addEventListener('input', e => { const { name, value } = e.target; if (!(name in f)) return; f[name] = value; if (RULE[name][0](value)) { e.target.removeAttribute('aria-invalid'); form.querySelector(`#e-${name}`).textContent = ''; } });
  form.addEventListener('submit', e => {
    e.preventDefault(); if (busy || done) return; let bad;
    for (const [k, [ok, say]] of Object.entries(RULE)) { const good = ok(f[k]), el = form.querySelector(`[name=${k}]:not(:disabled)`); if (k !== 'slot') el?.setAttribute('aria-invalid', !good); form.querySelector(`#e-${k}`).textContent = good ? '' : say; if (!good) bad ||= el; }
    if (bad) { bad.focus(); bad.scrollIntoView({ block: 'center' }); return; }
    busy = true; const b = jobs.add(sel, ...f.slot.split('.')); busy = false;
    if (!b) { f.slot = ''; fill(); form.querySelector('#e-slot').textContent = '這個時間剛剛被約走了，請換一個'; return; }
    done = true; f.slot = '';
    form.innerHTML = `${X}<div class="end"><h2 tabindex="-1">約好了</h2><p class="no">${b.no}</p><p><b>${day(b.visit[0])}${HALF[b.visit[1]]}</b>到你家丈量，大約半小時。量完會把正式報價單放在「我的工程」。</p><button type="button" class="btn" data-go="list">看我的工程</button><button type="button" class="btn alt x2">回到網站</button><p class="tiny">這是示範網站，不會真的有人過去。</p></div>`; form.scrollTop = 0; form.querySelector('h2').focus();
  });

  /* 每個狀態：畫面、說明、客人能做的事 */
  const btn = (act, t, c = 'btn small', v = '') => `<button type="button" class="${c}" data-do="${act}"${v ? ` data-v="${v}"` : ''}>${t}</button>`;
  const demo = t => `<p class="demo">${btn('demo', `示範：${t}`, 'btn small alt')}</p>`;
  const bill = b => `<div class="bill">${b.lines.map(row).join('')}${b.adds.filter(a => a.ok).map(a => row([`追加：${a.name}`, a.price])).join('')}<p class="line sum"><span>總價</span><b>${money(jobs.total(b))}</b></p></div>`;
  const pays = b => { const n = b.state === 'care' ? 3 : b.state === 'done' || b.step > 2 ? 2 : 1; return `<h4>分三次付</h4><ul class="pays">${jobs.pays(b).map(([t, p], i) => `<li><span>${t}</span><span>${money(p)}</span><small>${i < n ? '付了' : '還沒'}</small></li>`).join('')}</ul>`; };
  const track = b => { const p = jobs.plan(b); return `<ol class="track">${p.map((x, i) => { const s = b.state !== 'work' || i < b.step ? 'ok' : i === b.step ? 'now' : ''; return `<li class="${s}"${s === 'now' ? ' aria-current="step"' : ''}><b>${x.name}</b><span>${day(x.from)}到 ${day(x.to)}</span><small>${s === 'ok' ? '做好了' : s ? '進行中' : ''}</small></li>`; }).join('')}</ol>`; };
  const shot = (k, b, alt) => `<div class="shot">${pic(stagePic(k, b.sel), alt, '(max-width:699px) 60vw, 640px', '')}</div>`;
  const BODY = {
    visit: b => `<p><b>${day(b.visit[0])}${HALF[b.visit[1]]}</b>到你家丈量。</p>${demo('店家量完，送出報價')}${btn('cancel', '取消丈量', 'link')}`,
    quote: b => `<p>量好了，這是正式報價單。你同意才會開工。</p>${bill(b)}${ask === b.no ? `<div class="want"><h4>想改什麼？</h4>${btn('redo', '價錢可以再低一點嗎', 'btn small alt', 'price')}${b.sel.wall === 'square' ? '' : btn('redo', `牆磚換成比較便宜的${S.wall.square.name}`, 'btn small alt', 'tile')}${btn('stop', '先不改', 'link')}</div>` : `<div class="acts">${btn('agree', '同意，排時間開工')}${btn('ask', '想改一下', 'link')}${btn('cancel', '不做了', 'link')}</div>`}`,
    redo: b => `<p>已經告訴店家：${b.want === 'tile' ? `牆磚想換成${S.wall.square.name}` : '價錢希望再低一點'}。</p>${demo('店家改好報價')}${btn('cancel', '不做了', 'link')}`,
    work: b => { const w = jobs.waiting(b), s = S.steps[b.step]; return `${shot(s[0], b, `${s[1]}階段的現場`)}<p>${s[3]}</p>${w ? `<div class="add"><h4>有一筆追加，要你決定</h4><p>${esc(w.name)}</p><p class="big">${money(w.price)}</p><div class="acts">${btn('yes', '同意', 'btn small', w.id)}${btn('no', '不要', 'btn small alt', w.id)}</div><p class="tiny">你回覆之前，師傅會先停下來等。不同意就照原本的做，不加錢。</p></div>` : ''}${track(b)}${w ? '' : demo(b.step === S.steps.length - 1 ? '全部做完' : s[0] === 'pipe' && !b.adds.length ? '師傅發現問題' : `${s[1]}做好了`)}<details><summary>報價和付款</summary>${bill(b)}${pays(b)}</details>`; },
    done: b => `${shot('fit', b, '完工的浴室')}<p>做完了。請到現場看過，沒問題再按。</p>${btn('accept', '看過了，沒問題')}<details><summary>報價和付款</summary>${bill(b)}${pays(b)}</details>`,
    care: b => { const left = S.fixes.filter(n => !b.fixes.some(x => x.name === n && !x.ok)); return `${shot('fit', b, '完工的浴室')}<p>${S.care.map(([n, y]) => `${n} ${y} 年`).join('、')}，都在保固裡。</p>${b.fixes.length ? `<ul class="fixes">${b.fixes.map(x => `<li><b>${x.name}</b><span>${x.ok ? '修好了' : '收到了，會打電話跟你約時間'}</span></li>`).join('')}</ul>` : ''}${b.fixes.some(x => !x.ok) ? demo('師傅修好了') : ''}<h4>哪裡有問題？</h4><div class="acts">${left.map(n => btn('fix', n, 'btn small alt', n)).join('')}</div><details><summary>報價和付款</summary>${bill(b)}${pays(b)}</details>`; },
    cancel: () => '<p>這筆已經取消，不用付錢。</p>',
  };
  function draw(focus) {
    const l = [...jobs.list].reverse(), top = mine.scrollTop, opened = new Set([...mine.querySelectorAll('details[open]')].map(d => d.closest('article').dataset.no));
    mine.innerHTML = `${X}<h2 tabindex="-1">我的工程</h2>${l.length ? l.map(b => `<article data-no="${b.no}"><div class="hd"><b tabindex="-1">${b.no}</b><span class="state ${b.state}">${STATE[b.state]}</span></div><p class="tiny">${words(b.sel)}，${S.sizes[b.sel.size][0]}</p>${BODY[b.state](b)}</article>`).join('') + '<p class="tiny">紀錄只存在這台裝置的瀏覽器裡，都是示範。</p>' : '<p>還沒有工程。先配一間喜歡的浴室，再約丈量，之後的報價和進度都會在這裡。</p><button type="button" class="btn x2">去配浴室</button>'}`;
    for (const d of mine.querySelectorAll('details')) d.open = opened.has(d.closest('article').dataset.no);
    mine.scrollTop = top; if (focus) mine.querySelector(`[data-no="${focus}"] .hd b`)?.focus({ preventScroll: true });
  }
  mine.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (!b) return; const no = b.closest('article').dataset.no, { do: d, v } = b.dataset; ask = '';
    ({ demo: () => jobs.demo(no), cancel: () => jobs.cancel(no), agree: () => jobs.agree(no), ask: () => { ask = no; }, stop() {}, redo: () => jobs.redo(no, v), yes: () => jobs.answer(no, +v, true), no: () => jobs.answer(no, +v, false), accept: () => jobs.accept(no), fix: () => jobs.report(no, v) })[d]?.(); draw(no);
  });
  function list() { ask = ''; draw(); open(mine); }

  /* 視窗：關閉鈕、點外面、Esc、手機返回鍵都能關 */
  function open(d) { if (!d.open) d.showModal(); d.scrollTop = 0; d.querySelector('h2').focus({ preventScroll: true }); if (!guard) { history.pushState({ dlg: 1 }, ''); guard = true; } }
  for (const d of [form, mine]) {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x, .x2')) d.close(); else if (e.target.closest('[data-go=list]')) { list(); form.close(); } });
    d.addEventListener('close', () => { if (guard && !form.open && !mine.open) { guard = false; history.back(); } });
  }
  addEventListener('popstate', () => { if (!guard) return; guard = false; form.close(); mine.close(); });
  return { fill, list, sync() { if (mine.open) draw(); } };
}
