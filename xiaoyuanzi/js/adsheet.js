/* 店家端的視窗：看一筆預約、換房、改日期、收錢、寫聯絡簿、新增預約 */
import { WAYS, day, due, got, nights, paid, plus } from './stay.js?v=64da60be';
import { calendar } from './cal.js?v=64da60be';
export function sheets(box, ctx) {
  const { $, $$, stay, Y, V, esc, money, where, span, what, badge, from, cash, care, act, say } = ctx, X = '<button type="button" class="x" aria-label="關閉">✕</button>';
  let no = '', mode = '', last = null, submit = null, fresh = null;
  function show(m, html) { mode = m; submit = fresh = null; if (!box.open) last = document.activeElement; box.innerHTML = X + html; if (!box.open) box.showModal(); box.scrollTop = 0; $('h2', box)?.focus({ preventScroll: true }); }
  const btn = (d, t, alt) => `<button type="button" class="btn small${alt ? ' alt' : ''}" data-go="${d}">${t}</button>`, link = (d, t) => `<button type="button" class="link" data-go="${d}">${t}</button>`, back = '<button type="button" class="link" data-go="info">回上一頁</button>';
  const cur = () => stay.find(no);

  function info() {
    const b = cur(); if (!b) { box.close(); return; } const t = stay.today, live = !ctx.off(b), logs = Object.entries(b.log || {}).sort().reverse();
    show('info', `<h2 tabindex="-1">${esc(b.pet)}</h2><p class="hd">${badge(b)}<span>${b.no}${from(b) ? `，${from(b)}預約` : ''}</span></p>
      <dl class="facts"><div><dt>哪幾天</dt><dd>${span(b)}</dd></div><div><dt>房間</dt><dd>${where(b)}</dd></div><div><dt>寵物</dt><dd>${what(b)}</dd></div>${b.owner ? `<div><dt>飼主</dt><dd>${esc(b.owner)}，${esc(b.phone)}</dd></div>` : ''}${b.extra.length ? `<div><dt>加購</dt><dd>${b.extra.map(k => Y.extra[k].name).join('、')}</dd></div>` : ''}${b.care.length ? `<div><dt>照顧</dt><dd>${care(b)}</dd></div>` : ''}${b.note ? `<div><dt>備註</dt><dd>${esc(b.note)}</dd></div>` : ''}${b.vac ? '<div><dt>疫苗</dt><dd>客人說在一年內，入住時看證明</dd></div>' : ''}<div><dt>金額</dt><dd>${money(b.price)}，${cash(b)}</dd></div>${b.why ? `<div><dt>原因</dt><dd>${esc(b.why)}</dd></div>` : ''}</dl>${b.pays.length ? `<ul class="pays">${b.pays.map(p => `<li><span>${day(p.at)} ${WAYS[p.how]}${p.amt < 0 || p.pts < 0 ? ' 退回' : ''}</span><span>${money(Math.abs(p.amt))}${p.pts ? `，點數 ${Math.abs(p.pts)}` : ''}</span></li>`).join('')}</ul>` : ''}
      <div class="acts">${b.state === 'wait' ? btn('ok', '可以，收') + btn('refuse', '婉拒', 1) : ''}${b.state === 'ok' && b.from <= t ? btn('in', '到了') : ''}${b.state === 'in' ? btn('log', b.log?.[t] ? '改今天的聯絡簿' : '寫聯絡簿') + btn('out', '接走了', 1) : ''}${live && !paid(b) && b.state !== 'wait' ? btn('pay', '收錢', 1) : ''}</div>
      <div class="acts">${live && b.state !== 'out' ? link('room', '換房間') + link('date', '改日期') : ''}${stay.early(b) && b.state === 'ok' ? link('cancel', '取消預約') : ''}</div>
      ${logs.map(([d, g]) => `<div class="today"><b>${day(d)} 聯絡簿</b><p>${esc(g.eat)}。${g.walk ? `散步 ${+g.walk} 次。` : ''}${esc(g.play)}。</p>${g.word ? `<p>${esc(g.word)}</p>` : ''}</div>`).join('')}`);
  }
  /* 換房：只列整段都空著、體型也合的 */
  function room() {
    const b = cur(), l = stay.fits(b.size).flatMap(r => stay.left(r, b.from, b.to, no).filter(u => r !== b.room || u !== b.unit).map(u => [r, u]));
    show('room', `<h2 tabindex="-1">${esc(b.pet)}要換到哪一間？</h2><p>現在住 ${where(b)}，${span(b)}。</p><div class="opts pickroom">${l.map(([r, u]) => { const diff = b.pays.length ? 0 : stay.price({ ...b, room: r }).total - b.price; return `<button type="button" class="cell" data-room="${r}" data-unit="${u}"><b>${Y.room[r].name} ${u + 1}</b><small>${diff ? `${diff > 0 ? '多' : '少'} ${money(Math.abs(diff))}` : '價錢一樣'}</small></button>`; }).join('') || '<p>這幾天沒有別間空房。</p>'}</div>${back}`);
  }
  /* 改日期：已經住進來的，只能改離開那天 */
  function date() {
    const b = cur(), stayin = b.state === 'in'; let a = b.from, z = b.to, u = null;
    show('date', `<h2 tabindex="-1">${esc(b.pet)}改成哪幾天？</h2><p>原本 ${span(b)}。</p>${stayin ? `<p class="lbl">哪天離開？</p><div class="step"><button type="button" data-s="-1" aria-label="早一天">－</button><b aria-live="polite"></b><button type="button" data-s="1" aria-label="晚一天">＋</button></div>` : '<div class="cal"></div>'}<p class="err" role="alert"></p><div class="acts"><button type="button" class="btn small" data-go="save" disabled>改成這幾天</button>${back}</div>`);
    const upd = () => { const ok = a && z, l = ok ? stay.left(b.room, a, z, no) : [], same = a === b.from && z === b.to; u = l.length ? (l.includes(b.unit) ? b.unit : l[0]) : null; $('.err', box).textContent = ok && !l.length ? `${Y.room[b.room].name}這幾天沒有空的，先換房間或換幾天` : ''; const s = $('[data-go=save]', box); s.disabled = !l.length || same; s.textContent = l.length && !same ? `改成這幾天，${money(b.pays.length ? b.price : stay.price({ ...b, from: a, to: z }).total)}` : '改成這幾天'; if (stayin) { $('.step b', box).textContent = `${day(z)}，共 ${nights(a, z)} 晚`; $('[data-s="-1"]', box).disabled = z <= stay.today || nights(a, z) <= 1; $('[data-s="1"]', box).disabled = z >= stay.last(); } };
    if (stayin) { $('.step', box).onclick = e => { const s = e.target.closest('[data-s]'); if (s) { z = plus(z, +s.dataset.s); upd(); } }; upd(); } else calendar($('.cal', box), stay, { size: b.size, skip: no, change(x, y) { a = x; z = y; upd(); } });
    submit = () => act(no, () => stay.place(no, { from: a, to: z, unit: u }), `${esc(b.pet)}改成 ${day(a)} 到 ${day(z)}`) && info();
  }
  /* 不能收：一定要選原因，客人看得到；付過的全額退回 */
  function drop() {
    const b = cur(), n = got(b), word = b.state === 'wait' ? '婉拒' : '取消'; let why = '';
    show('drop', `<h2 tabindex="-1">為什麼不能收${esc(b.pet)}？</h2><p>客人會看到你選的原因${n > 0 ? `，付的 ${money(n)} 會全額退回 ${WAYS[b.pays.at(-1).how]}` : ''}。</p><div class="opts two" role="group" aria-label="原因">${Y.why.map(w => `<button type="button" class="cell" data-why="${w}" aria-pressed="false"><b>${w}</b></button>`).join('')}</div><div class="acts"><button type="button" class="btn small" data-go="save" disabled>${word}${n > 0 ? '並退回' : '這筆'}</button>${back}</div>`);
    $('.two', box).onclick = e => { const h = e.target.closest('[data-why]'); if (h) { why = h.dataset.why; $$('[data-why]', box).forEach(x => x.setAttribute('aria-pressed', x === h)); $('[data-go=save]', box).disabled = false; } };
    submit = () => { if (act(no, () => stay.drop(no, why), `${word}了${esc(b.pet)}的預約${n > 0 ? `，退回 ${money(n)}` : ''}`)) box.close(); else info(); };
  }
  /* 收錢；leaving 是接走的時候順便收 */
  function pay(leaving) {
    const b = cur(); let how = 'cash'; show('pay', `<h2 tabindex="-1">${esc(b.pet)}要收多少</h2><div class="sums">${b.price === stay.price(b).total ? stay.price(b).lines.map(l => `<p class="line"><span>${l[0]}</span><span>${money(l[1])}</span></p>`).join('') : ''}<p class="line total"><span>總共</span><b>${money(due(b))}</b></p></div><div class="opts two" role="group" aria-label="怎麼收">${['cash', 'bank', 'line', 'jko', 'px'].map(k => [k, WAYS[k]]).map(([k, n]) => `<button type="button" class="cell" data-how="${k}" aria-pressed="${k === how}"><b>${n}</b></button>`).join('')}</div><div class="acts"><button type="button" class="btn small" data-go="save">${leaving ? '收到了，接走' : '收到了'}</button>${leaving ? btn('later', '先接走，之後收', 1) : ''}${back}</div>`);
    $('.two', box).onclick = e => { const h = e.target.closest('[data-how]'); if (h) { how = h.dataset.how; $$('[data-how]', box).forEach(x => x.setAttribute('aria-pressed', x === h)); } };
    submit = () => { act(no, () => stay.pay(no, how) && (!leaving || stay.next(no)), `收了${esc(b.pet)} ${money(due(b))}${leaving ? '，回家了' : ''}`); box.close(); };
  }
  const quick = { eat: ['兩餐都吃光', '剩一點點', '沒什麼胃口'], play: ['追球', '在樹下曬太陽', '跟別的朋友玩', '睡了一下午'] };
  function log() {
    const b = cur(), g = { eat: '兩餐都吃光', walk: b.size === 'cat' ? 0 : 2, play: '', word: '', img: '', ...b.log?.[stay.today] }, cat = b.size === 'cat', pics = Y.album.filter(a => !!a.cat === cat);
    const field = (k, n) => `<div class="fld"><label for="l-${k}">${n}</label><input id="l-${k}" name="${k}" maxlength="24" autocomplete="off" value="${esc(g[k])}"><div class="chips">${quick[k].map(t => `<button type="button" data-fill="${k}">${t}</button>`).join('')}</div></div>`;
    show('log', `<h2 tabindex="-1">${esc(b.pet)}今天過得怎樣？</h2><form novalidate>${field('eat', '吃飯')}<p class="lbl">散步幾次</p><div class="step"><button type="button" data-w="-1" aria-label="少一次">－</button><b aria-live="polite">${g.walk} 次</b><button type="button" data-w="1" aria-label="多一次">＋</button></div>${field('play', '玩什麼')}<div class="fld"><label for="l-word">跟飼主說一句話</label><textarea id="l-word" name="word" rows="3" maxlength="80">${esc(g.word)}</textarea></div>
      <p class="lbl">附一張照片</p><div class="pics">${pics.map(a => `<button type="button" data-img="${a.img}" aria-pressed="${a.img === g.img}" aria-label="照片：${a.say}"><img src="photos/${a.img}-480.avif${V}" alt="" width="480" height="360"></button>`).join('')}</div><p class="err" role="alert"></p><button class="btn">寫好了，給飼主看</button></form>`);
    const f = $('form', box); f.onclick = e => { const c = e.target.closest('[data-fill], [data-w], [data-img]'); if (!c) return; if (c.dataset.fill) f[c.dataset.fill].value = c.textContent; else if (c.dataset.w) { g.walk = Math.min(9, Math.max(0, g.walk + +c.dataset.w)); $('.step b', f).textContent = g.walk + ' 次'; } else { g.img = g.img === c.dataset.img ? '' : c.dataset.img; $$('[data-img]', f).forEach(x => x.setAttribute('aria-pressed', x.dataset.img === g.img)); } };
    f.onsubmit = e => { e.preventDefault(); const v = { eat: f.eat.value.trim(), walk: g.walk, play: f.play.value.trim(), word: f.word.value.trim(), ...(g.img ? { img: g.img } : {}) }; if (!v.eat || !v.play) { $('.err', f).textContent = v.eat ? '寫一下牠今天玩什麼' : '寫一下牠吃得怎樣'; (v.eat ? f.play : f.eat).focus(); return; } act(no, () => stay.write(no, v), `${esc(b.pet)}的聯絡簿寫好了，飼主看得到`); box.close(); };
  }
  /* 電話或現場來的，店家自己加，直接算訂好 */
  function create({ room: r0 = '', unit: u0, from: a0 = '' }) {
    no = ''; const p = { pet: '', size: r0 === 'cat' ? 'cat' : r0 === 'yard' || r0 === 'big' ? 'l' : 's', count: 1, room: r0, unit: u0, from: a0, to: '', extra: [], note: '', care: [] }; let cal;
    const opt = (n, v, on, h, type = 'radio', dis) => `<label class="opt${type === 'radio' ? '' : ' tick'}"><input type="${type}" name="${n}" value="${v}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><span><b>${h}</b></span></label>`;
    show('new', `<h2 tabindex="-1">新增預約</h2><form novalidate><div class="fld"><label for="n-pet">牠叫什麼名字？</label><input id="n-pet" name="pet" maxlength="12" autocomplete="off"></div><div class="opts four">${Object.entries(Y.size).map(([k, s]) => opt('size', k, k === p.size, s[0])).join('')}</div><div class="opts two">${opt('count', 1, true, '一隻')}${opt('count', 2, false, '兩隻一起')}</div><div class="cal"></div><p class="lbl">住哪一間</p><div class="opts rs"></div><p class="lbl">加購</p><div class="opts">${Object.entries(Y.extra).map(([k, x]) => opt('extra', k, false, x.name, 'checkbox')).join('')}</div><p class="lbl">要特別照顧的</p><div class="opts">${Object.entries(Y.care).map(([k, t]) => opt('care', k, false, t, 'checkbox')).join('')}</div><div class="fld"><label for="n-note">備註</label><input id="n-note" name="note" maxlength="60" autocomplete="off"></div><p class="err" role="alert"></p><button class="btn">選好日子就能加</button></form><p class="tiny">房況和客人頁是同一份，加了之後網站上馬上就訂不到。錢等接走時再收。這是示範，請不要填真的客人資料。</p>`);
    const f = $('form', box), paint = () => {
      const ready = p.from && p.to, ok = ready ? stay.rooms(p.size, p.from, p.to) : stay.fits(p.size); if (!ok.includes(p.room)) p.room = ok[0] || ''; $('.rs', f).innerHTML = stay.fits(p.size).map(k => opt('room', k, k === p.room, `${Y.room[k].name}${ready ? `，剩 ${stay.left(k, p.from, p.to).length} 間` : ''}`, 'radio', !ok.includes(k))).join('');
      f.querySelector('.btn:not(.small)').textContent = ready && p.room ? `加這筆，${money(stay.price(p).total)}` : '選好日子就能加';
    };
    cal = calendar($('.cal', f), stay, { size: p.size, from: stay.canIn(p.size, a0) ? a0 : p.from = '', change(a, z) { p.from = a; p.to = z; paint(); } }); paint();
    /* 表單開著的時候網站有人訂走：月曆和剩幾間馬上更新 */
    fresh = () => { const had = p.from && p.to; if (had && !stay.rooms(p.size, p.from, p.to).length) { cal.clear(); p.from = p.to = ''; $('.err', f).textContent = '你選的這幾天，剛剛在網站上被訂走了，換幾天試試'; } else cal.draw(); paint(); };
    f.addEventListener('change', e => { const { name, value } = e.target; if (name === 'extra' || name === 'care') p[name] = $$(`[name=${name}]:checked`, f).map(x => x.value); else if (name === 'count') p.count = +value; else if (name === 'size') { p.size = value; cal.size(value); } else p[name] = value; if (name === 'room' && value !== r0) p.unit = undefined; paint(); if (name === 'room') f.querySelector(`[name=room][value=${value}]`).focus({ preventScroll: true }); });
    f.onsubmit = e => { e.preventDefault(); p.pet = f.pet.value.trim(); p.note = f.note.value.trim(); const bad = !p.pet ? '寫一下牠的名字' : !p.to ? '選入住和離開的日子' : ''; if (bad) { $('.err', f).textContent = bad; if (!p.pet) f.pet.focus(); return; } const b = stay.add({ ...p, by: 'tel' }); if (!b) { $('.err', f).textContent = '這幾天剛剛被訂走了，換一間或換幾天'; cal.draw(); paint(); return; } box.close(); say(`加好了：${esc(b.pet)}，${where(b)}，${day(b.from)} 入住`); ctx.draw(); };
  }
  box.addEventListener('click', e => {
    if (e.target === box || e.target.closest('.x')) { box.close(); return; }
    const r = e.target.closest('[data-room]'); if (r && mode === 'room') { const b = cur(), u = +r.dataset.unit; if (act(no, () => stay.place(no, { room: r.dataset.room, unit: u }), `${esc(b.pet)}換到${Y.room[r.dataset.room].name} ${u + 1}`)) info(); return; }
    const g = e.target.closest('[data-go]')?.dataset.go; if (!g) return; const b = cur(), pet = esc(b?.pet);
    if (g === 'save') submit?.(); else if (g === 'info') info(); else if (g === 'room') room(); else if (g === 'date') date(); else if (g === 'log') log(); else if (g === 'pay') pay(false); else if (g === 'refuse' || g === 'cancel') drop(); else if (g === 'out' && !paid(b)) pay(true);
    else if (g === 'later') { act(no, () => stay.next(no), `${pet}回家了，錢還沒收`); box.close(); }
    else { const f = { ok: [() => stay.next(no), `${pet}的預約收下了`], in: [() => stay.next(no), `${pet}住進${where(b)}`], out: [() => stay.next(no), `${pet}回家了`] }[g]; act(no, ...f); info(); }
  });
  box.addEventListener('close', () => { if (last?.isConnected) last.focus({ preventScroll: true }); else $('main section:not([hidden]) h1')?.focus({ preventScroll: true }); });
  return { open(n) { no = n; info(); }, pay(n, l) { no = n; pay(l); }, log(n) { no = n; log(); }, drop(n) { no = n; drop(); }, create, sync() { if (!box.open) return; if (mode === 'info') info(); else if (mode === 'new') fresh?.(); } };
}
