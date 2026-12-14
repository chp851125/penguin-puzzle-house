// 數和遊戲畫面（SVG）：白格填 1～9，同一段（橫向或縱向連續白格）數字不重複，且加總等於黑格上的提示
import { isModalOpen } from './help';
import { Saved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { winCardHtml } from './win';
import { boardState, createUndo, UNDO_BTN } from './undo';

export const KAKURO_HINTS = 3;

export interface KakuroOptions {
  puzzle: string; // "遮罩|解答"，遮罩 1＝白格 0＝黑格
  n: number;
  diff: string;
  level: number;
  resume?: Saved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

const U = 40;
const M = 6;
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

interface Run { cells: number[]; sum: number }

export function mountKakuro(root: HTMLElement, opts: KakuroOptions): () => void {
  const [maskStr, solStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const white = Array.from(maskStr, (ch) => ch === '1');
  const sol = Array.from(solStr, Number);

  // 找出所有段，以及每個黑格的橫向／縱向提示
  const runs: Run[] = [];
  const runH: (Run | null)[] = new Array(N).fill(null);
  const runV: (Run | null)[] = new Array(N).fill(null);
  const clueA: number[] = new Array(N).fill(0); // 黑格右邊的橫向提示
  const clueD: number[] = new Array(N).fill(0); // 黑格下方的縱向提示
  const clueRunA: (Run | null)[] = new Array(N).fill(null);
  const clueRunD: (Run | null)[] = new Array(N).fill(null);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      if (white[i]) continue;
      if (c + 1 < n && white[i + 1]) {
        const cells: number[] = [];
        for (let cc = c + 1; cc < n && white[r * n + cc]; cc++) cells.push(r * n + cc);
        const run = { cells, sum: cells.reduce((s, j) => s + sol[j], 0) };
        runs.push(run);
        cells.forEach((j) => { runH[j] = run; });
        clueA[i] = run.sum;
        clueRunA[i] = run;
      }
      if (r + 1 < n && white[i + n]) {
        const cells: number[] = [];
        for (let rr = r + 1; rr < n && white[rr * n + c]; rr++) cells.push(rr * n + c);
        const run = { cells, sum: cells.reduce((s, j) => s + sol[j], 0) };
        runs.push(run);
        cells.forEach((j) => { runV[j] = run; });
        clueD[i] = run.sum;
        clueRunD[i] = run;
      }
    }
  }

  const vals: number[] = new Array(N).fill(0);
  const notes: number[] = new Array(N).fill(0);
  const locked = new Set<number>();
  let hints = KAKURO_HINTS;
  let secs = 0;
  let selected = -1;
  let noteMode = false;
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.vals.length === N) {
    for (let i = 0; i < N; i++) {
      if (!white[i]) continue;
      vals[i] = rs.vals[i] || 0;
      notes[i] = rs.notes[i] || 0;
      if (rs.locked.includes(i) && vals[i] !== 0) locked.add(i);
    }
    hints = Math.max(0, Math.min(KAKURO_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono starbattle kakuro">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="kk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button class="btn btn-sub pad-num" data-n="${d}">${d}</button>`).join('')}</div>
      <div class="tools">
        <button class="btn btn-sub tb" data-act="note" aria-pressed="false"><i>✎</i><span>筆記</span></button>
        <button class="btn btn-sub tb" data-act="erase"><i>⌫</i><span>清除</span></button>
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

  // ===== 建立 SVG 盤面 =====
  const size = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg kk-svg', role: 'img', 'aria-label': '數和盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number) => M + c * U;
  const rects: SVGRectElement[] = [];
  const valEls: (SVGTextElement | null)[] = new Array(N).fill(null);
  const noteEls: (SVGTextElement[] | null)[] = new Array(N).fill(null);
  const clueEls: { a: SVGTextElement | null; d: SVGTextElement | null }[] = [];
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / n), c = i % n;
    const x = X(c), y = X(r);
    const rect = svgEl('rect', { x, y, width: U, height: U, class: white[i] ? 'kk-w' : 'kk-b' });
    rects.push(rect);
    svg.append(rect);
    clueEls.push({ a: null, d: null });
    if (!white[i]) {
      if (clueA[i] || clueD[i]) {
        svg.append(svgEl('line', { x1: x, y1: y, x2: x + U, y2: y + U, class: 'kk-diag' }));
        if (clueA[i]) {
          const t = svgEl('text', { x: x + U * 0.72, y: y + U * 0.4, class: 'kk-clue' });
          t.textContent = String(clueA[i]);
          clueEls[i].a = t;
          svg.append(t);
        }
        if (clueD[i]) {
          const t = svgEl('text', { x: x + U * 0.28, y: y + U * 0.86, class: 'kk-clue' });
          t.textContent = String(clueD[i]);
          clueEls[i].d = t;
          svg.append(t);
        }
      }
    }
  }
  const frame = svgEl('rect', { x: M, y: M, width: n * U, height: n * U, class: 'sb-frame' });
  const lines = svgEl('g', { class: 'sb-lines' });
  for (let k = 1; k < n; k++) {
    lines.append(svgEl('line', { x1: X(k), y1: M, x2: X(k), y2: M + n * U }));
    lines.append(svgEl('line', { x1: M, y1: X(k), x2: M + n * U, y2: X(k) }));
  }
  svg.append(lines, frame);
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  for (let i = 0; i < N; i++) {
    if (!white[i]) continue;
    const r = Math.floor(i / n), c = i % n;
    const x = X(c), y = X(r);
    const v = svgEl('text', { x: x + U / 2, y: y + U / 2 + 1, class: 'kk-val' });
    valEls[i] = v;
    svg.append(v);
    const ns: SVGTextElement[] = [];
    for (let d = 1; d <= 9; d++) {
      const t = svgEl('text', { x: x + 8 + ((d - 1) % 3) * 12, y: y + 9 + Math.floor((d - 1) / 3) * 11.5, class: 'kk-note' });
      t.textContent = String(d);
      t.style.display = 'none';
      ns.push(t);
      svg.append(t);
    }
    noteEls[i] = ns;
  }
  svg.append(sel);
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const noteBtn = root.querySelector<HTMLElement>('[data-act="note"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;
  const padBtns = Array.from(root.querySelectorAll<HTMLElement>('.pad-num'));

  const touched = (): boolean => vals.some((v) => v !== 0) || notes.some((m) => m !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('kakuro', { d: opts.diff, n: opts.level, vals: vals.slice(), notes: notes.slice(), locked: [...locked], secs, hints });
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const isWon = (): boolean => { for (let i = 0; i < N; i++) if (white[i] && vals[i] !== sol[i]) return false; return true; };

  /** 違規的格子：段內數字重複、總和超過提示，或填滿了但總和不對 */
  function badCells(): Set<number> {
    const bad = new Set<number>();
    for (const run of runs) {
      const seen = new Map<number, number>();
      let sum = 0, full = true;
      for (const i of run.cells) {
        const v = vals[i];
        if (!v) { full = false; continue; }
        sum += v;
        const j = seen.get(v);
        if (j !== undefined) { bad.add(i); bad.add(j); } else seen.set(v, i);
      }
      if (sum > run.sum || (full && sum !== run.sum)) run.cells.forEach((i) => { if (vals[i]) bad.add(i); });
    }
    return bad;
  }

  /** 已填滿且正確的段，提示數字變綠 */
  const runDone = (run: Run): boolean => run.cells.every((i) => vals[i] === sol[i]);

  const history = createUndo(boardState([vals, notes], locked));

  function render(): void {
    history.track();
    const bad = badCells();
    const hl = new Set<number>();
    if (selected >= 0) {
      runH[selected]?.cells.forEach((i) => hl.add(i));
      runV[selected]?.cells.forEach((i) => hl.add(i));
    }
    for (let i = 0; i < N; i++) {
      if (!white[i]) continue;
      const hasV = vals[i] !== 0;
      rects[i].classList.toggle('kk-hl', hl.has(i) && i !== selected);
      const v = valEls[i]!;
      v.textContent = hasV ? String(vals[i]) : '';
      v.classList.toggle('bad', bad.has(i));
      v.classList.toggle('locked', locked.has(i));
      noteEls[i]!.forEach((t, d) => { t.style.display = !hasV && (notes[i] & (1 << (d + 1))) ? '' : 'none'; });
    }
    for (let i = 0; i < N; i++) {
      const ce = clueEls[i];
      ce.a?.classList.toggle('done', clueRunA[i] !== null && runDone(clueRunA[i]!));
      ce.d?.classList.toggle('done', clueRunD[i] !== null && runDone(clueRunD[i]!));
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    noteBtn.classList.toggle('on', noteMode);
    noteBtn.setAttribute('aria-pressed', String(noteMode));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    padBtns.forEach((b) => b.classList.toggle('note', noteMode));
    if (won && !finished) {
      finished = true;
      recordClear('kakuro', opts.diff, opts.level, secs);
      clearSaved('kakuro');
    } else persist();
  }

  const cellAt = (clientX: number, clientY: number): number => {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * size - M;
    const y = ((clientY - box.top) / box.height) * size - M;
    const c = Math.floor(x / U), r = Math.floor(y / U);
    return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c;
  };

  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 0)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || !white[i]) return;
    e.preventDefault();
    selected = i;
    msgEl.textContent = '';
    render();
  });

  function input(d: number): void {
    if (selected < 0) { msgEl.textContent = '請先點選一個白格'; return; }
    if (locked.has(selected)) { msgEl.textContent = '這格已經是提示填入的'; return; }
    msgEl.textContent = '';
    if (noteMode) {
      if (vals[selected]) return;
      notes[selected] ^= 1 << d;
    } else {
      vals[selected] = vals[selected] === d ? 0 : d;
      notes[selected] = 0;
    }
  }

  function erase(): void {
    if (selected < 0 || locked.has(selected)) return;
    vals[selected] = 0;
    notes[selected] = 0;
  }

  function doHint(): void {
    if (selected < 0) { msgEl.textContent = '請先點選一個白格，再按提示'; return; }
    if (locked.has(selected)) { msgEl.textContent = '這格已經是提示填入的'; return; }
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    hints--;
    vals[selected] = sol[selected];
    notes[selected] = 0;
    locked.add(selected);
    msgEl.textContent = '已填入這格的正確數字並鎖定';
  }

  function doRestart(): void {
    vals.fill(0);
    notes.fill(0);
    locked.clear();
    hints = KAKURO_HINTS;
    secs = 0;
    selected = -1;
    noteMode = false;
    finished = false;
    msgEl.textContent = '';
    clearSaved('kakuro');
    history.clear();
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (b.dataset.n) input(Number(b.dataset.n));
    else if (act === 'note') noteMode = !noteMode;
    else if (act === 'erase') erase();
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
    const key = e.key;
    const move = (dr: number, dc: number): void => {
      if (selected < 0) { selected = white.indexOf(true); return; }
      let r = Math.floor(selected / n), c = selected % n;
      for (let step = 0; step < n; step++) {
        r += dr; c += dc;
        if (r < 0 || c < 0 || r >= n || c >= n) return;
        if (white[r * n + c]) { selected = r * n + c; return; }
      }
    };
    if (key === 'ArrowUp') move(-1, 0);
    else if (key === 'ArrowDown') move(1, 0);
    else if (key === 'ArrowLeft') move(0, -1);
    else if (key === 'ArrowRight') move(0, 1);
    else if (key >= '1' && key <= '9') input(Number(key));
    else if (key === 'Backspace' || key === 'Delete' || key === '0') erase();
    else if (key === 'n' || key === 'N') noteMode = !noteMode;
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
