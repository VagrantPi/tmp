/* 網版印刷：每個色版是一張圖，刮刀往下推多少就印出多少。
   刮得快，墨會乾出直條飛白；開始刮的時候手偏了多少，套色就歪多少。 */
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a);
  class Press {
    constructor(canvas, svg, order) { this.c = canvas; this.g = canvas.getContext('2d'); this.svg = svg; this.order = order; this.plates = {}; this.reset(); }
    /* 把 SVG 裡每一組油墨各轉成一張去背的色版 */
    async ready() {
      const vb = this.svg.viewBox.baseVal, box = this.c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(box.width * dpr), H = Math.round(box.height * dpr);
      if (!W || (W === this.W && H === this.H)) return; this.W = W; this.H = H;
      await Promise.all(this.order.map(async id => {
        const src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb.width} ${vb.height}" width="${W}" height="${H}">${new XMLSerializer().serializeToString(this.svg.querySelector(`[data-ink=${id}]`))}</svg>`;
        const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(src); await im.decode();
        const p = document.createElement('canvas'); p.width = W; p.height = H; const g = p.getContext('2d'); g.drawImage(im, 0, 0, W, H);
        g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < W * H / 900; i++) { g.globalAlpha = rnd(.15, .7); g.fillRect(rnd(0, W), rnd(0, H), rnd(.5, 1.6) * dpr, rnd(.5, 1.6) * dpr); }   // 布紋吃不到墨的小點
        this.plates[id] = p;
      }));
      this.c.width = W; this.c.height = H; const old = this.done; this.done = []; this.wet = null; for (const d of old) { this.begin(d.id, d.off); this.pull(1, 0); this.end(); } this.draw();
    }
    reset() { this.done = []; this.wet = null; this.W && this.draw(); }
    get next() { return this.order[this.done.length]; }
    begin(id, off = 0) { const o = document.createElement('canvas'); o.width = this.W; o.height = this.H; this.wet = { id, off, y: 0, o, g: o.getContext('2d'), dry: Array.from({ length: 46 }, () => ({ x: rnd(0, 1), w: rnd(.002, .018), k: Math.random() })) }; }
    /* 刮到 to（0–1）；speed 是每秒刮過幾個版高 */
    pull(to, speed) {
      const w = this.wet, H = this.H, W = this.W, a = Math.floor(w.y * H), b = Math.ceil(Math.min(1, to) * H); if (b <= a) return; const g = w.g;
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(this.plates[w.id], 0, a, W, b - a, 0, a, W, b - a);
      const fast = Math.max(0, Math.min(1, (speed - 1.1) / 3)); if (fast) { g.globalCompositeOperation = 'destination-out'; for (const d of w.dry) if (d.k < fast * 1.1) { g.globalAlpha = Math.min(.85, .25 + (fast * 1.1 - d.k)); g.fillRect(d.x * W, a, d.w * W, b - a); } }
      w.y = b / H; this.draw();
    }
    end() { const w = this.wet; this.done.push(w); this.wet = null; return w; }
    draw() { const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, this.W, this.H); g.globalCompositeOperation = 'multiply'; for (const w of this.wet ? [...this.done, this.wet] : this.done) g.drawImage(w.o, w.off * this.W, 0); }
  }
  window.Press = Press;
})();
