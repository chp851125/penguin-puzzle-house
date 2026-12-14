// 共用確認視窗（置中、擋住背景），以及「離開遊戲前要不要確認」的狀態
export const guard = {
  /** 目前在未過關的遊戲中 */
  unfinished: () => false,
  /** 已有操作或計時（用來決定關閉分頁時是否跳出瀏覽器確認） */
  dirty: () => false,
  /** 已確認要離開，略過所有確認 */
  skip: false,
};

let openDialog: HTMLElement | null = null;

export function askConfirm(msg: string, okText = '確定', cancelText = '取消', enterOk = false): Promise<boolean> {
  openDialog?.remove();
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'modal confirm-modal';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="modal-card"><p>${msg}</p><div class="modal-btns">
      <button class="btn btn-sub" data-v="0">${cancelText}</button>
      <button class="btn btn-danger" data-v="1"${enterOk ? ' data-enter' : ''}>${okText}</button></div></div>`;
    const done = (v: boolean): void => {
      document.removeEventListener('keydown', onKey, true);
      el.remove();
      if (openDialog === el) openDialog = null;
      resolve(v);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') { e.stopPropagation(); done(false); }
    };
    el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (b) done(b.dataset.v === '1');
    });
    document.addEventListener('keydown', onKey, true);
    document.body.append(el);
    openDialog = el;
    el.querySelector<HTMLElement>(enterOk ? '[data-v="1"]' : 'button')?.focus();
  });
}
