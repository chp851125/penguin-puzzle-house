// 數織遊戲畫面（DOM）：點或拖曳塗色／打叉，上方與左側是數字提示
import { isModalOpen } from './help';
import { NonoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { winCardHtml } from './win';
import { boardState, createUndo, UNDO_BTN } from './undo';

export const NONO_HINTS = 3;

export interface NonoOptions {
  solution: string; // n*n 的 0/1
  diff: string;
  level: number;
  resume?: NonoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

export function clueOf(line: number[]): number[] {
  const r: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) run++;
    else if (run) { r.push(run); run = 0; }
  }
  if (run) r.push(run);
  return r.length ? r : [0];
}

/** 玩家塗出的連續段長度已和提示相同的列、行，剩下的空格自動打叉。只看提示不看解答，即時計算、不存檔 */
export function autoCross(cells: number[], n: number, rowClues: number[][], colClues: number[][]): Set<number> {
  const out = new Set<number>();
  const scan = (idx: number[], clue: number[]): void => {
    const line = idx.map((i) => (cells[i] === 1 ? 1 : 0));
    // 還沒塗任何格子的列、行（例如提示是 0）不先標，避免一開始就送分
    if (!line.includes(1) || clueOf(line).join() !== clue.join()) return;
    idx.forEach((i) => { if (cells[i] === 0) out.add(i); });
  };
  for (let k = 0; k < n; k++) {
    scan(Array.from({ length: n }, (_, c) => k * n + c), rowClues[k]);
    scan(Array.from({ length: n }, (_, r) => r * n + k), colClues[k]);
  }
  return out;
}

/** 已完成的數字：玩家塗出的連續段，位置與長度和答案某一段完全一致，該段的提示數字才變灰 */
function runsOf(line: number[]): string[] {
  const r: string[] = [];
  let start = -1;
  for (let i = 0; i <= line.length; i++) {
    if (i < line.length && line[i] === 1) { if (start < 0) start = i; }
    else if (start >= 0) { r.push(`${start}:${i - start}`); start = -1; }
  }
  return r;
}

function markClue(el: HTMLElement, line: number[], sol: number[], clue: number[]): void {
  const have = new Set(runsOf(line));
  const want = runsOf(sol);
  const spans = el.querySelectorAll('span');
  const flags = clue.map((_, i) => (clue[0] === 0 ? !line.includes(1) : have.has(want[i])));
  spans.forEach((sp, i) => sp.classList.toggle('done', flags[i]));
  el.classList.toggle('done', flags.every(Boolean));
}


