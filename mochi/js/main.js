(function () {
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
  const grab = $('.grab'), ripples = $('.ripples'), count = $('.count'), rail = $('.rail');
  const title = new Title($('.title'), window.TITLE); root.classList.add('art');

  let mochi = null;
  try { mochi = new Mochi($('.stage')); root.classList.add('gl'); } catch (e) { console.info('改用靜態麻糬：', e.message); }

  /* 開場前先量這台裝置算一格最重的畫面要多久，太慢就降解析度 */
  if (mochi) {
    const m = mochi, keep = { ...m.state }, buf = new Uint8Array(4), one = () => { const t = performance.now(); m.render(0); m.gl.readPixels(0, 0, 1, 1, m.gl.RGBA, m.gl.UNSIGNED_BYTE, buf); return performance.now() - t; };
    Object.assign(m.state, { x: m.w / 2, y: m.h / 2, size: Math.min(m.w, m.h) * .235, grain: 1, spread: 1.14 }); one();
    const cost = Math.min(one(), one(), one()); Object.assign(m.state, keep); m.cost = cost;
    if (cost > 11) { m.quality = Math.max(.45, Math.sqrt(11 / cost)); m.resize(); }
  }

  /* ---- 顏色 ---- */
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const tones = SHOP.tones.map(t => ({ bg: rgb(t.bg), ink: rgb(t.ink) })), css = c => `rgb(${c.map(Math.round)})`;
  let toneKey = -1;
  const paint = v => {
    if (v === toneKey) return tone.bg; toneKey = v;
    const i = Math.min(Math.floor(v), tones.length - 2), f = v - i, mix = (a, b, k) => a.map((x, j) => x + (b[j] - x) * k);
    // 文字色在底色換到一半時才切換，避免中途對比不足
    const k = gsap.utils.clamp(0, 1, (f - .42) / .16);
    tone.bg = mix(tones[i].bg, tones[i + 1].bg, f); tone.ink = mix(tones[i].ink, tones[i + 1].ink, k);
    root.style.setProperty('--bg', css(tone.bg)); root.style.setProperty('--ink', css(tone.ink)); return tone.bg;
  };
  const tone = { bg: tones[0].bg, ink: tones[0].ink };

  /* S：捲動控制的姿勢（位置以畫面比例表示，縮放視窗也不會跑掉）；I：開場；P：手的力道 */
  const small = () => matchMedia(NARROW).matches;
  const S = { x: 0, y: 0, size: 0, tone: 0, flat: 1, grain: 0, spread: 1, mallet: 6, stick: 0, wrap: -1, fill: 3.6, powder: 0, steam: 0, fall: 0, water: 0, tilt: .42 };
  const I = { grain: 0, spread: 1, push: 1, size: 1 };
  const P = { dx: 0, dy: 0, vx: 0, vy: 0, tx: 0, ty: 0, held: false, sq: 0, vsq: 0, hit: 0 };
  const px = () => { const m = Math.min(window.innerWidth, window.innerHeight); return { x: S.x * window.innerWidth, y: S.y * window.innerHeight, size: S.size * (small() ? window.innerWidth : m) * I.size }; };
  /* 首屏位置跟著店名的格子走 */
  const heroPose = () => {
    const c = title.cell, b = $('.title-art').getBoundingClientRect(), top = b.top + window.scrollY;
    const x = small() ? b.left + c.w * 1.5 + c.gap : b.left + (c.w + c.gap) * 1.97, y = small() ? top + c.h * 1.52 + c.gap : top + c.h * .66;
    return { x: x / window.innerWidth, y: y / window.innerHeight, size: small() ? .205 : Math.min(c.w * .40, c.h * .40) / Math.min(window.innerWidth, window.innerHeight) };
  };

  /* ---- 手感：彈簧 ---- */
  const REACH = 2.5;
  const step = dt => {
    const n = Math.min(4, Math.ceil(dt / .009)), h = dt / n, k = P.held ? 260 : 150, z = P.held ? 26 : 7.5;
    for (let i = 0; i < n; i++) {
      P.vx += ((P.tx - P.dx) * k - P.vx * z) * h; P.vy += ((P.ty - P.dy) * k - P.vy * z) * h; P.dx += P.vx * h; P.dy += P.vy * h;
      P.vsq += (-P.sq * 190 - P.vsq * 9) * h; P.sq += P.vsq * h;
    }
    if (!P.held && Math.abs(P.dx) + Math.abs(P.dy) + Math.abs(P.vx) + Math.abs(P.vy) < .004) P.dx = P.dy = P.vx = P.vy = 0;
    if (Math.abs(P.sq) + Math.abs(P.vsq) < .003) P.sq = P.vsq = 0;
  };

  /* ---- 每一格 ---- */
  let last = '', slow = 0, stepNow = -1;
  const frame = (time, dtMs) => {
    if (!mochi || document.hidden) return;
    step(Math.min(dtMs, 50) / 1000);
    const m = mochi.state, a = px(), hit = P.hit;
    const mallet = S.mallet < 5 ? gsap.utils.interpolate(S.mallet, .46, hit) : S.mallet;
    // 直接從 S 複製，再疊上手的力道
    Object.assign(m, { x: a.x, y: a.y + (S.water ? Math.sin(time * 1.6) * 5 * S.water : 0), size: a.size, dx: P.dx, dy: P.dy, flat: Math.max(.45, S.flat * (1 - P.sq) - hit * .14), grain: Math.max(S.grain, I.grain), spread: Math.max(S.spread, I.spread) + S.water * Math.sin(time * 1.6) * .015,
      mallet, stick: S.stick * (1 - hit), wrap: S.wrap, fill: S.fill, powder: S.powder, steam: S.steam, fall: S.fall, tilt: S.tilt, bg: paint(S.tone).map(v => v / 255), shadow: SHOP.shadow, powderCol: SHOP.powder, fillCol: SHOP.filling, alpha: a.y < -a.size * 2 ? 0 : 1 });
    const L = Math.hypot(P.dx, P.dy), blobs = [{ x: a.x, y: a.y, r: a.size * (1 - .05 * L) * I.push }];
    if (L > .3) blobs.push({ x: a.x + P.dx * a.size, y: a.y - P.dy * a.size, r: a.size * .46 * Math.min(1, (L - .3) * 1.6) });
    title.draw(blobs, I.push);
    // 沒有變化就不重畫，省電
    const moving = S.steam > .01 || S.fall > .01 || S.water > .01, key = moving ? '' : [m.x, m.y, m.size, m.dx, m.dy, m.flat, m.grain, m.spread, m.mallet, m.stick, m.wrap, m.fill, m.powder, m.tilt, S.tone].map(v => v.toFixed(4)).join();
    if (moving || key !== last) {
      mochi.render(time % 600); last = key;
      // 連續掉格才降解析度
      if (dtMs < 95) slow = dtMs > 24 ? slow + 1 : Math.max(0, slow - .5);
      if (slow > 24 && mochi.quality > .45) { mochi.quality *= .8; mochi.resize(); slow = 0; last = ''; }
    }
    const g = a.size * 1.9; grab.style.cssText = `width:${g}px;height:${g * .8}px;transform:translate(${a.x - g / 2}px,${a.y - g * .4}px)`;
    ripples.style.cssText = `width:${a.size * 5}px;opacity:${S.water};transform:translate(${a.x - a.size * 2.5}px,${a.y - a.size * .55}px)`;
  };

  /* ---- 抓、拉、捏 ---- */
  let start = null, pounds = 0;
  const inPound = () => stepNow === 2 && S.mallet < 5;
  const poke = () => {
    if (inPound()) {
      gsap.killTweensOf(P, 'hit'); gsap.timeline().to(P, { hit: 1, duration: .11, ease: 'power3.in', onComplete: () => { Sound.pound(); P.vsq += 1.6; } }).to(P, { hit: 0, duration: .34, ease: 'power2.out' });
      const left = SHOP.poundGoal - ++pounds; count.textContent = left > 0 ? `你搗了 ${pounds} 下，還差 ${left} 下` : `搗滿 ${SHOP.poundGoal} 下，可以上班了`;
    } else { P.vsq += 5.2; Sound.squish(); }
  };
  grab.addEventListener('pointerdown', e => { if (e.button) return; start = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0 }; grab.setPointerCapture(e.pointerId); if (!inPound()) P.held = true; });
  grab.addEventListener('pointermove', e => {
    if (!start || !P.held) return;
    const a = px(), mx = (e.clientX - start.x) / a.size, my = -(e.clientY - start.y) / a.size, d = Math.hypot(mx, my); start.far = Math.max(start.far, d);
    const w = Math.min(1, d * 1.4), gx = mx + (start.x - a.x) / a.size * w, gy = my - (start.y - a.y) / a.size * w, L = Math.hypot(gx, gy) || 1, k = REACH * (1 - Math.exp(-L / REACH)) / L; // 越拉越緊
    P.tx = gx * k; P.ty = Math.max(gy * k, -.55);
  });
  const drop = () => { if (!start) return; const tap = start.far < .08; if (P.held && !tap) Sound.release(); P.held = false; P.tx = P.ty = 0; start = null; if (tap) poke(); };
  grab.addEventListener('pointerup', drop); grab.addEventListener('pointercancel', () => { P.held = false; P.tx = P.ty = 0; start = null; });
  grab.addEventListener('click', e => { if (e.detail === 0) poke(); }); // 鍵盤

  const sound = $('.sound'); sound.hidden = !mochi;
  sound.addEventListener('click', () => { const on = Sound.toggle(); sound.textContent = on ? '關聲音' : '開聲音'; sound.setAttribute('aria-pressed', on); });

  /* ---- 步驟文字：到了就換，不跟著捲動慢慢淡 ---- */
  const steps = $$('.step'), head = $('.make-h'), names = steps.map(s => $('h3', s).textContent);
  steps.forEach(s => { const h = $('h3', s); h.setAttribute('aria-label', h.textContent); h.innerHTML = [...h.textContent].map(c => `<span aria-hidden="true">${c}</span>`).join(''); });
  const show = i => {
    if (i === stepNow) return; const prev = stepNow; stepNow = i;
    const all = [head, ...steps], next = all[i + 1], old = all[prev + 1];
    all.forEach(e => { if (e !== next && e !== old) { gsap.killTweensOf(e); gsap.set(e, { autoAlpha: 0 }); } });
    if (old && old !== next) gsap.to(old, { autoAlpha: 0, duration: .16, overwrite: true });
    if (next) {
      gsap.to(next, { autoAlpha: 1, duration: .2, delay: .08, overwrite: true });
      const ch = $$('h3 span', next); if (ch.length) gsap.fromTo(ch, { scaleY: .25, scaleX: 1.35 }, { scaleY: 1, scaleX: 1, duration: 1.1, ease: 'elastic.out(1,.42)', stagger: .07, delay: .06, overwrite: true });
    }
    $$('button', rail).forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    gsap.to(rail, { autoAlpha: i >= 0 ? 1 : 0, duration: .3, overwrite: true }); count.hidden = i !== 2; $('.grab-label').textContent = i === 2 ? '搗一下麻糬' : '捏一下麻糬';
  };

  /* ---- 兩種模式 ---- */
  const mm = gsap.matchMedia();
  mm.add({ live: '(prefers-reduced-motion: no-preference)', calm: '(prefers-reduced-motion: reduce)', narrow: NARROW }, ctx => {
    if (!mochi) { title.draw([], 0); return; }
    const { live, narrow } = ctx.conditions; root.classList.toggle('live', live); root.classList.toggle('calm', !live); grab.hidden = false;
    title.layout(); Object.assign(S, heroPose());
    if (!live) { gsap.ticker.add(frame); return () => { gsap.ticker.remove(frame); root.classList.remove('calm'); }; }

    /* 開場：米粒聚成一顆。不擋任何操作，一動就直接完成 */
    let intro = null;
    if (window.scrollY < 10) {
      intro = gsap.timeline().set(I, { grain: 1, spread: 3.1, push: 0, size: .8 }).to(I, { spread: 1, duration: 1.5, ease: 'power3.inOut' }).to(I, { size: 1, duration: .5, ease: 'back.out(2)' }, 1.25)
        .to(I, { grain: 0, duration: .55, ease: 'power2.inOut' }, 1.45).to(I, { push: 1, duration: 1.3, ease: 'elastic.out(1,.45)' }, 1.5).add(() => { P.vsq += 3; }, 1.75);
      const skip = () => intro && intro.progress(1); window.addEventListener('scroll', skip, { once: true, passive: true }); window.addEventListener('wheel', skip, { once: true, passive: true }); window.addEventListener('pointerdown', skip, { once: true }); window.addEventListener('keydown', skip, { once: true });
    }

    /* 一條時間軸管全部姿勢。1 單位 = 捲動 1 個畫面高：0–1 離開首屏，之後每步一段 */
    const at = narrow ? { x: .5, y: .33, size: .27 } : { x: .665, y: .56, size: .235 }, H = () => heroPose();
    const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
    tl.fromTo(S, { x: () => H().x, y: () => H().y, size: () => H().size }, { ...at, duration: .9, ease: 'power1.inOut', immediateRender: false }, 0)
      .fromTo('.hero-foot', { autoAlpha: 1 }, { autoAlpha: 0, duration: .15, immediateRender: false }, .5).to(S, { tone: 1, duration: .4 }, .75).to(S, { grain: 1, duration: .35 }, .8).to(S, { water: 1, spread: 1.14, tilt: .52, duration: .4 }, 1.0)
      // 蒸
      .to(S, { tone: 2, duration: .3 }, 2.1).to(S, { water: 0, spread: 1, tilt: .42, duration: .3 }, 2.05).to(S, { steam: 1, duration: .3 }, 2.2).to(S, { grain: .5, duration: .6 }, 2.4)
      // 搗：三下由捲動帶，其餘交給使用者
      .to(S, { tone: 3, duration: .3 }, 3.05).to(S, { steam: 0, duration: .3 }, 3.0).set(S, { mallet: 4.9 }, 3.0).to(S, { mallet: 1.9, duration: .28, ease: 'power2.out' }, 3.02);
    [3.32, 3.55, 3.78].forEach((t, i) => tl.to(S, { mallet: .46, flat: .82, stick: 0, duration: .06, ease: 'power3.in' }, t).to(S, { grain: [.3, .12, 0][i], duration: .07 }, t).to(S, { mallet: 1.75, stick: .85, flat: .96, duration: .1, ease: 'power2.out' }, t + .065).to(S, { stick: 0, duration: .04 }, t + .155));
    tl.to(S, { mallet: 4.9, duration: .2, ease: 'power2.in' }, 4.0).set(S, { mallet: 6 }, 4.21)
      // 包
      .to(S, { tone: 4, duration: .3 }, 4.05).to(S, { flat: .8, duration: .15 }, 4.08).to(S, { wrap: 0, duration: .25 }, 4.2).to(S, { tilt: .62, size: at.size * .88, duration: .3 }, 4.2)
      .to(S, { fill: 0, duration: .22, ease: 'bounce.out' }, 4.46).to(S, { wrap: 1, duration: .38, ease: 'power1.inOut' }, 4.72).to(S, { flat: 1, duration: .2 }, 4.9).to(S, { tilt: .42, duration: .3 }, 4.8)
      // 裹
      .to(S, { tone: 5, duration: .3 }, 5.12).to(S, { fall: 1, duration: .12 }, 5.25).to(S, { powder: 1, duration: .5, ease: 'none' }, 5.32).to(S, { fall: 0, duration: .14 }, 5.75).to(S, { size: at.size * 1.12, duration: .3, ease: 'back.out(2)' }, 5.85)
      .to(S, { y: at.y - 1.6, duration: 1.6, ease: 'none' }, 6.6).to({}, { duration: .01 }, 8.2);
    const vh = () => $('.make-pin').offsetHeight;
    // 進度 = 捲動距離 / 畫面高，和時間軸單位一致
    const st = ScrollTrigger.create({ start: 0, end: () => vh() * 8.2, animation: tl, scrub: .55, invalidateOnRefresh: true, onRefreshInit: () => title.layout(),
      onUpdate: s => { const v = s.scroll() / vh(); show(v < 1.0 ? (v < .7 ? -2 : -1) : Math.min(4, Math.floor(v - 1.0 + (v > 2.95 ? .0 : 0)))); } });

    rail.hidden = false; rail.innerHTML = ''; names.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => window.scrollTo({ top: vh() * (1 + i + [.45, .55, .3, .6, .62][i]), behavior: 'smooth' }); rail.append(b); });
    gsap.set([head, rail, ...steps], { autoAlpha: 0 }); stepNow = -2;
    const rip = gsap.fromTo('.ripples ellipse', { scale: .9, opacity: .9, svgOrigin: '0 0' }, { scale: 2.5, opacity: 0, duration: 4, ease: 'power1.out', stagger: { each: 1.33, repeat: -1 } });
    gsap.ticker.add(frame);
    return () => { gsap.ticker.remove(frame); st.kill(); rip.kill(); if (intro) intro.kill(); Object.assign(I, { grain: 0, spread: 1, push: 1, size: 1 }); root.classList.remove('live'); rail.hidden = true; stepNow = -2; };
  });

  let rw = window.innerWidth;
  window.addEventListener('resize', () => {
    if (mochi) { mochi.resize(); last = ''; }
    if (window.innerWidth !== rw || !root.classList.contains('live')) { rw = window.innerWidth; title.layout(); if (!root.classList.contains('live')) Object.assign(S, heroPose()); }
    if (!mochi) title.draw([], 0);
  });
  document.addEventListener('visibilitychange', () => { last = ''; });
  $('.stage').addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  window.__mochi = { S, I, P, mochi }; // 供檢查與調校
})();
