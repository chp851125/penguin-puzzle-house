// 遊戲頁右側工具區（電腦版是一張「工具卡」，手機版是盤面下方一排）：
// 進入遊戲後把各遊戲工具按鈕的文字符號換成同一套手繪 SVG 圖示，並在工具卡上放一隻坐著的小企鵝
import { Pose, poseSvg } from '../art/penguins';
import { pickPenguins } from './decor';

const S = 'stroke="#4a3a2e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const icon = (body: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true"><g ${S}>${body}</g></svg>`;

const ICONS: Record<string, string> = {
  hint: icon('<path d="M12 3c4.4 0 6.5 3.2 6.5 6c0 3-2.3 4.3-2.8 6.5H8.3C7.8 13.3 5.5 12 5.5 9c0-2.8 2.1-6 6.5-6Z" fill="#ffe27a"/><path d="M9 18.5h6M10 21h4" fill="none"/><path d="M10 9.5l2 2l2-2" fill="none" stroke-width="1.6"/>'),
  restart: icon('<path d="M19 12a7 7 0 1 1-2.1-5" fill="none"/><path d="M17.5 3v4.2h-4.2" fill="none"/>'),
  skip: icon('<path d="M5 5.5l8 6.5l-8 6.5Z" fill="#cfeaf5"/><path d="M13 5.5v13M18 5.5v13" fill="none"/>'),
  undo: icon('<path d="M9 7H5V3" fill="none"/><path d="M5.3 7A8 8 0 1 1 5 15" fill="none"/>'),
  note: icon('<path d="M15.5 4.5l4 4L9 19l-5 1l1-5Z" fill="#ffd45c"/><path d="M13.5 6.5l4 4" fill="none"/>'),
  erase: icon('<path d="M9 19L3.8 13.8a1.6 1.6 0 0 1 0-2.3L11.5 3.8a1.6 1.6 0 0 1 2.3 0l5.4 5.4a1.6 1.6 0 0 1 0 2.3L11 19Z" fill="#ffc2c7"/><path d="M7.5 9.5l7 7M9 19h11" fill="none"/>'),
  'mode-fill': icon('<rect x="4" y="4" width="16" height="16" rx="3" fill="#4a3a2e"/>'),
  'mode-sea': icon('<rect x="4" y="4" width="16" height="16" rx="3" fill="#4a3a2e"/>'),
  'mode-cross': icon('<path d="M6 6l12 12M18 6L6 18" fill="none" stroke-width="2.8"/>'),
  'mode-dot': icon('<circle cx="12" cy="12" r="3.6" fill="#8a7566" stroke="none"/>'),
  'mode-grass': icon('<path d="M5 19q2-7 4-9M10 19q1-9 2-12M15 19q1-6 4-8" fill="none" stroke="#5ea884" stroke-width="2.4"/>'),
  'mode-line': icon('<circle cx="5" cy="19" r="2" fill="#4a3a2e"/><circle cx="19" cy="5" r="2" fill="#4a3a2e"/><path d="M6.5 17.5l11-11" fill="none" stroke-width="3"/>'),
  'mode-star': icon('<path d="M12 3l2.6 5.6l6 .7l-4.5 4.1l1.2 6L12 16.4l-5.3 3l1.2-6L3.4 9.3l6-.7Z" fill="#ffd45c"/>'),
  'mode-tent': icon('<path d="M3 19L12 5l9 14Z" fill="#ffab9e"/><path d="M12 5v14M9.5 19l2.5-5l2.5 5" fill="none"/>'),
  'mode-ship': icon('<path d="M4 16l3-7l3 2l3-6l3 5l2-1l2 7Z" fill="#cfeaf5"/><path d="M3 19q2.3-1.5 4.5 0t4.5 0t4.5 0t4.5 0" fill="none" stroke="#6fa8d6"/>'),
  'mode-water': icon('<path d="M3 9q2.3-2 4.5 0t4.5 0t4.5 0t4.5 0M3 15q2.3-2 4.5 0t4.5 0t4.5 0t4.5 0" fill="none" stroke="#6fa8d6" stroke-width="2.4"/>'),
  'mode-bulb': icon('<path d="M12 3c4.4 0 6.5 3.2 6.5 6c0 3-2.3 4.3-2.8 6.5H8.3C7.8 13.3 5.5 12 5.5 9c0-2.8 2.1-6 6.5-6Z" fill="#ffc94d"/><path d="M9 18.5h6M10 21h4" fill="none"/>'),
};

const DOCK_POSES: Pose[] = ['think', 'cube', 'book', 'puzzle', 'pencil', 'idea', 'wave', 'star', 'giggle'];

/** 遊戲畫面掛上去之後呼叫：換圖示、在工具卡上放一隻小企鵝 */
export function enhanceGame(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('.tools .tb').forEach((b) => {
    const svg = ICONS[b.dataset.act ?? ''];
    const i = b.querySelector('i');
    if (svg && i) { i.innerHTML = svg; i.classList.add('ic'); }
  });
  const side = root.querySelector<HTMLElement>('.game .side');
  if (side && !side.querySelector('.dock-peng')) {
    const id = pickPenguins(3)[1 + Math.floor(Math.random() * 2)];
    const pose = DOCK_POSES[Math.floor(Math.random() * DOCK_POSES.length)];
    side.insertAdjacentHTML('afterbegin', `<div class="dock-peng" aria-hidden="true">${poseSvg(id, pose)}</div>`);
  }
}
