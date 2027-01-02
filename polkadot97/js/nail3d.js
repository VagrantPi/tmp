/* 單片甲片的立體檢視。正面是照片；厚度、背面和凸起的高低是推算的，照片沒拍到。
   輪廓直接從圖的透明邊緣描出來，所以立體熊的耳朵也會跟著凸出去。 */
let T;   /* three.js 由 order.js 載好傳進來，抓失敗時才能換網址重試 */
const HALF = .9, R = 1.07, THICK = .085, still = matchMedia('(prefers-reduced-motion: reduce)');
/* 照片上看得出是凸起來的地方：[x, y, 半寬, 半高, 高度]，位置是圖的比例（左上角是 0） */
const BUMP = { bear: [[.345, .48, .3, .24, .17], [.63, .485, .105, .085, .15], [.84, .215, .125, .1, .13], [.84, .76, .125, .1, .13]], a9: [[.69, .41, .27, .25, .2]], a8: [[.73, .32, .1, .07, .07]] };
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const use = three => { T = three; };
/* 手上的甲片比較小，用少一點的點（ring、seg）就夠；img 也可以是 canvas */
export function shape(img, id, RING = 34, SEG = 128) {
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const px = x.getImageData(0, 0, W, H).data;
  const bear = id === 'bear', k = bear ? 2.41 * HALF / W : 2 * HALF / W, mid = bear ? [1.126 / 2.41 * W, H / 2] : [W / 2, H / 2], alpha = (i, j) => i < 0 || j < 0 || i >= W || j >= H ? 0 : px[((j | 0) * W + (i | 0)) * 4 + 3];
  let rim = Array.from({ length: SEG }, (_, s) => { const a = s / SEG * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a); let r = Math.hypot(W, H) / 2; while (r > 4 && alpha(mid[0] + dx * r, mid[1] + dy * r) < 200) r -= .5; return r - 1.2; });
  for (let n = 0; n < 2; n++) rim = rim.map((r, i) => (rim.at(i - 1) + r * 2 + rim[(i + 1) % SEG]) / 4);
  const high = (u, v) => (BUMP[id] || []).reduce((m, [a, b, w, h, z]) => { const d = ((u - a) / w) ** 2 + ((v - b) / h) ** 2; return d < 1 ? Math.max(m, 0) + z * Math.sqrt(1 - d) * (m ? .7 : 1) : m; }, 0);
  const base = (X, Y) => { const a = Math.min(Math.abs(X), .84); return Math.sqrt(R * R - a * a) - (Math.abs(X) - a) * .35 - .075 * Y * Y; };
  const P = [], U = [], I = [], back = [];
  for (let r = 0; r <= RING; r++) for (let s = 0; s < SEG; s++) {
    const t = Math.sin(r / RING * Math.PI / 2), a = s / SEG * 2 * Math.PI, i = mid[0] + Math.cos(a) * rim[s] * t, j = mid[1] + Math.sin(a) * rim[s] * t, X = (i - mid[0]) * k, Y = (H / 2 - j) * k, e = THICK * (1 - Math.max(0, (t - .86) / .14) ** 2 * .55);   // 邊緣收圓
    P.push(X, Y, base(X, Y) + e + high(i / W, j / H)); U.push(i / W, 1 - j / H); back.push(X, Y, base(X, Y) - .012);
  }
  for (let r = 0; r < RING; r++) for (let s = 0; s < SEG; s++) { const a = r * SEG + s, b = r * SEG + (s + 1) % SEG; I.push(a, b, a + SEG, b, b + SEG, a + SEG); }
  const face = new T.BufferGeometry(); face.setAttribute('position', new T.Float32BufferAttribute(P, 3)); face.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); face.setIndex(I.slice()); face.computeVertexNormals();
  /* 背面和側邊：素色 */
  const Q = back.slice(), N = back.length / 3, B = []; for (let i = 0; i < I.length; i += 3) B.push(I[i], I[i + 2], I[i + 1]);
  const o = RING * SEG; for (let s = 0; s < SEG; s++) Q.push(...P.slice((o + s) * 3, (o + s) * 3 + 3), ...back.slice((o + s) * 3, (o + s) * 3 + 3)); for (let s = 0; s < SEG; s++) { const a = N + s * 2, b = N + (s + 1) % SEG * 2; B.push(a, b, a + 1, b, b + 1, a + 1); }
  const shell = new T.BufferGeometry(); shell.setAttribute('position', new T.Float32BufferAttribute(Q, 3)); shell.setIndex(B); shell.computeVertexNormals();
  let n = 0; const sum = [0, 0, 0]; for (let q = 0; q < px.length; q += 52) if (px[q + 3] > 250) { n++; for (let z = 0; z < 3; z++) sum[z] += px[q + z]; }
  return { face, shell, tint: new T.Color().setRGB(...sum.map(v => v / n / 255), T.SRGBColorSpace).lerp(new T.Color('#fff6ef'), .45).multiplyScalar(.78) };
}

