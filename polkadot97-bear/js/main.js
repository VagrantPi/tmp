import { Color, DirectionalLight, GLTFLoader, HemisphereLight, Mesh, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, Vector2, WebGLRenderer } from '../vendor/three.min.js';

// 指甲油：[名字, 顏色, 橫式位置（從畫面中心數幾格）, 直式位置（從上緣中間數幾格）]。位置要嘛都是整數、要嘛都是 .5，才會對到底圖的圓點
const POLISH = [
  ['豆沙粉', '#DF9E9D', [-6, -3], [-2, 0]], ['櫻桃紅', '#C8383F', [-5.5, .5], [-1, 0]], ['橘子汽水', '#F08A4B', [-6, 3], [0, 0]],
  ['芥末黃', '#E3B23C', [2.5, -.5], [1, 0]], ['抹茶', '#8DA662', [2, -3], [2, 0]], ['薄荷', '#7CC4B0', [4, -2], [-1.5, .5]],
  ['牛仔藍', '#5B84B1', [5, 0], [-.5, .5]], ['芋頭', '#A48BC0', [6.5, 1.5], [.5, .5]], ['可可', '#7A4B3A', [5.5, 3.5], [1.5, .5]],
];
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)');
const canvas = $('.bear'), now = $('.now'), cheek = new Color(POLISH[0][1]);

function bear(gltf) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true }); renderer.shadowMap.enabled = true;
  const scene = new Scene(), root = gltf.scene, part = n => root.getObjectByName(n), head = part('Head'), eyes = [part('EyeL'), part('EyeR')], paint = part('CheekL').material;
  part('CheekR').material = paint; root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  // 鏡頭跟 tools/bear.py 算靜態圖的鏡頭一樣，換過來才不會跳
  const camera = new PerspectiveCamera(22.62, 1, 1, 30), el = 5 * Math.PI / 180; camera.position.set(0, 1.81 + Math.sin(el) * 11.4, Math.cos(el) * 11.4); camera.lookAt(0, 1.81, 0);
  const sun = new DirectionalLight('#fffaf2', 1.55); sun.position.set(-3, 8, 5.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 7; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.6, bottom: -3.2, near: 1, far: 18 });
  const floor = new Mesh(new PlaneGeometry(9, 9), new ShadowMaterial({ color: '#574D3E', opacity: .2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(root, floor, sun, new HemisphereLight('#ffffff', '#e6dccb', 2.25));

  let yaw = 0, spin = 0, squash = 0, sv = 0, tilt = 0, tv = 0, blink = 0, next = 2, t = 0, last = 0, drag = null;
  const look = { x: 0, y: 0 }, ray = new Raycaster(), at = new Vector2();
  const hit = e => { const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, camera); return ray.intersectObject(root)[0]; };
  const poke = side => { sv -= calm.matches ? 0 : 3.4; tv += calm.matches ? 0 : side * 2.2; blink = .2; };

  canvas.addEventListener('pointerdown', e => { if (e.button || !hit(e)) return; drag = { x: e.clientX, from: e.clientX, id: e.pointerId }; spin = 0; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) { if (!drag) canvas.style.cursor = hit(e) ? 'grab' : 'default'; return; }
    const d = (e.clientX - drag.x) / canvas.clientWidth * 5; drag.x = e.clientX; if (Math.abs(e.clientX - drag.from) > 6) drag.moved = true;
    if (drag.moved) { yaw += d; spin = spin * .6 + d * 60 * .4; }
  });
  const drop = e => { if (drag?.id !== e.pointerId) return; const d = drag; drag = null; canvas.style.cursor = 'grab'; if (!d.moved && e.type === 'pointerup') { const h = hit(e); poke(h && h.point.x > 0 ? -1 : 1); } };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (k) spin = k; else if (e.key === 'Enter' || e.key === ' ') poke(1); else return; e.preventDefault(); });
  addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(), lim = v => Math.max(-1, Math.min(1, v)); look.x = lim((e.clientX - r.left - r.width / 2) / (innerWidth * .45)); look.y = lim((e.clientY - r.top - r.height * .4) / (innerHeight * .5)); });
  document.documentElement.addEventListener('pointerleave', () => { look.x = look.y = 0; });

  const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); };
  canvas.hidden = false; new ResizeObserver(fit).observe(canvas); fit();

  renderer.setAnimationLoop(ms => {   // 分頁藏起來時瀏覽器會自己停
    const dt = Math.min(.033, (ms - last) / 1000 || 0), ease = k => 1 - Math.exp(-k * dt); last = ms; t += dt;
    if (!drag) {   // 放手後先順著轉，再慢慢轉回正面
      const home = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; spin += ((home - yaw) * 9 - spin * 3.2) * dt; yaw += spin * dt;
    }
    sv += (-squash * 190 - sv * 9) * dt; squash += sv * dt; tv += (-tilt * 120 - tv * 7) * dt; tilt += tv * dt;
    const puff = squash + (calm.matches ? 0 : Math.sin(t * 1.9) * .006); root.scale.set(1 - puff * .55, 1 + puff, 1 - puff * .55); root.rotation.set(0, yaw, tilt * .35);
    const away = Math.cos(yaw);   // 轉到背面時不硬扭頭
    head.rotation.y += (look.x * .5 * Math.max(0, away) - head.rotation.y) * ease(6); head.rotation.x += (look.y * .2 * away - head.rotation.x) * ease(6); head.rotation.z = tilt * .6;
    if (!calm.matches && t > next) { blink = .15; next = t + 2.2 + Math.random() * 3.5; }
    blink = Math.max(0, blink - dt); for (const e of eyes) e.scale.y += ((blink ? .12 : 1) - e.scale.y) * ease(45);
    paint.color.lerp(cheek, calm.matches ? 1 : ease(7)); renderer.render(scene, camera);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));
}

function pick([name, color], btn) {
  cheek.set(color); now.style.setProperty('--now', color); now.textContent = name;
  for (const b of $('.polish').children) b.setAttribute('aria-pressed', b === btn);
  const old = document.querySelectorAll('.dots'), fresh = old[0].cloneNode(); fresh.style.setProperty('--dot', color); old[old.length - 1].after(fresh);
  const clear = () => old.forEach(o => o.remove()); if (calm.matches) return clear();
  const r = btn.getBoundingClientRect(), b = document.body.getBoundingClientRect(), p = `${r.left + r.width / 2 - b.left}px ${r.top + r.height / 2 - b.top}px`;
  fresh.animate({ clipPath: [`circle(0 at ${p})`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${p})`] }, { duration: 900, easing: 'cubic-bezier(.3,.1,.3,1)' }).finished.then(clear, () => {});
}

// 3D 出得來才放圓點按鈕；出不來就留著靜態圖
new GLTFLoader().loadAsync('bear.glb').then(gltf => {
  bear(gltf);
  POLISH.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.ariaLabel = b.title = p[0]; b.setAttribute('aria-pressed', !i);
    b.style.cssText = `--p:${p[1]};--x:${p[2][0]};--y:${p[2][1]};--mx:${p[3][0]};--my:${p[3][1]}`; b.onclick = () => pick(p, b); $('.polish').append(b);
  });
  now.style.setProperty('--now', POLISH[0][1]); now.textContent = POLISH[0][0]; for (const s of ['.how', '.now', '.polish']) $(s).hidden = false;
}).catch(e => { canvas.hidden = true; console.warn('3D 打不開，改用靜態圖', e); });
