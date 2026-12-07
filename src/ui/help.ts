// 玩法介紹：右上角「?」按鈕開啟。大廳顯示全部遊戲（分頁），遊戲內只顯示該遊戲
export type GameKey = 'sudoku' | 'nonogram' | 'slitherlink' | 'slide' | 'jigsaw';

const SOON = '<p>即將推出，敬請期待。</p>';

const HELP: { key: GameKey | 'records'; name: string; html: string }[] = [
  {
    key: 'sudoku',
    name: '數獨',
    html: `<h3>規則</h3><p>每個橫列、直行、3×3 九宮格都要填入 1～9，且不能重複。</p>
      <h3>重複標示</h3><p>同列、同行或同宮格出現相同數字時，這些格子會變成粉紅色提醒。</p>
      <h3>筆記模式</h3><p>開啟「筆記」後，點數字會在格子裡記下候選數字，再點一次取消。</p>
      <h3>提示</h3><p>每關有 3 次提示，選一格後按提示，會填入該格的正確答案。</p>
      <h3>鍵盤操作</h3><p>方向鍵移動、1～9 填數字、Backspace／Delete 清除、N 切換筆記。</p>`,
  },
  { key: 'nonogram', name: '數織', html: SOON },
  { key: 'slitherlink', name: '數迴', html: SOON },
  { key: 'slide', name: '滑動拼圖', html: SOON },
  { key: 'jigsaw', name: '圖片拼圖', html: SOON },
  {
    key: 'records',
    name: '紀錄',
    html: `<h3>紀錄開關</h3><p>預設關閉，不會儲存任何資料。開啟後，才會記下通關、最佳時間與未完成的盤面；關閉會刪除已存資料。</p>
      <h3>清除紀錄</h3><p>清掉所有遊戲的紀錄，並關閉紀錄開關。</p>`,
  },
];

let open: HTMLElement | null = null;

export function closeHelp(): void {
  open?.remove();
  open = null;
}

/** game 為 null 時顯示全部遊戲（大廳） */
export function showHelp(game: GameKey | null): void {
  closeHelp();
  const items = game ? HELP.filter((h) => h.key === game) : HELP;
  let cur = items[0].key;
  const el = document.createElement('div');
  el.className = 'modal help-modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '玩法介紹');
  const draw = (): void => {
    const it = items.find((h) => h.key === cur)!;
    el.innerHTML = `<div class="modal-card help-card">
      <h2>${game ? `${it.name}玩法` : '玩法介紹'}</h2>
      ${items.length > 1 ? `<div class="help-tabs" role="tablist">${items.map((h) => `<button class="btn btn-sub tab${h.key === cur ? ' on' : ''}" role="tab" aria-selected="${h.key === cur}" data-k="${h.key}">${h.name}</button>`).join('')}</div>` : ''}
      <div class="help-body">${it.html}</div>
      <div class="modal-btns"><button class="btn" data-close>關閉</button></div>
    </div>`;
  };
  draw();
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const tab = t.closest<HTMLElement>('[data-k]');
    if (tab) { cur = tab.dataset.k as typeof cur; draw(); return; }
    if (t === el || t.closest('[data-close]')) closeHelp();
  });
  document.body.append(el);
  open = el;
  el.querySelector<HTMLElement>('[data-close]')?.focus();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeHelp();
});
