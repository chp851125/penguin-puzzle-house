// 星戰、帳篷、海戰棋共用：玩家放下星星（帳篷、冰山）後，自動標出「一定不會再有」的格子。
// 只看玩家自己放的，不看解答，放錯了也照標；每次重畫都重新算，所以拿掉之後標記會跟著消失，也不用存檔。
// 還沒放任何東西的列、行（例如提示數字是 0）不會先標，題目附的格子也不會觸發，避免一開始就送分。

export interface MarkGroup { cells: number[]; need: number } // 一列、一行或一個色塊，以及它要放的數量

/** n×n 盤面的每一列與每一行 */
export function lineGroups(n: number, row: (r: number) => number, col: (c: number) => number): MarkGroup[] {
  const k = Array.from({ length: n }, (_, i) => i);
  return [
    ...k.map((r) => ({ cells: k.map((c) => r * n + c), need: row(r) })),
    ...k.map((c) => ({ cells: k.map((r) => r * n + c), need: col(c) })),
  ];
}

/** cells：0 空、1 放了東西。diagonal＝只標斜角（海戰棋的冰山會往上下左右延伸） */
export function autoMarks(cells: number[], n: number, groups: MarkGroup[], o: { diagonal?: boolean; given?: Set<number> } = {}): Set<number> {
  const out = new Set<number>();
  const mine = (i: number): boolean => cells[i] === 1 && !o.given?.has(i);
  const add = (i: number): void => { if (cells[i] === 0) out.add(i); };
  cells.forEach((_, i) => {
    if (!mine(i)) return;
    const r = Math.floor(i / n), c = i % n;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (o.diagonal && (!dr || !dc)) continue;
      if (r + dr >= 0 && c + dc >= 0 && r + dr < n && c + dc < n) add((r + dr) * n + c + dc);
    }
  });
  for (const g of groups) {
    if (g.cells.some(mine) && g.cells.filter((i) => cells[i] === 1).length >= g.need) g.cells.forEach(add);
  }
  return out;
}
