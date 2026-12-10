// 遊戲中按 ESC（或電腦版右上角「☰」）跳出的暫停選單：繼續、重新開始、上一關、下一關、回選關、回大廳
// 視窗是 .modal，開著時計時會暫停；開著時鍵盤不會傳到遊戲（避免方向鍵還在移動）
import { isEnabled } from '../game/records';

export interface PauseActions {
  title: string;
  unfinished: boolean;
  restart: () => void;
  prev: (() => void) | null;
  next: (() => void) | null;
  levels: () => void;
  lobby: () => void;
}

let el: HTMLElement | null = null;

export const isPauseOpen = (): boolean => el !== null;

export function closePause(): void {
  el?.remove();
  el = null;
  window.removeEventListener('keydown', onKey, true);
}

function onKey(e: KeyboardEvent): void {
  if (!el) return;
  // 開著選單時，按鍵都不傳給遊戲；Enter／空白鍵仍會按下目前聚焦的按鈕
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); closePause(); }
}

export function openPause(a: PauseActions): void {
  closePause();
  const note = a.unfinished
    ? `<p class="pause-note">這一關還沒過關${isEnabled() ? '，離開時進度會保存，之後可從「繼續遊戲」接續。' : '。紀錄是關閉的，離開後進度不會保存。'}</p>`
    : '';
  el = document.createElement('div');
  el.className = 'modal pause-modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', '暫停選單');
  el.innerHTML = `<div class="modal-card pause-card">
    <div class="pause-peng" aria-hidden="true"><img src="${import.meta.env.BASE_URL}art/hero/${Math.random() < 0.5 ? 0 : 1}-sleep.webp" alt="" draggable="false"></div>
    <h3>暫停一下</h3>
    <p class="pause-title">${a.title}</p>
    ${note}
    <div class="pause-btns">
      <button class="btn pause-main" data-p="resume">▶ 繼續遊戲</button>
      <button class="btn btn-sub" data-p="prev"${a.prev ? '' : ' disabled'}>‹ 上一關</button>
      <button class="btn btn-sub" data-p="next"${a.next ? '' : ' disabled'}>下一關 ›</button>
      <button class="btn btn-danger pause-wide" data-p="restart">↺ 重新開始本關</button>
      <button class="btn btn-sub" data-p="levels">回選關</button>
      <button class="btn btn-sub" data-p="lobby">回大廳</button>
    </div>
    <p class="pause-key">按 Esc 繼續</p>
  </div>`;
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === el) { closePause(); return; }
    const b = t.closest<HTMLButtonElement>('[data-p]');
    if (!b || b.disabled) return;
    const act = b.dataset.p;
    closePause();
    if (act === 'restart') a.restart();
    else if (act === 'prev') a.prev?.();
    else if (act === 'next') a.next?.();
    else if (act === 'levels') a.levels();
    else if (act === 'lobby') a.lobby();
  });
  window.addEventListener('keydown', onKey, true);
  document.body.append(el);
  el.querySelector<HTMLElement>('.pause-main')?.focus();
}
