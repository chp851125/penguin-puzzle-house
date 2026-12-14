// 新遊戲共用的遊戲畫面外框：標題列、計時、提示次數、重來確認、過關視窗、跳下一關、存檔與離開確認
// 各遊戲只要畫盤面、處理自己的操作，改完狀態呼叫 frame.update()
import { isModalOpen } from './help';
import { GameId, NonoSaved, Saved, SokoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { winCardHtml } from './win';
import { BoardState, createUndo, UNDO_BTN } from './undo';

export interface CommonOptions {
  puzzle: string;
  n: number;
  diff: string;
  level: number;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

export interface FrameSpec {
  id: GameId;
  cls: string; // main 的額外 class（決定版面）
  opts: CommonOptions;
  pad?: string; // 工具列上方的數字鍵等
  tools: string; // 遊戲自己的工具按鈕（提示、重來、下一關由外框補上）
  hints: number;
  secs: number;
  isWon: () => boolean;
  touched: () => boolean;
  snapshot: (secs: number, hints: number) => Saved | NonoSaved | SokoSaved;
  restart: () => void; // 清空盤面（提示次數與時間由外框重設）
  act: (act: string, el: HTMLElement) => void; // 遊戲自己的按鈕
  key?: (e: KeyboardEvent) => boolean; // 處理了就回傳 true
  state: BoardState; // 供復原用的盤面快照
  render: () => void; // 重畫盤面（最後要呼叫 frame.update()）
}

export interface Frame {
  box: HTMLElement;
  msg: (t: string) => void;
  /** 用掉一次提示；沒有次數時回傳 false 並顯示訊息 */
  useHint: () => boolean;
  hints: () => number;
  won: () => boolean;
  update: () => void;
  dispose: () => void;
}

export function tb(act: string, icon: string, label: string, on = false): string {
  return `<button class="btn btn-sub tb${on ? ' on' : ''}" data-act="${act}"${act.startsWith('mode-') ? ` aria-pressed="${on}"` : ''}><i>${icon}</i><span>${label}</span></button>`;
}

export function mountFrame(root: HTMLElement, s: FrameSpec): Frame {
  const { opts } = s;
  const MAXH = s.hints;
  let hints = MAXH;
  let secs = s.secs;
  let won = false;
  let finished = false;
  root.innerHTML = `
    <main class="game nono ${s.cls}">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      ${s.pad ?? ''}
      <div class="tools">
        ${s.tools}
        ${UNDO_BTN}
        <button class="btn btn-sub tb" data-act="hint"><i>💡</i><span>提示</span><b class="cnt">${hints}</b></button>
        <button class="btn btn-danger tb" data-act="restart"><i>↺</i><span>重來</span></button>
        ${opts.onNext ? '<button class="btn btn-sub tb" data-act="skip"><i>⏭</i><span>下一關</span></button>' : ''}
      </div>
      </div>
      <div class="modal" hidden>
        <div class="modal-card">
          <p>確定要重新開始本關嗎？目前的進度會清空。</p>
          <div class="modal-btns">
            <button class="btn btn-sub" data-act="cancel">取消</button>
            <button class="btn btn-danger" data-act="confirm">重新開始</button>
          </div>
        </div>
      </div>
      <div class="modal win-modal" hidden role="dialog" aria-modal="true">
        ${winCardHtml(opts.title, !!opts.onNext)}
      </div>
      ${decorHtml(1)}
    </main>`;

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintCnt = root.querySelector<HTMLElement>('[data-act="hint"] .cnt')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;

  function persist(): void {
    if (finished || won) return;
    if (!s.touched() && secs === 0) return;
    saveProgress(s.id, s.snapshot(secs, hints));
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const history = createUndo(s.state);

  const frame: Frame = {
    box: root.querySelector<HTMLElement>('.sl-box')!,
    msg: (t) => { msgEl.textContent = t; },
    useHint: () => {
      if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return false; }
      hints--;
      return true;
    },
    hints: () => hints,
    won: () => won,
    update: () => {
      history.track();
      won = s.isWon();
      winEl.hidden = !won;
      winTime.textContent = `用時 ${fmtTime(secs)}`;
      hintCnt.textContent = String(hints);
      timerEl.textContent = fmtTime(secs);
      if (won && !finished) {
        finished = true;
        recordClear(s.id, opts.diff, opts.level, secs);
        clearSaved(s.id);
      } else persist();
    },
    dispose: () => {
      persist();
      guard.unfinished = () => false;
      guard.dirty = () => false;
      window.clearInterval(timer);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', persist);
      history.dispose();
    },
  };

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act ?? '';
    if (act === 'restart') modal.hidden = false;
    else if (act === 'back' || act === 'levels') return opts.onBack();
    else if (act === 'next') return opts.onNext?.();
    else if (act === 'skip') {
      void askConfirm(`這一關還沒過關，確定要直接進下一關嗎？${isEnabled() ? '本關進度會先保存。' : '紀錄是關閉的，進度不會保存。'}`, '下一關', '繼續玩', true)
        .then((ok) => { if (ok) opts.onNext?.(); });
      return;
    }
    else if (act === 'undo') { if (!won) { history.undo(); msgEl.textContent = ''; } }
    else if (act === 'cancel') modal.hidden = true;
    else if (act === 'confirm') {
      s.restart();
      hints = MAXH;
      secs = 0;
      finished = false;
      msgEl.textContent = '';
      clearSaved(s.id);
      history.clear();
      modal.hidden = true;
    } else {
      if (won) return;
      s.act(act, b);
    }
    s.render();
  });

  guard.unfinished = () => !won;
  guard.dirty = () => !won && (secs > 0 || s.touched());

  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || won) return;
    if (!modal.hidden) { if (e.key === 'Escape') modal.hidden = true; return; }
    if (isModalOpen()) return;
    if (s.key?.(e)) { e.preventDefault(); s.render(); }
  };
  document.addEventListener('keydown', onKey);

  return frame;
}

/** 讓 resume 的提示次數與時間合法 */
export function resumeNums(rs: { hints: number; secs: number }, max: number): { hints: number; secs: number } {
  return { hints: Math.max(0, Math.min(max, rs.hints)), secs: Math.max(0, Math.floor(rs.secs)) };
}

export const NS = 'http://www.w3.org/2000/svg';
export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

/** 依格子座標算出點到哪一格（-1＝盤外） */
export function cellPicker(svg: SVGSVGElement, w: number, h: number, U: number, M: number, vbW: number, vbH: number): (x: number, y: number) => number {
  return (clientX, clientY) => {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * vbW - M;
    const y = ((clientY - box.top) / box.height) * vbH - M;
    const c = Math.floor(x / U), r = Math.floor(y / U);
    return c < 0 || r < 0 || c >= w || r >= h ? -1 : r * w + c;
  };
}
