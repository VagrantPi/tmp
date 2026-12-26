import { SHOP } from '../content.js?v=75f97c2a'; import { Cart, Orders } from './order.js?v=75f97c2a'; import { PAYS } from './pay.js?v=75f97c2a';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let store = null; try { store = localStorage; } catch { /* 不給存就只留在這一頁 */ }
const orders = new Orders(SHOP, store), LATE = 15;
const name = id => orders.items.get(id).name, where = o => o.table ? `${o.table} 號桌` : '外帶', count = o => o.items.reduce((n, l) => n + l.qty, 0);
const clock = at => { const d = new Date(at); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const today = at => new Date(at).toDateString() === new Date().toDateString();
function waited(at) { const m = Math.max(0, Math.floor((Date.now() - at) / 6e4)); if (!today(at)) return `<span class="late">${new Date(at).getMonth() + 1}/${new Date(at).getDate()} 的單</span>`; return m < 1 ? '<span>剛送來</span>' : `<span${m >= LATE ? ' class="late"' : ''}>等了 ${m} 分鐘</span>`; }
const paid = o => o.pay === 'counter' ? `<span class="owe">櫃檯收 ${o.total} 元</span>` : `<span>${PAYS[o.pay].name}${o.pay === 'line' ? ' ' : ''}已結</span>`;

const slip = o => `<div class="head"><h3>${o.no}</h3><p class="where">${where(o)}</p></div><p class="wait"><span class="t">${waited(o.at)}</span>${paid(o)}</p>
  <ul>${o.items.map((l, i) => `<li><button type="button" class="dish" data-i="${i}" aria-pressed="${!!l.ok}"><span>${name(l.id)}${l.spicy ? '<em>加辣</em>' : ''}</span><span class="q">${l.qty}</span><svg viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><path d="M1 13C18 8 34 14 52 10S84 12 99 8"/></svg></button></li>`).join('')}</ul>
  <button type="button" class="ok" aria-label="${o.no} 號做好了，叫號">做好了</button>`;
const num = o => `<div class="big">${o.no}</div><p><b>${where(o)}</b>，${count(o)} 份。${o.pay === 'counter' ? `<span class="owe">收 ${o.total} 元</span>` : ''}</p>
  <div class="acts"><button type="button" class="again" aria-label="${o.no} 號再叫一次">再叫一次</button><button type="button" class="go" aria-label="${o.no} 號${o.table ? '送到了' : '拿走了'}">${o.table ? '送到了' : '拿走了'}</button><button type="button" class="undo" aria-label="${o.no} 號還沒好，退回去做">還沒好，退回去</button></div>`;

/* 依號碼留著同一張紙，只有真的變動才動它 */
function lay(root, list, html, cls, enter, first) {
  const seen = new Set(list.map(o => String(o.no)));
  for (const n of [...root.children]) if (!seen.has(n.dataset.no) && !n.inert) { n.inert = true; if (calm || first) n.remove(); else { const b = n.getBoundingClientRect(), p = root.getBoundingClientRect(); Object.assign(n.style, { position: 'absolute', width: b.width + 'px', left: b.left - p.left + 'px', top: b.top - p.top + 'px', zIndex: 2 }); root.style.position = 'relative'; gsap.to(n, { y: -60, opacity: 0, rotation: cls === 'slip' ? 5 : 0, duration: .28, ease: 'power2.in', onComplete: () => n.remove() }); } }
  let prev = null;
  for (const o of list) {
    let n = [...root.children].find(n => n.dataset.no === String(o.no) && !n.inert);
    if (!n) { n = document.createElement('article'); n.className = cls; n.dataset.no = o.no; n.innerHTML = html(o); if (!calm && !first) enter(n); }
    const want = prev ? prev.nextSibling : root.firstChild; if (want !== n) root.insertBefore(n, want); prev = n;
  }
}
function draw(first) {
  const L = orders.list, cook = L.filter(o => o.state === 'cooking'), ready = L.filter(o => o.state === 'ready').sort((a, b) => b.called - a.called), done = L.filter(o => o.state === 'done').reverse();
  lay($('.slips'), cook, slip, 'slip', n => gsap.from(n, { y: -90, rotation: -7, duration: .6, ease: 'back.out(1.6)', clearProps: 'transform' }), first);
  for (const o of cook) { const n = $(`.slips [data-no="${o.no}"]:not([inert])`); n.querySelector('.t').innerHTML = waited(o.at); n.querySelectorAll('.dish').forEach((b, i) => b.setAttribute('aria-pressed', !!o.items[i].ok)); }
  lay($('.nums'), ready, num, 'num', n => gsap.from(n.querySelector('.big'), { scale: 1.6, duration: .35, ease: 'power4.in', clearProps: 'transform' }), first);
  $('.cook h2 .n').textContent = cook.length; $('.call h2 .n').textContent = ready.length; $('.empty').hidden = cook.length > 0; $('.none').hidden = ready.length > 0; document.body.classList.toggle('has-call', ready.length > 0);
  $('.past').hidden = !done.length; $('.past .n').textContent = done.length; $('.past ul').innerHTML = done.map(o => `<li data-no="${o.no}"><b>${o.no} 號</b><span>${clock(o.at)}</span><span>${o.total - o.off} 元</span><button type="button" class="undo" aria-label="${o.no} 號放回叫號中">放回</button></li>`).join('');
  const t = L.filter(o => today(o.at)); $('.today').textContent = t.length ? `今天 ${t.length} 張單，NT$ ${t.reduce((s, o) => s + o.total - o.off, 0).toLocaleString('en-US')}` : '今天還沒有單';
  document.title = `${cook.length ? `(${cook.length}) ` : ''}店家端｜丁伯牛肉麵`;
}

/* 聲音：預設關，打開後新單會叮一聲、叫號會念出來 */
let voice = false, audio = null;
function ding() { if (!voice || !audio) return; [880, 1175].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .16; o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .4); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .4); }); }
function speak(o) { if (!voice || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(`${[...String(o.no)].join(' ')} 號，餐點好了`); u.lang = 'zh-TW'; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); }
$('.voice').onclick = e => { voice = !voice; e.currentTarget.setAttribute('aria-pressed', voice); e.currentTarget.textContent = `語音叫號：${voice ? '開' : '關'}`; if (voice) { const A = window.AudioContext || window.webkitAudioContext; if (A) { audio ||= new A(); audio.resume(); ding(); } } else window.speechSynthesis?.cancel(); };

