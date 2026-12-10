// 遊戲頁右側工具區（電腦版是一張「工具卡」，手機版是盤面下方一排）：
// 進入遊戲後把各遊戲工具按鈕的文字符號換成手繪木牌圖示，並在工具卡上放一隻手繪小主角

const ART = `${import.meta.env.BASE_URL}art/`;
// 工具按鈕 → 手繪木牌圖示（public/art/tools）
const TOOL_ART: Record<string, string> = {
  hint: 'hint', restart: 'restart', skip: 'skip', undo: 'undo', note: 'pencil', erase: 'eraser',
  'mode-fill': 'fill', 'mode-sea': 'fill', 'mode-cross': 'cross', 'mode-dot': 'dot', 'mode-grass': 'grass',
  'mode-line': 'line', 'mode-star': 'star', 'mode-tent': 'tent', 'mode-ship': 'iceberg', 'mode-water': 'wave', 'mode-bulb': 'hint',
};
// 工具卡上的小主角（手繪動作圖）
const DOCK_POSES = ['think', 'read', 'write', 'look', 'idea', 'wave', 'whistle', 'salute'];

/** 遊戲畫面掛上去之後呼叫：換圖示、在工具卡上放一隻小企鵝 */
export function enhanceGame(root: HTMLElement): void {
  const hasBulb = root.querySelector('.tools [data-act="mode-bulb"]') !== null;
  root.querySelectorAll<HTMLElement>('.tools .tb').forEach((b) => {
    const act = b.dataset.act ?? '';
    // 燈謎的「放燈」已經是燈泡，提示改用問號
    const name = act === 'hint' && hasBulb ? 'help' : TOOL_ART[act];
    const i = b.querySelector('i');
    if (name && i) {
      i.innerHTML = `<img src="${ART}tools/${name}.webp" alt="" draggable="false">`;
      i.classList.add('ic');
      b.classList.add('art');
    }
  });
  const side = root.querySelector<HTMLElement>('.game .side');
  if (side && !side.querySelector('.dock-peng')) {
    const who = Math.floor(Math.random() * 2);
    const pose = DOCK_POSES[Math.floor(Math.random() * DOCK_POSES.length)];
    side.insertAdjacentHTML('afterbegin', `<div class="dock-peng" aria-hidden="true"><img src="${ART}hero/${who}-${pose}.webp" alt="" draggable="false"></div>`);
  }
}
