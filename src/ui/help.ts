// 玩法介紹：右上角「?」按鈕開啟。大廳顯示全部遊戲（分頁），遊戲內只顯示該遊戲
export type GameKey = 'sudoku' | 'nonogram' | 'slitherlink' | 'slide' | 'jigsaw';

const SOON = '<p>即將推出，敬請期待。</p>';

const HELP: { key: GameKey | 'records'; name: string; html: string }[] = [
  {
    key: 'records',
    name: '紀錄',
    html: `<h3>紀錄開關</h3><p>預設關閉，不會儲存任何資料。開啟後，才會記下通關、最佳時間與未完成的盤面；關閉會刪除已存資料。</p>
      <h3>清除紀錄</h3><p>清掉所有遊戲的紀錄，並關閉紀錄開關。</p>`,
  },
  {
    key: 'sudoku',
    name: '數獨',
    html: `<h3>規則</h3><p>每個橫列、直行、3×3 九宮格都要填入 1～9，且不能重複。</p>
      <h3>重複標示</h3><p>同列、同行或同宮格出現相同數字時，這些格子會變成粉紅色提醒。</p>
      <h3>筆記模式</h3><p>開啟「筆記」後，點數字會在格子裡記下候選數字，再點一次取消。</p>
      <h3>提示</h3><p>每關有 3 次提示，選一格後按提示，會填入該格的正確答案。</p>
      <h3>鍵盤操作</h3><p>方向鍵移動、1～9 填數字、Backspace／Delete 清除、N 切換筆記。</p>`,
  },
  {
    key: 'nonogram',
    name: '數織',
    html: `<h3>規則</h3><p>上方與左側的數字，代表那一行（列）裡連續塗色格的長度，依序由上到下、由左到右；兩段之間至少隔一個空格。</p>
      <h3>怎麼玩</h3><p>選「填色」或「打叉」，點格子或按住拖曳（會鎖定同一列或同一行）。再點一次可擦掉。打叉只是標記「這格是空的」。</p>
      <h3>完成提示</h3><p>某一列（行）塗好符合數字時，該數字會變灰。全部塗對就過關。</p>
      <h3>提示</h3><p>每關有 3 次提示，點選一格後按提示，會填入該格的正確答案。</p>
      <h3>難度</h3><p>簡單 5×5、中等 10×10、困難 15×15、專家 20×20，每題都能靠推理解開，不用猜。</p>
      <h3>鍵盤操作</h3><p>方向鍵移動、空白鍵填色、X 打叉、Backspace 擦掉。</p>`,
  },
  {
    key: 'slitherlink',
    name: '數迴',
    html: `<h3>規則</h3><p>沿著點與點之間的線，畫出一條不分岔、不交叉的封閉迴路。格子裡的數字，代表這格四邊中有幾條邊要畫線；沒有數字的格子不限。</p>
      <h3>怎麼玩</h3><p>選「畫線」或「打叉」，點兩點之間的邊，或按住拖曳連續畫。再點一次可擦掉。打叉只是標記「這條邊不會有線」。</p>
      <h3>標示</h3><p>數字剛好湊滿時會變灰，畫太多會變紅；某個點接了三條以上的線，點會變紅。迴路畫對就過關。</p>
      <h3>提示</h3><p>每關有 3 次提示，點選一條邊後按提示，會填入這條邊的正確答案（畫線或打叉）。</p>
      <h3>難度</h3><p>簡單 5×5、中等 7×7、困難 10×10、專家 12×12，每題只有唯一解；簡單與中等不用猜，靠推理就能解開。</p>`,
  },
  { key: 'slide', name: '滑動拼圖', html: SOON },
  { key: 'jigsaw', name: '圖片拼圖', html: SOON },
];

let open: HTMLElement | null = null;
let nav: ((d: number) => void) | null = null;

/** 任何彈出視窗（玩法、確認、重來確認…）顯示中，計時都要暫停 */
export const isModalOpen = (): boolean => document.querySelector('.modal:not([hidden])') !== null;

export function closeHelp(): void {
  open?.remove();
  open = null;
  nav = null;
}

/** game 為 null 時顯示全部遊戲（大廳） */
export function showHelp(game: GameKey | null): void {
  closeHelp();
  const items = game ? HELP.filter((h) => h.key === game) : HELP;
  nav = null;
  let idx = 0;
  const el = document.createElement('div');
  el.className = 'modal help-modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '玩法介紹');
  const many = items.length > 1;
  const draw = (): void => {
    const it = items[idx];
    el.innerHTML = `<div class="modal-card help-card">
      <h2>${game ? `${it.name}玩法` : '玩法介紹'}</h2>
      ${many ? `<div class="help-nav"><button class="btn btn-sub nav-btn" data-nav="-1" aria-label="上一個">‹</button><div class="help-page" aria-live="polite">${it.name}<small>${idx + 1} / ${items.length}</small></div><button class="btn btn-sub nav-btn" data-nav="1" aria-label="下一個">›</button></div>` : ''}
      <div class="help-body">${it.html}</div>
      <div class="modal-btns"><button class="btn" data-close>關閉</button></div>
    </div>`;
  };
  const go = (d: number): void => {
    idx = (idx + d + items.length) % items.length;
    draw();
    el.querySelector<HTMLElement>(`[data-nav="${d}"]`)?.focus();
  };
  nav = many ? go : null;
  draw();
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const step = t.closest<HTMLElement>('[data-nav]');
    if (step) { go(Number(step.dataset.nav)); return; }
    if (t === el || t.closest('[data-close]')) closeHelp();
  });
  document.body.append(el);
  open = el;
  el.querySelector<HTMLElement>('[data-close]')?.focus();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeHelp();
  else if (e.key === 'ArrowLeft') nav?.(-1);
  else if (e.key === 'ArrowRight') nav?.(1);
});