export function createViewer(three, src) {
  use(three);
  const canvas = document.createElement('canvas'); canvas.className = 'v3d'; canvas.tabIndex = 0;
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' }); if (!context) throw Error('這台不支援 3D');
  const gl = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true }); gl.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), pm = new T.PMREMGenerator(gl), room = new T.RoomEnvironment(); scene.environment = pm.fromScene(room, .03).texture; scene.environmentIntensity = .42; room.dispose(); pm.dispose();
  scene.add(new T.HemisphereLight('#ffffff', '#f3ddd2', 1.5)); const sun = new T.DirectionalLight('#fff', 1); sun.position.set(-3, 4, 7); scene.add(sun);
  const cam = new T.PerspectiveCamera(24, 1, .1, 50), spin = new T.Group(), body = new T.Group(); body.position.z = -.82; spin.add(body); scene.add(spin);
  const face = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ color: '#dadada', roughness: .42, clearcoat: .75, clearcoatRoughness: .08, envMapIntensity: .55 })), shell = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ roughness: .5, envMapIntensity: .6, side: T.DoubleSide })); body.add(face, shell);
  let yaw = 0, pitch = 0, vy = 0, vp = 0, zoom = 1, want = 1, raf = 0, last = 0, t0 = 0, sway = true, live = false, turn = 0, gone = false, oncrash = null; const pts = new Map(); let pinch = 0;
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; draw(); }, ro = new ResizeObserver(size);
  function draw() { if (gone) return; spin.rotation.set(pitch, yaw, 0); cam.position.z = Math.max(3.25, 2.5 / Math.min(1, cam.aspect)) / .43 / zoom; cam.updateProjectionMatrix(); gl.render(scene, cam); }
  function frame(now) {
    raf = 0; if (!live || gone) return; const dt = Math.min(.04, (now - last) / 1000 || .016); last = now; let busy = pts.size > 0;
    if (sway) { const t = (now - t0) / 1000; yaw = Math.sin(t * 1.5) * .6 * Math.min(1, t) * Math.max(0, 1 - t / 4.2); pitch = -.12 * Math.sin(Math.min(1, t / 4.2) * Math.PI); if (t > 4.2) { sway = false; yaw = pitch = 0; } busy = true; }   // 打開時自己晃一下，讓人知道可以轉
    else if (!pts.size && (Math.abs(vy) > .02 || Math.abs(vp) > .02)) { yaw += vy * dt; pitch = clamp(pitch + vp * dt, -1.25, 1.25); const k = Math.exp(-dt * 4); vy *= k; vp *= k; busy = true; }
    if (Math.abs(want - zoom) > .004) { zoom += (want - zoom) * Math.min(1, dt * 12); busy = true; } else zoom = want;
    draw(); if (busy) wake();
  }
  const wake = () => { if (!raf && live && !gone) raf = requestAnimationFrame(frame); }, touch = () => { sway = false; };
  const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', e => { touch(); canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp }); vy = vp = 0; if (pts.size === 2) pinch = gap() / want; wake(); });
  canvas.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(8, e.timeStamp - p.t) / 1000; Object.assign(p, { x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (pts.size === 2) want = clamp(gap() / pinch, 1, 1.6); else { const s = .0105 / Math.sqrt(zoom); yaw += dx * s; pitch = clamp(pitch + dy * s, -1.25, 1.25); vy = mix(vy, dx * s / dt, .4); vp = mix(vp, dy * s / dt, .4); } wake(); });
  const up = e => { const p = pts.get(e.pointerId); if (!p) return; if (e.timeStamp - p.t > 90 || still.matches) vy = vp = 0; pts.delete(e.pointerId); last = performance.now(); wake(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); touch(); want = clamp(want * Math.exp(-e.deltaY * .002), 1, 1.6); last = performance.now(); wake(); }, { passive: false });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2] }[e.key]; if (!k) return; e.preventDefault(); touch(); yaw += k[0]; pitch = clamp(pitch + k[1], -1.25, 1.25); wake(); });
  canvas.addEventListener('webglcontextlost', () => { gone = true; cancelAnimationFrame(raf); ro.disconnect(); oncrash?.(); });
  return {
    canvas, get gone() { return gone; }, get pose() { return [yaw, pitch, zoom]; }, set oncrash(f) { oncrash = f; },
    async show(id, calm) {
      const me = ++turn, img = new Image(); img.src = src(id); await img.decode(); if (me !== turn || gone) return false; const s = shape(img, id), map = new T.Texture(img); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.needsUpdate = true;
      face.geometry.dispose(); shell.geometry.dispose(); face.material.map?.dispose(); const first = !face.material.map; face.geometry = s.face; shell.geometry = s.shell; face.material.map = map; if (first) face.material.needsUpdate = true; shell.material.color.copy(s.tint);
      yaw = pitch = vy = vp = 0; want = zoom = 1; sway = !calm && !still.matches; return true;
    },
    start() { live = true; ro.observe(canvas); size(); t0 = last = performance.now(); wake(); }, stop() { live = false; turn++; pts.clear(); cancelAnimationFrame(raf); raf = 0; ro.disconnect(); },
    zoom() { touch(); want = want > 1.2 ? 1 : 1.5; last = performance.now(); wake(); return want > 1; }, pose3(y, p) { touch(); yaw = y; pitch = p; vy = vp = 0; draw(); },
  };
}
