(function () {
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, clamp = gsap.utils.clamp;
  const stage = $('.stage'), g = stage.getContext('2d'), grab = $('.grab'), count = $('.count'), rail = $('.rail'), hint = $('.hint'), foot = $('.hero-foot');
  const title = new Title($('.title'), window.TITLE); root.classList.add('art');
  const N = SHOP.steps.length, small = () => matchMedia(NARROW).matches;
  const BUN = { cx: .515, cy: .52, r: .23, gap: .134 }; // 首屏圖裡麻糬的中心、半徑、拉開距離（佔圖寬）

  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  const tone = t => { root.style.setProperty('--bg', t.bg); root.style.setProperty('--ink', t.ink); };

  /* ---- 首屏位置：桌機壓在第二個字上，手機放在 2×2 的空格 ---- */
  const pose = () => {
    const c = title.cell, b = $('.title-art').getBoundingClientRect(), top = b.top + window.scrollY, n = small();
    return { x: n ? b.left + c.w * 1.5 + c.gap : b.left + (c.w + c.gap) * 1.6, y: n ? top + c.h * 1.52 + c.gap : top + c.h * .53, r: n ? Math.min(c.w * .47, c.h * .60) : Math.min(c.w * .50, c.h * .50) };
  };
  let H = null;
  const I = { push: 1, size: 1, y: 0 }, P = { t: 0, v: 0, to: 0, held: false, sq: 0, vsq: 0, hit: 0, shake: 0 };
  const spring = dt => {
    const n = Math.min(4, Math.ceil(dt / .009)), h = dt / n;
    for (let i = 0; i < n; i++) {
      P.v += ((P.to - P.t) * (P.held ? 240 : 130) - P.v * (P.held ? 28 : 13)) * h; P.t += P.v * h;
      if (P.t < 0) { P.vsq += -P.v * .55; P.t = 0; P.v = 0; } // 合起來時撞一下、抖一下
      P.vsq += (-P.sq * 190 - P.vsq * 9) * h; P.sq += P.vsq * h;
    }
    if (Math.abs(P.t - P.to) + Math.abs(P.v) < .002) { P.t = P.to; P.v = 0; } if (Math.abs(P.sq) + Math.abs(P.vsq) < .003) P.sq = P.vsq = 0;
  };

  /* ---- 畫布 ---- */
  let W = 0, Hh = 0, k = 1;
  const resize = () => { W = window.innerWidth; Hh = stage.clientHeight || window.innerHeight; k = Math.max(1, Math.min(window.devicePixelRatio || 1, 1920 / Math.max(W, Hh))); stage.width = Math.round(W * k); stage.height = Math.round(Hh * k); Shot.dirty = true; };
  const cover = (im, dy) => { const s = Math.max(W / im.width, Hh / im.height) * 1.012, w = im.width * s, h = im.height * s, n = small(); g.drawImage(im, (W - w) * (n ? .5 : .7), (Hh - h) * (n ? .35 : .55) + dy, w, h); };
  /* 換場：下一個畫面從麻糬形狀的洞裡長出來 */
  const blob = (x, y, r) => { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = Math.pow(Math.pow(Math.abs(c), 2.5) + Math.pow(Math.abs(s) / .8, 2.5), -.4); g[i ? 'lineTo' : 'moveTo'](x + c * e * r, y + s * e * r); } g.closePath(); };
  let hero = null, shots = [];
  const drawStep = (i, dy) => {
    const t = SHOP.steps[i], im = shots[i].image; g.fillStyle = t.bg; g.fillRect(0, 0, W, Hh); if (im) cover(im, dy);
    // 文字那一側疊一層底色，確保讀得清楚
    const n = small(), q = n ? g.createLinearGradient(0, Hh, 0, Hh * .42) : g.createLinearGradient(0, 0, W * .5, 0); q.addColorStop(0, rgba(t.bg, .92)); q.addColorStop(.55, rgba(t.bg, .62)); q.addColorStop(1, rgba(t.bg, 0)); g.fillStyle = q; g.fillRect(0, 0, W, Hh);
  };

  /* V：捲了幾個畫面高。0–1 離開首屏，之後每步一個畫面高 */
  const V = { v: 0 }, END = 1 + N + .6; let stepNow = -2, last = '', moving = false;
  const local = (i, v) => clamp(0, 1, (v - 1 - i) / .86);
  const frameOf = (i, v) => {
    const p = local(i, v), c = SHOP.steps[i].count - 1;
    if (SHOP.steps[i].id !== 'pound') return p * c;
    const up = .5 + .5 * Math.cos(clamp(0, 1, (p - .12) / .8) * Math.PI * 6); // 捲過去剛好搗三下
    return up * (1 - P.hit) * c;
  };
  const render = (time, dtMs) => {
    if (document.hidden || !H) return;
    spring(Math.min(dtMs, 50) / 1000);
    const v = V.v, live = root.classList.contains('live');
    const r = H.r * I.size, w = r / BUN.r, hy = H.y - (live ? v * window.innerHeight : 0) + I.y, inHero = hy > -r * 2;
    const hx = H.x - (small() ? Math.max(0, H.x + (BUN.r + BUN.gap) * w - W + 6) * P.t : 0); // 手機拉開時往左讓，兩半都留在畫面裡
    if (inHero) { title.draw([{ x: hx, y: hy, r, wide: 1 + P.t * BUN.gap / BUN.r }], I.push); hero && hero.seek(P.t * (SHOP.hero.count - 1)); }
    if (live) foot.style.opacity = clamp(0, 1, 1 - (v - .16) / .16), foot.style.visibility = v > .32 ? 'hidden' : '';
    const cur = clamp(0, N - 1, Math.floor(v - 1)); // 畫面底層是哪一步
    const T = .30, base = v < 1 ? -1 : cur, grow = v < 1 ? clamp(0, 1, (v - .34) / .6) : cur + 1 < N ? clamp(0, 1, (v - (cur + 2 - T)) / T) : 0, next = v < 1 ? 0 : cur + 1;
    if (live) shots.forEach((s, i) => { if (i === base || (i === next && v > next + .1)) { s.wake(); s.seek(frameOf(i, v)); } else s.sleep(); });
    const key = [v, P.t, P.sq, P.hit, P.shake, I.size, I.y, W, Hh].map(n => n.toFixed(4)).join();
    if (key === last && !Shot.dirty) return; last = key; Shot.dirty = false;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, Hh); const dy = P.shake * 9;
    if (live && base >= 0) drawStep(base, dy);
    else if (inHero && hero && hero.image) { const im = hero.image, h = w * im.height / im.width, sx = 1 + P.sq * .5, sy = 1 - P.sq, floor = hy + r * .72; g.save(); g.translate(hx, floor); g.scale(sx, sy); g.drawImage(im, -w * BUN.cx, -h * BUN.cy - r * .72, w, h); g.restore(); }
    if (live && grow > 0 && next < N) { const e = grow * grow * (3 - 2 * grow), n = small(), x = W * (n ? .5 : .68), y = Hh * (n ? .34 : .55); g.save(); blob(x, y, e * Math.hypot(W, Hh) * 1.05); g.clip(); drawStep(next, dy); g.restore(); }
    stage.style.transform = live && v > END ? `translateY(${-(v - END) * window.innerHeight}px)` : ''; stage.style.visibility = live && v > END + 1.05 ? 'hidden' : '';
    const pound = stepNow === 2, gw = pound ? (small() ? W * .8 : W * .5) : r * 2.3, gh = pound ? Hh * (small() ? .4 : .8) : r * 1.7, gx = pound ? W * (small() ? .5 : .7) : H.x, gy = pound ? Hh * (small() ? .34 : .55) : hy;
    const use = pound || (stepNow < -1 && v < .5); grab.style.cssText = `width:${gw}px;height:${gh}px;transform:translate(${gx - gw / 2}px,${gy - gh / 2}px);${use ? '' : 'visibility:hidden'}`; grab.classList.toggle('pull', !pound);
  };

  /* ---- 手：首屏左右拉開，搗打那步點一下搗一下 ---- */
  let start = null, pounds = 0;
  const poke = () => {
    if (stepNow === 2) {
      gsap.killTweensOf(P, 'hit,shake'); gsap.timeline().to(P, { hit: 1, duration: .12, ease: 'power3.in', onComplete: () => { Sound.pound(); P.shake = 1; gsap.to(P, { shake: 0, duration: .5, ease: 'elastic.out(1.4,.3)' }); } }).to(P, { hit: 0, duration: .42, ease: 'power2.out' }, .16);
      const left = SHOP.poundGoal - ++pounds; count.textContent = left > 0 ? `你搗了 ${pounds} 下，還差 ${left} 下` : `搗滿 ${SHOP.poundGoal} 下，可以上班了`;
    } else { P.vsq += 2.6; Sound.squish(); }
  };
  const pulled = () => { if (hint) gsap.to(hint, { autoAlpha: 0, duration: .3 }); };
  grab.addEventListener('pointerdown', e => { if (e.button) return; start = { x: e.clientX, side: e.clientX < H.x ? -1 : 1, far: 0 }; grab.setPointerCapture(e.pointerId); if (stepNow !== 2) { P.held = true; gsap.killTweensOf(P, 'to'); } });
  grab.addEventListener('pointermove', e => { if (!start || !P.held) return; const d = (e.clientX - start.x) * start.side / (H.r * 1.15); start.far = Math.max(start.far, Math.abs(d)); P.to = clamp(0, 1, 1.15 * (1 - Math.exp(-Math.max(0, d) * 1.7))); if (P.to > .3) pulled(); }); // 往外拉才會開，越拉越緊
  const drop = () => { if (!start) return; const tap = start.far < .06; if (P.held && !tap) Sound.release(); P.held = false; P.to = 0; start = null; if (tap) poke(); };
  grab.addEventListener('pointerup', drop); grab.addEventListener('pointercancel', () => { P.held = false; P.to = 0; start = null; });
  grab.addEventListener('click', e => { if (e.detail) return; if (stepNow === 2) return poke(); pulled(); gsap.killTweensOf(P, 'to'); gsap.timeline().set(P, { to: 1 }).set(P, { to: 0 }, 1.3); }); // 鍵盤：拉開再放回

  const sound = $('.sound'); sound.hidden = false;
  sound.addEventListener('click', () => { const on = Sound.toggle(); sound.textContent = on ? '關聲音' : '開聲音'; sound.setAttribute('aria-pressed', on); });

  /* ---- 步驟文字：到了就換，不跟著捲動慢慢淡 ---- */
  const steps = $$('.step'), head = $('.make-h'), names = steps.map(s => $('h3', s).textContent);
  steps.forEach(s => { const h = $('h3', s); h.setAttribute('aria-label', h.textContent); h.innerHTML = [...h.textContent].map(c => `<span aria-hidden="true">${c}</span>`).join(''); });
  const show = i => {
    if (i === stepNow) return; const old = [head, ...steps][stepNow + 1]; stepNow = i; Shot.focus = Math.max(0, Math.min(N, i + 1)); Shot.pump(); const all = [head, ...steps], next = all[i + 1]; last = '';
    all.forEach(e => { if (e !== next && e !== old) { gsap.killTweensOf(e); gsap.set(e, { autoAlpha: 0 }); } });
    if (old && old !== next) gsap.to(old, { autoAlpha: 0, duration: .16, overwrite: true });
    if (next) { gsap.to(next, { autoAlpha: 1, duration: .2, delay: .08, overwrite: true }); const ch = $$('h3 span', next); if (ch.length) gsap.fromTo(ch, { scaleY: .25, scaleX: 1.35 }, { scaleY: 1, scaleX: 1, duration: 1.1, ease: 'elastic.out(1,.42)', stagger: .07, delay: .06, overwrite: true }); }
    $$('button', rail).forEach((b, n) => n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    gsap.to(rail, { autoAlpha: i >= 0 ? 1 : 0, duration: .3, overwrite: true }); count.hidden = i !== 2; $('.grab-label').textContent = i === 2 ? '搗一下' : '拉開麻糬';
    tone(i >= N ? SHOP.end : i >= 0 ? SHOP.steps[i] : i === -1 ? SHOP.steps[0] : SHOP.hero);
  };

  /* 網頁字體的樣式表很大，等首圖和各步驟的代表圖到了才載，慢速網路才不會卡住畫面 */
  const fonts = () => { const l = document.getElementById('fonts'); if (l && l.dataset.href) { l.href = l.dataset.href; l.rel = 'stylesheet'; l.dataset.href = ''; } };
  /* ---- 兩種模式 ---- */
  const mm = gsap.matchMedia();
  mm.add({ live: '(prefers-reduced-motion: no-preference)', calm: '(prefers-reduced-motion: reduce)', narrow: NARROW }, ctx => {
    const { live, narrow } = ctx.conditions, side = narrow ? 'm' : 'd'; let gone = false;
    root.classList.toggle('live', live); resize(); title.layout(); H = pose(); tone(SHOP.hero);
    if (!live) { document.querySelectorAll('img[data-src]').forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); }); fonts(); H.r *= .98; title.draw([{ x: H.x, y: H.y - window.scrollY, r: H.r }], 1); const w = H.r / BUN.r; $('.still').style.cssText = `width:${w}px;left:${H.x - w * BUN.cx}px;top:${H.y - w * .625 * BUN.cy}px`; return; }
    $('.still').style.cssText = '';
    hero = new Shot(`frames/tear-${side}`, SHOP.hero.count, 0); hero.wake(); shots = SHOP.steps.map((s, i) => new Shot(`frames/${s.id}-${side}`, s.count, i + 1)); shots.forEach(s => s.sleep());
    // 先要每一段的小代表圖（首屏最先），再開始抓連續畫面；順序由 shots.js 依目前捲到哪裡決定
    const seen = () => root.classList.add('ready'); setTimeout(fonts, 4000);
    hero.poster(`frames/poster/tear-${side}.webp`, seen).then(() => Promise.all(shots.map(s => s.poster(`frames/poster/${s.dir.slice(7)}.webp`)))).then(() => { fonts(); if (gone) return; hero.load(seen); shots.forEach(s => s.load()); });

    let intro = null; grab.hidden = false; stepNow = -3; gsap.set([head, rail, ...steps], { autoAlpha: 0 });
    if (window.scrollY < 10) {
      const y0 = -(H.y + H.r * 1.6); Object.assign(I, { y: y0, push: 0 });
      intro = gsap.timeline({ delay: .25 }).to(I, { y: 0, duration: .5, ease: 'power2.in' }).add(() => { P.vsq += 5.2; Sound.squish(); }).to(I, { push: 1, duration: 1.4, ease: 'elastic.out(1,.42)' }, .47)
        .set(P, { to: .42 }, 2.3).set(P, { to: 0 }, 3.05); // 自己先拉開一點，讓人知道可以拉
      const skip = () => { if (intro) { intro.kill(); intro = null; Object.assign(I, { y: 0, push: 1 }); if (!P.held) P.to = 0; } };
      ['scroll', 'wheel', 'pointerdown', 'keydown'].forEach(n => window.addEventListener(n, skip, { once: true, passive: true }));
    }
    const vh = () => window.innerHeight, pin = () => $('.make').offsetTop;
    const scrollV = () => window.scrollY / vh();
    const sm = gsap.quickTo(V, 'v', { duration: .45, ease: 'power3' });
    const read = () => { const v = scrollV(); sm(v); show(v < .62 ? -2 : v < 1.12 ? -1 : v >= END ? (v > END + .6 ? N : N - 1) : Math.min(N - 1, Math.floor(v - 1 + .14))); };
    const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: read, onRefresh: read }); V.v = scrollV(); read();
    rail.hidden = false; rail.innerHTML = ''; names.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => window.scrollTo({ top: vh() * (1 + i + [.5, .5, .06, .5, .5][i]), behavior: 'smooth' }); rail.append(b); });
    $$('button', rail).forEach((b, n) => { if (n === stepNow) b.setAttribute('aria-current', 'step'); });
    gsap.ticker.add(render);
    return () => { gone = true; gsap.ticker.remove(render); st.kill(); if (intro) intro.kill(); gsap.killTweensOf(V); [hero, ...shots].forEach(s => s.drop()); Object.assign(I, { push: 1, size: 1, y: 0 }); root.classList.remove('live'); rail.hidden = grab.hidden = true; stage.style.transform = ''; foot.style.cssText = ''; gsap.set([head, ...steps], { clearProps: 'all' }); };
  });

  let rw = window.innerWidth;
  window.addEventListener('resize', () => {
    resize(); last = ''; if (window.innerWidth === rw && root.classList.contains('live') && small()) return; // 手機網址列收合不重排
    rw = window.innerWidth; title.layout(); H = pose(); if (!root.classList.contains('live')) { const w = H.r / BUN.r; title.draw([{ x: H.x, y: H.y - window.scrollY, r: H.r }], 1); $('.still').style.cssText = `width:${w}px;left:${H.x - w * BUN.cx}px;top:${H.y - w * .625 * BUN.cy}px`; }
  });
  document.addEventListener('visibilitychange', () => { last = ''; });
  window.__mochi = { V, I, P, get shots() { return shots; }, get hero() { return hero; }, get step() { return stepNow; } }; // 供檢查與調校
})();
