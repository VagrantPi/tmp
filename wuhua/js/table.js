/* 桌面：把點的每一份菜排開，互相讓位。 */
import { picture } from './dishes.js';
export class Table {
  constructor(root, calm) { this.root = root; this.calm = calm; this.on = []; this.seed = 0; }
  bounds() { const b = this.root.getBoundingClientRect(); return { w: b.width, h: b.height }; }
  add(item, hot, quiet) {
    const node = document.createElement('div'); node.className = 'dish'; node.innerHTML = picture(item, ++this.seed, hot); this.root.append(node);
    const { w, h } = this.bounds(), i = this.on.length;
    const d = { node, item, seed: this.seed, x: w * (.5 + Math.cos(i * 2.4) * .22), y: h * (.72 + Math.sin(i * 2.4) * .12) }; this.on.push(d);
    this.settle();
    const t = { x: d.x, y: d.y, scale: d.r / 100, rotation: (this.seed * 47) % 50 - 25 };
    if (quiet || this.calm) gsap.set(node, t);
    else gsap.fromTo(node, { x: d.x < w / 2 ? -160 : d.x, y: d.x < w / 2 ? d.y + 60 : h + 170, scale: t.scale, rotation: t.rotation - 130 }, { ...t, duration: .75, ease: 'power3.out' });
    this.move(d, quiet);
  }
  remove(id) {
    const i = this.on.findLastIndex(d => d.item.id === id); if (i < 0) return; const [d] = this.on.splice(i, 1);
    if (this.calm) d.node.remove(); else gsap.to(d.node, { y: this.bounds().h + 200, rotation: '+=70', duration: .45, ease: 'power2.in', overwrite: true, onComplete: () => d.node.remove() });
    this.settle(); this.move();
  }
  spice(id, hot) { for (const d of this.on) if (d.item.id === id) d.node.innerHTML = picture(d.item, d.seed, hot); }
  settle() {
    const { w, h } = this.bounds(), on = this.on; if (!on.length) return;
    const area = on.reduce((s, d) => s + Math.PI * d.item.r ** 2, 0), k = Math.min(Math.min(w, h * 1.25) / 640, Math.sqrt(.6 * w * h / area));
    for (const d of on) d.r = d.item.r * k;
    const cy = h * (on.length < 7 ? .74 : .55), gap = 7 * k;
    for (let n = 0; n < 260; n++) {
      const pull = n < 200 ? .012 : 0;
      for (const d of on) { d.x += (w / 2 - d.x) * pull * .5; d.y += (cy - d.y) * pull; }
      for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
        const a = on[i], b = on[j]; let dx = b.x - a.x, dy = b.y - a.y, q = Math.hypot(dx, dy) || .01; const o = a.r + b.r + gap - q;
        if (o > 0) { dx = dx / q * o * .5; dy = dy / q * o * .5; a.x -= dx; a.y -= dy; b.x += dx; b.y += dy; }
      }
      for (const d of on) { const m = d.r + 6; d.x = Math.max(m, Math.min(w - m, d.x)); d.y = Math.max(m, Math.min(h - m, d.y)); }
    }
  }
  move(skip, quiet) { for (const d of this.on) if (d !== skip) { const v = { x: d.x, y: d.y, scale: d.r / 100 }; if (this.calm || quiet) gsap.set(d.node, v); else gsap.to(d.node, { ...v, duration: .6, ease: 'power3.out', overwrite: true }); } }
  resize() { this.settle(); this.move(null, true); }
}
