// 華容道邏輯：4×5 盤面，把 2×2 大企鵝移到下方正中央的出口。一塊移動一格算一步。
// 盤面是 20 個字元（由左到右、由上到下）：C 大塊(2×2)、V 直塊(1×2)、H 橫塊(2×1)、S 小塊、
// 以上字母標在該塊左上角，x ＝同一塊的其他格，. ＝空格。同形狀的塊可互換，所以字串本身就是狀態。

export const W = 4;
export const H = 5;
export const DX = [0, 1, 0, -1]; // 0 上 1 右 2 下 3 左
export const DY = [-1, 0, 1, 0];
const GOAL = 13; // 大塊左上角到 (1,3) 即過關

export const SHAPES: Record<string, [number, number]> = { C: [2, 2], V: [1, 2], H: [2, 1], S: [1, 1] };

export const isSolved = (b: string): boolean => b[GOAL] === 'C';

/** 把左上角在 at 的那一塊往 d 移一格；不能移回傳 null */
export function move(b: string, at: number, d: number): string | null {
  const shape = SHAPES[b[at]];
  if (!shape) return null;
  const [w, h] = shape;
  const x = (at % W) + DX[d], y = Math.floor(at / W) + DY[d];
  if (x < 0 || y < 0 || x + w > W || y + h > H) return null;
  const cells = b.split('');
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) cells[at + r * W + c] = '.';
  const to = y * W + x;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (cells[to + r * W + c] !== '.') return null;
      cells[to + r * W + c] = r || c ? 'x' : b[at];
    }
  }
  return cells.join('');
}

export interface Step { at: number; d: number; next: string }

/** 所有走一步能到的盤面 */
export function neighbors(b: string): Step[] {
  const out: Step[] = [];
  for (let at = 0; at < b.length; at++) {
    if (!(b[at] in SHAPES)) continue;
    for (let d = 0; d < 4; d++) {
      const next = move(b, at, d);
      if (next) out.push({ at, d, next });
    }
  }
  return out;
}

/** 廣度優先找最短解的第一步；已過關或無解回傳 null */
export function hintStep(start: string): Step | null {
  if (isSolved(start)) return null;
  const seen = new Set([start]);
  let queue: { b: string; first: Step }[] = [];
  const visit = (s: Step, first: Step): void => {
    if (seen.has(s.next)) return;
    seen.add(s.next);
    queue.push({ b: s.next, first });
  };
  for (const s of neighbors(start)) visit(s, s);
  while (queue.length) {
    const level = queue;
    queue = [];
    for (const { b, first } of level) {
      if (isSolved(b)) return first;
      for (const s of neighbors(b)) visit(s, first);
    }
  }
  return null;
}
