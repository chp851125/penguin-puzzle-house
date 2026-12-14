// 過關視窗內容（各遊戲共用）：關卡名稱、標題、用時、按鈕；「回大廳」由 main.ts 統一處理
export function winCardHtml(title: string, hasNext: boolean): string {
  return `<div class="modal-card win-card">
          <p class="win-level">${title.replace(/（.*$/, '')}</p>
          <h3>過關了</h3>
          <p class="win-time"></p>
          <div class="win-btns">
            ${hasNext ? '<button class="btn win-next" data-act="next">下一關</button>' : ''}
            <button class="btn btn-sub" data-act="levels">回選關</button>
            <button class="btn btn-sub" data-act="lobby">回大廳</button>
            <button class="btn btn-sub" data-act="close-win">關閉</button>
          </div>
        </div>`;
}

// 「關閉」：收起過關視窗檢視盤面（各遊戲重畫時只切換 hidden，所以用 class 記住）；重新開始後再過關照常跳出。
// 收起後按工具列「下一關」直接前進，不再問「還沒過關」
document.addEventListener('click', (e) => {
  const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
  const win = document.querySelector('.win-modal');
  if (!win) return;
  if (act === 'close-win') win.classList.add('dismissed');
  else if (act === 'confirm') win.classList.remove('dismissed');
  else if (act === 'skip' && win.classList.contains('dismissed')) {
    e.stopPropagation();
    win.querySelector<HTMLElement>('.win-next')?.click();
  }
}, true);
