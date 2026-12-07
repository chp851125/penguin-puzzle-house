// 遊戲畫面（DOM）
import {
  Game, newGame, select, moveSelection, inputNumber, clearCell, toggleNoteMode,
  restart, findConflicts, isPeer,
} from '../game/board';
import { decorHtml } from './decor';

export interface GameOptions {
  puzzle: string;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null; // 最後一關為 null
}

export function mountGame(root: HTMLElement, opts: GameOptions): () => void {
  const { title } = opts;
  const g: Game = newGame(opts.puzzle);

  root.innerHTML = `
    <main class="game">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${title}</h2></div>
      <div class="board" role="grid" aria-label="數獨盤面"></div>
      <div class="win" hidden>
        <div>🎉 過關了！太棒了！</div>
        <div class="modal-btns">
          <button class="btn btn-sub" data-act="levels">回選關</button>
          ${opts.onNext ? '<button class="btn" data-act="next">下一關</button>' : ''}
        </div>
      </div>
      <div class="pad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="btn btn-sub pad-num" data-n="${n}">${n}</button>`).join('')}
      </div>
      <div class="tools">
        <button class="btn btn-sub" data-act="note" aria-pressed="false">筆記：關</button>
        <button class="btn btn-sub" data-act="erase">清除</button>
        <button class="btn btn-danger" data-act="restart">重新開始本關</button>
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
      ${decorHtml(1)}
    </main>`;

  const boardEl = root.querySelector<HTMLDivElement>('.board')!;
  const winEl = root.querySelector<HTMLDivElement>('.win')!;
  const modal = root.querySelector<HTMLDivElement>('.modal')!;
  const noteBtn = root.querySelector<HTMLButtonElement>('[data-act="note"]')!;

  const cellEls: HTMLDivElement[] = [];
  for (let i = 0; i < 81; i++) {
    const el = document.createElement('div');
    el.className = 'cell';
    el.dataset.i = String(i);
    el.setAttribute('role', 'gridcell');
    cellEls.push(el);
    boardEl.appendChild(el);
  }

  function render(): void {
    const bad = findConflicts(g.cells);
    const sel = g.selected;
    cellEls.forEach((el, i) => {
      const c = g.cells[i];
      el.classList.toggle('given', c.given);
      el.classList.toggle('user', !c.given && c.value !== 0);
      el.classList.toggle('conflict', bad.has(i));
      el.classList.toggle('selected', i === sel);
      el.classList.toggle('peer', sel >= 0 && isPeer(sel, i));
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
    noteBtn.textContent = `筆記：${g.noteMode ? '開' : '關'}`;
    noteBtn.setAttribute('aria-pressed', String(g.noteMode));
    noteBtn.classList.toggle('on', g.noteMode);
    winEl.hidden = !g.won;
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
    else if (b.dataset.act === 'restart') modal.hidden = false;
    else if (b.dataset.act === 'back' || b.dataset.act === 'levels') return opts.onBack();
    else if (b.dataset.act === 'next') return opts.onNext?.();
    else if (b.dataset.act === 'cancel') modal.hidden = true;
    else if (b.dataset.act === 'confirm') {
      restart(g);
      modal.hidden = true;
    }
    render();
  });

  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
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
  return () => document.removeEventListener('keydown', onKey);
}
