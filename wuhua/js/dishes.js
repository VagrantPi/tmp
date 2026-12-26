/* 正上方俯視的平面菜色。每張圖 200×200，圓心 100,100。 */
const C = { white: '#fff', blue: '#1D3FBB', soup: '#F6DC8C', strand: '#FFF8DF', noodle: '#FFE08A', sauce: '#B5622A', dark: '#7A3A1C', green: '#2F9152', leaf: '#1F6E45', pink: '#F3A596', rose: '#D96F66', tofu: '#EFA136', tofu2: '#FFD37A', tea: '#B8431F', ice: '#E58A55', red: '#E4322B', kelp: '#22483A', kelp2: '#4F8064', yolk: '#FFB31A' };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const el = (n, a, inner = '') => `<${n} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}>${inner}</${n}>`;
const circ = (x, y, r, fill, more = {}) => el('circle', { cx: x, cy: y, r, fill, ...more });
const line = (d, stroke, w, more = {}) => el('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', ...more });
const at = (x, y, deg, s) => `<g transform="translate(${x} ${y}) rotate(${deg})">${s}</g>`;
let uid = 0;
const clip = (r, s) => { const id = 'c' + uid++; return `<clipPath id="${id}"><circle cx="100" cy="100" r="${r}"/></clipPath><g clip-path="url(#${id})">${s}</g>`; };

const bowl = fill => circ(100, 100, 104, C.blue) + circ(100, 100, 98, C.white) + circ(100, 100, 88, 'none', { stroke: C.blue, 'stroke-width': 8, 'stroke-dasharray': '11.5 11.54' }) + circ(100, 100, 80, 'none', { stroke: C.blue, 'stroke-width': 2.5 }) + circ(100, 100, 74, fill);
const plate = (rim = C.blue) => circ(100, 100, 104, C.blue) + circ(100, 100, 98, C.white) + circ(100, 100, 89, 'none', { stroke: rim, 'stroke-width': 4 }) + circ(100, 100, 81, 'none', { stroke: rim, 'stroke-width': 1.5 });

/* 一把麵：同方向的長弧，一束一束交疊 */
function strands(R, n, color, edge, w) {
  let s = '';
  for (let b = 0; b < n; b++) {
    const a = R() * 360, off = (R() - .5) * 84, bend = 26 + R() * 40; let g = '';
    for (let i = 0; i < 5; i++) { const y = off + (i - 2) * (w + 1.6), d = `M-96 ${y}C-40 ${y - bend} 34 ${y + bend} 96 ${y}`; g += line(d, edge, w + 2.4) + line(d, color, w); }
    s += at(100, 100, a, g);
  }
  return s;
}
const scallion = (R, n, r = 50) => Array.from({ length: n }, () => { const a = R() * 6.28, d = Math.sqrt(R()) * r; return circ(100 + Math.cos(a) * d, 100 + Math.sin(a) * d, 4.2, 'none', { stroke: C.green, 'stroke-width': 3.2 }); }).join('');
const bits = (R, n, r, color, x = 100, y = 100) => Array.from({ length: n }, () => { const a = R() * 6.28, d = Math.sqrt(R()) * r; return at(x + Math.cos(a) * d, y + Math.sin(a) * d, R() * 180, `<rect x="-5" y="-3" width="${7 + R() * 5}" height="6" rx="2" fill="${color}"/>`); }).join('');

