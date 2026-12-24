(function () {
  const $ = (s, r = document) => r.querySelector(s), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tee = $('.tee'), shirt = $('.shirt'), screen = $('.screen'), sq = $('.squeegee'), grip = $('.grip'), note = $('.note'), art = $('.art');
  if (calm) return;   // 減少動態：直接看印好的成品
  const press = new Press($('.ink'), $('.proof'), SHOP.order), S = { y: 0, busy: true, held: null, touched: false };
  const say = t => { note.textContent = t; };
  const place = () => { sq.style.transform = `translateY(${S.y * art.clientHeight}px)`; };
  const load = () => {   // 換上下一個色版
    const id = press.next; if (!id) return finish(); const ink = SHOP.inks[id]; screen.hidden = false; screen.style.setProperty('--now', ink.hex); S.y = 0; place(); S.busy = false;
    sq.setAttribute('aria-label', `刮第 ${press.done.length + 1} 版，${ink.name}`); grip.textContent = S.touched || press.done.length ? `刮${ink.name}` : '往下刮';
    gsap.fromTo(screen, { yPercent: -14, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .32, ease: 'power3.out' }); idle();
  };
  const lift = () => { S.busy = true; const w = press.end(), mm = Math.abs(w.off * 300); if (S.touched && press.done.length > 1) say(mm < .6 ? `${SHOP.inks[w.id].name}對得很準` : `${SHOP.inks[w.id].name}歪了 ${mm.toFixed(1)} 公釐，手工印的都會`); gsap.to(screen, { yPercent: -10, autoAlpha: 0, duration: .26, ease: 'power2.in', delay: .12, onComplete: load }); };
  const move = (y, dt) => { if (!press.wet) return; if (y > S.y) { press.pull(y, dt ? (y - S.y) / dt : 0); S.y = y; place(); } if (S.y >= .995 && press.wet) { S.held = null; lift(); } };
  /* 沒有人動手就自己刮，不會卡住 */
  let timer = 0, auto = null; const idle = () => { clearTimeout(timer); timer = setTimeout(() => selfPull(), S.touched ? 9000 : press.done.length ? 4200 : 500); };
  const selfPull = () => { if (S.busy || S.held) return; clearTimeout(timer); if (!press.wet) press.begin(press.next, S.touched ? 0 : [.0, .006, -.005][press.done.length]); const o = { y: S.y }; let t = performance.now(); auto = gsap.to(o, { y: 1, duration: 1.15 * (1 - S.y) + .15, ease: 'power1.inOut', onUpdate() { const n = performance.now(); move(o.y, (n - t) / 1000); t = n; } }); };
  sq.addEventListener('pointerdown', e => { if (S.busy || e.button) return; if (auto) auto.kill(); clearTimeout(timer); S.touched = true; sq.setPointerCapture(e.pointerId); S.held = { x: e.clientX, y: e.clientY, from: S.y, t: performance.now() }; });
  sq.addEventListener('pointermove', e => { const h = S.held; if (!h) return; const y = Math.max(0, Math.min(1, h.from + (e.clientY - h.y) / art.clientHeight)), n = performance.now(); if (!press.wet && y > .015) press.begin(press.next, press.done.length ? Math.max(-.022, Math.min(.022, (e.clientX - h.x) / art.clientWidth * .5)) : 0); if (press.wet) move(y, (n - h.t) / 1000); h.t = n; });
  const up = () => { if (S.held) { S.held = null; idle(); } }; sq.addEventListener('pointerup', up); sq.addEventListener('pointercancel', up);
  sq.addEventListener('click', e => { if (e.detail === 0) { S.touched = true; if (auto && auto.isActive()) return; selfPull(); } });   // 鍵盤 Enter／空白鍵
  const finish = () => { screen.hidden = true; say(S.touched ? '印好了。這件歪得跟別件不一樣。' : ''); again.hidden = false; };
  const again = document.createElement('button'); again.type = 'button'; again.className = 'btn again'; again.textContent = '自己印一件'; again.hidden = true; tee.append(again);
  /* 印好的這件往左送走，換一件空白的進來 */
  const fresh = () => { S.busy = true; again.hidden = true; say(''); gsap.timeline().to(shirt, { x: () => -innerWidth, duration: .5, ease: 'power3.in' }).add(() => { root.classList.add('printing'); press.reset(); }).fromTo(shirt, { x: () => innerWidth }, { x: 0, duration: .6, ease: 'power3.out' }).add(load); };
  again.addEventListener('click', () => { S.touched = true; fresh(); });
  root.classList.add('printing'); press.ready().then(() => { root.classList.remove('printing'); setTimeout(fresh, 1500); });
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { press.ready(); place(); }, 200); });
  window.__sj = { press, S };   // 供檢查
})();
