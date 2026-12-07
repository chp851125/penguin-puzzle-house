// 盤面狀態與規則（不碰 DOM）
export interface Cell {
  value: number; // 0 = 空格
  given: boolean; // 題目數字
  notes: number; // 筆記位元遮罩，bit(n-1) 代表數字 n
}

export interface Game {
  cells: Cell[]; // 81 格
  puzzle: string;
  selected: number; // -1 = 未選取
  noteMode: boolean;
  won: boolean;
}

export function newGame(puzzle: string): Game {
  const cells: Cell[] = [];
  for (let i = 0; i < 81; i++) {
    const v = Number(puzzle[i]);
    cells.push({ value: v, given: v !== 0, notes: 0 });
  }
  return { cells, puzzle, selected: -1, noteMode: false, won: false };
}

export const rowOf = (i: number) => Math.floor(i / 9);
export const colOf = (i: number) => i % 9;
export const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

export function isPeer(a: number, b: number): boolean {
  return a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));
}

/** 回傳與同列、同行、同宮重複的格子（含題目數字） */
export function findConflicts(cells: Cell[]): Set<number> {
  const bad = new Set<number>();
  const groups: number[][] = [];
  for (let k = 0; k < 9; k++) groups.push([], [], []);
  for (let i = 0; i < 81; i++) {
    groups[rowOf(i)].push(i);
    groups[9 + colOf(i)].push(i);
    groups[18 + boxOf(i)].push(i);
  }
  for (const g of groups) {
    const seen = new Map<number, number[]>();
    for (const i of g) {
      const v = cells[i].value;
      if (v === 0) continue;
      const list = seen.get(v);
      if (list) list.push(i);
      else seen.set(v, [i]);
    }
    for (const list of seen.values()) if (list.length > 1) list.forEach((i) => bad.add(i));
  }
  return bad;
}

export function select(g: Game, i: number): void {
  g.selected = Math.max(0, Math.min(80, i));
}

export function moveSelection(g: Game, dr: number, dc: number): void {
  if (g.selected < 0) {
    g.selected = 40;
    return;
  }
  const r = Math.max(0, Math.min(8, rowOf(g.selected) + dr));
  const c = Math.max(0, Math.min(8, colOf(g.selected) + dc));
  g.selected = r * 9 + c;
}

/** 輸入數字：筆記模式切換筆記，否則填入正式數字並清掉該格筆記 */
export function inputNumber(g: Game, n: number): void {
  if (g.won || g.selected < 0) return;
  const c = g.cells[g.selected];
  if (c.given) return;
  if (g.noteMode) {
    if (c.value !== 0) return;
    c.notes ^= 1 << (n - 1);
  } else {
    c.value = n;
    c.notes = 0;
    checkWin(g);
  }
}

export function clearCell(g: Game): void {
  if (g.won || g.selected < 0) return;
  const c = g.cells[g.selected];
  if (c.given) return;
  if (c.value !== 0) c.value = 0;
  else c.notes = 0;
}

export function toggleNoteMode(g: Game): void {
  g.noteMode = !g.noteMode;
}

export function checkWin(g: Game): boolean {
  g.won = g.cells.every((c) => c.value !== 0) && findConflicts(g.cells).size === 0;
  return g.won;
}

export function restart(g: Game): void {
  const fresh = newGame(g.puzzle);
  g.cells = fresh.cells;
  g.selected = -1;
  g.noteMode = false;
  g.won = false;
}
