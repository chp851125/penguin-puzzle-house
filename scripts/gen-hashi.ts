// 數橋題庫產生器：node scripts/gen-hashi.ts
// 固定亂數種子，輸出 src/data/hashi-{easy,medium,hard,expert}.json（每檔 50 題）。
// 每題格式："盤面字串|答案字串"
//   盤面字串：n*n 字元，'.' 為空格，'1'~'8' 為島上的橋數
//   答案字串：依「候選邊」順序，每條邊 '0' '1' '2'（橋數）
//   候選邊：依列由上而下、欄由左而右掃每座島，先取它右邊最近的島，再取它下面最近的島（中間不能隔著別的島）
// 每題保證：唯一解（含全部連通）；簡單／中等額外保證「只靠數字推理、不用猜」就能解完。
import { writeFileSync } from "node:fs";
import { type Layout, layout } from "../src/game/hashi.ts";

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

interface Result { count: number; sol: number[] | null; guessed: boolean; aborted: boolean }

function connected(L: Layout, on: (e: number) => boolean): boolean {
  const N = L.nums.length;
  const seen = new Array(N).fill(false);
  const st = [0];
  seen[0] = true;
  let got = 1;
  while (st.length) {
    const x = st.pop()!;
    for (const e of L.inc[x]) {
      if (!on(e)) continue;
      const y = L.edges[e].a === x ? L.edges[e].b : L.edges[e].a;
      if (!seen[y]) { seen[y] = true; got++; st.push(y); }
    }
  }
  return got === N;
}

/** 數字加總＋交叉的區間傳播；失敗回傳 false */
function propagate(L: Layout, lo: number[], hi: number[]): boolean {
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < L.nums.length; i++) {
      let sl = 0, sh = 0;
      for (const e of L.inc[i]) { sl += lo[e]; sh += hi[e]; }
      const need = L.nums[i];
      if (sl > need || sh < need) return false;
      for (const e of L.inc[i]) {
        const nh = Math.min(hi[e], need - (sl - lo[e]));
        const nl = Math.max(lo[e], need - (sh - hi[e]));
        if (nh !== hi[e] || nl !== lo[e]) {
          if (nl > nh) return false;
          hi[e] = nh; lo[e] = nl; changed = true;
        }
      }
    }
    for (let e = 0; e < L.edges.length; e++) {
      if (lo[e] > 0) {
        for (const f of L.cross[e]) {
          if (lo[f] > 0) return false;
          if (hi[f] > 0) { hi[f] = 0; changed = true; }
        }
      }
    }
  }
  return true;
}

export function solve(L: Layout, maxNodes = 200000): Result {
  const E = L.edges.length;
  let count = 0;
  let sol: number[] | null = null;
  let nodes = 0;
  let aborted = false;
  let guessed = false;
  const dfs = (lo: number[], hi: number[], depth: number): void => {
    if (count >= 2 || aborted) return;
    if (++nodes > maxNodes) { aborted = true; return; }
    if (!propagate(L, lo, hi)) return;
    if (!connected(L, (e) => hi[e] > 0)) return;
    let pick = -1, best = 9;
    for (let e = 0; e < E; e++) {
      if (lo[e] < hi[e]) {
        // 優先處理：所在島還沒決定的邊最少者
        const sz = Math.min(L.inc[L.edges[e].a].length, L.inc[L.edges[e].b].length);
        if (sz < best) { best = sz; pick = e; }
      }
    }
    if (pick < 0) {
      if (connected(L, (e) => lo[e] > 0)) { count++; sol = lo.slice(); }
      return;
    }
    if (depth === 0) guessed = true;
    for (let v = lo[pick]; v <= hi[pick]; v++) {
      const l2 = lo.slice(), h2 = hi.slice();
      l2[pick] = v; h2[pick] = v;
      dfs(l2, h2, depth + 1);
      if (count >= 2 || aborted) return;
    }
  };
  dfs(new Array(E).fill(0), new Array(E).fill(2), 0);
  return { count, sol, guessed, aborted };
}

