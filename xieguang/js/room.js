/* 房間：載入模型、陽光穿過窗與捲簾的計算、材質。座標 Y 朝上，窗在 z = -3.2 那面牆。 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const WIN = { z: -3.2, x0: -1.8, x1: 1.8, y0: .25, y1: 2.45 };   // 要和 tools/build_room.py 一致
const NAME = { x0: -1.5, x1: 1.5, lift: .10, h: .34 };            // 捲簾上鏤空的店名：左右範圍、離簾底多高、字高
const f = n => `(${n.toFixed(4)})`;

/* 陽光只會從窗洞進來。每個點沿著太陽方向回推到窗的平面，看那裡是玻璃、窗框、捲簾還是鏤空的字。 */
const GATE = `
uniform vec3 uSunDir; uniform float uOpen; uniform sampler2D uName; varying vec3 vSunWorld;
float sunGate(vec3 p){
  if(uSunDir.z>-.001) return 0.;
  float t=(${f(WIN.z)}-p.z)/uSunDir.z; if(t<0.) return 1.;
  vec2 h=p.xy+uSunDir.xy*t; float s=.004+t*.011;                     // 離窗越遠，邊緣越柔
  float inside=smoothstep(-s,s,min(min(h.x-${f(WIN.x0)},${f(WIN.x1)}-h.x),min(h.y-${f(WIN.y0)},${f(WIN.y1)}-h.y)));
  float zb=${f(WIN.y0)}+uOpen*${f(WIN.y1 - WIN.y0)};                 // 捲簾底緣
  float glass=smoothstep(-s,s,zb-h.y);
  float bars=smoothstep(.0225-s,.0225+s,min(min(abs(h.x+.6),abs(h.x-.6)),abs(h.y-1.75)));
  vec2 uv=vec2((${f(NAME.x1)}-h.x)/${f(NAME.x1 - NAME.x0)},(h.y-zb-${f(NAME.lift)})/${f(NAME.h)});
  float m=texture2D(uName,uv).r*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  float k=clamp(s*3.,.03,.4);
  return inside*mix(smoothstep(.5-k,.5+k,m),bars,glass);
}`;
const hook = 'getDirectionalLightInfo( directionalLight, directLight );';
if (!THREE.ShaderChunk.lights_fragment_begin.includes(hook)) throw new Error('three.js 版本不同，陽光著色器要重新對位');
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(hook, hook + '\n#ifdef USE_SUNGATE\n\tdirectLight.color *= sunGate( vSunWorld );\n#endif');

