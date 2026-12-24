/* 預先算好的連續畫面：分段下載，只把目前附近幾張解碼進記憶體。 */
(function () {
  const NEAR = 7, LANES = 6; // 前後各保留幾張；同時下載幾張
  // 直接雙擊開啟檔案時瀏覽器不准 fetch，改用圖片元素
  const grabFile = async url => { if (location.protocol === 'file:') { const m = new Image(); m.src = url; await m.decode(); return m; } const r = await fetch(url); return r.ok ? r.blob() : null; };
  class Shot {
    constructor(dir, count) { this.dir = dir; this.count = count; this.blobs = new Array(count); this.bits = new Map(); this.busy = new Set(); this.want = 0; this.ready = 0; this.asked = false; }
    /* 先抓間隔 6 張的骨架，再補滿，網路慢時也能先動起來 */
    load(onReady) {
      if (this.asked) return this.asked;
      const order = []; for (const s of [6, 3, 1]) for (let i = 0; i < this.count; i += s) if (!order.includes(i)) order.push(i);
      const lane = async () => { while (order.length) { const i = order.shift(); try { const b = await grabFile(`${this.dir}/${String(i).padStart(3, '0')}.webp`); if (b) { this.blobs[i] = b; this.ready++; this.decode(); if (this.ready === 1 && onReady) onReady(); } } catch (e) { /* 少一張就用鄰近的 */ } } };
      return this.asked = Promise.all(Array.from({ length: LANES }, lane));
    }
    seek(f) { const i = Math.max(0, Math.min(this.count - 1, Math.round(f))); if (i !== this.want || !this.bits.size) { this.want = i; this.decode(); } }
    decode() {
      if (this.idle) return;
      for (const [i, b] of this.bits) if (Math.abs(i - this.want) > NEAR + 2) { b.close(); this.bits.delete(i); }
      for (let d = 0; d <= NEAR; d++) for (const i of d ? [this.want + d, this.want - d] : [this.want]) {
        if (!this.blobs[i] || this.bits.has(i) || this.busy.has(i) || this.busy.size > 3) continue;
        this.busy.add(i); createImageBitmap(this.blobs[i]).then(b => { this.busy.delete(i); if (this.idle) return b.close(); this.bits.set(i, b); Shot.dirty = true; this.decode(); }, () => { this.busy.delete(i); this.blobs[i] = undefined; });
      }
    }
    get image() { let best = null, gap = 1e9; for (const [i, b] of this.bits) { const g = Math.abs(i - this.want); if (g < gap) { gap = g; best = b; } } return best; }
    sleep() { this.idle = true; for (const b of this.bits.values()) b.close(); this.bits.clear(); }
    wake() { if (this.idle !== false) { this.idle = false; this.decode(); } }
  }
  Shot.dirty = true; window.Shot = Shot;
})();
