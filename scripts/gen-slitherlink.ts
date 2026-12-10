// 數迴題庫產生器：node scripts/gen-slitherlink.ts
// 固定亂數種子，輸出 src/data/slitherlink-{easy,medium,hard,expert}.json（每檔 50 題）。
// 每題格式："提示字串|答案邊字串"
//   提示字串：n*n 字元，'0'~'3' 或 '.'（無提示）
//   答案邊字串：先橫邊 (n+1)*n 個（列 r=0..n、欄 c=0..n-1），再直邊 n*(n+1) 個（列 r=0..n-1、欄 c=0..n），'1' 為迴路經過
// 每題保證唯一解；簡單／中等額外保證「只靠推理（不用猜）」就能解完。
import { writeFileSync } from "node:fs";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(a: T[], rnd: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface Geo {
  n: number;
  E: number;
  cellEdges: number[][]; // 每格的 [上, 下, 左, 右] 邊編號
  vertEdges: number[][]; // 每個頂點相連的邊
  ends: [number, number][]; // 每條邊的兩個頂點
}

export function makeGeo(n: number): Geo {
  const W = n + 1;
  const H = (r: number, c: number) => r * n + c;
  const V = (r: number, c: number) => W * n + r * W + c;
  const E = 2 * n * W;
  const cellEdges: number[][] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) cellEdges.push([H(r, c), H(r + 1, c), V(r, c), V(r, c + 1)]);
  const vertEdges: number[][] = [];
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) {
    const l: number[] = [];
    if (r > 0) l.push(V(r - 1, c));
    if (r < n) l.push(V(r, c));
    if (c > 0) l.push(H(r, c - 1));
    if (c < n) l.push(H(r, c));
    vertEdges.push(l);
  }
  const ends: [number, number][] = new Array(E);
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) ends[H(r, c)] = [r * W + c, r * W + c + 1];
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) ends[V(r, c)] = [r * W + c, (r + 1) * W + c];
  return { n, E, cellEdges, vertEdges, ends };
}

/** 傳播：-1 未知、0 無線、1 有線。矛盾回傳 false */
function propagate(g: Geo, clues: number[], st: Int8Array): boolean {
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < clues.length; i++) {
      const cl = clues[i];
      if (cl < 0) continue;
      let on = 0, unk = 0;
      for (const e of g.cellEdges[i]) { if (st[e] === 1) on++; else if (st[e] < 0) unk++; }
      if (on > cl || on + unk < cl) return false;
      if (unk > 0 && (on === cl || on + unk === cl)) {
        const v = on === cl ? 0 : 1;
        for (const e of g.cellEdges[i]) if (st[e] < 0) st[e] = v;
        changed = true;
      }
    }
    for (const es of g.vertEdges) {
      let on = 0, unk = 0;
      for (const e of es) { if (st[e] === 1) on++; else if (st[e] < 0) unk++; }
      if (on > 2) return false;
      if (unk === 0) { if (on === 1) return false; continue; }
      if (on === 2) { for (const e of es) if (st[e] < 0) st[e] = 0; changed = true; }
      else if (on === 1 && unk === 1) { for (const e of es) if (st[e] < 0) st[e] = 1; changed = true; }
      else if (on === 0 && unk === 1) { for (const e of es) if (st[e] < 0) st[e] = 0; changed = true; }
      else if (on + unk < 2 && on > 0) return false;
    }
    if (!changed) {
      // 迴路檢查：若已有封閉的圈，它必須包含所有線
      const total = countOn(st);
      if (total > 0) {
        const loop = closedLoopSize(g, st);
        if (loop > 0) {
          if (loop !== total) return false;
          for (let e = 0; e < g.E; e++) if (st[e] < 0) { st[e] = 0; changed = true; }
        }
      }
    }
  }
  return true;
}

function countOn(st: Int8Array): number {
  let c = 0;
  for (let i = 0; i < st.length; i++) if (st[i] === 1) c++;
  return c;
}

/** 回傳第一個封閉圈（每個頂點都剛好兩條線）的邊數；沒有則 0 */
function closedLoopSize(g: Geo, st: Int8Array): number {
  const seen = new Uint8Array(g.vertEdges.length);
  for (let v0 = 0; v0 < g.vertEdges.length; v0++) {
    if (seen[v0]) continue;
    const onE = g.vertEdges[v0].filter((e) => st[e] === 1);
    if (onE.length === 0) continue;
    // 沿著線走
    let closed = true, edges = 0;
    const stack = [v0];
    seen[v0] = 1;
    const used = new Set<number>();
    while (stack.length) {
      const v = stack.pop()!;
      const es = g.vertEdges[v].filter((e) => st[e] === 1);
      if (es.length !== 2) closed = false;
      for (const e of es) {
        if (used.has(e)) continue;
        used.add(e);
        edges++;
        const [a, b] = g.ends[e];
        const w = a === v ? b : a;
        if (!seen[w]) { seen[w] = 1; stack.push(w); }
      }
    }
    if (closed) return edges;
  }
  return 0;
}

export interface SolveResult { count: number; branched: boolean; sol: Int8Array | null }