const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function tex(draw, size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.5, .5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;   // 一張圖代表 2 公尺見方
}
/* 三種地板：顏色貼圖、粗糙度、反彈光的顏色 */
const FLOORS = {
  oak: { rough: .5, tint: '#c9a57c', make: () => tex((g, S) => {
    const rows = 16, h = S / rows;                                     // 木條寬 12.5 公分
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 400;
      while (x < S) {
        const w = 420 + rnd() * 380, l = 63 + rnd() * 7, hue = 29 + rnd() * 5; g.fillStyle = `hsl(${hue},${26 + rnd() * 6}%,${l}%)`; g.fillRect(x, r * h, w, h);
        for (let i = 0; i < 40; i++) { g.strokeStyle = `hsla(${hue},28%,${l - 7 + rnd() * 9}%,${.10 + rnd() * .14})`; g.lineWidth = .6 + rnd() * 1.8; const y = r * h + rnd() * h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * .3, y + (rnd() - .5) * 5, x + w * .7, y + (rnd() - .5) * 5, x + w, y + (rnd() - .5) * 3); g.stroke(); }
        g.fillStyle = 'rgba(70,45,25,.35)'; g.fillRect(x + w - 1.2, r * h, 1.2, h); x += w;
      }
      g.fillStyle = 'rgba(70,45,25,.4)'; g.fillRect(0, r * h, S, 1.2);
    }
  }) },
  terrazzo: { rough: .16, tint: '#cfcac0', make: () => tex((g, S) => {
    g.fillStyle = '#d6d2c9'; g.fillRect(0, 0, S, S); const cols = ['#f1eee6', '#8d8a82', '#b9886a', '#5b6158', '#e2c9a4', '#3c3d3d'];
    for (let i = 0; i < 2600; i++) { const x = rnd() * S, y = rnd() * S, r = 2 + rnd() * rnd() * 15, n = 4 + (rnd() * 3 | 0), a0 = rnd() * 6.3; g.fillStyle = cols[rnd() * cols.length | 0]; for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { g.beginPath(); for (let k = 0; k < n; k++) { const a = a0 + k / n * 6.283, q = r * (.6 + ((k * 37 + i) % 5) * .1); g.lineTo(x + ox + Math.cos(a) * q, y + oy + Math.sin(a) * q); } g.fill(); } }
    g.strokeStyle = 'rgba(160,130,70,.9)'; g.lineWidth = 3; g.strokeRect(0, 0, S, S);    // 銅條分割
  }) },
  concrete: { rough: .34, tint: '#a5a6a4', make: () => tex((g, S) => {
    g.fillStyle = '#9d9e9b'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { const x = rnd() * S, y = rnd() * S, r = 30 + rnd() * 150, q = g.createRadialGradient(x, y, 0, x, y, r), d = rnd() > .5 ? 255 : 40; q.addColorStop(0, `rgba(${d},${d},${d},${.02 + rnd() * .035})`); q.addColorStop(1, `rgba(${d},${d},${d},0)`); g.fillStyle = q; for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); } g.setTransform(1, 0, 0, 1, 0, 0); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? 255 : 0},${rnd() > .5 ? 255 : 0},${rnd() > .5 ? 255 : 0},${rnd() * .05})`; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2); }
  }) },
};

export async function createRoom(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 60), look = new THREE.Vector3();
  const U = { uSunDir: { value: new THREE.Vector3(0, .2, -1) }, uOpen: { value: 0 }, uName: { value: null } };

  const [gltf, name] = await Promise.all([new GLTFLoader().loadAsync('assets/room.glb'), new THREE.TextureLoader().loadAsync('assets/name.png')]);
  name.minFilter = THREE.LinearFilter; name.generateMipmaps = false; U.uName.value = name;

  const mats = new Set(), parts = {}, before = [], after = [];
  gltf.scene.traverse(o => {
    if (!o.isMesh) return; parts[o.name] = o; mats.add(o.material);
    const shell = /^(floor|ceiling|wall_|reveal_|skirt_)/.test(o.name); o.receiveShadow = true; o.castShadow = !shell && !/^(lamp_|bulb_|frame_)/.test(o.name);   // 窗框的影子由陽光著色器算
    if (o.name.startsWith('before_')) { before.push(o); o.visible = false; } else if (o.name.startsWith('after_')) after.push(o);
  });
  for (const m of mats) {
    m.defines = { ...m.defines, USE_SUNGATE: '' }; m.envMapIntensity = 0;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSunWorld;').replace('#include <project_vertex>', '#include <project_vertex>\nvSunWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GATE);
    };
    if (m.name === 'floor') m.color.set('#ffffff');
    if (m.name === 'leaf' || m.name === 'shade') m.side = THREE.DoubleSide;
    if (m.name === 'shade') { m.emissive = new THREE.Color('#ffb46b'); m.emissiveIntensity = 0; }
  }
  scene.add(gltf.scene);

  const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); scene.add(sun, sun.target);
  const sky = new THREE.HemisphereLight('#dfe8f2', '#8a8378', .1); scene.add(sky);
  const bounce = new THREE.PointLight('#fff', 0, 0, 2); scene.add(bounce);           // 陽光打在地板後反彈的柔光
  const lamp = new THREE.PointLight('#ffb46b', 0, 0, 2); lamp.position.set(-1.95, 1.42, 1.9); scene.add(lamp);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.4), new THREE.MeshBasicMaterial({ color: '#000' })); outside.position.set(0, 1.35, -3.75); scene.background = new THREE.Color('#14161A'); scene.add(outside);

  /* 捲簾：布面，店名是鏤空的；被太陽從背後照亮時會透光 */
  const cut = document.createElement('canvas'); cut.width = 1024; cut.height = 626; { const g = cut.getContext('2d'), W = WIN.x1 - WIN.x0, H = WIN.y1 - WIN.y0; g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 626); g.globalCompositeOperation = 'difference'; g.drawImage(name.image, (NAME.x0 - WIN.x0) / W * 1024, 626 - (NAME.lift + NAME.h) / H * 626, (NAME.x1 - NAME.x0) / W * 1024, NAME.h / H * 626); }
  const blind = new THREE.Mesh(new THREE.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0), new THREE.MeshStandardMaterial({ color: '#cfc8ba', roughness: 1, alphaMap: new THREE.CanvasTexture(cut), alphaTest: .5, side: THREE.DoubleSide, emissive: '#fff' }));
  blind.position.set(0, 0, WIN.z - .06); scene.add(blind);
  const floorMat = parts.floor.material, floorTex = {}, floorTint = new THREE.Color();
  const dir = new THREE.Vector3(), col = new THREE.Color(); let lampOn = 0;
  const api = {
    renderer, scene, camera, look, parts, before, after, quality: 1, dirty: true, floors: Object.keys(FLOORS),
    floor(id) { const F = FLOORS[id]; floorMat.map = floorTex[id] ||= F.make(); floorMat.roughness = F.rough; floorMat.needsUpdate = true; floorTint.set(F.tint); api.dirty = true; },
    /* 翻新前的隔間牆：k 0–1，從地板長出來，影子跟著變 */
    wall(k) { for (const o of before) { o.visible = k > .001; o.scale.y = Math.max(k, .001); } api.dirty = true; },
    lampLevel(k) { lampOn = k; lamp.intensity = 5.5 * k; parts.lamp_floor.material.emissiveIntensity = 2.4 * k; api.dirty = true; },
    /* 所有光的狀態一次給：az、el 是角度 */
    light({ az, el, sun: c, power, open, amb, sky: skyCol, paper }) {
      if (paper) scene.background.set(paper);
      const a = az * Math.PI / 180, e = el * Math.PI / 180; dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
      U.uSunDir.value.copy(dir); U.uOpen.value = open; const up = Math.max(0, Math.min(1, (el + 1) / 4));
      sun.color.set(c); sun.intensity = power * up; sun.position.copy(dir).multiplyScalar(14); sun.target.position.set(0, 0, 0);
      sky.intensity = amb; outside.material.color.set(skyCol); sky.color.set(skyCol).lerp(col.set('#ffffff'), .35);
      blind.position.y = WIN.y0 + open * (WIN.y1 - WIN.y0) + (WIN.y1 - WIN.y0) / 2; blind.material.emissive.set(c); blind.material.emissiveIntensity = power * up * Math.max(0, -dir.z) * .035;
      // 反彈光放在受光區的中心：窗的受光部分沿陽光打到地板的位置
      const zb = WIN.y0 + open * (WIN.y1 - WIN.y0), cy = open > .04 ? (WIN.y0 + zb) / 2 : zb + NAME.lift + NAME.h / 2, area = open > .04 ? (zb - WIN.y0) * (WIN.x1 - WIN.x0) : .35;
      if (dir.y > .02 && dir.z < 0) { const s = cy / dir.y; bounce.position.set(Math.max(-2, Math.min(2, -dir.x * s)), .5, Math.min(2.8, WIN.z - dir.z * s)); bounce.intensity = power * up * Math.sin(e) * area * .5; bounce.color.set(c).multiply(floorTint); } else bounce.intensity = 0;
      api.dirty = true;
    },
    view(pos, at, fov) { camera.position.set(...pos); look.set(...at); camera.lookAt(look); if (fov && Math.abs(fov - camera.fov) > .001) { camera.fov = fov; camera.updateProjectionMatrix(); } api.dirty = true; },
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2) * api.quality;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); api.dirty = true;
    },
    render() { if (!api.dirty) return false; api.dirty = false; renderer.render(scene, camera); return true; },
  };
  api.floor('oak'); api.resize(); return api;
}
