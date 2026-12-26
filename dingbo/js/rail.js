/* 桌邊：手機往下捲時，把桌上的每一盤排成一列。盤子越多疊得越密，不會變高。 */
const SIZE = 52, GAP = 46;
export class Rail {
  constructor(root, calm) { this.root = root; this.calm = calm; this.on = []; }
  add(item, quiet) {
    const node = document.createElement('img'); node.src = `photos/${item.id}.webp`; node.alt = ''; node.width = node.height = SIZE;
    this.root.append(node); this.on.push({ node, id: item.id }); this.lay(quiet, node);
    const x = this.x(this.on.length - 1);
    if (quiet || this.calm) gsap.set(node, { x }); else gsap.fromTo(node, { x: this.root.clientWidth + 30, rotation: 150 }, { x, rotation: 0, duration: .5, ease: 'power3.out' });
  }
  remove(id) {
    const i = this.on.findLastIndex(d => d.id === id); if (i < 0) return; const [{ node }] = this.on.splice(i, 1);
    if (this.calm) node.remove(); else gsap.to(node, { y: -70, rotation: -50, duration: .3, ease: 'power2.in', overwrite: true, onComplete: () => node.remove() });
    this.lay();
  }
  x(i) { return i * Math.min(GAP, Math.max(0, this.root.clientWidth - SIZE) / Math.max(1, this.on.length - 1)); }
  lay(quiet, skip) { this.on.forEach(({ node }, i) => { if (node === skip) return; const v = { x: this.x(i), rotation: 0 }; if (quiet || this.calm) gsap.set(node, v); else gsap.to(node, { ...v, duration: .4, ease: 'power3.out', overwrite: true }); }); }
}
