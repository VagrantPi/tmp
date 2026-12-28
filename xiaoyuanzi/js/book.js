/* 填資料送出、我的預約：按下去才用到。飼主姓名和電話只留在畫面上，不存檔、不送出。 */
import { WAYS, day, nights, paid } from './stay.js?v=64da60be';
import { calendar } from './cal.js?v=64da60be';
export const STATE = { wait: '等店家確認', ok: '訂好了', in: '住宿中', out: '回家了', cancel: '取消了', refuse: '這次沒辦法收' };
const RULE = { pet: [v => v.trim().length > 0, '請填牠的名字'], owner: [v => v.trim().length > 1, '請填你的名字，至少兩個字'], phone: [v => /^09\d{8}$/.test(v.replace(/[-\s]/g, '')), '手機要 09 開頭，共 10 碼'], vac: [v => v, '疫苗要在一年內才能入住'] };

export function createBook({ Y, stay, photo, esc, pick, money, form, mine, changed, repaint }) {
  const f = { ...Y.demo, vac: false, care: [], pay: 'line' }; let done = null, q = null, gone = false, moving = '', to = null, busy = false, guard = false, sure = '';
  /* 三家的支付畫面：填資料時就先載好 */
  let wallet = null, W = null; const loadPay = () => W ||= import('./pay.js?v=64da60be').then(m => wallet = m.createPay({ Y, money })).catch(e => { W = null; throw e; });
  const sp = k => (k === 'line' ? ' ' : '') + WAYS[k], cares = l => l.map(k => Y.care[k]).join('、');
  const bill = b => b.pays.length ? `<ul class="pays">${b.pays.map(p => `<li><span>${day(p.at)} ${WAYS[p.how]}${p.amt < 0 || p.pts < 0 ? ' 退回' : ''}</span><span>${money(Math.abs(p.amt))}${p.pts ? `，${p.pts < 0 ? '退' : '用'} ${Math.abs(p.pts)} 點` : ''}</span></li>`).join('')}</ul>` : '';
  const what = b => `${Y.size[b.size][0]}${b.count > 1 ? '兩隻' : ''}，${Y.room[b.room].name}`, span = b => `${day(b.from)} 到 ${day(b.to)}，${nights(b.from, b.to)} 晚`;
  const field = (k, name, more = '') => `<div class="fld"><label for="f-${k}">${name}</label><input id="f-${k}" name="${k}" value="${esc(f[k])}" autocomplete="off" aria-describedby="e-${k}" ${more}><p class="err" id="e-${k}" role="alert"></p></div>`;
  const sums = b => stay.price(b).lines.map(l => `<p class="line"><span>${l[0]}</span><span>${money(l[1])}</span></p>`).join('') + `<p class="line total"><span>總共</span><b>${money(stay.price(b).total)}</b></p>`;
  const X = '<button type="button" class="x" aria-label="關閉">✕</button>';

  function fill(say = '') {
    if (!say) q = { ...pick }; done = null; gone = false; loadPay().catch(() => {}); const total = money(stay.price(q).total); form.innerHTML = `${X}<form novalidate><h2 tabindex="-1">最後填一下資料</h2><p class="brief"><b>${span(q)}</b><br>${what(q)}，${total}</p>${say ? `<p class="notice" role="status">${say}</p>` : ''}
      ${field('pet', '牠叫什麼名字？', 'maxlength="12"')}<fieldset class="asks"><legend>有沒有要特別照顧的？</legend><div class="opts two">${Object.entries(Y.care).map(([k, t]) => `<label class="opt tick"><input type="checkbox" name="care" value="${k}"${f.care.includes(k) ? ' checked' : ''}><span><b>${t}</b></span></label>`).join('')}</div><p class="tip">都沒有就不用選，付完就訂好。有選的話，店家會先看過再回你，不能收就全額退回。</p></fieldset>${field('note', '其他要先跟我們說的', 'maxlength="60"')}<div class="two">${field('owner', '你的名字')}${field('phone', '手機', 'inputmode="tel"')}</div><p class="tiny">已經填好示範資料，請不要填真的。你的名字和手機不會送出，也不會存下來。</p>
      <div class="fld"><label class="check"><input type="checkbox" name="vac"${f.vac ? ' checked' : ''} aria-describedby="e-vac"><span>牠的疫苗在一年內，入住那天會帶證明</span></label><p class="err" id="e-vac" role="alert"></p></div><fieldset class="asks"><legend>怎麼付</legend><div class="opts">${Object.keys(Y.points).map(k => `<label class="opt"><input type="radio" name="pay" value="${k}"${k === f.pay ? ' checked' : ''}><span><b><i class="ic ${k}" aria-hidden="true"></i>${WAYS[k]}</b></span></label>`).join('')}</div></fieldset><button class="btn"></button><p class="tiny">示範網站，下一頁是模擬畫面，沒有任何交易。</p></form>`;
    label(); open(form); form.querySelector('h2').focus();
  }
  const label = () => { form.querySelector('form .btn').textContent = `去${sp(f.pay)}，${money(stay.price(q).total)}`; };
  /* 填到一半，那幾天被訂走了 */
  function lost() { gone = true; form.innerHTML = `${X}<div class="end"><h2 tabindex="-1">這幾天剛剛被訂走了</h2><p>${span(q)}，${Y.room[q.room].name}已經沒有空的。沒有收你的錢，換幾天或換房型就可以。</p><button type="button" class="btn x2">回去換日子</button></div>`; form.scrollTop = 0; form.querySelector('h2').focus(); }
  function thanks() {
    const b = done, wait = b.state === 'wait'; form.innerHTML = `${X}<div class="end"><h2 tabindex="-1">${wait ? '付好了，等店家看一下' : '訂好了'}</h2><p class="no">${b.no}</p><p>${b.pet ? `<b>${esc(b.pet)}</b>，` : ''}${what(b)}<br>${span(b)}</p><div class="sums">${sums(b)}${bill(b)}</div><p>${wait ? `牠有要特別照顧的地方（${cares(b.care)}），店家看過就回你。這幾天先幫你留著，如果不能收，會全額退回。` : '入住那天早上十點以後送來就可以，記得帶疫苗證明。'}</p><button type="button" class="btn" data-do="list">看我的預約</button><button type="button" class="btn alt x2">回到網站</button><p class="tiny">這是示範網站，不會真的收到預約，也沒有任何交易。想看店家那邊怎麼顯示，<a href="admin.html">打開店家端</a>。</p></div>`;
    form.scrollTop = 0; form.querySelector('h2').focus();
  }
  form.addEventListener('input', e => { const { name, type, value, checked } = e.target; if (!(name in f)) return; if (name === 'care') { f.care = [...form.querySelectorAll('[name=care]:checked')].map(x => x.value); return; } if (name === 'pay') { f.pay = value; label(); return; } f[name] = type === 'checkbox' ? checked : value; if (RULE[name]?.[0](f[name])) { e.target.removeAttribute('aria-invalid'); form.querySelector(`#e-${name}`).textContent = ''; } });
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return; let bad;
    for (const [k, [ok, say]] of Object.entries(RULE)) { const el = form.querySelector(`[name=${k}]`), good = ok(f[k]); el.setAttribute('aria-invalid', !good); form.querySelector(`#e-${k}`).textContent = good ? '' : say; if (!good) bad ||= el; }
    if (bad) { bad.focus(); return; }
    busy = true; const btn = form.querySelector('form .btn'), total = stay.price(q).total; let r, why = '';
    try {
      const w = await loadPay(); if (!form.open) return;
      /* 按下確認的那一刻才查空房、成立預約、記錢，三件事一起做完，才不會收了錢卻沒有房間 */
      r = await w.ask({ how: f.pay, name: '住宿金額', item: `${nights(q.from, q.to)} 晚，${Y.room[q.room].name}`, total, commit(pts) { stay.read(); if (stay.price(q).total !== total) { why = 'price'; return null; } return stay.add({ ...q, pet: f.pet.trim(), note: f.note.trim(), care: f.care, vac: f.vac, pay: { how: f.pay, pts } }); } });
    } catch { btn.textContent = '沒載入，再按一次'; return; } finally { busy = false; }
    if (!r) { if (form.open) form.querySelector('form .btn')?.focus(); if (!stay.open(q.room, q.from, q.to)) lost(); return; }
    if (r.fail) { fill(`${WAYS[f.pay]}這次沒有成功，沒有收你的錢，資料都還在。可以再試一次，或換一種方式。`); return; }
    if (!r.ok) { if (why) fill('店家剛剛改了價格，請再看一次金額。'); else { lost(); repaint(); } return; }
    done = r.ok; changed(); thanks();
  });

  /* 我的預約 */
  const page = ([d, g]) => `<p><b>${d === stay.today ? '今天' : day(d)}的聯絡簿</b>吃飯：${esc(g.eat)}<br>${g.walk ? `散步：${+g.walk} 次<br>` : ''}玩什麼：${esc(g.play)}</p>${g.word ? `<p>${esc(g.word)}</p>` : ''}${Y.album.some(a => a.img === g.img) ? photo(g.img, '500px', '') : ''}`;
  const album = b => { const l = Object.entries(b.log || {}).sort().reverse(); return l.length ? `<div class="today">${l.map(page).join('')}</div>` : b.state === 'in' ? '<div class="today"><p><b>今天的聯絡簿</b>還沒寫。店家寫好，這裡就看得到。</p></div>' : ''; };
  const acts = b => { const n = { wait: '店家確認', ok: '入住', in: '接回家' }[b.state]; return `<div class="acts">${n ? `<button type="button" class="btn small" data-do="next">示範：${n}</button>` : ''}${stay.canEdit(b) ? `<button type="button" class="link" data-do="move">改日期</button><button type="button" class="link" data-do="cancel">${sure === b.no ? `確定取消${paid(b) ? `，退回 ${money(b.price)}` : ''}` : '取消預約'}</button>` : ''}</div>${stay.early(b) && !stay.canEdit(b) ? '<p class="tiny">今天就要入住，想改或取消請打電話給我們。</p>' : ''}`; };
  function draw(focus) {
    const l = stay.mine.reverse(), top = mine.scrollTop; to = null;
    mine.innerHTML = `${X}<h2 tabindex="-1">我的預約</h2>${l.length ? l.map(b => `<article data-no="${b.no}"><div class="hd"><b>${b.pet ? esc(b.pet) : b.no}</b><span class="state ${b.state}">${STATE[b.state]}</span></div><p>${span(b)}<br>${what(b)}，${money(b.price)}${b.pays.length || b.state === 'cancel' ? '' : '，還沒付'}<br>編號 ${b.no}</p>${b.why ? `<p class="notice">店家說：${esc(b.why)}</p>` : ''}${b.state === 'wait' && b.care.length ? `<p>店家在看：${cares(b.care)}</p>` : ''}${bill(b)}${album(b)}${moving === b.no ? `<div class="mv"><p><b>改成哪幾天？</b>房間一樣是${Y.room[b.room].name}。</p><div class="cal"></div><p class="err" role="alert"></p><button type="button" class="btn small" data-do="save" disabled>改成這幾天</button><button type="button" class="link" data-do="stop">先不改</button></div>` : acts(b)}</article>`).join('') + '<p class="tiny">預約只存在這台裝置的瀏覽器裡，都是示範。<a href="admin.html">到店家端看這些預約</a></p>' : '<p>還沒有預約。選好日子送出後，就會出現在這裡。</p><button type="button" class="btn x2">去看空房</button>'}`;
    mine.scrollTop = top;
    if (moving) { const b = stay.find(moving), el = mine.querySelector('.mv'); calendar(el.querySelector('.cal'), stay, { size: b.size, skip: b.no, change(a, z) { to = a && z ? [a, z] : null; const ok = to && stay.open(b.room, a, z, b.no); el.querySelector('.err').textContent = to && !ok ? `${Y.room[b.room].name}這幾天滿了，換幾天試試` : ''; const s = el.querySelector('[data-do=save]'); s.disabled = !ok; const n = ok ? stay.gap(b, a, z) : 0; s.textContent = !ok ? '改成這幾天' : !b.pays.length ? `改成這幾天，${money(stay.price({ ...b, from: a, to: z }).total)}` : n > 0 ? `補 ${money(n)}，改成這幾天` : n < 0 ? `改成這幾天，退回 ${money(-n)}` : '改成這幾天，價錢一樣'; } }); }
    if (focus) (mine.querySelector(`[data-no="${focus}"] button:not(:disabled)`) || mine.querySelector('h2')).focus({ preventScroll: true });
  }
  mine.addEventListener('click', async e => {
    const b = e.target.closest('[data-do]'); if (!b || busy) return; const no = b.closest('article').dataset.no, d = b.dataset.do, again = sure === no; sure = '';
    if (d === 'next') stay.next(no); else if (d === 'cancel') { if (again) stay.cancel(no); else sure = no; } else if (d === 'move') moving = no; else if (d === 'stop') moving = '';
    else if (d === 'save' && to) {
      const x = stay.find(no), [a, z] = to, n = stay.gap(x, a, z); let ok = true, say = '';
      if (n > 0) {
        busy = true; let r; const how = x.pays.at(-1).how, k = Y.points[how] ? how : 'line';
        try { r = await (await loadPay()).ask({ how: k, name: '改日期補差額', item: `${esc(x.pet)}，改成 ${nights(a, z)} 晚`, total: n, commit(pts) { stay.read(); const y = stay.find(no); return y && stay.gap(y, a, z) === n && stay.move(no, a, z, { how: k, pts }); } }); } catch { say = '沒載入，再按一次'; } finally { busy = false; }
        ok = r?.ok; say ||= r ? r.fail ? '這次沒有成功，日期沒有改，也沒有收錢' : '這幾天剛剛有變動，請再選一次' : '';
      } else if (!(ok = stay.move(no, a, z))) say = '這幾天剛剛被訂走了，請再選一次';
      if (ok) moving = ''; else { if (say) mine.querySelector('.mv .err').textContent = say; return; }
    }
    repaint(); draw(no); if (sure) mine.querySelector(`[data-no="${no}"] [data-do=cancel]`)?.focus({ preventScroll: true });
  });
  function list() { moving = ''; sure = ''; draw(); open(mine); mine.scrollTop = 0; mine.querySelector('h2').focus(); }

  /* 視窗：關閉鈕、點外面、Esc、手機返回鍵都能關 */
  function open(d) { if (!d.open) d.showModal(); d.scrollTop = 0; if (!guard) { history.pushState({ dlg: 1 }, ''); guard = true; } }
  for (const d of [form, mine]) {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x, .x2')) d.close(); else if (e.target.closest('[data-do=list]')) { list(); form.close(); } });
    d.addEventListener('close', () => { if (guard && !form.open && !mine.open) { guard = false; history.back(); } });
  }
  addEventListener('popstate', () => { if (!guard) return; if (wallet?.open) { history.pushState({ dlg: 1 }, ''); wallet.back(); return; } guard = false; form.close(); mine.close(); });
  return { fill, list, sync() { if (mine.open && !moving) draw(); if (form.open && !done && !gone && !wallet?.open) { if (!stay.open(q.room, q.from, q.to)) lost(); else label(); } } };
}