/** 數解（最多 limit 個）。noGuess 為 true 時，傳播後還有未知邊就視為「需要猜」→ count=0 */
export function solve(g: Geo, clues: number[], noGuess: boolean, limit = 2, budget = 4000): SolveResult {
  const res: SolveResult = { count: 0, branched: false, sol: null };
  let nodes = 0;
  const root = new Int8Array(g.E).fill(-1);
  const rec = (st: Int8Array, depth: number): void => {
    if (res.count >= limit) return;
    if (++nodes > budget) { res.count = limit; return; } // 搜尋太久：當作不唯一，不採用
    if (!propagate(g, clues, st)) return;
    let pick = -1;
    for (let e = 0; e < g.E; e++) if (st[e] < 0) {
      if (pick < 0) pick = e;
      const [a, b] = g.ends[e];
      if (g.vertEdges[a].some((x) => st[x] === 1) || g.vertEdges[b].some((x) => st[x] === 1)) { pick = e; break; }
    }
    if (pick < 0) {
      if (countOn(st) > 0 && closedLoopSize(g, st) === countOn(st)) { res.count++; res.sol = st.slice(); }
      return;
    }
    if (noGuess) { res.count = 0; res.branched = true; limit = -1; return; }
    res.branched = true;
    for (const v of [1, 0]) {
      const c = st.slice();
      c[pick] = v;
      rec(c, depth + 1);
      if (res.count >= limit) return;
    }
  };
  rec(root, 0);
  if (noGuess && res.branched) res.count = 0;
  return res;
}

/** 隨機長出一塊「沒有洞、沒有對角相接」的區域，它的外框就是單一迴路 */
function randomRegion(n: number, rnd: () => number, frac: number): boolean[][] {
  const P = n + 2; // 外圍加一圈「外面」
  const inside: boolean[][] = Array.from({ length: P }, () => new Array(P).fill(false));
  const sr = 1 + Math.floor(rnd() * n), sc = 1 + Math.floor(rnd() * n);
  inside[sr][sc] = true;
  let size = 1;
  const target = Math.floor(n * n * frac);
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const valid = (): boolean => {
    // 外面（含外圍）必須連通
    const seen = Array.from({ length: P }, () => new Array(P).fill(false));
    const q: [number, number][] = [[0, 0]];
    seen[0][0] = true;
    let cnt = 1;
    while (q.length) {
      const [r, c] = q.pop()!;
      for (const [dr, dc] of D) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= P || cc >= P || seen[rr][cc] || inside[rr][cc]) continue;
        seen[rr][cc] = true; cnt++; q.push([rr, cc]);
      }
    }
    if (cnt !== P * P - size) return false;
    for (let r = 0; r + 1 < P; r++) for (let c = 0; c + 1 < P; c++) {
      const a = inside[r][c], b = inside[r][c + 1], d = inside[r + 1][c], e = inside[r + 1][c + 1];
      if ((a && e && !b && !d) || (b && d && !a && !e)) return false;
    }
    return true;
  };
  while (size < target) {
    const cand: [number, number][] = [];
    for (let r = 1; r <= n; r++) for (let c = 1; c <= n; c++) {
      if (inside[r][c]) continue;
      if (D.some(([dr, dc]) => inside[r + dr][c + dc])) cand.push([r, c]);
    }
    shuffle(cand, rnd);
    let added = false;
    for (const [r, c] of cand) {
      inside[r][c] = true; size++;
      if (valid()) { added = true; break; }
      inside[r][c] = false; size--;
    }
    if (!added) break;
  }
  return inside;
}

export function regionLoop(g: Geo, inside: boolean[][]): Int8Array {
  const n = g.n, W = n + 1;
  const sol = new Int8Array(g.E);
  const ins = (r: number, c: number) => inside[r + 1][c + 1];
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) sol[r * n + c] = ins(r - 1, c) !== ins(r, c) ? 1 : 0;
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) sol[W * n + r * W + c] = ins(r, c - 1) !== ins(r, c) ? 1 : 0;
  return sol;
}

const SPECS = [
  { name: "easy", n: 5, seed: 7101, frac: [0.5, 0.7], keep: 0.45, noGuess: true },
  { name: "medium", n: 7, seed: 7202, frac: [0.5, 0.7], keep: 0.38, noGuess: true },
  { name: "hard", n: 10, seed: 7303, frac: [0.45, 0.65], keep: 0.4, noGuess: false },
  { name: "expert", n: 12, seed: 7404, frac: [0.45, 0.65], keep: 0.0, noGuess: false },
];

if (process.argv[1]?.endsWith("gen-slitherlink.ts")) {
  for (const s of SPECS) {
    const rnd = mulberry32(s.seed);
    const g = makeGeo(s.n);
    const out: string[] = [];
    const seen = new Set<string>();
    const t0 = Date.now();
    while (out.length < 50) {
      const frac = s.frac[0] + rnd() * (s.frac[1] - s.frac[0]);
      const sol = regionLoop(g, randomRegion(s.n, rnd, frac));
      const clues = g.cellEdges.map((es) => es.reduce((a, e) => a + sol[e], 0));
      // 逐一拿掉提示，保持唯一解
      const order = shuffle(clues.map((_, i) => i), rnd);
      let have = clues.length;
      const minHave = Math.ceil(clues.length * s.keep);
      for (const i of order) {
        if (have <= minHave) break;
        const old = clues[i];
        clues[i] = -1;
        const r = solve(g, clues, s.noGuess);
        if (r.count === 1) have--;
        else clues[i] = old;
      }
      const r = solve(g, clues, s.noGuess);
      if (r.count !== 1) continue;
      const key = clues.join(",") + "|" + Array.from(sol).join("");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clues.map((v) => (v < 0 ? "." : String(v))).join("") + "|" + Array.from(sol).join(""));
    }
    writeFileSync(`src/data/slitherlink-${s.name}.json`, "[\n" + out.map((q) => JSON.stringify(q)).join(",\n") + "\n]\n");
    console.log(s.name, s.n, `${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}
