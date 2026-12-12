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
          </div>
        </div>`;
}
