// 數字盤面共用（數塊、數域）：選格、數字鍵、筆記、清除、提示、鍵盤；各遊戲提供違規判斷與額外繪製
import { boardState } from './undo';
import { GameId, Saved } from '../game/records';
import { CommonOptions, cellPicker, mountFrame, resumeNums, svgEl, tb } from './shell';

const U = 44;
const M = 8;

export interface NumGridSpec {
  id: GameId;
  cls: string;
  aria: string;
  maxV: number;
  sol: number[];
  given: number[];
  hints: number;
  /** 盤面格子畫好後，加上框線等（只呼叫一次） */
  decorate?: (svg: SVGSVGElement, X: (c: number) => number, U: number) => void;
  /** 違規的格子 */
  bad: (vals: number[]) => Set<number>;
  /** 每次重畫時額外處理（例如依數字畫邊框） */
  paint?: (vals: number[], rects: SVGRectElement[]) => void;
}

export function mountNumGrid(root: HTMLElement, opts: CommonOptions & { resume?: Saved | null }, s: NumGridSpec): () => void {
  const { n } = opts;
  const N = n * n;
  const { given, sol, maxV } = s;
  const nums = Array.from({ length: maxV }, (_, k) => k + 1);
  const vals = given.slice();
  const notes: number[] = new Array(N).fill(0);
  const locked = new Set<number>();
  let selected = -1;
  let noteMode = false;
  let start = { hints: s.hints, secs: 0 };
  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.vals.length === N) {
    for (let i = 0; i < N; i++) {
      if (given[i]) continue;
      const v = rs.vals[i] || 0;
      vals[i] = v >= 0 && v <= maxV ? v : 0;
      notes[i] = rs.notes[i] || 0;
      if (rs.locked.includes(i) && vals[i] !== 0) locked.add(i);
    }
    start = resumeNums(rs, s.hints);
  }
  const fixed = (i: number): boolean => given[i] !== 0 || locked.has(i);
  const touched = (): boolean => vals.some((v, i) => v !== given[i]) || notes.some((m) => m !== 0);

  const frame = mountFrame(root, {
    id: s.id, cls: `starbattle kakuro futoshiki numgrid ${s.cls}`, opts,
    pad: `<div class="kk-pad" style="--n:${maxV}">${nums.map((d) => `<button class="btn btn-sub pad-num" data-n="${d}">${d}</button>`).join('')}</div>`,
    tools: tb('note', '✎', '筆記') + tb('erase', '⌫', '清除'),
    hints: start.hints, secs: start.secs,
    isWon: () => vals.every((v, i) => v === sol[i]),
    touched,
    snapshot: (secs, hints) => ({ d: opts.diff, n: opts.level, vals: vals.slice(), notes: notes.slice(), locked: [...locked], secs, hints }),
    restart: () => { given.forEach((v, i) => { vals[i] = v; }); notes.fill(0); locked.clear(); selected = -1; noteMode = false; },
    act: (act, el) => {
      if (el.dataset.n) input(Number(el.dataset.n));
      else if (act === 'note') noteMode = !noteMode;
      else if (act === 'erase') erase();
      else if (act === 'hint') doHint();
    },
    key: (e) => {
      const k = e.key;
      const move = (dr: number, dc: number): void => {
        if (selected < 0) { selected = 0; return; }
        const r = Math.floor(selected / n) + dr, c = (selected % n) + dc;
        if (r >= 0 && c >= 0 && r < n && c < n) selected = r * n + c;
      };
      if (k === 'ArrowUp') move(-1, 0);
      else if (k === 'ArrowDown') move(1, 0);
      else if (k === 'ArrowLeft') move(0, -1);
      else if (k === 'ArrowRight') move(0, 1);
      else if (/^[1-9]$/.test(k) && Number(k) <= maxV) input(Number(k));
      else if (k === 'Backspace' || k === 'Delete' || k === '0') erase();
      else if (k === 'n' || k === 'N') noteMode = !noteMode;
      else return false;
      return true;
    },
    state: boardState([vals, notes], locked),
    render,
  });

  // ===== 盤面 =====
  const size = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': s.aria });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number): number => M + c * U;
  const rects: SVGRectElement[] = [];
  const valEls: SVGTextElement[] = [];
  const noteEls: SVGTextElement[][] = [];
  for (let i = 0; i < N; i++) {
    const x = X(i % n), y = X(Math.floor(i / n));
    const rect = svgEl('rect', { x, y, width: U, height: U, class: 'nk-cell ng-c' });
    rects.push(rect);
    svg.append(rect);
  }
  s.decorate?.(svg, X, U);
  for (let i = 0; i < N; i++) {
    const x = X(i % n), y = X(Math.floor(i / n));
    const v = svgEl('text', { x: x + U / 2, y: y + U / 2 + 1, class: 'kk-val' });
    valEls.push(v);
    svg.append(v);
    noteEls.push(nums.map((d) => {
      const t = svgEl('text', { x: x + 9 + ((d - 1) % 3) * 13, y: y + 9 + Math.floor((d - 1) / 3) * 13, class: 'kk-note' });
      t.textContent = String(d);
      t.style.display = 'none';
      svg.append(t);
      return t;
    }));
  }
  svg.append(svgEl('rect', { x: X(0), y: X(0), width: n * U, height: n * U, class: 'sb-frame' }));
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  frame.box.append(svg);
  const cellAt = cellPicker(svg, n, n, U, M, size, size);
  const padBtns = Array.from(root.querySelectorAll<HTMLElement>('.pad-num'));
  const noteBtn = root.querySelector<HTMLElement>('[data-act="note"]')!;

  function render(): void {
    const bad = s.bad(vals);
    s.paint?.(vals, rects);
    for (let i = 0; i < N; i++) {
      rects[i].classList.toggle('bad', bad.has(i));
      rects[i].classList.toggle('given', given[i] !== 0);
      const v = valEls[i];
      v.textContent = vals[i] ? String(vals[i]) : '';
      v.classList.toggle('bad', bad.has(i));
      v.classList.toggle('locked', fixed(i));
      noteEls[i].forEach((t, d) => { t.style.display = !vals[i] && (notes[i] & (1 << (d + 1))) ? '' : 'none'; });
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    noteBtn.classList.toggle('on', noteMode);
    noteBtn.setAttribute('aria-pressed', String(noteMode));
    padBtns.forEach((b) => b.classList.toggle('note', noteMode));
    frame.update();
  }

  svg.addEventListener('pointerdown', (e) => {
    if (frame.won() || (e.pointerType === 'mouse' && e.button > 0)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    selected = i;
    frame.msg('');
    render();
  });

  function input(d: number): void {
    if (selected < 0) { frame.msg('請先點選一個格子'); return; }
    if (fixed(selected)) { frame.msg('這格的數字是固定的'); return; }
    frame.msg('');
    if (noteMode) {
      if (vals[selected]) return;
      notes[selected] ^= 1 << d;
    } else {
      vals[selected] = vals[selected] === d ? 0 : d;
      notes[selected] = 0;
    }
  }
  function erase(): void {
    if (selected < 0 || fixed(selected)) return;
    vals[selected] = 0;
    notes[selected] = 0;
  }
  function doHint(): void {
    if (selected < 0) { frame.msg('請先點選一個格子，再按提示'); return; }
    if (fixed(selected)) { frame.msg('這格的數字是固定的'); return; }
    if (!frame.useHint()) return;
    vals[selected] = sol[selected];
    notes[selected] = 0;
    locked.add(selected);
    frame.msg('已填入這格的正確數字並鎖定');
  }

  render();
  return () => frame.dispose();
}

/** 四方向相鄰 */
export function near4(n: number): number[][] {
  const N = n * n;
  return Array.from({ length: N }, (_, i) =>
    [i >= n ? i - n : -1, i < N - n ? i + n : -1, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0));
}

/** 依「兩格是否同一區」畫粗框線（相鄰兩格 diff 為 true 的邊） */
export function borderPath(n: number, X: (c: number) => number, U: number, diff: (a: number, b: number) => boolean): string {
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const i = r * n + c;
    if (c + 1 < n && diff(i, i + 1)) d += `M${X(c + 1)} ${X(r)}v${U}`;
    if (r + 1 < n && diff(i, i + n)) d += `M${X(c)} ${X(r + 1)}h${U}`;
  }
  return d;
}
