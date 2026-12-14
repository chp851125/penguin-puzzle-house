// 遊戲畫面（DOM）
import { isModalOpen } from './help';
import {
  Game, newGame, select, moveSelection, inputNumber, clearCell, toggleNoteMode,
  restart, findConflicts, useHint, MAX_HINTS,
} from '../game/board';
import { Saved, clearSaved, fmtTime, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { isEnabled } from '../game/records';
import { winCardHtml } from './win';
import { createUndo, UNDO_BTN } from './undo';

export interface GameOptions {
  puzzle: string;
  solution: string;
  diff: string;
  level: number;
  resume?: Saved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null; // 最後一關為 null
}

export function mountGame(root: HTMLElement, opts: GameOptions): () => void {
  const { title } = opts;
  const g: Game = newGame(opts.puzzle, opts.solution);
  let secs = 0;
  let finished = false;
  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    g.cells.forEach((c, i) => {
      if (c.given) return;
      c.value = rs.vals[i] || 0;
      c.notes = rs.notes[i] || 0;
      c.locked = rs.locked.includes(i) && c.value !== 0;
    });
    g.hints = Math.max(0, Math.min(MAX_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${title}</h2></div>
      <div class="board" role="grid" aria-label="數獨盤面"></div>
      <div class="side">
      <span class="timer" aria-label="計時">00:00</span>
      <div class="pad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="btn btn-sub pad-num" data-n="${n}">${n}</button>`).join('')}
      </div>
      <p class="hint-msg" aria-live="polite"></p>
      <div class="tools">
        <button class="btn btn-sub tb" data-act="note" aria-pressed="false"><i>✎</i><span>筆記</span></button>
        <button class="btn btn-sub tb" data-act="erase"><i>⌫</i><span>清除</span></button>
        ${UNDO_BTN}
        <button class="btn btn-sub tb" data-act="hint"><i>💡</i><span>提示</span><b class="cnt">3</b></button>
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

  const boardEl = root.querySelector<HTMLDivElement>('.board')!;
  const winEl = root.querySelector<HTMLDivElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLDivElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;
  const noteBtn = root.querySelector<HTMLButtonElement>('[data-act="note"]')!;

  const padBtns = Array.from(root.querySelectorAll<HTMLElement>('.pad-num'));
  const rowOf = (i: number): number => Math.floor(i / 9);
  const boxOf = (i: number): number => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
  const cellEls: HTMLDivElement[] = [];
  for (let i = 0; i < 81; i++) {
    const el = document.createElement('div');
    el.className = 'cell';
    el.dataset.i = String(i);
    el.setAttribute('role', 'gridcell');
    cellEls.push(el);
    boardEl.appendChild(el);
  }

  function persist(): void {
    if (finished || g.won) return;
    const used = g.cells.some((c) => !c.given && (c.value !== 0 || c.notes !== 0));
    if (!used && secs === 0) return;
    saveProgress('sudoku', {
      d: opts.diff,
      n: opts.level,
      vals: g.cells.map((c) => (c.given ? 0 : c.value)),
      notes: g.cells.map((c) => c.notes),
      locked: g.cells.flatMap((c, i) => (c.locked ? [i] : [])),
      secs,
      hints: g.hints,
    });
  }

  const running = (): boolean => !document.hidden && !isModalOpen() && !g.won;
  const timer = window.setInterval(() => {
    if (!running()) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const history = createUndo({
    get: () => JSON.stringify(g.cells.map((c) => [c.value, c.notes, c.locked])),
    set: (s) => (JSON.parse(s) as [number, number, boolean][]).forEach(([value, notes, locked], i) => Object.assign(g.cells[i], { value, notes, locked })),
  });

  function render(): void {
    history.track();
    const bad = findConflicts(g.cells);
    const sel = g.selected;
    const sv = sel >= 0 ? g.cells[sel].value : 0;
    const count = new Array(10).fill(0) as number[];
    g.cells.forEach((c, i) => { if (c.value && !bad.has(i)) count[c.value]++; });
    padBtns.forEach((b) => b.classList.toggle('done', count[Number(b.dataset.n)] === 9));
    cellEls.forEach((el, i) => {
      const c = g.cells[i];
      el.classList.toggle('given', c.given);
      el.classList.toggle('user', !c.given && c.value !== 0);
      el.classList.toggle('conflict', bad.has(i));
      el.classList.toggle('selected', i === sel);
      const line = sel >= 0 && i !== sel && (rowOf(i) === rowOf(sel) || i % 9 === sel % 9);
      el.classList.toggle('peer-line', line);
      el.classList.toggle('peer-box', sel >= 0 && i !== sel && !line && boxOf(i) === boxOf(sel));
      el.classList.toggle('same', sv !== 0 && i !== sel && c.value === sv);
      if (c.value !== 0) {
        el.textContent = String(c.value);
      } else if (c.notes !== 0) {
        let h = '<div class="notes">';
        for (let n = 1; n <= 9; n++) h += `<span>${c.notes & (1 << (n - 1)) ? n : ''}</span>`;
        el.innerHTML = h + '</div>';
      } else {
        el.textContent = '';
      }
    });
    noteBtn.querySelector('span')!.textContent = g.noteMode ? '筆記開' : '筆記';
    noteBtn.setAttribute('aria-pressed', String(g.noteMode));
    noteBtn.classList.toggle('on', g.noteMode);
    winEl.hidden = !g.won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(g.hints);
    timerEl.textContent = fmtTime(secs);
    if (g.won && !finished) {
      finished = true;
      recordClear('sudoku', opts.diff, opts.level, secs);
      clearSaved('sudoku');
    } else persist();
  }

  boardEl.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('.cell');
    if (t) {
      select(g, Number(t.dataset.i));
      render();
    }
  });

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.n) inputNumber(g, Number(b.dataset.n));
    else if (b.dataset.act === 'note') toggleNoteMode(g);
    else if (b.dataset.act === 'erase') clearCell(g);
    else if (b.dataset.act === 'hint') {
      const res = useHint(g);
      msgEl.textContent = {
        used: '已填入正確答案並鎖定',
        'none-left': '提示次數用完了',
        'no-select': '請先選一個空格或填錯的格子，再按提示',
        correct: '這格不需要提示（不扣次數）',
      }[res];
    }
    else if (b.dataset.act === 'undo') { if (!g.won) { history.undo(); msgEl.textContent = ''; } }
    else if (b.dataset.act === 'restart') modal.hidden = false;
    else if (b.dataset.act === 'back' || b.dataset.act === 'levels') return opts.onBack();
    else if (b.dataset.act === 'next') return opts.onNext?.();
    else if (b.dataset.act === 'skip') {
      // 還沒過關就跳下一關：先確認
      void askConfirm(`這一關還沒過關，確定要直接進下一關嗎？${isEnabled() ? '本關進度會先保存。' : '紀錄是關閉的，進度不會保存。'}`, '下一關', '繼續玩', true)
        .then((ok) => { if (ok) opts.onNext?.(); });
      return;
    }
    else if (b.dataset.act === 'cancel') modal.hidden = true;
    else if (b.dataset.act === 'confirm') { doRestart(); modal.hidden = true; }
    render();
  });

  function doRestart(): void {
    restart(g);
    secs = 0;
    finished = false;
    msgEl.textContent = '';
    clearSaved('sudoku');
    history.clear();
  }

  // 離開遊戲前的確認（瀏覽器上一頁由 main.ts 處理）
  guard.unfinished = () => !g.won;
  guard.dirty = () => !g.won && (secs > 0 || g.cells.some((c) => !c.given && (c.value !== 0 || c.notes !== 0)));

  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (g.won) return;
    if (!modal.hidden) {
      if (e.key === 'Escape') {
        modal.hidden = true;
      }
      return;
    }
    const k = e.key;
    if (k >= '1' && k <= '9') inputNumber(g, Number(k));
    else if (k === 'Backspace' || k === 'Delete') clearCell(g);
    else if (k === 'n' || k === 'N') toggleNoteMode(g);
    else if (k === 'ArrowUp') moveSelection(g, -1, 0);
    else if (k === 'ArrowDown') moveSelection(g, 1, 0);
    else if (k === 'ArrowLeft') moveSelection(g, 0, -1);
    else if (k === 'ArrowRight') moveSelection(g, 0, 1);
    else return;
    e.preventDefault();
    render();
  };
  document.addEventListener('keydown', onKey);

  render();
  return () => {
    persist();
    guard.unfinished = () => false;
    guard.dirty = () => false;
    window.clearInterval(timer);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', persist);
    history.dispose();
  };
}
