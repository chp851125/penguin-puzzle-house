// 數橋：由盤面字串建立「候選邊」（UI 與題庫產生器共用同一套定義）
export interface Edge {
  a: number; // 島編號
  b: number;
  horiz: boolean;
  r1: number; r2: number; c1: number; c2: number; // 兩端格座標（r1<=r2, c1<=c2）
}

export interface Layout {
  n: number;
  nums: number[]; // 每島橋數
  pos: [number, number][]; // 每島 [r, c]
  edges: Edge[];
  cross: number[][]; // 每條邊與哪些邊交叉
  inc: number[][]; // 每座島相連的候選邊
}

/** 由盤面字串建立候選邊（UI 與產生器共用同一套定義） */
export function layout(n: number, cells: string): Layout {
  const idx = new Map<number, number>();
  const nums: number[] = [];
  const pos: [number, number][] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const ch = cells[r * n + c];
    if (ch !== ".") { idx.set(r * n + c, nums.length); nums.push(Number(ch)); pos.push([r, c]); }
  }
  const edges: Edge[] = [];
  for (let i = 0; i < nums.length; i++) {
    const [r, c] = pos[i];
    for (let cc = c + 1; cc < n; cc++) {
      const j = idx.get(r * n + cc);
      if (j !== undefined) { edges.push({ a: i, b: j, horiz: true, r1: r, r2: r, c1: c, c2: cc }); break; }
    }
    for (let rr = r + 1; rr < n; rr++) {
      const j = idx.get(rr * n + c);
      if (j !== undefined) { edges.push({ a: i, b: j, horiz: false, r1: r, r2: rr, c1: c, c2: c }); break; }
    }
  }
  const cross: number[][] = edges.map(() => []);
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const h = edges[i].horiz ? edges[i] : edges[j];
    const v = edges[i].horiz ? edges[j] : edges[i];
    if (h.horiz === v.horiz) continue;
    if (v.c1 > h.c1 && v.c1 < h.c2 && h.r1 > v.r1 && h.r1 < v.r2) { cross[i].push(j); cross[j].push(i); }
  }
  const inc: number[][] = nums.map(() => []);
  edges.forEach((e, k) => { inc[e.a].push(k); inc[e.b].push(k); });
  return { n, nums, pos, edges, cross, inc };
}