document.addEventListener('click', e => {
  const b = e.target.closest('button'), n = b?.closest('[data-no]'); if (!n) return; const no = +n.dataset.no; let o, text;
  if (b.matches('.dish')) { o = orders.strike(no, +b.dataset.i); if (o) text = `${name(o.items[b.dataset.i].id)}${o.items[b.dataset.i].ok ? '做好了' : '還沒做'}`; }
  else if (b.matches('.ok,.again')) { o = orders.call(no); if (o) { speak(o); text = `叫號 ${no} 號`; if (b.matches('.again') && !calm) gsap.fromTo(n.querySelector('.big'), { scale: 1.3 }, { scale: 1, duration: .4, ease: 'power3.out' }); } }
  else if (b.matches('.go')) { o = orders.finish(no); text = `${no} 號完成`; }
  else if (b.matches('.undo')) { o = orders.back(no); text = `${no} 號退回`; }
  const from = b.closest('section'); draw(); if (o) $('.say').textContent = text;
  if (!b.isConnected || b.closest('[inert]')) (from.querySelector('article:not([inert]) .ok, article:not([inert]) .go') || from.querySelector('h2')).focus({ preventScroll: true });
});
$('.try').onclick = () => {
  const now = Date.now(), put = (ago, table, pay, off, ...ids) => { const c = new Cart(SHOP, null); c.setTable(table); for (const id of ids) { if (id === '辣') c.toggleSpicy([...c.lines.keys()].at(-1)); else c.add(id); } orders.place(c, pay, off, now - ago * 6e4, true); };
  put(17, 3, 'line', 0, 'hongshao', '辣', 'hongshao', 'qingcai', 'luwei'); put(6, 0, 'counter', 0, 'lurou', 'lurou', 'lurou', 'mitaimu'); put(0, 7, 'px', 20, 'banjin', 'pidan', 'congyou', 'congyou');
  last = orders.list.at(-1).no; draw(); $('#h-cook').focus({ preventScroll: true });
};
let last = 0;
function sync() { const top = orders.load().at(-1)?.no || 0; draw(); if (top > last) { ding(); $('.say').textContent = `新的單，${top} 號`; } last = top; }
last = orders.list.at(-1)?.no || 0; draw(true);
addEventListener('storage', e => { if (!e.key || e.key === 'dingbo.orders') sync(); });
addEventListener('pageshow', e => { if (e.persisted) sync(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); setInterval(sync, 2e4);
window.__kt = { orders };
