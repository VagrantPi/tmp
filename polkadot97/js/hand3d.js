/* 立體的手。蓋在原本的手上面；原本的 .fg 按鈕留著負責點選、鍵盤和報讀，這裡只把它們移到立體手指的位置。
   載不到、不支援或中途當掉都會回到原本的手。手型改 tools/hand.mjs。 */
import * as T from '../vendor/three.js?v=4290fcad';
const V = new URL(import.meta.url).search, still = matchMedia('(prefers-reduced-motion: reduce)'), TURN = .44;   // 最多轉約 25 度

async function model() {
  const res = await fetch(`models/hand.bin${V}`); if (!res.ok) throw Error(`hand.bin ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), d = new DataView(buf), N = d.getUint32(0, true), M = d.getUint32(4, true), O = 328, f = new Float32Array(buf, 8, 80);
  const F = [0, 1, 2, 3, 4].map(i => [0, 1, 2, 3].map(j => [...f.slice((i * 4 + j) * 4, (i * 4 + j) * 4 + 4)]));
  return { buf, d, N, M, O, F };
}
const at = f => new T.Vector3(f[0], f[1], f[2]);

function skin({ d, N, M, O, F }) {
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), idx = new Uint16Array(M), c = new T.Color(), base = new T.Color('#fad6c3'), pink = new T.Color('#f0a493'), deep = new T.Color('#d98f78');
  for (let q = 0, v = 0; q < 3; q++) for (let i = 0; i < N; i++) { v = (v + d.getInt16(O + (q * N + i) * 2, true)) << 16 >> 16; pos[i * 3 + q] = v / 500; nor[i * 3 + q] = d.getInt8(O + N * (6 + q) + i) / 100; }
  for (let i = 0, v = 0; i < M; i++) idx[i] = v = (v + d.getUint16(O + N * 12 + i * 2, true)) & 65535;
  const len = F.map(f => [0, 1, 2].map(k => { let s = 0; for (let j = k; j < 3; j++) s += at(f[j]).distanceTo(at(f[j + 1])); return s; })), lift = F.map(() => []);
  for (let i = 0; i < N; i++) {
    const b = d.getUint8(O + N * 9 + i), f = b >> 5, ao = (b & 31) / 31, s = d.getUint16(O + N * 10 + i * 2, true) / 100, g = (a, w) => Math.exp(-(((s - a) / w) ** 2));
    c.copy(base).lerp(pink, Math.min(.7, .5 * g(-.2, .8) + .2 * g(len[f][2], .3) + .22 * g(len[f][1], .4) + .12 * g(len[f][0], .7))).lerp(deep, (1 - ao) * .75).toArray(col, i * 3);
    const w = Math.min(1, Math.max(0, 1 - s / (len[f][1] + .4))); if (w) lift[f].push([i, w * w * (3 - 2 * w)]);
  }
  return { pos, nor, col, idx, lift };
}

/* 一片甲的曲面。u 左右、v 上下；立體熊的圖比甲片大，耳朵會凸出去 */
function plate(R, bear) {
  const half = R * .77, len = half * 2.8, end = R * .84, [u0, u1, v0, v1] = bear ? [-1.126, 1.284, 1.034 - 1.205 * 266 / 212 / 1.4, 1.034] : [-1, 1, 0, 1], X = 18, Y = 14, P = [], U = [], I = [];
  for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) {
    const u = u0 + (u1 - u0) * i / X, v = v0 + (v1 - v0) * j / Y, t = Math.min(.95, Math.abs(u) * .8);
    P.push(u * half, (v - .5) * len, R / 1.04 * (Math.sqrt(1 - t * t) * .8 + .2) + .1 - .19 * Math.max(0, v - .35) ** 2 + (bear ? .05 : 0)); U.push(i / X, j / Y);
    if (i < X && j < Y) { const o = j * (X + 1) + i; I.push(o, o + 1, o + X + 2, o, o + X + 2, o + X + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return { g, mid: end - len / 2 };
}
/* 甲片貼在皮膚上的陰影 */
function shadow(R) {
  const half = R * .77, len = half * 2.8, S = 12, P = [], U = [], I = [];
  for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) { const x = (i / S * 2 - 1) * 1.28 * half; P.push(x, (-.67 + 1.05 * j / S) * len, Math.sqrt(Math.max(0, R * R - x * x)) / 1.04 + .03); U.push(i / S, j / S); if (i < S && j < S) { const o = j * (S + 1) + i; I.push(o, o + 1, o + S + 2, o, o + S + 2, o + S + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function shade() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d'); x.shadowColor = '#a8553f'; x.shadowBlur = 16; x.shadowOffsetY = 400; x.fillStyle = '#000'; x.beginPath(); x.roundRect(17, 24 - 400, 94, 120, 40); x.fill();
  x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#0000'); g.addColorStop(.45, '#000a'); g.addColorStop(1, '#000a'); x.fillStyle = g; x.shadowColor = 'transparent'; x.fillRect(0, 0, 128, 160);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export async function create({ hands, fgs, src, onfail }) {
  const canvas = document.createElement('canvas'); canvas.className = 'c3d'; canvas.setAttribute('aria-hidden', 'true');
  const test = new URLSearchParams(location.search).get('3d') === '1';                       // 測試用的瀏覽器沒有顯示卡，加 ?3d=1 才會開
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !test }); if (!context) throw Error('這台不支援');
  const gl = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true }); gl.toneMapping = T.NoToneMapping; gl.setScissorTest(true);
  let on = false, dead = false, seen = true, raf = 0, drag = null, moved = false, yaw = 0, vy = 0, last = 0, cells = [];
  const off = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); hands.classList.remove('on3d', 'turning'); canvas.remove(); fgs.forEach(b => { b.style.left = b.style.top = b.style.width = b.style.height = ''; }); ro.disconnect(); io.disconnect(); gl.dispose(); onfail?.(); };
  const ro = new ResizeObserver(() => { size(); draw(); }), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
  canvas.addEventListener('webglcontextlost', off);

  const scene = new T.Scene(), pm = new T.PMREMGenerator(gl), room = new T.RoomEnvironment(); scene.environment = pm.fromScene(room, .04).texture; scene.environmentIntensity = .36; room.dispose(); pm.dispose();
  scene.add(new T.HemisphereLight('#fff6ef', '#eebfae', 1.42)); const sun = new T.DirectionalLight('#fff', 1.02); sun.position.set(-4, 7, 9); scene.add(sun);
  const m = await model(), sk = skin(m), skinMat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .62, sheen: .4, sheenColor: '#ffb9a0', sheenRoughness: .5 }), dark = new T.MeshBasicMaterial({ map: shade(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: T.DoubleSide });
  const tips = [], rigs = [0, 1].map(side => {
    const g = new T.BufferGeometry(), pos = new T.BufferAttribute(sk.pos.slice(), 3); g.setAttribute('position', pos); g.setAttribute('normal', new T.BufferAttribute(sk.nor, 3)); g.setAttribute('color', new T.BufferAttribute(sk.col, 3)); g.setIndex(new T.BufferAttribute(sk.idx, 1));
    const root = new T.Group(), flip = new T.Group(); flip.scale.x = side ? -1 : 1; root.add(flip); flip.add(new T.Mesh(g, skinMat)); scene.add(root);
    m.F.forEach((f, k) => {
      const end = at(f[3]), A = end.clone().sub(at(f[2])).normalize(), n = new T.Vector3(0, 0, 1).addScaledVector(A, -A.z).normalize(), s = A.clone().cross(n), R = f[3][3], flat = plate(R), bear = plate(R, true), hold = new T.Group(), home = end.clone().addScaledVector(A, flat.mid);
      hold.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(s, A, n)); hold.position.copy(home); const sh = new T.Mesh(shadow(R), dark); hold.add(sh);
      const mat = new T.MeshPhysicalMaterial({ transparent: true, alphaTest: .3, roughness: .45, clearcoat: .5, clearcoatRoughness: .14, envMapIntensity: .6, side: T.DoubleSide }), mesh = new T.Mesh(flat.g, mat); mesh.visible = false; if (side) mesh.scale.x = -1; hold.add(mesh); flip.add(hold);   // 右手是鏡射的，圖案要翻回來
      tips[side ? 9 - k : k] = { side, k, f, A, R, home, hold, mesh, mat, flat: flat.g, bear: bear.g, pos, lift: 0, pop: 1, vp: 0, up: 0, id: null, turn: 0 };
    });
    return root;
  });
  const cam = new T.PerspectiveCamera(14, 1, 1, 200), TOP = 7.42, MID = .24;

  /* 圖：先放簡圖，清楚的到了再換 */
  const cache = new Map(), img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }), tex = i => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const full = id => { if (!cache.has(id)) cache.set(id, img(src(id)).then(async i => { await i.decode?.().catch(() => {}); return tex(i); }).catch(e => { cache.delete(id); throw e; })); return cache.get(id); };
  const all = (getComputedStyle(hands).getPropertyValue('--all').match(/url\(["']?(.*?)["']?\)/) || [])[1]; let sheet = null; const rough = async b => { const n = +b.firstElementChild.style.getPropertyValue('--i'); if (n < 0 || !all) return null; const i = await (sheet ||= img(all)), w = i.naturalWidth / 45, c = document.createElement('canvas'); c.width = 90; c.height = 126; c.getContext('2d').drawImage(i, n * w, 0, w, i.naturalHeight, 0, 0, 90, 126); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  async function wear(i, id) {
    const t = tips[i], turn = ++t.turn; t.id = id; let good = false;
    const show = x => { if (t.turn !== turn || dead || !x) return; if (t.temp) { t.temp.dispose(); t.temp = null; } t.mesh.geometry = id === 'bear' ? t.bear : t.flat; const first = !t.mat.map; t.mat.map = x; if (first) t.mat.needsUpdate = true; t.mesh.visible = true; if (!good) t.temp = x; wake(); };
    const a = full(id).then(x => { good = true; show(x); }); const quick = setTimeout(() => { rough(fgs[i]).then(x => { if (good || t.turn !== turn) x?.dispose(); else show(x); }).catch(() => {}); }, 60);
    await a.catch(() => {}); if (good) clearTimeout(quick);
  }

  function size() {
    const box = hands.getBoundingClientRect(); if (!box.width) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(box.width, box.height);
    cells = [...hands.querySelectorAll('.hand')].map((e, side) => { const r = e.getBoundingClientRect(), u = Math.min(r.width / 12, (r.height - 26) / 5.1), h = r.height / u; return { x: r.left - box.left, y: box.height - (r.bottom - box.top), w: r.width, h: r.height, u, vh: h, cx: side ? -MID : MID, cy: TOP + 25 / u - h / 2 }; });
    fgs.forEach((b, i) => { const t = tips[i], c = cells[t.side], s = t.side ? -1 : 1, px = x => c.w / 2 + (x * s - c.cx) * c.u, top = (c.cy + c.vh / 2 - t.f[3][1] - t.R) * c.u, mid = (px(t.f[3][0]) + px(t.home.x)) / 2, w = Math.max(t.R * 2.12 * c.u, 40); Object.assign(b.style, { left: `${mid - w / 2}px`, top: `${top}px`, width: `${w}px`, height: `${Math.min(c.h - top, Math.max(44, 4.2 * c.u))}px` }); });
  }
  function draw() {
    if (dead || !cells.length) return;
    cells.forEach((c, side) => {
      rigs.forEach((r, i) => { r.visible = i === side; }); const r = rigs[side]; r.rotation.y = yaw; r.position.x = c.cx * (1 - Math.cos(yaw)); r.position.z = c.cx * Math.sin(yaw);
      cam.aspect = c.w / c.h; cam.position.set(c.cx, c.cy, c.vh / 2 / Math.tan(7 * Math.PI / 180)); cam.updateProjectionMatrix(); gl.setViewport(c.x, c.y, c.w, c.h); gl.setScissor(c.x, c.y, c.w, c.h); gl.render(scene, cam);
    });
  }
  function bend(t) { const a = t.pos.array, d = t.lift * .2; for (const [i, w] of sk.lift[t.k]) { a[i * 3] = sk.pos[i * 3] + t.A.x * d * w; a[i * 3 + 1] = sk.pos[i * 3 + 1] + t.A.y * d * w; a[i * 3 + 2] = sk.pos[i * 3 + 2] + t.A.z * d * w + d * .6 * w; } t.pos.needsUpdate = true; t.hold.position.copy(t.home).addScaledVector(t.A, d); t.hold.position.z += d * .6; }
  function frame(now) {
    raf = 0; if (dead || !seen) return; const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; let busy = !!drag;
    for (const t of tips) {
      const gap = t.up - t.lift; if (Math.abs(gap) > .002) { t.lift = still.matches ? t.up : t.lift + gap * Math.min(1, dt * 16); busy = true; bend(t); } else if (gap) { t.lift = t.up; bend(t); }
      if (t.pop !== 1 || t.vp) { t.vp += ((1 - t.pop) * 420 - t.vp * 20) * dt; t.pop += t.vp * dt; if (Math.abs(1 - t.pop) < .003 && Math.abs(t.vp) < .04) { t.pop = 1; t.vp = 0; } t.hold.scale.setScalar(t.pop); busy = true; }
    }
    if (!drag && (yaw || vy)) { if (still.matches) yaw = vy = 0; else { vy += (-yaw * 130 - vy * 17) * dt; yaw += vy * dt; if (Math.abs(yaw) < .002 && Math.abs(vy) < .01) yaw = vy = 0; } busy = true; }
    if (!drag && !yaw) hands.classList.remove('turning'); draw(); if (busy) wake();
  }
  function wake() { if (!raf && on && seen && !dead) { raf = requestAnimationFrame(frame); } }

  /* 左右拖曳轉動；上下滑留給頁面捲動（touch-action: pan-y） */
  hands.addEventListener('pointerdown', e => { if (dead || e.button) return; moved = false; drag = { id: e.pointerId, x: e.clientX, from: yaw, live: false }; });
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x; if (!drag.live && Math.abs(d) < 7) return; drag.live = moved = true; hands.classList.add('turning'); yaw = Math.max(-TURN, Math.min(TURN, drag.from + d / 260)); vy = 0; wake(); });
  const drop = e => { if (drag && e.pointerId === drag.id) { drag = null; last = performance.now(); wake(); } }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  hands.addEventListener('click', e => { if (moved && !dead && e.detail) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  hands.addEventListener('dragstart', e => e.preventDefault());

  const api = {
    update(hand, at, pop = []) { if (dead) return; hand.forEach((id, i) => { if (tips[i].id !== id) wear(i, id); tips[i].up = i === at ? 1 : 0; if (pop.includes(i) && on && !still.matches) { tips[i].pop = .74; tips[i].vp = 0; } }); last = performance.now(); wake(); },
    async start(hand, at) { tips.forEach((t, i) => { t.up = t.lift = i === at ? 1 : 0; bend(t); }); await Promise.all(hand.map((id, i) => wear(i, id))); if (dead) return; hands.append(canvas); hands.classList.add('on3d'); size(); draw(); on = true; canvas.classList.add('ready3d'); ro.observe(hands); io.observe(hands); api.update(...api.now()); },
    now: () => [hand0(), at0()], get yaw() { return yaw; }, get idle() { return !raf; }, off,
  };
  let hand0 = () => tips.map(t => t.id), at0 = () => tips.findIndex(t => t.up); api.live = (h, a) => { hand0 = h; at0 = a; };
  return api;
}