/** 隨機長出一個連通的橋接圖；回傳盤面字串與答案橋（依座標） */
function grow(n: number, target: number, extra: number, rnd: () => number): { cells: string; ok: boolean } {
  const occ = new Array(n * n).fill(0); // 0 空、1 島、2 橫橋、3 直橋
  const nums = new Array(n * n).fill(0);
  const islands: number[] = [];
  const DR = [0, 1, 0, -1], DC = [1, 0, -1, 0];
  const put = (r: number, c: number): void => { occ[r * n + c] = 1; islands.push(r * n + c); };
  const bridge = (a: number, b: number, dir: number, cnt: number): void => {
    const ar = Math.floor(a / n), ac = a % n;
    const len = Math.abs(Math.floor(b / n) - ar) + Math.abs((b % n) - ac);
    for (let k = 1; k < len; k++) occ[(ar + DR[dir] * k) * n + ac + DC[dir] * k] = dir % 2 === 0 ? 2 : 3;
    nums[a] += cnt; nums[b] += cnt;
  };
  put(Math.floor(rnd() * n), Math.floor(rnd() * n));
  let fails = 0;
  while (islands.length < target && fails < 400) {
    const a = islands[Math.floor(rnd() * islands.length)];
    const dir = Math.floor(rnd() * 4);
    const ar = Math.floor(a / n), ac = a % n;
    let reach = 0;
    while (true) {
      const r = ar + DR[dir] * (reach + 1), c = ac + DC[dir] * (reach + 1);
      if (r < 0 || c < 0 || r >= n || c >= n || occ[r * n + c] !== 0) break;
      reach++;
    }
    if (reach < 2) { fails++; continue; }
    const len = 2 + Math.floor(rnd() * rnd() * (reach - 1));
    const r = ar + DR[dir] * len, c = ac + DC[dir] * len;
    let bad = false;
    for (let d = 0; d < 4; d++) {
      const rr = r + DR[d], cc = c + DC[d];
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
      if (rr === r - DR[dir] && cc === c - DC[dir]) continue;
      if (occ[rr * n + cc] === 1) bad = true;
    }
    if (bad) { fails++; continue; }
    put(r, c);
    bridge(a, r * n + c, dir, rnd() < 0.3 ? 2 : 1);
  }
  // 多加幾座橋形成環
  for (const a of islands.slice()) {
    const ar = Math.floor(a / n), ac = a % n;
    for (const dir of [0, 1]) {
      if (rnd() > extra) continue;
      let k = 1;
      while (true) {
        const r = ar + DR[dir] * k, c = ac + DC[dir] * k;
        if (r >= n || c >= n || occ[r * n + c] === 2 || occ[r * n + c] === 3) { k = -1; break; }
        if (occ[r * n + c] === 1) break;
        k++;
      }
      if (k < 2) continue;
      const b = (ar + DR[dir] * k) * n + ac + DC[dir] * k;
      // 已有橋的島對之間路上格子不是空的，所以不會重複
      if (nums[a] + 1 > 8 || nums[b] + 1 > 8) continue;
      bridge(a, b, dir, rnd() < 0.3 && nums[a] + 2 <= 8 && nums[b] + 2 <= 8 ? 2 : 1);
    }
  }
  let ok = islands.length >= Math.ceil(target * 0.85);
  let s = "";
  for (let i = 0; i < n * n; i++) {
    if (occ[i] === 1) { if (nums[i] < 1 || nums[i] > 8) ok = false; s += String(nums[i]); } else s += ".";
  }
  return { cells: s, ok };
}

const SPECS = [
  { name: "easy", n: 7, islands: [10, 14], extra: 0.35, noGuess: true },
  { name: "medium", n: 10, islands: [20, 26], extra: 0.35, noGuess: true },
  { name: "hard", n: 15, islands: [48, 58], extra: 0.4, noGuess: false },
  { name: "expert", n: 20, islands: [88, 104], extra: 0.4, noGuess: false },
];

if (process.argv[1] && process.argv[1].endsWith("gen-hashi.ts")) {
  const only = process.argv[2];
  const rnd = mulberry32(20260508);
  for (const s of SPECS) {
    if (only && s.name !== only) continue;
    const out: string[] = [];
    const seen = new Set<string>();
    const t0 = Date.now();
    let tries = 0;
    while (out.length < 50) {
      tries++;
      const target = s.islands[0] + Math.floor(rnd() * (s.islands[1] - s.islands[0] + 1));
      const g = grow(s.n, target, s.extra, rnd);
      if (!g.ok || seen.has(g.cells)) continue;
      const L = layout(s.n, g.cells);
      const r = solve(L);
      if (r.count !== 1 || r.aborted || !r.sol) continue;
      if (s.noGuess && r.guessed) continue;
      seen.add(g.cells);
      out.push(g.cells + "|" + r.sol.join(""));
    }
    writeFileSync(`src/data/hashi-${s.name}.json`, "[\n" + out.map((q) => JSON.stringify(q)).join(",\n") + "\n]\n");
    console.log(s.name, s.n, `${((Date.now() - t0) / 1000).toFixed(1)}s`, `tries=${tries}`);
  }
}