export function mountNonogram(root: HTMLElement, opts: NonoOptions): () => void {
  const sol = Array.from(opts.solution, Number);
  const n = Math.round(Math.sqrt(sol.length));
  const cells: number[] = new Array(n * n).fill(0); // 0 空 1 填 2 叉
  const locked = new Set<number>();
  let hints = NONO_HINTS;
  let secs = 0;
  let selected = -1;
  let mode: 1 | 2 = 1;
  let won = false;
  let finished = false;

  const rowLine = (r: number): number[] => sol.slice(r * n, r * n + n);
  const colLine = (c: number): number[] => Array.from({ length: n }, (_, r) => sol[r * n + c]);
  const rowClues = Array.from({ length: n }, (_, r) => clueOf(rowLine(r)));
  const colClues = Array.from({ length: n }, (_, c) => clueOf(colLine(c)));
  const rc = Math.max(...rowClues.map((x) => x.length));
  const cc = Math.max(...colClues.map((x) => x.length));

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    rs.cells.forEach((v, i) => { cells[i] = v; });
    hints = Math.max(0, Math.min(NONO_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  let grid = `<div class="ng-corner"></div>`;
  for (let c = 0; c < n; c++) grid += `<div class="ng-clue ng-col${(c + 1) % 5 === 0 && c < n - 1 ? ' g5' : ''}" data-c="${c}">${colClues[c].map((v) => `<span>${v}</span>`).join('')}</div>`;
  for (let r = 0; r < n; r++) {
    grid += `<div class="ng-clue ng-row${(r + 1) % 5 === 0 && r < n - 1 ? ' g5' : ''}" data-r="${r}">${rowClues[r].map((v) => `<span>${v}</span>`).join('')}</div>`;
    for (let c = 0; c < n; c++) {
      grid += `<div class="ng-cell${(c + 1) % 5 === 0 && c < n - 1 ? ' g5c' : ''}${(r + 1) % 5 === 0 && r < n - 1 ? ' g5r' : ''}${c === n - 1 ? ' le' : ''}${r === n - 1 ? ' lb' : ''}${c === 0 ? ' fc' : ''}${r === 0 ? ' ft' : ''}" data-i="${r * n + c}" role="gridcell"></div>`;
    }
  }

  root.innerHTML = `
    <main class="game nono">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="ng-grid" role="grid" aria-label="數織盤面" style="--n:${n};--rc:${rc};--cc:${cc}">${grid}</div></div>
      <div class="side">
      <div class="tools">
        <button class="btn btn-sub tb on" data-act="mode-fill" aria-pressed="true"><i>■</i><span>填色</span></button>
        <button class="btn btn-sub tb" data-act="mode-cross" aria-pressed="false"><i>✕</i><span>打叉</span></button>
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

  const gridEl = root.querySelector<HTMLElement>('.ng-grid')!;
  const cellEls = Array.from(root.querySelectorAll<HTMLElement>('.ng-cell'));
  const rowEls = Array.from(root.querySelectorAll<HTMLElement>('.ng-row'));
  const colEls = Array.from(root.querySelectorAll<HTMLElement>('.ng-col'));
  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;
  const fillBtn = root.querySelector<HTMLElement>('[data-act="mode-fill"]')!;
  const crossBtn = root.querySelector<HTMLElement>('[data-act="mode-cross"]')!;

  const touched = (): boolean => cells.some((v) => v !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('nonogram', { d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints });
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const isWon = (): boolean => sol.every((s, i) => (cells[i] === 1) === (s === 1));

  const history = createUndo(boardState([cells], locked));

  function render(): void {
    history.track();
    const auto = autoCross(cells, n, rowClues, colClues);
    cellEls.forEach((el, i) => {
      el.classList.toggle('fill', cells[i] === 1);
      el.classList.toggle('cross', cells[i] === 2 || auto.has(i));
      el.classList.toggle('auto', auto.has(i));
      el.classList.toggle('locked', locked.has(i));
      el.classList.toggle('selected', i === selected);
    });
    const sr = selected >= 0 ? Math.floor(selected / n) : -1;
    const sc = selected >= 0 ? selected % n : -1;
    cellEls.forEach((el, i) => el.classList.toggle('hl', sr >= 0 && (Math.floor(i / n) === sr || i % n === sc)));
    rowEls.forEach((el, r) => el.classList.toggle('hl', r === sr));
    colEls.forEach((el, c) => el.classList.toggle('hl', c === sc));
    for (let r = 0; r < n; r++) {
      const line = cells.slice(r * n, r * n + n).map((v) => (v === 1 ? 1 : 0));
      markClue(rowEls[r], line, rowLine(r), rowClues[r]);
    }
    for (let c = 0; c < n; c++) {
      const line = Array.from({ length: n }, (_, r) => (cells[r * n + c] === 1 ? 1 : 0));
      markClue(colEls[c], line, colLine(c), colClues[c]);
    }
    fillBtn.classList.toggle('on', mode === 1);
    crossBtn.classList.toggle('on', mode === 2);
    fillBtn.setAttribute('aria-pressed', String(mode === 1));
    crossBtn.setAttribute('aria-pressed', String(mode === 2));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    if (won && !finished) {
      finished = true;
      recordClear('nonogram', opts.diff, opts.level, secs);
      clearSaved('nonogram');
    } else persist();
  }

  // ===== 點擊與拖曳塗色：第一格決定要塗上還是擦掉，拖曳時鎖定同一列或同一行 =====
  let drag: { val: number; start: number; axis: 'r' | 'c' | null } | null = null;

  const cellAt = (x: number, y: number): number => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('.ng-cell');
    return el ? Number(el.dataset.i) : -1;
  };
  const paint = (i: number, val: number): void => {
    if (locked.has(i)) return;
    cells[i] = val;
  };

  gridEl.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 2)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    selected = i;
    const m = e.pointerType === 'mouse' && e.button === 2 ? 2 : mode; // 電腦右鍵＝打叉
    const val = cells[i] === m ? 0 : m;
    drag = { val, start: i, axis: null };
    paint(i, val);
    msgEl.textContent = '';
    render();
  });
  gridEl.addEventListener('pointermove', (e) => {
    if (!drag) return;
    let i = cellAt(e.clientX, e.clientY);
    if (i < 0 || i === drag.start && !drag.axis) return;
    const sr = Math.floor(drag.start / n), sc = drag.start % n;
    const r = Math.floor(i / n), c = i % n;
    if (!drag.axis) {
      if (r === sr && c === sc) return;
      drag.axis = Math.abs(c - sc) >= Math.abs(r - sr) ? 'r' : 'c';
    }
    i = drag.axis === 'r' ? sr * n + c : r * n + sc; // 鎖定在起點所在的列／行
    if (cells[i] !== drag.val) {
      paint(i, drag.val);
      selected = i;
      render();
    }
  });
  const endDrag = (): void => { drag = null; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  function doHint(): void {
    if (selected < 0) { msgEl.textContent = '請先點選一格，再按提示'; return; }
    const want = sol[selected] === 1 ? 1 : 2;
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    hints--;
    cells[selected] = want;
    locked.add(selected);
    msgEl.textContent = want === 1 ? '這格要塗色，已填入並鎖定' : '這格是空白，已打叉並鎖定';
  }

  function doRestart(): void {
    cells.fill(0);
    locked.clear();
    hints = NONO_HINTS;
    secs = 0;
    selected = -1;
    finished = false;
    msgEl.textContent = '';
    clearSaved('nonogram');
    history.clear();
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'mode-fill') mode = 1;
    else if (act === 'mode-cross') mode = 2;
    else if (act === 'hint') doHint();
    else if (act === 'undo') { if (!won) { history.undo(); msgEl.textContent = ''; } }
    else if (act === 'restart') modal.hidden = false;
    else if (act === 'back' || act === 'levels') return opts.onBack();
    else if (act === 'next') return opts.onNext?.();
    else if (act === 'skip') {
      void askConfirm(`這一關還沒過關，確定要直接進下一關嗎？${isEnabled() ? '本關進度會先保存。' : '紀錄是關閉的，進度不會保存。'}`, '下一關', '繼續玩', true)
        .then((ok) => { if (ok) opts.onNext?.(); });
      return;
    }
    else if (act === 'cancel') modal.hidden = true;
    else if (act === 'confirm') { doRestart(); modal.hidden = true; }
    render();
  });

  guard.unfinished = () => !won;
  guard.dirty = () => !won && (secs > 0 || touched());

  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || won) return;
    if (!modal.hidden) { if (e.key === 'Escape') modal.hidden = true; return; }
    const k = e.key;
    const move = (dr: number, dc: number): void => {
      if (selected < 0) selected = 0;
      else {
        const r = Math.min(n - 1, Math.max(0, Math.floor(selected / n) + dr));
        const c = Math.min(n - 1, Math.max(0, (selected % n) + dc));
        selected = r * n + c;
      }
    };
    if (k === 'ArrowUp') move(-1, 0);
    else if (k === 'ArrowDown') move(1, 0);
    else if (k === 'ArrowLeft') move(0, -1);
    else if (k === 'ArrowRight') move(0, 1);
    else if ((k === ' ' || k === 'Backspace' || k === 'Delete') && selected >= 0) {
      const v = k === ' ' ? mode : 0;
      paint(selected, cells[selected] === v ? 0 : v);
    } else return;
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
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
}
