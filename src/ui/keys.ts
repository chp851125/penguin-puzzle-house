// 按鈕的鍵盤快捷鍵（所有畫面共用）：按鍵＝點下對應按鈕，按鈕旁用 data-key 標出按鍵（電腦版才顯示，見 style.css）
// TIP_ONLY 的按鈕不畫鍵帽，改在滑鼠移上去的提示文字說明
// 對話框開著時只找最上層對話框裡的按鈕；否則找目前畫面上的按鈕

const ACT: Record<string, string> = {
  back: 'L', hint: 'H', restart: 'R', skip: 'Enter', undo: 'C', submit: 'Enter', start: 'Enter', resume: 'Enter',
  peek: 'V', note: 'N', erase: '⌫', rot: 'Z', flip: 'X',
};
const IN_MODAL: Record<string, string> = { next: 'Enter', levels: 'L', lobby: 'M', 'close-win': 'Esc', unpeek: 'Esc', cancel: 'Esc', confirm: 'Enter' };
const PAUSE: Record<string, string> = { resume: 'Esc', next: 'Enter', prev: '←', restart: 'R', levels: 'L', lobby: 'M' };
// 只標按鍵、實際動作由各遊戲自己的鍵盤處理（拖曳中旋轉、清除時跳格等需要遊戲狀態）
const LABEL_ONLY = new Set(['N', '⌫']);
const LABEL_ONLY_ACT = new Set(['rot', 'flip']);

// 過關視窗、暫停選單、標題列的返回與暫停、開始遊戲
const TIP_ONLY = '.win-card button, .pause-btns button, [data-act="back"], .pause-btn, [data-act="start"]';

const topModal = (): HTMLElement | null => {
  const all = document.querySelectorAll<HTMLElement>('.modal:not([hidden]):not(.dismissed)');
  return all.length ? all[all.length - 1] : null;
};

function keyOf(b: HTMLElement): string | null {
  const { act, p, v } = b.dataset;
  const modal = b.closest('.modal');
  if (modal) {
    if (p) return PAUSE[p] ?? null;
    if (b.hasAttribute('data-close')) return 'Esc';
    if (v === '0') return 'Esc';
    // 確認視窗的「確定」：只有預先聚焦它時 Enter 才有效（破壞性的確認維持聚焦取消）
    if (v === '1') return b.hasAttribute('data-enter') ? 'Enter' : null;
    if (!act) return null;
    // 大廳的確認視窗是刪除紀錄，不給 Enter
    if (act === 'confirm' && modal.closest('.lobby-screen, .lobby')) return null;
    return IN_MODAL[act] ?? null;
  }
  if (b.classList.contains('pause-btn')) return 'Esc';
  if (!act) return null;
  if (act.startsWith('mode-')) {
    const i = [...b.parentElement!.querySelectorAll('[data-act^="mode-"]')].indexOf(b);
    return ['Z', 'X'][i] ?? null;
  }
  if (act === 'back' && !b.closest('.game')) return 'M';
  // 有「送出」的遊戲（猜密碼），Enter 留給送出
  if (act === 'skip' && b.closest('.game')?.querySelector('[data-act="submit"]')) return null;
  return ACT[act] ?? null;
}

function pressed(e: KeyboardEvent): string | null {
  if (e.altKey || e.metaKey) return null;
  if (e.ctrlKey) return e.key.toLowerCase() === 'z' ? 'C' : null; // Ctrl+Z 也是復原
  if (e.key === 'Escape') return 'Esc';
  if (e.key === 'Enter') return 'Enter';
  if (e.key === 'ArrowLeft') return '←';
  return /^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : null;
}

function onKey(e: KeyboardEvent): void {
  const key = pressed(e);
  if (!key || LABEL_ONLY.has(key)) return;
  // 用 Tab 或程式聚焦到按鈕時，Enter 照瀏覽器原本的行為按下那顆
  if (key === 'Enter' && document.activeElement instanceof HTMLButtonElement) return;
  const scope = topModal();
  const buttons = (scope ?? document.body).querySelectorAll<HTMLButtonElement>('button');
  for (const b of buttons) {
    if (!scope && b.closest('.modal')) continue;
    if (LABEL_ONLY_ACT.has(b.dataset.act ?? '') || keyOf(b) !== key) continue;
    if (b.disabled || b.getClientRects().length === 0) continue;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) b.click();
    return;
  }
}

function label(): void {
  for (const b of document.querySelectorAll<HTMLElement>('button')) {
    const k = keyOf(b);
    if (k && !b.matches(TIP_ONLY)) b.dataset.key = k;
    else delete b.dataset.key;
    if (k && b.matches(TIP_ONLY) && !b.title) b.title = `快捷鍵：${k}`;
  }
}

export function installKeys(): void {
  window.addEventListener('keydown', onKey, true);
  // 滑鼠點按鈕不留焦點，之後按 Enter／空白鍵才不會又按到同一顆
  document.addEventListener('mousedown', (e) => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); });
  new MutationObserver(label).observe(document.body, { childList: true, subtree: true });
  label();
}
