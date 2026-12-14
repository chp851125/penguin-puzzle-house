// 數方遊戲畫面（SVG）：拖曳畫長方形，把盤面切成一塊塊長方形，每塊剛好一個數字＝面積
import { SokoSaved } from '../game/records';
import { CommonOptions, cellPicker, mountFrame, resumeNums, svgEl } from './shell';

export const SHIKAKU_HINTS = 3;
const U = 40;
const M = 8;
const COLORS = ['#ffe3a3', '#c9ecff', '#ffd1dc', '#d4f5c9', '#e6d9ff', '#ffdcc2', '#c8f0e8', '#f6e0ff'];

interface Box { a: number; b: number; locked: boolean } // a 左上格、b 右下格

export function mountShikaku(root: HTMLElement, opts: CommonOptions & { resume?: SokoSaved | null }): () => void {
  const [gridStr, solStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const clue = Array.from(gridStr, (ch) => (ch === '.' ? 0 : parseInt(ch, 36)));
  const solBoxes = solStr.split(',').map((s) => s.split('-').map(Number) as [number, number]);
  let boxes: Box[] = [];
  let selected = -1;
  let start = { hints: SHIKAKU_HINTS, secs: 0 };
  const span = (x: Box): { r0: number; c0: number; r1: number; c1: number } =>
    ({ r0: Math.floor(x.a / n), c0: x.a % n, r1: Math.floor(x.b / n), c1: x.b % n });
  const cover = (x: Box, i: number): boolean => {
    const s = span(x), r = Math.floor(i / n), c = i % n;
    return r >= s.r0 && r <= s.r1 && c >= s.c0 && c <= s.c1;
  };
  const overlap = (x: Box, y: Box): boolean => {
    const p = span(x), q = span(y);
    return p.r0 <= q.r1 && q.r0 <= p.r1 && p.c0 <= q.c1 && q.c0 <= p.c1;
  };
  function add(x: Box): boolean {
    if (boxes.some((y) => y.locked && overlap(x, y))) return false;
    boxes = boxes.filter((y) => !overlap(x, y));
    boxes.push(x);
    return true;
  }
  /** 長方形是否正確：剛好一個數字且面積相符 */
  const okBox = (x: Box): boolean => {
    const s = span(x);
    const area = (s.r1 - s.r0 + 1) * (s.c1 - s.c0 + 1);
    let cnt = 0, v = 0;
    for (let i = 0; i < N; i++) if (clue[i] && cover(x, i)) { cnt++; v = clue[i]; }
    return cnt === 1 && v === area;
  };
  const isWon = (): boolean => {
    let area = 0;
    for (const x of boxes) {
      if (!okBox(x)) return false;
      const s = span(x);
      area += (s.r1 - s.r0 + 1) * (s.c1 - s.c0 + 1);
    }
    return area === N;
  };

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    for (const m of rs.moves) {
      const locked = m >= N * N;
      const v = m % (N * N);
      const a = Math.floor(v / N), b = v % N;
      if (a % n <= b % n && a <= b) add({ a, b, locked });
    }
    start = resumeNums(rs, SHIKAKU_HINTS);
  }

  const frame = mountFrame(root, {
    id: 'shikaku', cls: 'starbattle shikaku', opts,
    tools: '',
    hints: start.hints, secs: start.secs,
    isWon,
    touched: () => boxes.length > 0,
    snapshot: (secs, hints) => ({ d: opts.diff, n: opts.level, moves: boxes.map((x) => x.a * N + x.b + (x.locked ? N * N : 0)), secs, hints }),
    restart: () => { boxes = []; selected = -1; },
    act: (act) => { if (act === 'hint') doHint(); },
    state: { get: () => JSON.stringify(boxes), set: (v) => { boxes = JSON.parse(v) as Box[]; } },
    render,
  });

  // ===== 盤面 =====
  const size = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': '數方盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number): number => M + c * U;
  for (let i = 0; i < N; i++) svg.append(svgEl('rect', { x: X(i % n), y: X(Math.floor(i / n)), width: U, height: U, class: 'nk-cell' }));
  const layer = svgEl('g');
  const preview = svgEl('rect', { class: 'sh-preview', rx: 6 });
  preview.style.display = 'none';
  svg.append(layer, preview);
  for (let i = 0; i < N; i++) {
    if (!clue[i]) continue;
    const t = svgEl('text', { x: X(i % n) + U / 2, y: X(Math.floor(i / n)) + U / 2 + 1, class: 'nk-clue' });
    t.textContent = String(clue[i]);
    svg.append(t);
  }
  svg.append(svgEl('rect', { x: X(0), y: X(0), width: n * U, height: n * U, class: 'sb-frame' }));
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  frame.box.append(svg);
  const cellAt = cellPicker(svg, n, n, U, M, size, size);

  const place = (el: SVGRectElement, a: number, b: number, inset: number): void => {
    const r0 = Math.min(Math.floor(a / n), Math.floor(b / n)), r1 = Math.max(Math.floor(a / n), Math.floor(b / n));
    const c0 = Math.min(a % n, b % n), c1 = Math.max(a % n, b % n);
    el.setAttribute('x', String(X(c0) + inset));
    el.setAttribute('y', String(X(r0) + inset));
    el.setAttribute('width', String((c1 - c0 + 1) * U - inset * 2));
    el.setAttribute('height', String((r1 - r0 + 1) * U - inset * 2));
  };

  function render(): void {
    layer.replaceChildren();
    boxes.forEach((x) => {
      const el = svgEl('rect', { rx: 6, class: 'sh-box' });
      place(el, x.a, x.b, 3);
      const ok = okBox(x);
      // 顏色依左上格固定，畫面不會一直跳色
      el.style.fill = ok ? COLORS[(x.a * 7 + x.b) % COLORS.length] : '';
      el.classList.toggle('bad', !ok);
      el.classList.toggle('locked', x.locked);
      layer.append(el);
    });
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    frame.update();
  }

  // ===== 拖曳畫長方形：放開時放上；只點一下＝拿掉點到的長方形 =====
  let from = -1, to = -1;
  const norm = (a: number, b: number): Box => {
    const r0 = Math.min(Math.floor(a / n), Math.floor(b / n)), r1 = Math.max(Math.floor(a / n), Math.floor(b / n));
    const c0 = Math.min(a % n, b % n), c1 = Math.max(a % n, b % n);
    return { a: r0 * n + c0, b: r1 * n + c1, locked: false };
  };
  svg.addEventListener('pointerdown', (e) => {
    if (frame.won() || (e.pointerType === 'mouse' && e.button > 0)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    from = to = i;
    selected = i;
    frame.msg('');
    place(preview, from, to, 2);
    preview.style.display = '';
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (from < 0) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || i === to) return;
    to = i;
    place(preview, from, to, 2);
  });
  const endDrag = (): void => {
    if (from < 0) return;
    preview.style.display = 'none';
    const x = norm(from, to);
    from = to = -1;
    if (x.a === x.b) {
      const hit = boxes.find((y) => cover(y, x.a));
      if (hit) {
        if (hit.locked) frame.msg('這塊是提示放的，不能拿掉');
        else boxes = boxes.filter((y) => y !== hit);
        render();
        return;
      }
    }
    if (!add(x)) frame.msg('不能蓋到提示放的長方形');
    render();
  };
  const cancel = (): void => { from = to = -1; preview.style.display = 'none'; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', cancel);

  function doHint(): void {
    if (selected < 0) { frame.msg('請先點選一格，再按提示'); return; }
    const [a, b] = solBoxes.find(([a, b]) => cover({ a, b, locked: false }, selected))!;
    const now = boxes.find((y) => y.a === a && y.b === b);
    if (now?.locked) { frame.msg('這塊已經是提示放的'); return; }
    if (!frame.useHint()) return;
    boxes = boxes.filter((y) => !overlap(y, { a, b, locked: true }));
    boxes.push({ a, b, locked: true });
    frame.msg('已放上包含這格的正確長方形並鎖定');
  }

  render();
  return () => {
    frame.dispose();
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', cancel);
  };
}
