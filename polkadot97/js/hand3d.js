/* 立體的手。蓋在原本的手上面；原本的 .fg 按鈕留著負責點選、鍵盤和報讀，這裡只把它們移到立體手指的位置。
   平常手指併攏、放大看指甲；按「張開」看整隻手。手機一次一隻手，平板和電腦兩隻並排。
   載不到、不支援或中途當掉都會回到原本的手。手型改 tools/hand.mjs。 */
import * as T from '../vendor/three.js?v=f85fd750';
import { shape, use } from './nail3d.js?v=f85fd750';
use(T);
const V = new URL(import.meta.url).search, still = matchMedia('(prefers-reduced-motion: reduce)'), one = matchMedia('(max-width:619px)'), TURN = .5, FOV = 8, mix = (a, b, t) => a + (b - a) * t;
/* 鏡頭要看到的範圍（公分）：[左, 右, 下, 上]，左手的方向 */
const VIEW = [[-4.4, 4.5, 7.1, 13.5], [-7, 7.6, -1.4, 13.5]];

async function model() {
  const res = await fetch(`models/hand.bin${V}`); if (!res.ok) throw Error(`hand.bin ${res.status}`);
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), d = new DataView(buf), N = d.getUint32(0, true), M = d.getUint32(4, true), f = new Float32Array(buf, 8, 75); let o = 308;
  const pos = [0, 1].map(() => { const a = new Float32Array(N * 3); for (let q = 0; q < 3; q++) for (let i = 0, v = 0; i < N; i++, o += 2) { v += d.getInt16(o, true); a[i * 3 + q] = v / 250; } return a; });
  const nor = [0, 1].map(() => { const a = new Float32Array(N * 3); for (let q = 0; q < 3; q++) for (let i = 0; i < N; i++) a[i * 3 + q] = d.getInt8(o++) / 100; return a; });
  const pink = new Uint8Array(buf, o, N), dark = [1, 2].map(k => new Uint8Array(buf, o + N * k, N)); o += N * 3; if (o % 2) o++;
  const idx = new Uint16Array(M); for (let i = 0, v = 0; i < M; i++, o += 2) idx[i] = v = (v + d.getUint16(o, true)) & 65535;
  const base = new T.Color('#f4cfbb'), rose = new T.Color('#e99a88'), deep = new T.Color('#c9806a'), c = new T.Color(), col = dark.map(k => { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) c.copy(base).lerp(rose, pink[i] / 255).lerp(deep, Math.min(.8, k[i] / 255 * 1.1)).toArray(a, i * 3); return a; });
  const g = new T.BufferGeometry(), A = a => new T.BufferAttribute(a, 3); g.setAttribute('position', A(pos[0])); g.setAttribute('normal', A(nor[0])); g.setAttribute('color', A(col[0])); g.setIndex(new T.BufferAttribute(idx, 1));
  g.morphAttributes = { position: [A(pos[1])], normal: [A(nor[1])], color: [A(col[1])] };
  return { g, nails: [0, 1, 2, 3, 4].map(k => { const a = f.subarray(k * 15, k * 15 + 15); return { z: a[0], at: [1, 8].map(s => ({ p: new T.Vector3(a[s], a[s + 1], a[s + 2]), q: new T.Quaternion(a[s + 3], a[s + 4], a[s + 5], a[s + 6]) })) }; }) };
}

