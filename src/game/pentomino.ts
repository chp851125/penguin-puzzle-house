// 五格拼板：12 種五格骨牌的形狀與旋轉／翻面（產生器與遊戲畫面共用）
// 方向 o（0～7）：先翻面（o ≥ 4 時左右翻），再順時針轉 o % 4 次；格子座標正規化成左上角是 (0,0)

export const LETTERS = 'FILNPTUVWXYZ';

const BASE: Record<string, string[]> = {
  F: ['.##', '##.', '.#.'],
  I: ['#####'],
  L: ['####', '#...'],
  N: ['###.', '..##'],
  P: ['###', '##.'],
  T: ['###', '.#.', '.#.'],
  U: ['#.#', '###'],
  V: ['#..', '#..', '###'],
  W: ['#..', '##.', '.##'],
  X: ['.#.', '###', '.#.'],
  Y: ['####', '.#..'],
  Z: ['##.', '.#.', '.##'],
};

export type Cells = [number, number][]; // [列, 行]

function norm(cs: Cells): Cells {
  const r0 = Math.min(...cs.map((c) => c[0])), c0 = Math.min(...cs.map((c) => c[1]));
  return cs.map(([r, c]) => [r - r0, c - c0] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** 某字母在方向 o 的格子 */
export function shape(letter: string, o: number): Cells {
  let cs: Cells = [];
  BASE[letter].forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') cs.push([r, c]); }));
  if (o >= 4) cs = cs.map(([r, c]) => [r, -c]);
  for (let k = 0; k < o % 4; k++) cs = cs.map(([r, c]) => [c, -r]);
  return norm(cs);
}

/** 不重複的方向（對稱的字母方向比較少） */
export function orients(letter: string): number[] {
  const seen = new Set<string>();
  const out: number[] = [];
  for (let o = 0; o < 8; o++) {
    const k = JSON.stringify(shape(letter, o));
    if (!seen.has(k)) { seen.add(k); out.push(o); }
  }
  return out;
}

/** 畫面上「轉一下」（順時針 90°）與「翻面」（左右翻）後的新方向 */
export const rotateO = (o: number): number => ((o % 4) + 1) % 4 + (o >= 4 ? 4 : 0);
export const flipO = (o: number): number => (4 - (o % 4)) % 4 + (o >= 4 ? 0 : 4);

/** 兩個方向是否畫起來一樣 */
export const sameShape = (letter: string, a: number, b: number): boolean => JSON.stringify(shape(letter, a)) === JSON.stringify(shape(letter, b));
