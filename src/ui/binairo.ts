// 二進位遊戲畫面（SVG）：每格放藍或黑；不能 3 個同色相連；每列每行藍黑各半；任兩列（行）不能一樣
import { boardState } from './undo';
import { NonoSaved } from '../game/records';
import { CommonOptions, cellPicker, mountFrame, resumeNums, svgEl, tb } from './shell';

export const BINAIRO_HINTS = 3;
const U = 40;
const M = 8;

export function mountBinairo(root: HTMLElement, opts: CommonOptions & { resume?: NonoSaved | null }): () => void {
  const [solStr, givenStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const sol = Array.from(solStr, Number);
  const given = Array.from(givenStr, Number);
  const cells = given.slice(); // 0 空 1 藍 2 黑
  const locked = new Set<number>();
  let selected = -1;
  let mode: 1 | 2 = 1;
  let start = { hints: BINAIRO_HINTS, secs: 0 };
  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.cells.length === N) {
    rs.cells.forEach((v, i) => { if (!given[i]) cells[i] = v; });
    start = resumeNums(rs, BINAIRO_HINTS);
  }
  const fixed = (i: number): boolean => given[i] !== 0 || locked.has(i);
  const touched = (): boolean => cells.some((v, i) => v !== given[i]);

  const frame = mountFrame(root, {
    id: 'binairo', cls: 'starbattle binairo', opts,
    tools: tb('mode-blue', '🔵', '藍', true) + tb('mode-black', '⚫', '黑') + tb('erase', '⌫', '清除'),
    hints: start.hints, secs: start.secs,
    isWon: () => cells.every((v, i) => v === sol[i]),
    touched,
    snapshot: (secs, hints) => ({ d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints }),
    restart: () => { given.forEach((v, i) => { cells[i] = v; }); locked.clear(); selected = -1; },
    act: (act) => {
      if (act === 'mode-blue') mode = 1;
      else if (act === 'mode-black') mode = 2;
      else if (act === 'erase') { if (selected >= 0) paint(selected, 0); }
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
      else if (selected >= 0 && (k === '1' || k === 'b' || k === 'B')) paint(selected, cells[selected] === 1 ? 0 : 1);
      else if (selected >= 0 && (k === '2' || k === 'k' || k === 'K' || k === '0')) paint(selected, cells[selected] === 2 ? 0 : 2);
      else if (selected >= 0 && k === ' ') paint(selected, cells[selected] === mode ? 0 : mode);
      else if (selected >= 0 && (k === 'Backspace' || k === 'Delete')) paint(selected, 0);
      else return false;
      return true;
    },
    state: boardState([cells], locked),
    render,
  });

  // ===== 盤面 =====
  const size = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': '二進位盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number): number => M + c * U;
  const rects: SVGRectElement[] = [];
  const discs: SVGCircleElement[] = [];
  for (let i = 0; i < N; i++) {
    const x = X(i % n), y = X(Math.floor(i / n));
    const rect = svgEl('rect', { x, y, width: U, height: U, class: given[i] ? 'nk-cell bn-given' : 'nk-cell' });
    const disc = svgEl('circle', { cx: x + U / 2, cy: y + U / 2, r: U / 2 - 6, class: 'bn-disc' });
    rects.push(rect); discs.push(disc);
    svg.append(rect, disc);
  }
  svg.append(svgEl('rect', { x: X(0), y: X(0), width: n * U, height: n * U, class: 'sb-frame' }));
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  frame.box.append(svg);
  const cellAt = cellPicker(svg, n, n, U, M, size, size);

  /** 違規：連三、超過一半、兩列（行）完全一樣 */
  function badCells(): Set<number> {
    const bad = new Set<number>();
    for (let vert = 0; vert < 2; vert++) {
      const at = (k: number, t: number): number => (vert ? t * n + k : k * n + t);
      const full: string[] = [];
      for (let k = 0; k < n; k++) {
        for (let t = 0; t + 2 < n; t++) {
          const a = cells[at(k, t)];
          if (a && a === cells[at(k, t + 1)] && a === cells[at(k, t + 2)]) [0, 1, 2].forEach((d) => bad.add(at(k, t + d)));
        }
        for (const v of [1, 2]) {
          let c = 0;
          for (let t = 0; t < n; t++) if (cells[at(k, t)] === v) c++;
          if (c > n / 2) for (let t = 0; t < n; t++) if (cells[at(k, t)] === v) bad.add(at(k, t));
        }
        const line = Array.from({ length: n }, (_, t) => cells[at(k, t)]);
        full.push(line.every((v) => v) ? line.join('') : '');
      }
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        if (full[a] && full[a] === full[b]) for (let t = 0; t < n; t++) { bad.add(at(a, t)); bad.add(at(b, t)); }
      }
    }
    return bad;
  }

  function render(): void {
    const bad = badCells();
    for (let i = 0; i < N; i++) {
      const d = discs[i];
      d.classList.toggle('blue', cells[i] === 1);
      d.classList.toggle('black', cells[i] === 2);
      d.classList.toggle('bad', bad.has(i));
      d.classList.toggle('locked', locked.has(i));
      d.classList.toggle('given', given[i] !== 0);
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    root.querySelectorAll<HTMLElement>('[data-act^="mode-"]').forEach((b) => {
      const on = (b.dataset.act === 'mode-blue' ? 1 : 2) === mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    frame.update();
  }

  function paint(i: number, val: number): void { if (!fixed(i)) cells[i] = val; }
  let drag: { from: number; val: number } | null = null;
  svg.addEventListener('pointerdown', (e) => {
    if (frame.won() || (e.pointerType === 'mouse' && e.button > 2)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    selected = i;
    frame.msg('');
    if (fixed(i)) { render(); return; }
    const m = e.pointerType === 'mouse' && e.button === 2 ? (3 - mode) as 1 | 2 : mode; // 右鍵放另一色
    const val = cells[i] === m ? 0 : m;
    drag = { from: val ? 0 : cells[i], val };
    paint(i, val);
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || fixed(i) || cells[i] !== drag.from || drag.from === drag.val) return;
    paint(i, drag.val);
    selected = i;
    render();
  });
  const endDrag = (): void => { drag = null; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  function doHint(): void {
    if (selected < 0) { frame.msg('請先點選一格，再按提示'); return; }
    if (fixed(selected)) { frame.msg('這格已經確定了'); return; }
    if (!frame.useHint()) return;
    cells[selected] = sol[selected];
    locked.add(selected);
    frame.msg(sol[selected] === 1 ? '這格是藍色，已填入並鎖定' : '這格是黑色，已填入並鎖定');
  }

  render();
  return () => {
    frame.dispose();
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
}
