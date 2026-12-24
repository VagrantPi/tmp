/* 店名：字的輪廓點被麻糬推開。桌機一排，手機排成 2×2，空的那格留給麻糬。 */
(function () {
  window.NARROW = '(max-width: 767px), (orientation: portrait)'; // 直式版面，style.css 用同一條件
  class Title {
    constructor(el, glyphs) {
      this.el = el; this.svg = el.querySelector('svg'); this.path = el.querySelector('path'); this.glyphs = glyphs; this.key = ''; this.layout(); this.draw([], 0);
    }
    layout() {
      const W = this.el.clientWidth, vh = window.innerHeight, small = matchMedia(NARROW).matches, g = this.glyphs, cols = small ? 2 : g.length, gap = W * (small ? .03 : .022);
      const cw = (W - gap * (cols - 1)) / cols, ch = Math.min(small ? cw * 1.35 : cw * 1.22, vh * (small ? .27 : .62));
      this.cell = { w: cw, h: ch, gap, cols };
      this.contours = [];
      g.forEach((q, i) => {
        const ox = (i % cols) * (cw + gap), oy = Math.floor(i / cols) * (ch + gap);
        for (const c of q.c) {
          const a = [], X = k => ox + c[k] / q.w * cw, Y = k => oy + c[k + 1] / q.h * ch;
          // 長的直線補點，被推開時才會彎，不會折出尖角
          for (let k = 0; k < c.length; k += 2) { const j = (k + 2) % c.length, x = X(k), y = Y(k), dx = X(j) - x, dy = Y(j) - y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12)); for (let i = 0; i < n; i++) a.push(x + dx * i / n, y + dy * i / n); }
          this.contours.push(a);
        }
      });
      this.h = Math.ceil(g.length / cols) * (ch + gap) - gap;
      this.svg.setAttribute('width', W); this.svg.setAttribute('height', this.h); this.key = '';
    }
    /* blobs：[{x,y,r,wide}]，畫面座標，wide 是左右拉寬的倍數；power 0–1 是推開的力道 */
    draw(blobs, power) {
      const b = this.svg.getBoundingClientRect();
      if (b.bottom < -200) return;
      const L = blobs.filter(o => o.r > 2).map(o => ({ x: o.x - b.left, y: o.y - b.top, r: o.r, wide: o.wide || 1 }));
      const key = power.toFixed(3) + L.map(o => [o.x, o.y, o.r, o.wide].map(v => v.toFixed(1)).join()).join('|');
      if (key === this.key) return; this.key = key;
      let d = '';
      for (const c of this.contours) {
        for (let k = 0; k < c.length; k += 2) {
          let x = c[k], y = c[k + 1];
          for (const o of L) {
            const dx = (x - o.x) / o.wide, dy = (y - o.y) / .74, D = Math.hypot(dx, dy) || 1, R = o.r * 2.15, r0 = o.r * 1.06 * power;
            if (D < R) { const m = (r0 + D * (R - r0) / R) / D; x = o.x + dx * m * o.wide; y = o.y + dy * m * .74; }
          }
          x = Math.max(-b.left * .5, Math.min(b.width + b.left * .5, x)); // 不讓筆畫被推出畫面
          d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
        }
        d += 'Z';
      }
      this.path.setAttribute('d', d);
    }
  }
  window.Title = Title;
})();
