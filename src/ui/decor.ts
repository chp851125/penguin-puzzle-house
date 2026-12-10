// 手機版裝飾：手繪主角換動作，不連續重複；只放在空白處

export function pickDifferent<T>(list: T[], last: T | null): T {
  const pool = list.length > 1 ? list.filter((x) => x !== last) : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

// 手機／窄螢幕：內容下方放手繪主角（藍、黑企鵝），動作會慢慢換
const ART = `${import.meta.env.BASE_URL}art/`;
const DECO_POSES = ['wave', 'think', 'idea', 'read', 'write', 'look', 'whistle', 'salute', 'cheer', 'dance', 'wink', 'star'];
let lastPose = '';
const decoImg = (who: number): string => {
  const pose = pickDifferent(DECO_POSES, lastPose);
  lastPose = pose;
  return `<img class="deco-peng" src="${ART}hero/${who}-${pose}.webp" alt="" draggable="false">`;
};
const decoPengs = (n: number): string => Array.from({ length: n }, (_, k) => decoImg((k + (Math.random() < 0.5 ? 0 : 1)) % 2)).join('');

/** 手機／窄螢幕：內容下方的裝飾 */
export function decorHtml(count: 1 | 2 | 3 = 1): string {
  return `<div class="decor" aria-hidden="true"><div class="deco-pengs">${decoPengs(Math.min(count, 2))}</div></div>`;
}

// 停在同一頁時也會慢慢換動作（只換看得到的；分頁隱藏或要求減少動態時不換）
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
setInterval(() => {
  if (document.hidden || calm.matches) return;
  document.querySelectorAll<HTMLElement>('.deco-pengs').forEach((box) => {
    if (!box.offsetParent) return;
    box.innerHTML = decoPengs(box.childElementCount || 1);
  });
}, 7000);
