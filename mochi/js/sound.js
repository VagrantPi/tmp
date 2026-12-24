/* 聲音全部即時合成，預設關閉。 */
window.Sound = (function () {
  let ctx = null, on = false;
  const env = (peak, dur) => { const g = ctx.createGain(), t = ctx.currentTime; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(ctx.destination); return g; };
  const osc = (f0, f1, dur, peak, type) => { const o = ctx.createOscillator(), t = ctx.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(env(peak, dur)); o.start(); o.stop(t + dur); };
  return {
    toggle() { on = !on; if (on) { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } return on; },
    pound() { if (!on) return; osc(150, 46, .22, .7); osc(420, 120, .06, .18, 'triangle'); },
    squish() { if (!on) return; osc(210, 430, .16, .10); },
    release() { if (!on) return; osc(380, 120, .24, .16); },
  };
})();
