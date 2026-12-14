// 刪數遊戲畫面（SVG）：塗黑格子讓每列每行留下的數字不重複；黑格不相鄰；白格全部相連
import { boardState } from './undo';
import { NonoSaved } from '../game/records';
import { CommonOptions, cellPicker, mountFrame, resumeNums, svgEl, tb } from './shell';

export const HITORI_HINTS = 3;
const U = 44;
const M = 8;

export function mountHitori(root: HTMLElement, opts: CommonOptions & { resume?: NonoSaved | null }): () => void {
  const [gridStr, solStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const num = Array.from(gridStr, Number);
  const sol = Array.from(solStr, (ch) => ch === '1');
  const near = Array.from({ length: N }, (_, i) =>
    [i >= n ? i - n : -1, i < N - n ? i + n : -1, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0));
  const cells: number[] = new Array(N).fill(0); // 0 空 1 黑 2 圈（確定留白）
  const locked = new Set<number>();
  let selected = -1;
  let mode: 1 | 2 = 1;
  let start = { hints: HITORI_HINTS, secs: 0 };
  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.cells.length === N) {
    rs.cells.forEach((v, i) => { cells[i] = v; });
    start = resumeNums(rs, HITORI_HINTS);
  }

  const touched = (): boolean => cells.some((v) => v !== 0);
  const sameLine = (i: number, j: number): boolean => Math.floor(i / n) === Math.floor(j / n) || i % n === j % n;

  /** 依規則判斷：黑格不相鄰、白格相連、留下的數字每列每行不重複 */
  function isWon(): boolean {
    for (let i = 0; i < N; i++) if (cells[i] === 1 && near[i].some((j) => cells[j] === 1)) return false;
    for (let i = 0; i < N; i++) {
      if (cells[i] === 1) continue;
      for (let j = i + 1; j < N; j++) if (cells[j] !== 1 && num[i] === num[j] && sameLine(i, j)) return false;
    }
    const start = cells.findIndex((v) => v !== 1);
    const seen = new Set([start]);
    const q = [start];
    for (let k = 0; k < q.length; k++) for (const j of near[q[k]]) if (cells[j] !== 1 && !seen.has(j)) { seen.add(j); q.push(j); }
    return seen.size === cells.filter((v) => v !== 1).length;
  }

  const frame = mountFrame(root, {
    id: 'hitori', cls: 'starbattle nurikabe hitori', opts,
    tools: tb('mode-sea', '⬛', '塗黑', true) + tb('mode-dot', '○', '圈起'),
    hints: start.hints, secs: start.secs,
    isWon, touched,
    snapshot: (secs, hints) => ({ d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints }),
    restart: () => { cells.fill(0); locked.clear(); selected = -1; },
    act: (act) => {
      if (act === 'mode-sea') mode = 1;
      else if (act === 'mode-dot') mode = 2;
      else if (act === 'hint') doHint();
    },
    key: (e) => {
      const k = e.key;
      const move = (dr: number, dc: number): void => {
        if (selected < 0) { selected = 0; return; }
        const r = Math.min(n - 1, Math.max(0, Math.floor(selected / n) + dr));
        const c = Math.min(n - 1, Math.max(0, (selected % n) + dc));
        selected = r * n + c;
      };
      if (k === 'ArrowUp') move(-1, 0);
      else if (k === 'ArrowDown') move(1, 0);
      else if (k === 'ArrowLeft') move(0, -1);
      else if (k === 'ArrowRight') move(0, 1);
      else if ((k === ' ' || k === 'Enter' || k === 'x' || k === 'X' || k === 'o' || k === 'O' || k === 'Backspace' || k === 'Delete') && selected >= 0) {
        const v = k === ' ' || k === 'Enter' ? 1 : k === 'Backspace' || k === 'Delete' ? 0 : 2;
        paint(selected, cells[selected] === v ? 0 : v);
      } else return false;
      return true;
    },
    state: boardState([cells], locked),
    render,
  });

  // ===== 盤面 =====
  const size = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': '刪數盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number): number => M + c * U;
  const rects: SVGRectElement[] = [];
  const rings: SVGCircleElement[] = [];
  const texts: SVGTextElement[] = [];
  for (let i = 0; i < N; i++) {
    const x = X(i % n), y = X(Math.floor(i / n));
    const rect = svgEl('rect', { x, y, width: U, height: U, class: 'nk-cell' });
    const ring = svgEl('circle', { cx: x + U / 2, cy: y + U / 2, r: U / 2 - 6, class: 'ht-ring' });
    const t = svgEl('text', { x: x + U / 2, y: y + U / 2 + 1, class: 'ht-num' });
    t.textContent = String(num[i]);
    rects.push(rect); rings.push(ring); texts.push(t);
    svg.append(rect, ring, t);
  }
  svg.append(svgEl('rect', { x: X(0), y: X(0), width: n * U, height: n * U, class: 'sb-frame' }));
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  frame.box.append(svg);
  const cellAt = cellPicker(svg, n, n, U, M, size, size);

  function render(): void {
    const bad = new Set<number>();
    for (let i = 0; i < N; i++) {
      if (cells[i] === 1) for (const j of near[i]) if (cells[j] === 1) { bad.add(i); bad.add(j); }
      if (cells[i] === 2) for (let j = i + 1; j < N; j++) if (cells[j] === 2 && num[i] === num[j] && sameLine(i, j)) { bad.add(i); bad.add(j); }
    }
    for (let i = 0; i < N; i++) {
      rects[i].classList.toggle('sea', cells[i] === 1);
      rects[i].classList.toggle('bad', bad.has(i) && cells[i] === 1);
      rects[i].classList.toggle('locked', locked.has(i));
      rings[i].classList.toggle('on', cells[i] === 2);
      rings[i].classList.toggle('locked', locked.has(i));
      texts[i].classList.toggle('dark', cells[i] === 1);
      texts[i].classList.toggle('bad', bad.has(i) && cells[i] === 2);
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    root.querySelectorAll<HTMLElement>('[data-act^="mode-"]').forEach((b) => {
      const on = (b.dataset.act === 'mode-sea' ? 1 : 2) === mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    frame.update();
  }

  const paint = (i: number, val: number): void => { if (!locked.has(i)) cells[i] = val; };
  let drag: { from: number; val: number } | null = null;
  svg.addEventListener('pointerdown', (e) => {
    if (frame.won() || (e.pointerType === 'mouse' && e.button > 2)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    selected = i;
    const m = e.pointerType === 'mouse' && e.button === 2 ? 2 : mode;
    const val = cells[i] === m ? 0 : m;
    drag = { from: val ? 0 : cells[i], val };
    paint(i, val);
    frame.msg('');
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || cells[i] !== drag.from || drag.from === drag.val) return;
    paint(i, drag.val);
    selected = i;
    render();
  });
  const endDrag = (): void => { drag = null; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  function doHint(): void {
    if (selected < 0) { frame.msg('請先點選一格，再按提示'); return; }
    if (locked.has(selected)) { frame.msg('這格已經是提示填入的'); return; }
    if (!frame.useHint()) return;
    const want = sol[selected] ? 1 : 2;
    cells[selected] = want;
    locked.add(selected);
    frame.msg(want === 1 ? '這格要塗黑，已塗黑並鎖定' : '這格要留下，已圈起並鎖定');
  }

  render();
  return () => {
    frame.dispose();
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
}