export async function create({ hands, fgs, src, swap, onfail }) {
  const canvas = document.createElement('canvas'); canvas.className = 'c3d'; canvas.setAttribute('aria-hidden', 'true');
  const test = new URLSearchParams(location.search).get('3d') === '1';                       // 測試用的瀏覽器沒有顯示卡，加 ?3d=1 才會開
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !test }); if (!context) throw Error('這台不支援');
  const m = await model(), gl = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true }); gl.toneMapping = T.NoToneMapping; gl.setScissorTest(true);
  const maker = hands.closest('.maker'), boxes = [...hands.querySelectorAll('.hand')], keys = document.createElement('div'); keys.className = 'keys'; keys.innerHTML = '<button type="button" class="swap"></button><button type="button" class="wide" aria-pressed="false"></button>'; const [flip, fan] = keys.children;
  let on = false, dead = false, seen = true, raf = 0, drag = null, moved = false, yaw = 0, vy = 0, last = 0, cells = [], open = 0, k = 0, side = 0;
  const off = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); hands.classList.remove('on3d', 'turning'); maker.classList.remove('spread'); canvas.remove(); keys.remove(); boxes.forEach(b => b.classList.remove('away')); fgs.forEach(b => { b.style.left = b.style.top = b.style.width = b.style.height = ''; }); ro.disconnect(); io.disconnect(); one.removeEventListener('change', label); gl.dispose(); onfail?.(); };
  const ro = new ResizeObserver(() => { size(); draw(); }), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
  canvas.addEventListener('webglcontextlost', off);

  const scene = new T.Scene(), pm = new T.PMREMGenerator(gl), room = new T.RoomEnvironment(); scene.environment = pm.fromScene(room, .04).texture; scene.environmentIntensity = .3; room.dispose(); pm.dispose();
  scene.add(new T.HemisphereLight('#fffaf6', '#e9b9a6', 1.35)); const sun = new T.DirectionalLight('#fff4ea', 1.35); sun.position.set(-5, 7, 8); scene.add(sun);
  const skin = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .55, sheen: .35, sheenColor: '#ffc4b0', sheenRoughness: .5 }), tips = [], skins = [];
  const rigs = [0, 1].map(s => {
    const root = new T.Group(), body = new T.Group(), mesh = new T.Mesh(m.g, skin); body.scale.x = s ? -1 : 1; mesh.frustumCulled = false; root.add(body); body.add(mesh); scene.add(root); skins.push(mesh);
    m.nails.forEach((n, i) => {
      const hold = new T.Group(), face = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ color: '#e6e6e6', roughness: .42, clearcoat: .6, clearcoatRoughness: .1, envMapIntensity: .7, side: T.DoubleSide })), shell = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ roughness: .5, side: T.DoubleSide }));
      hold.visible = false; hold.add(face, shell); body.add(hold); tips[s ? 9 - i : i] = { side: s, n, hold, face, shell, pop: 1, vp: 0, id: null, turn: 0 };   // 右手是鏡射的，圖案要翻回來
    });
    return root;
  });
  const cam = new T.PerspectiveCamera(FOV, 1, 1, 400);

  /* 圖：清楚的還沒到就先用簡圖 */
  const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }), cache = new Map();
  const made = (x, id) => { const s = shape(x, id, 14, 128), t = new T.Texture(x); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return { ...s, t }; }, full = id => { if (!cache.has(id)) cache.set(id, img(src(id)).then(x => made(x, id)).catch(e => { cache.delete(id); throw e; })); return cache.get(id); };
  const all = (getComputedStyle(hands).getPropertyValue('--all').match(/url\(["']?(.*?)["']?\)/) || [])[1]; let sheet = null;
  const rough = async (b, id) => { const n = +b.firstElementChild.style.getPropertyValue('--i'); if (n < 0 || !all) throw Error('沒有簡圖'); const i = await (sheet ||= img(all)), w = i.naturalWidth / 45, c = document.createElement('canvas'); c.width = 90; c.height = 126; c.getContext('2d').drawImage(i, n * w, 0, w, i.naturalHeight, 0, 0, 90, 126); return made(c, id); };
  async function wear(i, id) {
    const t = tips[i], turn = ++t.turn; t.id = id; let good = false;
    const show = x => { if (t.turn !== turn || dead) return; t.face.geometry = x.face; t.shell.geometry = x.shell; const first = !t.face.material.map; t.face.material.map = x.t; if (first) t.face.material.needsUpdate = true; t.shell.material.color.copy(x.tint); t.hold.visible = true; wake(); };
    const quick = setTimeout(() => { rough(fgs[i], id).then(x => { if (!good) show(x); }).catch(() => {}); }, 80);
    await full(id).then(x => { good = true; clearTimeout(quick); show(x); }).catch(() => {});
  }

  /* 每隻手一格。k：0 併攏、1 張開，中間是動畫 */
  function size() {
    const box = hands.getBoundingClientRect(); if (!box.width) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(box.width, box.height);
    cells = boxes.map((e, s) => { if (one.matches && s !== side) return null; const r = e.getBoundingClientRect(); return { s, x: r.left - box.left, y: box.height - (r.bottom - box.top), w: r.width, h: r.height }; }).filter(Boolean); place();
  }
  function place() {
    const [l, r, b, t] = VIEW[0].map((v, i) => mix(v, VIEW[1][i], k));
    for (const c of cells) { c.u = Math.min((c.w - 8) / (r - l), (c.h - 34) / (t - b)); c.vh = c.h / c.u; c.far = c.vh / 2 / Math.tan(FOV / 360 * Math.PI); c.cx = (l + r) / 2 * (c.s ? -1 : 1); c.cy = Math.max(t + 32 / c.u - c.vh / 2, VIEW[1][2] + c.vh / 2); }
    skins.forEach(s => { s.morphTargetInfluences[0] = k; }); for (const t of tips) { t.hold.position.lerpVectors(t.n.at[0].p, t.n.at[1].p, k); t.hold.quaternion.slerpQuaternions(t.n.at[0].q, t.n.at[1].q, k); }
  }
  /* 按鈕跟著指甲走，讀得到也點得到 */
  function buttons() {
    for (const c of cells) fgs.forEach((b, i) => { const t = tips[i]; if (t.side !== c.s) return; const s = c.s ? -1 : 1, z = t.n.z, p = t.hold.position, a = new T.Vector3(0, 1, 0).applyQuaternion(t.hold.quaternion), near = c.far / (c.far - p.z - z), x = c.w / 2 + (p.x * s - c.cx) * c.u * near, y = c.h / 2 + (c.cy - p.y) * c.u * near, half = Math.max(20, z * (.95 + .6 * Math.abs(a.x)) * c.u), top = y - z * 1.3 * c.u * near; Object.assign(b.style, { left: `${x - half}px`, top: `${top}px`, width: `${half * 2}px`, height: `${Math.max(44, z * 3.6 * c.u)}px` }); });
  }
  function draw() {
    if (dead) return; gl.setScissorTest(false); gl.clear(); gl.setScissorTest(true);
    for (const c of cells) { rigs.forEach((r, i) => { r.visible = i === c.s; }); const r = rigs[c.s]; r.rotation.y = yaw; r.position.set(c.cx * (1 - Math.cos(yaw)), 0, c.cx * Math.sin(yaw)); cam.aspect = c.w / c.h; cam.position.set(c.cx, c.cy, c.far); cam.updateProjectionMatrix(); gl.setViewport(c.x, c.y, c.w, c.h); gl.setScissor(c.x, c.y, c.w, c.h); gl.render(scene, cam); }
  }
  let e = 1, from = 0;                                                                        // 張開的進度
  function frame(now) {
    raf = 0; if (dead || !seen) return; const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; let busy = !!drag;
    if (e < 1) { e = still.matches ? 1 : Math.min(1, e + dt / .45); k = mix(from, open, 1 - (1 - e) ** 3); place(); buttons(); busy = true; }
    for (const t of tips) { if (t.pop !== 1 || t.vp) { t.vp += ((1 - t.pop) * 420 - t.vp * 20) * dt; t.pop += t.vp * dt; if (Math.abs(1 - t.pop) < .003 && Math.abs(t.vp) < .04) { t.pop = 1; t.vp = 0; } busy = true; } const z = t.n.z * t.pop; t.hold.scale.set(t.side ? -z : z, z, z); }
    if (!drag && (yaw || vy)) { if (still.matches) yaw = vy = 0; else { vy += (-yaw * 130 - vy * 17) * dt; yaw += vy * dt; if (Math.abs(yaw) < .002 && Math.abs(vy) < .01) yaw = vy = 0; } busy = true; }
    hands.classList.toggle('turning', e < 1 || !!drag?.live || !!yaw); draw(); if (busy) wake();
  }
  function wake() { if (!raf && on && seen && !dead) raf = requestAnimationFrame(frame); }
  function label() { flip.textContent = side ? '換左手' : '換右手'; fan.textContent = open ? '併攏' : '張開'; fan.setAttribute('aria-label', open ? '併攏，放大看指甲' : '張開，看整隻手'); fan.setAttribute('aria-pressed', !!open); boxes.forEach((b, i) => b.classList.toggle('away', one.matches && i !== side)); if (on) { size(); buttons(); draw(); } }
  one.addEventListener('change', label);
  flip.addEventListener('click', () => swap());
  fan.addEventListener('click', () => { open = open ? 0 : 1; from = k; e = 0; last = performance.now(); maker.classList.toggle('spread', !!open); label(); wake(); });

  /* 左右拖曳轉動；上下滑留給頁面捲動（touch-action: pan-y） */
  hands.addEventListener('pointerdown', v => { if (dead || v.button || v.target.closest('.keys button')) return; moved = false; drag = { id: v.pointerId, x: v.clientX, from: yaw, live: false }; });
  addEventListener('pointermove', v => { if (!drag || v.pointerId !== drag.id) return; const d = v.clientX - drag.x; if (!drag.live && Math.abs(d) < 7) return; drag.live = moved = true; yaw = Math.max(-TURN, Math.min(TURN, drag.from + d / 240)); vy = 0; wake(); });
  const drop = v => { if (drag && v.pointerId === drag.id) { drag = null; last = performance.now(); wake(); } }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  hands.addEventListener('click', v => { if (moved && !dead && v.detail && !v.target.closest('.keys')) { v.stopPropagation(); v.preventDefault(); moved = false; } }, true);
  hands.addEventListener('dragstart', v => v.preventDefault());

  return {
    update(hand, at, pop = []) { if (dead) return; const s = at < 5 ? 0 : 1; hand.forEach((id, i) => { if (tips[i].id !== id) wear(i, id); if (pop.includes(i) && on && !still.matches) { tips[i].pop = .74; tips[i].vp = 0; } }); if (s !== side) { side = s; label(); } last = performance.now(); wake(); },
    async start(now) { const [hand, at] = now(); side = at < 5 ? 0 : 1; await Promise.all(hand.map((id, i) => wear(i, id))); if (dead) return; hands.append(canvas, keys); hands.classList.add('on3d'); on = true; label(); ro.observe(hands); io.observe(hands); this.update(...now()); frame(performance.now()); canvas.classList.add('ready3d'); },
    get state() { return { yaw, open, k, side, idle: !raf }; }, off,
  };
}
