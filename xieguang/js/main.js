import { createRoom } from './room.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, clamp = gsap.utils.clamp, mixCol = gsap.utils.interpolate;
const DAY = STUDIO.day, N = DAY.length, NARROW = '(max-width: 767px), (orientation: portrait)', narrow = () => matchMedia(NARROW).matches;
const lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * k * (k * (k * 6 - 15) + 10);

/* p：第幾個時段（可以有小數）→ 光與鏡頭。鏡頭在每個時段附近會停一下 */
function stateAt(p) {
  const i = clamp(0, N - 2, Math.floor(p)), a = DAY[i], b = DAY[i + 1], k = clamp(0, 1, p - i), e = ease(k), n = q => lerp(a[q], b[q], k), key = narrow() ? 'm' : 'cam';
  return { t: n('t'), az: n('az'), el: n('el'), power: n('power'), open: n('open'), amb: n('amb'), sun: mixCol(a.sun, b.sun, k), sky: mixCol(a.sky, b.sky, k), paper: mixCol(a.paper, b.paper, clamp(0, 1, (k - .3) / .4)),
    pos: a[key][0].map((v, j) => lerp(v, b[key][0][j], e)), at: a[key][1].map((v, j) => lerp(v, b[key][1][j], e)), fov: lerp(a[key][2], b[key][2], e) };
}
const clock = t => { const m = Math.round(t * 12) * 5; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

let room;
try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) throw new Error('使用者要求減少動態'); room = await createRoom($('.stage')); } catch (e) { console.info('改用靜態版面：', e.message); root.classList.add('still'); }
if (room) {
  root.classList.add('live'); room.resize();
  const T = { p: 0, rise: 0, wall: 0, lamp: 0 }, hand = { az: 0, el: 0, vaz: 0, vel: 0, taz: 0, tel: 0, held: false }, clockEl = $('.clock'), rail = $('.rail');
  let stop = -1, lampWanted = true;
  const apply = () => {
    const L = stateAt(T.p); L.az += hand.az; L.el = L.power > 0 ? Math.max(1.5, L.el + hand.el - (1 - T.rise) * 7.2) : L.el; L.power *= T.rise;
    L.amb *= lerp(1, .62, T.wall) * lerp(.3, 1, T.rise);
    L.amb += clamp(0, 1, (L.t - 19) / 1.5) * (1 - T.lamp) * .15;   // 關燈後留一點月光
    room.light(L); room.view(L.pos, L.at, L.fov); clockEl.textContent = clock(L.t);
    const s = clamp(0, N - 1, Math.round(T.p)); if (s !== stop) { stop = s; root.style.setProperty('--ink', DAY[s].ink); root.style.setProperty('--paper', DAY[s].paper); $$('a', rail).forEach((a, i) => i === s ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
    const night = clamp(0, 1, (L.t - 19) / 1.5) * (lampWanted ? 1 : 0); if (Math.abs(night - T.lamp) > .001) { T.lamp = night; room.lampLevel(night); }
  };
  /* 手推太陽：放開後慢慢回到那個時間該在的位置 */
  const spring = dt => { for (const [q, v, to] of [['az', 'vaz', 'taz'], ['el', 'vel', 'tel']]) { hand[v] += ((hand[to] - hand[q]) * (hand.held ? 180 : 26) - hand[v] * (hand.held ? 24 : 7)) * dt; hand[q] += hand[v] * dt; if (!hand.held && Math.abs(hand[q]) + Math.abs(hand[v]) < .002) hand[q] = hand[v] = 0; } };
  let start = null; const pad = $('.stage');
  pad.addEventListener('pointerdown', e => { if (e.button) return; start = { x: e.clientX, y: e.clientY, az: hand.az, el: hand.el }; hand.held = true; pad.setPointerCapture(e.pointerId); root.classList.add('pushed'); });
  pad.addEventListener('pointermove', e => { if (!start) return; hand.taz = clamp(-34, 34, start.az - (e.clientX - start.x) / window.innerWidth * 70); hand.tel = clamp(-4, 9, start.el + (e.clientY - start.y) / window.innerHeight * 22); });
  const drop = () => { start = null; hand.held = false; hand.taz = hand.tel = 0; }; pad.addEventListener('pointerup', drop); pad.addEventListener('pointercancel', drop);
  addEventListener('keydown', e => { if (e.target.closest?.('button,a,input')) return; const d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; if (d) { hand.vaz += d * 60; root.classList.add('pushed'); } });   // 鍵盤左右鍵也能推

  /* 捲動 = 時間。一個畫面高是三小時 */
  const follow = gsap.quickTo(T, 'p', { duration: .7, ease: 'power3' }), read = () => follow(clamp(0, N - 1, window.scrollY / window.innerHeight));
  T.p = clamp(0, N - 1, window.scrollY / window.innerHeight); ScrollTrigger.create({ start: 0, end: 'max', onUpdate: read, onRefresh: read });
  $$('a', rail).forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: i * window.innerHeight, behavior: 'smooth' }); }));

  /* 翻新前後：按住看隔間牆長回來 */
  const hold = $('.before'), wallTo = v => { gsap.to(T, { wall: v, duration: v ? .9 : 1.3, ease: v ? 'power3.out' : 'power2.inOut', onUpdate: () => room.wall(T.wall) }); hold.setAttribute('aria-pressed', !!v); };
  hold.addEventListener('pointerdown', e => { hold.setPointerCapture(e.pointerId); wallTo(1); }); hold.addEventListener('pointerup', () => wallTo(0)); hold.addEventListener('pointercancel', () => wallTo(0));
  hold.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); wallTo(1); } }); hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') wallTo(0); }); hold.addEventListener('blur', () => wallTo(0));
  /* 地板材質 */
  $$('.floors button').forEach(b => b.addEventListener('click', () => { room.floor(b.dataset.floor); $$('.floors button').forEach(o => o.setAttribute('aria-pressed', o === b)); }));
  /* 那盞燈 */
  const sw = $('.switch'); sw.addEventListener('click', () => { lampWanted = !lampWanted; sw.textContent = lampWanted ? '關燈' : '開燈'; gsap.to(T, { lamp: lampWanted ? clamp(0, 1, (stateAt(T.p).t - 19) / 1.5) : 0, duration: .35, onUpdate: () => room.lampLevel(T.lamp) }); });

  gsap.to(T, { rise: 1, duration: 3.4, ease: 'power2.out', delay: .3 });   // 開場：日出，光字從房間深處滑進來
  let last = '';
  gsap.ticker.add((time, dt) => {
    if (document.hidden) return; spring(Math.min(dt, 50) / 1000);
    const key = [T.p, T.rise, T.wall, T.lamp, hand.az, hand.el, innerWidth, innerHeight].map(n => n.toFixed(4)).join(); if (key !== last) { last = key; apply(); }
    room.render();
  });
  addEventListener('resize', () => { room.resize(); last = ''; });
  window.__room = { room, T, hand, stateAt };   // 供檢查與調校
}