const draw = {
  mifen: R => bowl(C.soup) + clip(74, strands(R, 7, C.strand, '#E9C766', 5.5) + at(134, 128, 18, `<rect x="-23" y="-23" width="46" height="46" rx="7" fill="${C.tofu}"/><rect x="-15" y="-15" width="30" height="30" rx="4" fill="${C.tofu2}"/>`)) + bits(R, 14, 26, C.dark, 78, 82) + scallion(R, 17, 60),
  noodle: (R, hot) => bowl(C.sauce) + clip(70, strands(R, 9, C.noodle, '#D9973A', 6)) + at(140, 78, 40, leaf(46)) + at(128, 62, 5, leaf(40)) + circ(92, 112, 27, C.dark) + bits(R, 20, 27, '#9C5228', 92, 112) + scallion(R, 9, 48)
    + (hot ? `<path fill="${C.red}" d="M58 66C74 48 92 66 106 56C124 46 134 62 122 74C112 84 124 96 108 100C92 104 88 90 74 94C56 98 46 80 58 66Z"/>` + circ(136, 122, 7, C.red) + circ(66, 128, 5, C.red) + [[80, 74], [100, 82], [112, 66], [90, 90]].map(p => circ(...p, 2.6, '#FFD93B')).join('') : ''),
  tofu: R => plate() + `<path fill="${C.sauce}" d="M40 104C36 60 78 40 112 46C152 52 168 88 156 122C144 156 92 164 64 146C48 136 42 122 40 104Z"/>` + [[78, 78, -12], [126, 84, 9], [84, 126, 8], [130, 131, -14]].map(([x, y, a]) => at(x, y, a, `<rect x="-23" y="-22" width="46" height="44" rx="8" fill="${C.tofu}"/><rect x="-15" y="-14" width="30" height="28" rx="5" fill="${C.tofu2}"/>`)).join('') + bits(R, 6, 12, C.green, 104, 102),
  cheek: R => plate() + Array.from({ length: 9 }, (_, i) => at(58 + i * 10.6, 82 + Math.sin(i * .7) * 10 + (i % 2) * 5, 74 + i * 4, `<path d="M-38 0C-32-19 28-21 39-3C32 15-28 17-38 0Z" fill="${C.pink}" stroke="${C.white}" stroke-width="2.5"/><path d="M-26-1C-10-9 12-9 27-3" fill="none" stroke="${C.rose}" stroke-width="5" stroke-linecap="round"/>`)).join('') + ginger(R, 98, 142, 11) + scallion(R, 4, 18),
  fenchang: R => plate() + [[70, 66], [106, 58], [140, 78], [60, 102], [97, 96], [132, 116], [76, 137], [111, 142]].map(([x, y]) => { const r = 17 + R() * 3; return circ(x, y, r, C.rose) + circ(x, y, r - 4.5, C.pink) + circ(x + 1, y, 5, C.rose); }).join('') + ginger(R, 145, 146, 7),
  dachang: R => plate() + `<path fill="${C.sauce}" d="M44 100C44 60 78 44 108 46C148 48 160 80 156 112C150 148 112 158 82 150C56 144 44 126 44 100Z"/>` + [[76, 76], [116, 72], [138, 104], [70, 114], [104, 110], [118, 140]].map(([x, y]) => circ(x, y, 21, C.dark) + circ(x, y, 16, '#D98B5F') + circ(x + 1, y, 7, C.dark)).join('') + scallion(R, 7, 40),
  greens: R => plate() + Array.from({ length: 11 }, (_, i) => at(100 + (R() - .5) * 26, 66 + i * 7, (R() - .5) * 34, line('M-52 0C-20-7 6 6 26 0', '#9CCB6B', 7) + `<g transform="translate(26 0)">${leaf(42, i % 2 ? C.green : C.leaf)}</g>`)).join('') + `<path fill="${C.sauce}" d="M66 92C76 78 92 90 104 84C120 76 130 92 120 102C108 112 98 102 86 110C70 118 56 106 66 92Z"/>` + bits(R, 8, 16, '#FFE9B8', 94, 97),
  egg: () => plate() + circ(100, 100, 66, C.sauce) + at(78, 96, -16, egg()) + at(124, 108, 20, egg()),
  kelp: () => plate() + [[62, 72, 12], [100, 62, -6], [138, 76, 14], [66, 112, -10], [106, 104, 8], [142, 120, -12], [94, 144, 4]].map(([x, y, a]) => at(x, y, a, `<rect x="-19" y="-15" width="38" height="30" rx="4" fill="${C.kelp}"/>` + line('M-12-6H12M-12 1H12M-12 8H12', C.kelp2, 2.6))).join('') + [[84, 88], [122, 92], [80, 130]].map(p => circ(...p, 4, C.red)).join(''),
  tea: () => circ(100, 100, 103, C.blue) + circ(100, 100, 96, C.white) + circ(100, 100, 84, C.tea) + [[74, 82, 20], [118, 70, -14], [108, 122, 34]].map(([x, y, a]) => at(x, y, a, `<rect x="-22" y="-22" width="44" height="44" rx="8" fill="${C.ice}"/><path d="M-12-12H8" stroke="#FFD0AE" stroke-width="5" stroke-linecap="round"/>`)).join('') + line('M96 104L186 18', C.white, 20, { 'stroke-linecap': 'butt' }) + line('M96 104L186 18', C.red, 13, { 'stroke-linecap': 'butt' }),
};
function leaf(n, c = C.green) { return `<path fill="${c}" d="M0 0C${n * .2} ${-n * .42} ${n * .8} ${-n * .4} ${n} 0C${n * .8} ${n * .4} ${n * .2} ${n * .42} 0 0Z"/><path d="M4 0H${n * .8}" stroke="#BFE08C" stroke-width="2.5"/>`; }
function ginger(R, x, y, n) { return Array.from({ length: n }, () => at(x + (R() - .5) * 26, y + (R() - .5) * 14, R() * 180, `<rect x="-15" y="-1.8" width="30" height="3.6" rx="1.8" fill="#FFCF3F"/>`)).join(''); }
function egg() { return `<ellipse rx="31" ry="24" fill="${C.dark}"/><ellipse rx="26" ry="19.5" fill="#fff"/><circle cx="3" r="12.5" fill="${C.yolk}"/><circle cx="3" r="6" fill="#FF8A1F"/>`; }

/* 有照片用照片，沒有就用插圖 */
export const picture = (item, seed, hot) => item.photo ? `<img src="${item.photo}" alt="" width="400" height="400" decoding="async">` : dish(item.art, seed, hot);
export const dish = (art, seed = 1, hot = false) => `<svg viewBox="0 0 200 200" aria-hidden="true">${draw[art](rng(seed * 7919 + 11), hot)}</svg>`;
