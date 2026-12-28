/* 填資料送出、我的預約：按下去才用到。飼主姓名和電話只留在畫面上，不存檔、不送出。 */
import { day, nights } from './stay.js?v=1862c71a';
import { calendar } from './cal.js?v=1862c71a';
export const STATE = { wait: '等店家確認', ok: '確認了', in: '住宿中', out: '回家了', cancel: '取消了', refuse: '這次沒辦法收' };
const RULE = { pet: [v => v.trim().length > 0, '請填牠的名字'], owner: [v => v.trim().length > 1, '請填你的名字，至少兩個字'], phone: [v => /^09\d{8}$/.test(v.replace(/[-\s]/g, '')), '手機要 09 開頭，共 10 碼'], vac: [v => v, '疫苗要在一年內才能入住'] };

export function createBook({ Y, stay, photo, esc, pick, money, form, mine, changed, repaint }) {
  const f = { ...Y.demo, vac: false }; let done = null, moving = '', to = null, busy = false, guard = false;
  const what = b => `${Y.size[b.size][0]}${b.count > 1 ? '兩隻' : ''}，${Y.room[b.room].name}`, span = b => `${day(b.from)} 到 ${day(b.to)}，${nights(b.from, b.to)} 晚`;
  const field = (k, name, more = '') => `<div class="fld"><label for="f-${k}">${name}</label><input id="f-${k}" name="${k}" value="${esc(f[k])}" autocomplete="off" aria-describedby="e-${k}" ${more}><p class="err" id="e-${k}" role="alert"></p></div>`;
  const sums = b => stay.price(b).lines.map(l => `<p class="line"><span>${l[0]}</span><span>${money(l[1])}</span></p>`).join('') + `<p class="line total"><span>總共</span><b>${money(stay.price(b).total)}</b></p>`;
  const X = '<button type="button" class="x" aria-label="關閉">✕</button>';

  function fill(say = '') {
    done = null; form.innerHTML = `${X}<form novalidate><h2 tabindex="-1">最後填一下資料</h2><p class="brief"><b>${span(pick)}</b><br>${what(pick)}，${money(stay.price(pick).total)}</p>${say ? `<p class="notice" role="status">${say}</p>` : ''}
      ${field('pet', '牠叫什麼名字？', 'maxlength="12"')}${field('note', '有什麼要先跟我們說的？', 'maxlength="60"')}<div class="two">${field('owner', '你的名字')}${field('phone', '手機', 'inputmode="tel"')}</div><p class="tiny">已經填好示範資料，請不要填真的。你的名字和手機不會送出，也不會存下來。</p>
      <div class="fld"><label class="check"><input type="checkbox" name="vac"${f.vac ? ' checked' : ''} aria-describedby="e-vac"><span>牠的疫苗在一年內，入住那天會帶證明</span></label><p class="err" id="e-vac" role="alert"></p></div><button class="btn">送出預約</button></form>`;
    open(form); form.querySelector('h2').focus();
  }
  function thanks() {
    const b = done; form.innerHTML = `${X}<div class="end"><h2 tabindex="-1">收到預約了</h2><p class="no">${b.no}</p><p>${b.pet ? `<b>${esc(b.pet)}</b>，` : ''}${what(b)}<br>${span(b)}</p><div class="sums">${sums(b)}</div><p>店家確認後就算訂好了，入住那天早上十點以後送來就可以。</p><button type="button" class="btn" data-do="list">看我的預約</button><button type="button" class="btn alt x2">回到網站</button><p class="tiny">這是示範網站，不會真的收到預約，也沒有任何交易。想看店家怎麼確認，<a href="admin.html">打開店家端</a>。</p></div>`;
    form.scrollTop = 0; form.querySelector('h2').focus();
  }
  form.addEventListener('input', e => { const { name, type, value, checked } = e.target; if (!(name in f)) return; f[name] = type === 'checkbox' ? checked : value; if (RULE[name]?.[0](f[name])) { e.target.removeAttribute('aria-invalid'); form.querySelector(`#e-${name}`).textContent = ''; } });
  form.addEventListener('submit', e => {
    e.preventDefault(); if (busy) return; let bad;
    for (const [k, [ok, say]] of Object.entries(RULE)) { const el = form.querySelector(`[name=${k}]`), good = ok(f[k]); el.setAttribute('aria-invalid', !good); form.querySelector(`#e-${k}`).textContent = good ? '' : say; if (!good) bad ||= el; }
    if (bad) { bad.focus(); return; }
    busy = true; done = stay.add({ ...pick, pet: f.pet.trim(), note: f.note.trim() }); busy = false;
    if (!done) { form.close(); repaint(); return; } changed(); thanks();
  });

  /* 我的預約 */
  const page = ([d, g]) => `<p><b>${d === stay.today ? '今天' : day(d)}的聯絡簿</b>吃飯：${esc(g.eat)}<br>${g.walk ? `散步：${+g.walk} 次<br>` : ''}玩什麼：${esc(g.play)}</p>${g.word ? `<p>${esc(g.word)}</p>` : ''}${Y.album.some(a => a.img === g.img) ? photo(g.img, '500px', '') : ''}`;
  const album = b => { const l = Object.entries(b.log || {}).sort().reverse(); return l.length ? `<div class="today">${l.map(page).join('')}</div>` : b.state === 'in' ? '<div class="today"><p><b>今天的聯絡簿</b>還沒寫。店家寫好，這裡就看得到。</p></div>' : ''; };
  const acts = b => { const n = { wait: '店家確認', ok: '入住', in: '接回家' }[b.state]; return `<div class="acts">${n ? `<button type="button" class="btn small" data-do="next">示範：${n}</button>` : ''}${stay.early(b) ? '<button type="button" class="link" data-do="move">改日期</button><button type="button" class="link" data-do="cancel">取消預約</button>' : ''}</div>`; };
  function draw(focus) {
    const l = stay.mine.reverse(), top = mine.scrollTop; to = null;
    mine.innerHTML = `${X}<h2 tabindex="-1">我的預約</h2>${l.length ? l.map(b => `<article data-no="${b.no}"><div class="hd"><b>${b.pet ? esc(b.pet) : b.no}</b><span class="state ${b.state}">${STATE[b.state]}</span></div><p>${span(b)}<br>${what(b)}，${money(b.price)}<br>編號 ${b.no}</p>${album(b)}${moving === b.no ? `<div class="mv"><p><b>改成哪幾天？</b>房間一樣是${Y.room[b.room].name}。</p><div class="cal"></div><p class="err" role="alert"></p><button type="button" class="btn small" data-do="save" disabled>改成這幾天</button><button type="button" class="link" data-do="stop">先不改</button></div>` : acts(b)}</article>`).join('') + '<p class="tiny">預約只存在這台裝置的瀏覽器裡，都是示範。<a href="admin.html">到店家端看這些預約</a></p>' : '<p>還沒有預約。選好日子送出後，就會出現在這裡。</p><button type="button" class="btn x2">去看空房</button>'}`;
    mine.scrollTop = top;
    if (moving) { const b = stay.find(moving), el = mine.querySelector('.mv'); calendar(el.querySelector('.cal'), stay, { size: b.size, skip: b.no, change(a, z) { to = a && z ? [a, z] : null; const ok = to && stay.open(b.room, a, z, b.no); el.querySelector('.err').textContent = to && !ok ? `${Y.room[b.room].name}這幾天滿了，換幾天試試` : ''; const s = el.querySelector('[data-do=save]'); s.disabled = !ok; s.textContent = ok ? `改成這幾天，${money(stay.price({ ...b, from: a, to: z }).total)}` : '改成這幾天'; } }); }
    if (focus) (mine.querySelector(`[data-no="${focus}"] button:not(:disabled)`) || mine.querySelector('h2')).focus({ preventScroll: true });
  }
  mine.addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (!b) return; const no = b.closest('article').dataset.no, d = b.dataset.do;
    if (d === 'next') stay.next(no); else if (d === 'cancel') stay.cancel(no); else if (d === 'move') moving = no; else if (d === 'stop') moving = ''; else if (d === 'save' && to && stay.move(no, ...to)) moving = '';
    repaint(); draw(no);
  });
  function list() { moving = ''; draw(); open(mine); mine.scrollTop = 0; mine.querySelector('h2').focus(); }

  /* 視窗：關閉鈕、點外面、Esc、手機返回鍵都能關 */
  function open(d) { if (!d.open) d.showModal(); d.scrollTop = 0; if (!guard) { history.pushState({ dlg: 1 }, ''); guard = true; } }
  for (const d of [form, mine]) {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.x, .x2')) d.close(); else if (e.target.closest('[data-do=list]')) { list(); form.close(); } });
    d.addEventListener('close', () => { if (guard && !form.open && !mine.open) { guard = false; history.back(); } });
  }
  addEventListener('popstate', () => { if (!guard) return; guard = false; form.close(); mine.close(); });
  return { fill, list, sync() { if (mine.open && !moving) draw(); if (form.open && !done && !stay.open(pick.room, pick.from, pick.to)) form.close(); } };
}
