// 滑動拼圖：盤面解析、移動規則與解法（題庫產生器 scripts/gen-slide.ts 與畫面的提示共用）
// 盤面：n×n 的數字陣列（0 是空格，其餘 1～n²-1），完成時為 1,2,…,n²-1,0
// 方向編號：0 上、1 右、2 下、3 左，指「空格」往哪個方向移動（也就是該方向的磚塊往反方向滑進來）

export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

const CH = "0123456789abcdefghijklmnopqrstuvwxyz";

/** 題目字串：每格一個字元（0 空格、1～9、a～z） */
export function parseSlide(s: string): number[] {
  return [...s].map((c) => CH.indexOf(c));
}

export function encodeSlide(a: number[]): string {
  return a.map((v) => CH[v]).join("");
}

export function sizeOf(a: number[]): number {
  return Math.round(Math.sqrt(a.length));
}

export function isSolved(a: number[]): boolean {
  for (let i = 0; i < a.length - 1; i++) if (a[i] !== i + 1) return false;
  return true;
}

/** 空格往 d 移動一步（直接改 a）；撞到邊界回傳 false */
export function step(a: number[], n: number, d: number): boolean {
  const b = a.indexOf(0);
  const x = (b % n) + DX[d];
  const y = Math.floor(b / n) + DY[d];
  if (x < 0 || y < 0 || x >= n || y >= n) return false;
  const t = y * n + x;
  a[b] = a[t];
  a[t] = 0;
  return true;
}

/** 曼哈頓距離總和（難度參考） */
export function manhattan(a: number[], n: number): number {
  let h = 0;
  for (let i = 0; i < a.length; i++) {
    const v = a[i];
    if (!v) continue;
    const t = v - 1;
    h += Math.abs((i % n) - (t % n)) + Math.abs(Math.floor(i / n) - Math.floor(t / n));
  }
  return h;
}

/** 分組 BFS：把 group 內的磚塊一起移回原位，其餘已鎖定的格子不動；回傳空格移動方向序列 */
function placeGroup(a: number[], n: number, locked: boolean[], group: number[]): number[] | null {
  const N = n * n;
  const k = group.length;
  const pos = group.map((v) => a.indexOf(v));
  const homes = group.map((v) => v - 1);
  const enc = (p: number[], b: number): number => {
    let x = b;
    for (const q of p) x = x * N + q;
    return x;
  };
  const b0 = a.indexOf(0);
  const goalOf = (p: number[]) => p.every((q, i) => q === homes[i]);
  if (goalOf(pos)) return [];
  type Node = { p: number[]; b: number };
  const prev = new Map<number, { from: number; d: number }>();
  const start = enc(pos, b0);
  prev.set(start, { from: -1, d: -1 });
  let frontier: Node[] = [{ p: pos, b: b0 }];
  const nodes = new Map<number, Node>();
  nodes.set(start, frontier[0]);
  while (frontier.length) {
    const next: Node[] = [];
    for (const cur of frontier) {
      const ck = enc(cur.p, cur.b);
      for (let d = 0; d < 4; d++) {
        const x = (cur.b % n) + DX[d];
        const y = Math.floor(cur.b / n) + DY[d];
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const t = y * n + x;
        if (locked[t]) continue;
        const np = cur.p.slice();
        for (let i = 0; i < k; i++) if (np[i] === t) np[i] = cur.b;
        const nk = enc(np, t);
        if (prev.has(nk)) continue;
        prev.set(nk, { from: ck, d });
        const nd: Node = { p: np, b: t };
        if (goalOf(np)) {
          const out: number[] = [];
          for (let c = nk; c !== start; ) {
            const e = prev.get(c)!;
            out.push(e.d);
            c = e.from;
          }
          return out.reverse();
        }
        nodes.set(nk, nd);
        next.push(nd);
      }
    }
    frontier = next;
  }
  return null;
}

/** 從目前盤面到完成的走法（空格方向序列）；不是最短解，但任何可解盤面都解得出來。無解回傳 null */
export function solveSlide(start: number[], n: number): number[] | null {
  const a = start.slice();
  const locked: boolean[] = new Array(n * n).fill(false);
  const groups: number[][] = [];
  for (let r = 0; r < n - 2; r++) {
    for (let c = 0; c < n - 2; c++) groups.push([r * n + c + 1]);
    groups.push([r * n + n - 1, r * n + n]);
  }
  for (let c = 0; c < n - 2; c++) groups.push([(n - 2) * n + c + 1, (n - 1) * n + c + 1]);
  groups.push([(n - 2) * n + n - 1, (n - 2) * n + n, (n - 1) * n + n - 1]);
  const all: number[] = [];
  for (const g of groups) {
    const path = placeGroup(a, n, locked, g);
    if (!path) return null;
    for (const d of path) {
      step(a, n, d);
      all.push(d);
    }
    for (const v of g) locked[v - 1] = true;
  }
  return isSolved(a) ? all : null;
}
