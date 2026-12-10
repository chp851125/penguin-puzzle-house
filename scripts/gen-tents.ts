// 帳篷題庫產生器：node scripts/gen-tents.ts
// 輸出 src/data/tents-{easy,medium,hard,expert}.json（每檔 50 題）。
// 題目格式："樹(n*n 個 0/1)|帳篷(n*n 個 0/1)"；每行每列的帳篷數由解答算出。
// 規則：每棵樹旁（上下左右）配一頂帳篷、一對一；帳篷之間不能相鄰（含斜角）；行列數量要吻合。
// 做法：先隨機放帳篷（互不相鄰）→ 每頂帳篷旁放一棵樹 → 用求解器數解的個數，只收唯一解。
// 難度依尺寸（6×6／8×8／12×12／15×15）；簡單、中等要求「不用猜」（純推理可解），
// 同一難度內依推理回合數與殘留未知格由易到難排序。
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
type Rnd = () => number;
const shuffle = <T,>(a: T[], rnd: Rnd): T[] => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const ORTH = [[-1, 0], [0, -1], [0, 1], [1, 0]];

class Solver {
  n: number;
  tree: boolean[];
  rowT: number[];
  colT: number[];
  treeIdx: number[] = [];
  orth: number[][] = [];
  adj8: number[][] = [];
  nodes = 0;
  constructor(n: number, tree: boolean[], rowT: number[], colT: number[]) {
    this.n = n; this.tree = tree; this.rowT = rowT; this.colT = colT;
    for (let i = 0; i < n * n; i++) {
      if (tree[i]) this.treeIdx.push(i);
      const r = Math.floor(i / n), c = i % n;
      const o: number[] = [], a: number[] = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        a.push(rr * n + cc);
        if (!dr || !dc) o.push(rr * n + cc);
      }
      this.orth.push(o);
      this.adj8.push(a);
    }
  }

  initial(): number[] {
    const st = new Array(this.n * this.n).fill(0);
    for (let i = 0; i < st.length; i++) {
      if (!this.tree[i] && this.orth[i].some((j) => this.tree[j])) st[i] = -1;
    }
    return st;
  }

  /** 推理；矛盾回傳 -1，否則回傳推理回合數 */
  propagate(st: number[]): number {
    const n = this.n;
    let rounds = 0;
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < st.length; i++) {
        if (st[i] !== 1) continue;
        for (const j of this.adj8[i]) {
          if (st[j] === 1) return -1;
          if (st[j] === -1) { st[j] = 0; changed = true; }
        }
      }
      for (let line = 0; line < 2 * n; line++) {
        const isRow = line < n, idx = isRow ? line : line - n;
        const target = isRow ? this.rowT[idx] : this.colT[idx];
        let t = 0, u = 0;
        for (let q = 0; q < n; q++) {
          const v = st[isRow ? idx * n + q : q * n + idx];
          if (v === 1) t++; else if (v === -1) u++;
        }
        if (t > target || t + u < target) return -1;
        if (u > 0 && (t === target || t + u === target)) {
          const val = t === target ? 0 : 1;
          for (let q = 0; q < n; q++) {
            const x = isRow ? idx * n + q : q * n + idx;
            if (st[x] === -1) st[x] = val;
          }
          changed = true;
        }
      }
      for (const ti of this.treeIdx) {
        let cand = 0, last = -1;
        for (const j of this.orth[ti]) if (st[j] !== 0 && !this.tree[j]) { cand++; last = j; }
        if (cand === 0) return -1;
        if (cand === 1 && st[last] === -1) { st[last] = 1; changed = true; }
      }
      if (changed) rounds++;
    }
    return rounds;
  }

  /** 完整盤面的一對一配對檢查 */
  matchOk(st: number[]): boolean {
    const tents: number[] = [];
    for (let i = 0; i < st.length; i++) if (st[i] === 1) tents.push(i);
    if (tents.length !== this.treeIdx.length) return false;
    const owner = new Map<number, number>();
    const tryT = (t: number, seen: Set<number>): boolean => {
      for (const j of this.orth[t]) {
        if (st[j] !== 1 || seen.has(j)) continue;
        seen.add(j);
        const o = owner.get(j);
        if (o === undefined || tryT(o, seen)) { owner.set(j, t); return true; }
      }
      return false;
    };
    for (const t of this.treeIdx) if (!tryT(t, new Set())) return false;
    return true;
  }

  /** 解的個數（最多數到 limit） */
  count(st: number[], limit: number): number {
    this.nodes++;
    if (this.propagate(st) < 0) return 0;
    const u = st.indexOf(-1);
    if (u < 0) return this.matchOk(st) ? 1 : 0;
    let total = 0;
    for (const v of [1, 0]) {
      const c = st.slice();
      c[u] = v;
      total += this.count(c, limit - total);
      if (total >= limit) break;
    }
    return total;
  }
}

