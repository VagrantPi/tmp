/* 賣完、暫停接單、桌號 QR Code */
export function createSetup(root, ctx) {
  const { shop, state } = ctx, link = t => new URL(`./?table=${t}`, location.href.split('#')[0]).href;
  root.innerHTML = `<section class="stock"><h2 tabindex="-1">今天賣什麼</h2><p>按一下切換，客人的點餐頁會馬上跟著變。隔天會回到原本的設定。</p><button type="button" class="pause" aria-pressed="false"></button>
    ${shop.menu.map(g => `<h3>${g.group}</h3><ul>${g.items.map(i => `<li><button type="button" data-id="${i.id}"><span>${i.name}</span><b></b></button></li>`).join('')}</ul>`).join('')}</section>
    <section class="codes"><h2>桌號 QR Code</h2><p class="warn">示範版沒有後端：用手機掃可以點餐，但單子只會留在那支手機，不會傳到這台。要看聯動，請按「在這台開」。</p><div class="sheet"></div><div class="acts"><button type="button" class="main" data-do="print">列印 ${shop.tables} 張</button></div></section>`;
  const $ = s => root.querySelector(s); let made = false;
  async function codes() {
    if (made) return; made = true;
    try { const { default: qrcode } = await import('../vendor/qrcode.js?v=c98bc9bc'); $('.sheet').innerHTML = Array.from({ length: shop.tables }, (_, i) => { const q = qrcode(0, 'M'); q.addData(link(i + 1)); q.make(); return `<figure>${q.createSvgTag({ cellSize: 4, margin: 16, scalable: true, alt: `${i + 1} 號桌的點餐 QR Code` })}<figcaption><b>${i + 1} 號桌</b><span>掃碼點餐</span><a href="${link(i + 1)}" target="_blank" rel="noopener" aria-label="在這台開 ${i + 1} 號桌的點餐頁">在這台開</a></figcaption></figure>`; }).join(''); }
    catch { made = false; $('.sheet').innerHTML = '<p>QR Code 沒有載入成功，切到別頁再回來試一次。</p>'; }
  }
  function draw() {
    const p = state.paused; $('.pause').setAttribute('aria-pressed', p); $('.pause').textContent = p ? '暫停接單中，按一下恢復' : '接單中，按一下暫停客人掃碼點餐';
    root.querySelectorAll('.stock [data-id]').forEach(b => { const out = state.out(b.dataset.id); b.setAttribute('aria-pressed', out); b.querySelector('b').textContent = out ? '賣完了' : '有賣'; });
  }
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.do) return print(); if (b.matches('.pause')) { state.pause(!state.paused); ctx.say(state.paused ? '暫停接單' : '恢復接單'); } else { state.setOut(b.dataset.id, !state.out(b.dataset.id)); ctx.say(`${ctx.name(b.dataset.id)}${state.out(b.dataset.id) ? '賣完了' : '有賣'}`); } ctx.changed(); });
  return { draw, open: codes };
}
