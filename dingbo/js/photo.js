/* 菜的照片：先試 AVIF，讀不到（舊瀏覽器，或只放了 webp）就換成同名的 webp。菜單、桌面、桌邊共用同一張小圖，只會下載一次。 */
import { TINY } from './tiny.js?v=c98bc9bc';
export const src = (id, big) => `photos/${id}${big ? '-l' : ''}.avif`;
export const toWebp = img => { img.onerror = null; img.src = img.getAttribute('src').replace(/\.avif$/, '.webp'); };
export const tiny = id => TINY[id] ? `url(data:image/webp;base64,${TINY[id]})` : 'none';
export function photo(id, { big, alt = '' } = {}) {
  const img = new Image(big ? 900 : 480, big ? 900 : 480); img.alt = alt; img.decoding = 'async'; img.onerror = () => toWebp(img); img.src = src(id, big); return img;
}