interface Cand { tree: boolean[]; tent: boolean[]; score: number; guess: boolean }

function make(n: number, density: number, rnd: Rnd): Cand | null {
  const N = n * n;
  const tent = new Array(N).fill(false);
  const tree = new Array(N).fill(false);
  const want = Math.round(N * density);
  let placed = 0;
  for (const i of shuffle(Array.from({ length: N }, (_, k) => k), rnd)) {
    if (placed >= want) break;
    if (tree[i]) continue;
    const r = Math.floor(i / n), c = i % n;
    let bad = false;
    for (let dr = -1; dr <= 1 && !bad; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < n && cc < n && tent[rr * n + cc]) { bad = true; break; }
    }
    if (bad) continue;
    const opts = shuffle(ORTH.map(([dr, dc]) => [r + dr, c + dc]).filter(([rr, cc]) => rr >= 0 && cc >= 0 && rr < n && cc < n && !tent[rr * n + cc] && !tree[rr * n + cc]), rnd);
    if (!opts.length) continue;
    tent[i] = true;
    tree[opts[0][0] * n + opts[0][1]] = true;
    placed++;
  }
  if (placed < want) return null;
  // 帳篷只可放在非樹格；若後來樹蓋到帳篷格（不會，因為已檢查）這裡再確認
  for (let i = 0; i < N; i++) if (tent[i] && tree[i]) return null;
  const rowT = Array.from({ length: n }, (_, r) => { let t = 0; for (let c = 0; c < n; c++) if (tent[r * n + c]) t++; return t; });
  const colT = Array.from({ length: n }, (_, c) => { let t = 0; for (let r = 0; r < n; r++) if (tent[r * n + c]) t++; return t; });
  const s = new Solver(n, tree, rowT, colT);
  const st = s.initial();
  const rounds = s.propagate(st);
  if (rounds < 0) return null;
  const left = st.filter((v) => v === -1).length;
  if (left === 0) {
    if (!s.matchOk(st)) return null;
    return { tree, tent, score: rounds, guess: false };
  }
  // 要猜：確認唯一解
  const cnt = s.count(s.initial(), 2);
  if (cnt !== 1) return null;
  return { tree, tent, score: 1000 + left * 10 + Math.min(s.nodes, 500), guess: true };
}

const CONFIGS = [
  { key: "easy", n: 6, density: 0.2, noGuess: true, tries: 200000 },
  { key: "medium", n: 8, density: 0.2, noGuess: true, tries: 300000 },
  { key: "hard", n: 12, density: 0.2, noGuess: true, tries: 400000 },
  { key: "expert", n: 15, density: 0.2, noGuess: true, tries: 600000 },
] as const;

const only = process.argv[2];
for (const cfg of CONFIGS) {
  if (only && only !== cfg.key) continue;
  const rnd = mulberry32(20260 + cfg.n);
  const pool = new Map<string, Cand>();
  const t0 = Date.now();
  for (let t = 0; t < cfg.tries && pool.size < 400; t++) {
    const c = make(cfg.n, cfg.density, rnd);
    if (!c || (cfg.noGuess && c.guess)) continue;
    const key = c.tree.map((b) => (b ? 1 : 0)).join("");
    if (!pool.has(key)) pool.set(key, c);
  }
  const all = [...pool.values()].sort((a, b) => a.score - b.score);
  console.log(cfg.key, `${cfg.n}x${cfg.n}`, "pool", all.length, "secs", ((Date.now() - t0) / 1000).toFixed(1), "score range", all[0]?.score, all[all.length - 1]?.score);
  if (all.length < 50) { console.log("  題數不足 50，仍輸出", all.length); }
  // 簡單、中等丟掉最送分的三分之一，再平均取 50 題
  const base = cfg.key === "easy" || cfg.key === "medium" ? all.slice(Math.floor(all.length / 3)) : all;
  const pick: Cand[] = [];
  const m = Math.min(50, base.length);
  for (let i = 0; i < m; i++) pick.push(base[Math.round((i * (base.length - 1)) / Math.max(1, m - 1))]);
  const out = pick.map((c) => c.tree.map((b) => (b ? 1 : 0)).join("") + "|" + c.tent.map((b) => (b ? 1 : 0)).join(""));
  writeFileSync(new URL(`../src/data/tents-${cfg.key}.json`, import.meta.url), JSON.stringify(out));
}
