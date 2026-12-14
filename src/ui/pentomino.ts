// 五格拼板遊戲畫面（SVG）：把下方的拼板拖進框裡，剛好填滿；點一下＝轉 90°，右鍵＝翻面；左鍵按住拖曳時按右鍵＝轉 90°
import { SokoSaved } from '../game/records';
import { flipO, rotateO, shape } from '../game/pentomino';
import { CommonOptions, mountFrame, resumeNums, svgEl, tb } from './shell';

export const PENTO_HINTS = 3;
const U = 40;
const M = 10;
const SLOT = 3 * U; // 下方拼板區每格大小
const S = 0.5; // 拼板區的縮放
const COLORS: Record<string, string> = {
  F: '#ff9f9f', I: '#8fd3ff', L: '#ffd36e', N: '#b7e88f', P: '#d6b3ff', T: '#ffb877',
  U: '#7fe0cf', V: '#ff9fd6', W: '#a8b8ff', X: '#ffe08a', Y: '#9fe6a0', Z: '#f5b3a1',
};

interface Piece { L: string; o: number; at: number; locked: boolean; g: SVGGElement }

export function mountPentomino(root: HTMLElement, opts: CommonOptions & { resume?: SokoSaved | null }): () => void {
  const [wh, maskStr, letters, solStr] = opts.puzzle.split('|');
  const [w, h] = wh.split(',').map(Number);
  const WH = w * h;
  const mask = Array.from(maskStr, (ch) => ch === '#');
  const pieces: Piece[] = [...letters].map((L) => ({ L, o: 0, at: -1, locked: false, g: svgEl('g') }));
  let selected = -1;
  let start = { hints: PENTO_HINTS, secs: 0 };

  // ===== 版面：上方框、下方拼板區 =====
  const cols = Math.max(4, Math.floor((w * U) / SLOT));
  const rows = Math.ceil(pieces.length / cols);
  const vbW = Math.max(w * U, cols * SLOT) + M * 2;
  const bx = (vbW - w * U) / 2, by = M;
  const trayY = by + h * U + 18;
  const vbH = trayY + rows * SLOT + M;
  const trayX = (vbW - cols * SLOT) / 2;

  const cellsOf = (p: Piece, o: number, at: number): number[] => {
    const r0 = Math.floor(at / w), c0 = at % w;
    return shape(p.L, o).map(([r, c]) => ((r0 + r) < h && (c0 + c) < w ? (r0 + r) * w + c0 + c : -1));
  };
  const fits = (p: Piece, o: number, at: number): boolean => {
    if (at < 0) return false;
    const r0 = Math.floor(at / w), c0 = at % w;
    const taken = new Set<number>();
    for (const q of pieces) if (q !== p && q.at >= 0) for (const j of cellsOf(q, q.o, q.at)) taken.add(j);
    return shape(p.L, o).every(([r, c]) => {
      const rr = r0 + r, cc = c0 + c;
      if (rr >= h || cc >= w) return false;
      const j = rr * w + cc;
      return mask[j] && !taken.has(j);
    });
  };
  /** 解答裡某拼板的方向與位置 */
  const solOf = (L: string): { o: number; at: number } => {
    const cells: [number, number][] = [];
    [...solStr].forEach((ch, i) => { if (ch === L) cells.push([Math.floor(i / w), i % w]); });
    const r0 = Math.min(...cells.map((c) => c[0])), c0 = Math.min(...cells.map((c) => c[1]));
    const key = JSON.stringify(cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]));
    for (let o = 0; o < 8; o++) if (JSON.stringify(shape(L, o)) === key) return { o, at: r0 * w + c0 };
    return { o: 0, at: r0 * w + c0 };
  };

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.moves.length === pieces.length) {
    rs.moves.forEach((m, k) => {
      const p = pieces[k];
      const locked = m >= 1000;
      const v = m % 1000;
      if (!v) return;
      const o = Math.floor((v - 1) / WH), at = (v - 1) % WH;
      if (o < 8 && fits(p, o, at)) { p.o = o; p.at = at; p.locked = locked; }
    });
    start = resumeNums(rs, PENTO_HINTS);
  }

  const frame = mountFrame(root, {
    id: 'pentomino', cls: 'starbattle pentomino', opts,
    tools: tb('rot', '⟳', '旋轉') + tb('flip', '⇋', '翻面'),
    hints: start.hints, secs: start.secs,
    isWon: () => pieces.every((p) => p.at >= 0),
    touched: () => pieces.some((p) => p.at >= 0),
    snapshot: (secs, hints) => ({ d: opts.diff, n: opts.level, moves: pieces.map((p) => (p.at < 0 ? 0 : 1 + p.o * WH + p.at + (p.locked ? 1000 : 0))), secs, hints }),
    restart: () => { for (const p of pieces) { p.o = 0; p.at = -1; p.locked = false; } selected = -1; },
    act: (act) => {
      if (act === 'rot') turn(selected, rotateO);
      else if (act === 'flip') turn(selected, flipO);
      else if (act === 'hint') doHint();
    },
    key: (e) => {
      const f = /^z$/i.test(e.key) ? rotateO : /^x$/i.test(e.key) ? flipO : null;
      if (f && drag) turnDrag(f);
      else if (f) turn(selected, f);
      else return false;
      return true;
    },
    state: {
      get: () => JSON.stringify(pieces.map((p) => [p.o, p.at, p.locked])),
      set: (v) => (JSON.parse(v) as [number, number, boolean][]).forEach(([o, at, locked], k) => Object.assign(pieces[k], { o, at, locked })),
    },
    render,
  });

  const svg = svgEl('svg', { viewBox: `0 0 ${vbW} ${vbH}`, class: 'sl-svg pt-svg', role: 'img', 'aria-label': '五格拼板盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: vbW - 4, height: vbH - 4, rx: 12, class: 'sl-bg' }));
  svg.append(svgEl('rect', { x: trayX - 4, y: trayY - 6, width: cols * SLOT + 8, height: rows * SLOT + 6, rx: 12, class: 'pt-tray' }));
  for (let i = 0; i < WH; i++) if (mask[i]) svg.append(svgEl('rect', { x: bx + (i % w) * U, y: by + Math.floor(i / w) * U, width: U, height: U, class: 'pt-cell' }));
  // 框的外框線
  let d = '';
  const inM = (r: number, c: number): boolean => r >= 0 && c >= 0 && r < h && c < w && mask[r * w + c];
  for (let r = 0; r <= h; r++) for (let c = 0; c <= w; c++) {
    if (inM(r, c) !== inM(r - 1, c)) d += `M${bx + c * U} ${by + r * U}h${U}`;
    if (inM(r, c) !== inM(r, c - 1)) d += `M${bx + c * U} ${by + r * U}v${U}`;
  }
  svg.append(svgEl('path', { d, class: 'pt-outline' }));
  const pieceLayer = svgEl('g');
  svg.append(pieceLayer);
  pieces.forEach((p, k) => { p.g.dataset.p = String(k); p.g.classList.add('pt-piece'); pieceLayer.append(p.g); });
  frame.box.append(svg);

  /** 畫拼板形狀（依方向） */
  const drawShape = (p: Piece): void => {
    p.g.replaceChildren();
    const cs = shape(p.L, p.o);
    const set = new Set(cs.map(([r, c]) => `${r},${c}`));
    for (const [r, c] of cs) p.g.append(svgEl('rect', { x: c * U, y: r * U, width: U, height: U, fill: COLORS[p.L], class: 'pt-sq' }));
    let path = '';
    for (const [r, c] of cs) {
      if (!set.has(`${r - 1},${c}`)) path += `M${c * U} ${r * U}h${U}`;
      if (!set.has(`${r + 1},${c}`)) path += `M${c * U} ${(r + 1) * U}h${U}`;
      if (!set.has(`${r},${c - 1}`)) path += `M${c * U} ${r * U}v${U}`;
      if (!set.has(`${r},${c + 1}`)) path += `M${(c + 1) * U} ${r * U}v${U}`;
    }
    p.g.append(svgEl('path', { d: path, class: 'pt-edge' }));
    if (p.locked) p.g.append(svgEl('circle', { cx: cs[0][1] * U + U / 2, cy: cs[0][0] * U + U / 2, r: 5, class: 'pt-lock' }));
  };
  const homeXY = (p: Piece, k: number): [number, number, number] => {
    if (p.at >= 0) return [bx + (p.at % w) * U, by + Math.floor(p.at / w) * U, 1];
    const cs = shape(p.L, p.o);
    const pw = (Math.max(...cs.map((c) => c[1])) + 1) * U * S, ph = (Math.max(...cs.map((c) => c[0])) + 1) * U * S;
    const sx = trayX + (k % cols) * SLOT, sy = trayY + Math.floor(k / cols) * SLOT;
    return [sx + (SLOT - pw) / 2, sy + (SLOT - ph) / 2, S];
  };
  const setPos = (p: Piece, x: number, y: number, s: number): void => { p.g.setAttribute('transform', `translate(${x} ${y}) scale(${s})`); };

  function render(): void {
    pieces.forEach((p, k) => {
      drawShape(p);
      if (drag?.k !== k) setPos(p, ...homeXY(p, k));
      p.g.classList.toggle('sel', k === selected);
      p.g.classList.toggle('placed', p.at >= 0);
    });
    frame.update();
  }

  /** 轉或翻選到的拼板；在框裡放不下了就收回下方 */
  function turn(k: number, f: (o: number) => number): void {
    if (k < 0) { frame.msg('請先點一下要轉的拼板'); return; }
    const p = pieces[k];
    if (p.locked) { frame.msg('這塊是提示放的，不能動'); return; }
    p.o = f(p.o);
    if (p.at >= 0 && !fits(p, p.o, p.at)) p.at = -1;
  }

  /** 拖曳中轉或翻：抓住的那一點留在游標下 */
  function turnDrag(f: (o: number) => number): void {
    if (!drag) return;
    const p = pieces[drag.k], cs = shape(p.L, p.o);
    const pw = (Math.max(...cs.map((c) => c[1])) + 1) * U, ph = (Math.max(...cs.map((c) => c[0])) + 1) * U;
    const { dx, dy } = drag;
    if (f === rotateO) { drag.dx = ph - dy; drag.dy = dx; } else drag.dx = pw - dx;
    p.o = f(p.o);
    drag.moved = true;
    drawShape(p);
    setPos(p, drag.x - drag.dx, drag.y - drag.dy, 1);
  }

  // ===== 拖曳 =====
  const toSvg = (e: PointerEvent): [number, number] => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return [q.x, q.y];
  };
  let drag: { k: number; dx: number; dy: number; sx: number; sy: number; x: number; y: number; moved: boolean; id: number } | null = null;
  svg.addEventListener('contextmenu', (e) => e.preventDefault());
  svg.addEventListener('pointerdown', (e) => {
    if (frame.won()) return;
    const g = (e.target as Element).closest<SVGGElement>('.pt-piece');
    if (!g) return;
    e.preventDefault();
    const k = Number(g.dataset.p);
    const p = pieces[k];
    selected = k;
    frame.msg('');
    if (e.pointerType === 'mouse' && e.button === 2) { turn(k, flipO); render(); return; } // 沒在拖曳時右鍵＝翻面
    if (e.pointerType === 'mouse' && e.button > 0) return;
    if (p.locked) { frame.msg('這塊是提示放的，不能動'); render(); return; }
    const [x, y] = toSvg(e);
    const [hx, hy, s] = homeXY(p, k);
    // 抓起時放大成原尺寸，抓的位置對到同一格
    const lx = (x - hx) / s, ly = (y - hy) / s;
    drag = { k, dx: lx, dy: ly, sx: x, sy: y, x, y, moved: false, id: e.pointerId };
    pieceLayer.append(p.g);
    render();
  });
  const onMove = (e: PointerEvent): void => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) { endDrag(e); return; } // 左鍵先放開、右鍵還按著
    // 左鍵按著時再按右鍵：瀏覽器不送 pointerdown（mousedown 也被 preventDefault 擋掉），只會送 button＝2 的 pointermove
    if (e.pointerType === 'mouse' && e.button === 2 && e.buttons & 2) { turnDrag(rotateO); return; }
    const [x, y] = toSvg(e);
    drag.x = x; drag.y = y;
    if (!drag.moved && Math.hypot(x - drag.sx, y - drag.sy) < 6) return;
    drag.moved = true;
    setPos(pieces[drag.k], x - drag.dx, y - drag.dy, 1);
  };
  const endDrag = (e: PointerEvent): void => {
    if (!drag || e.pointerId !== drag.id) return;
    const { k, moved } = drag;
    const p = pieces[k];
    if (!moved) {
      drag = null;
      turn(k, rotateO);
      render();
      return;
    }
    const [x, y] = toSvg(e);
    const c = Math.round((x - drag.dx - bx) / U), r = Math.round((y - drag.dy - by) / U);
    drag = null;
    const at = r >= 0 && c >= 0 && r < h && c < w ? r * w + c : -1;
    if (fits(p, p.o, at)) p.at = at;
    else {
      if (at >= 0 || p.at >= 0) frame.msg(at >= 0 ? '這裡放不下，拼板收回下方' : '');
      p.at = -1;
    }
    render();
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  function doHint(): void {
    const order = [selected, ...pieces.keys()].filter((k) => k >= 0);
    const k = order.find((k) => {
      const p = pieces[k], s = solOf(p.L);
      return !p.locked && !(p.at === s.at && JSON.stringify(shape(p.L, p.o)) === JSON.stringify(shape(p.L, s.o)));
    });
    if (k === undefined) { frame.msg('拼板都放對了'); return; }
    if (!frame.useHint()) return;
    const p = pieces[k], s = solOf(p.L);
    const want = new Set(cellsOf(p, s.o, s.at));
    for (const q of pieces) if (q !== p && q.at >= 0 && !q.locked && cellsOf(q, q.o, q.at).some((j) => want.has(j))) q.at = -1;
    p.o = s.o;
    p.at = s.at;
    p.locked = true;
    selected = k;
    frame.msg('已把一塊拼板放到正確位置並鎖定');
  }

  render();
  return () => {
    frame.dispose();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
}
