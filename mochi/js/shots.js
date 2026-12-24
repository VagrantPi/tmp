/* 預先算好的連續畫面：先給一張小的代表圖，再依「粗略 → 補滿、離目前畫面近的優先」分段下載；
   只把目前附近幾張解碼進記憶體。 */
(function () {
  const NEAR = 7, net = navigator.connection || {};
  // 直接雙擊開啟檔案時瀏覽器不准 fetch，改用圖片元素
  const grabFile = async url => { if (location.protocol === 'file:') { const m = new Image(); m.src = url; await m.decode(); return m; } const r = await fetch(url); return r.ok ? r.blob() : null; };
  class Shot {
    /* place：在頁面上的順序（首屏 0、第一步 1…），用來判斷離目前畫面多遠 */
    constructor(dir, count, place = 0) { Object.assign(this, { dir, count, place, blobs: new Array(count), bits: new Map(), busy: new Set(), want: 0, ready: 0, todo: null, post: null, dead: false }); Shot.all.push(this); }
    /* 小的代表圖：連續畫面還沒到之前先顯示它 */
    poster(url, onReady) { const t = performance.now(); return grabFile(url).then(b => { if (performance.now() - t > 1200) Shot.lanes = 3; return b && createImageBitmap(b); }).then(b => { if (b) { this.post = b; Shot.dirty = true; onReady && onReady(); } }, () => {}); }
    /* 排進下載：每 6 張取 1 張的骨架 → 每 3 張 → 全部。開了「節省數據」就停在每 3 張 */
    load(onReady) {
      if (this.todo) return; this.onReady = onReady; const seen = new Set(); this.todo = [6, 3, 1].map(s => { const a = []; for (let i = 0; i < this.count; i += s) if (!seen.has(i)) { seen.add(i); a.push(i); } return a; });
      if (net.saveData) this.todo.length = 2; Shot.pump();
    }
    async fetch(i) { try { const b = await grabFile(`${this.dir}/${String(i).padStart(3, '0')}.webp`); if (b && !this.dead) { this.blobs[i] = b; this.ready++; this.decode(); if (this.ready === 1 && this.onReady) this.onReady(); } } catch (e) { /* 少一張就用鄰近的 */ } }
    seek(f) { const i = Math.max(0, Math.min(this.count - 1, Math.round(f))); if (i !== this.want || !this.bits.size) { this.want = i; this.decode(); } }
    decode() {
      if (this.idle) return;
      for (const [i, b] of this.bits) if (Math.abs(i - this.want) > NEAR + 2) { b.close(); this.bits.delete(i); }
      for (let d = 0; d <= NEAR; d++) for (const i of d ? [this.want + d, this.want - d] : [this.want]) {
        if (!this.blobs[i] || this.bits.has(i) || this.busy.has(i) || this.busy.size > 3) continue;
        this.busy.add(i); createImageBitmap(this.blobs[i]).then(b => { this.busy.delete(i); if (this.idle) return b.close(); this.bits.set(i, b); Shot.dirty = true; this.decode(); }, () => { this.busy.delete(i); this.blobs[i] = undefined; });
      }
    }
    get image() { let best = null, gap = 1e9; for (const [i, b] of this.bits) { const g = Math.abs(i - this.want); if (g < gap) { gap = g; best = b; } } return best || this.post; }
    sleep() { this.idle = true; for (const b of this.bits.values()) b.close(); this.bits.clear(); }
    wake() { if (this.idle !== false) { this.idle = false; this.decode(); } }
    drop() { this.dead = true; this.sleep(); this.blobs = []; Shot.all = Shot.all.filter(s => s !== this); }
  }
  /* 共用的下載排程：先比階段（骨架優先），再比離目前畫面的距離 */
  Shot.next = () => { let best = null, key = 1e9; for (const s of Shot.all) { if (s.dead || !s.todo) continue; const t = s.todo.findIndex(a => a.length); if (t < 0) continue; const k = t * 100 + Math.abs(s.place - Shot.focus); if (k < key) { key = k; best = [s, t]; } } return best && { shot: best[0], i: best[0].todo[best[1]].shift() }; };
  Shot.pump = () => { while (Shot.active < Shot.lanes) { const job = Shot.next(); if (!job) return; Shot.active++; job.shot.fetch(job.i).finally(() => { Shot.active--; Shot.pump(); }); } };
  Object.assign(Shot, { all: [], focus: 0, active: 0, dirty: true, lanes: net.saveData || /2g|3g/.test(net.effectiveType || '') ? 3 : 6 }); window.Shot = Shot;
})();
