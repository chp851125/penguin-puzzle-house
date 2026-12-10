// 海戰棋（企鵝版：冰山群）題庫產生器：node scripts/gen-battleships.ts [easy|medium|hard|expert]
// 輸出 src/data/battleships-{easy,medium,hard,expert}.json（每檔 50 題）。
// 題目格式："解答(n*n 個 0/1)|提示(n*n 個字元：. 無／S 冰山格／W 水)"；每行每列的冰山格數由解答算出，
// 艦隊（各長度冰山數）由解答的連通塊算出。規則：冰山是直線，彼此不相鄰（含斜角）。
// 做法：隨機擺艦隊 → 加提示直到唯一解 → 逐一試著拿掉提示（最少提示）→ 依難度補回幾個提示。
// 難度依尺寸（6×6／8×8／10×10／12×12）與提示多寡；同一難度內依求解節點數由易到難排序。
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

interface Place { cells: number[]; dil: number[]; len: number }

function placements(n: number, len: number): Place[] {
  const out: Place[] = [];
  const mk = (cells: number[]): void => {
    const set = new Set<number>();
    for (const i of cells) {
      const r = Math.floor(i / n), c = i % n;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && cc >= 0 && rr < n && cc < n) set.add(rr * n + cc);
      }
    }
    out.push({ cells, dil: [...set], len });
  };
  for (let r = 0; r < n; r++) for (let c = 0; c + len <= n; c++) mk(Array.from({ length: len }, (_, k) => r * n + c + k));
  if (len > 1) for (let c = 0; c < n; c++) for (let r = 0; r + len <= n; r++) mk(Array.from({ length: len }, (_, k) => (r + k) * n + c));
  return out;
}

class Solver {
  n: number;
  fleet: number[];
  all: Place[][] = []; // 每艘船的候選位置（已排除壓到水的）
  nodes = 0;
  rowT: number[];
  colT: number[];
  constructor(n: number, fleet: number[], rowT: number[], colT: number[]) {
    this.n = n; this.fleet = fleet; this.rowT = rowT; this.colT = colT;
  }
  count(hintS: boolean[], hintW: boolean[], limit: number): number {
    const n = this.n;
    this.nodes = 0;
    const lists: Place[][] = this.fleet.map((L) => this.cache(L).filter((p) => !p.cells.some((i) => hintW[i])));
    const blocked = new Uint8Array(n * n);
    const rowC = new Array(n).fill(0), colC = new Array(n).fill(0);
    const covered = new Uint8Array(n * n);
    const sNeed = hintS.filter(Boolean).length;
    let sCov = 0;
    let total = 0;
    const rec = (k: number, from: number): void => {
      if (total >= limit || this.nodes > 400000) return;
      this.nodes++;
      if (k === this.fleet.length) {
        for (let q = 0; q < n; q++) if (rowC[q] !== this.rowT[q] || colC[q] !== this.colT[q]) return;
        if (sCov === sNeed) total++;
        return;
      }
      const L = this.fleet[k];
      const list = lists[k];
      const start = k > 0 && this.fleet[k - 1] === L ? from : 0;
      for (let pi = start; pi < list.length; pi++) {
        const p = list[pi];
        let ok = true;
        for (const i of p.cells) if (blocked[i]) { ok = false; break; }
        if (!ok) continue;
        // 行列上限
        if (p.cells.length === 1 || Math.floor(p.cells[0] / n) !== Math.floor(p.cells[1] / n)) {
          // 直的（或單格）：同一行各加 1
          for (const i of p.cells) { rowC[Math.floor(i / n)]++; colC[i % n]++; }
        } else {
          for (const i of p.cells) { rowC[Math.floor(i / n)]++; colC[i % n]++; }
        }
        let over = false;
        for (const i of p.cells) if (rowC[Math.floor(i / n)] > this.rowT[Math.floor(i / n)] || colC[i % n] > this.colT[i % n]) { over = true; break; }
        if (!over) {
          for (const i of p.dil) blocked[i]++;
          let cv = 0;
          for (const i of p.cells) if (hintS[i]) cv++;
          sCov += cv;
          rec(k + 1, pi + 1);
          sCov -= cv;
          for (const i of p.dil) blocked[i]--;
        }
        for (const i of p.cells) { rowC[Math.floor(i / n)]--; colC[i % n]--; }
        if (total >= limit) return;
      }
    };
    void covered;
    rec(0, 0);
    return total;
  }
  private cacheMap = new Map<number, Place[]>();
  private cache(L: number): Place[] {
    let v = this.cacheMap.get(L);
    if (!v) { v = placements(this.n, L); this.cacheMap.set(L, v); }
    return v;
  }
}

interface Cand { sol: boolean[]; hint: string[]; score: number }

function randomFleet(n: number, fleet: number[], rnd: Rnd): boolean[] | null {
  const N = n * n;
  const sol = new Array(N).fill(false);
  const blocked = new Uint8Array(N);
  for (const L of fleet) {
    const ps = shuffle(placementsCache(n, L).slice(), rnd);
    let done = false;
    for (const p of ps) {
      if (p.cells.some((i) => blocked[i])) continue;
      for (const i of p.cells) sol[i] = true;
      for (const i of p.dil) blocked[i] = 1;
      done = true;
      break;
    }
    if (!done) return null;
  }
  return sol;
}
const pc = new Map<string, Place[]>();
function placementsCache(n: number, L: number): Place[] {
  const k = n + "," + L;
  let v = pc.get(k);
  if (!v) { v = placements(n, L); pc.set(k, v); }
  return v;
}

function build(n: number, fleet: number[], extra: number, rnd: Rnd): Cand | null {
  const N = n * n;
  const sol = randomFleet(n, fleet, rnd);
  if (!sol) return null;
  const rowT = Array.from({ length: n }, (_, r) => { let t = 0; for (let c = 0; c < n; c++) if (sol[r * n + c]) t++; return t; });
  const colT = Array.from({ length: n }, (_, c) => { let t = 0; for (let r = 0; r < n; r++) if (sol[r * n + c]) t++; return t; });
  const solver = new Solver(n, fleet, rowT, colT);
  const hs = new Array(N).fill(false), hw = new Array(N).fill(false);
  const uniq = (): boolean => solver.count(hs, hw, 2) === 1 && solver.nodes <= 400000;
  const order = shuffle(Array.from({ length: N }, (_, i) => i), rnd);
  const given: number[] = [];
  let k = 0;
  while (!uniq()) {
    if (k >= order.length) return null;
    const i = order[k++];
    if (sol[i]) hs[i] = true; else hw[i] = true;
    given.push(i);
    if (given.length > N / 2) return null;
  }
  // 逐一拿掉
  for (const i of shuffle(given.slice(), rnd)) {
    const wasS = hs[i], wasW = hw[i];
    hs[i] = false; hw[i] = false;
    if (!uniq()) { hs[i] = wasS; hw[i] = wasW; }
  }
  // 補回提示
  const rest = shuffle(Array.from({ length: N }, (_, i) => i).filter((i) => !hs[i] && !hw[i]), rnd);
  for (let e = 0; e < extra && e < rest.length; e++) {
    const i = rest[e];
    if (sol[i]) hs[i] = true; else hw[i] = true;
  }
  const nHint = hs.filter(Boolean).length + hw.filter(Boolean).length;
  solver.count(hs, hw, 2);
  const nodes = solver.nodes;
  const hint = Array.from({ length: N }, (_, i) => (hs[i] ? "S" : hw[i] ? "W" : "."));
  return { sol, hint, score: nodes - nHint * 40 };
}

const CONFIGS = [
  { key: "easy", n: 6, fleet: [3, 2, 2, 1, 1, 1], extra: 1, pool: 600 },
  { key: "medium", n: 8, fleet: [4, 3, 3, 2, 2, 1, 1, 1], extra: 1, pool: 600 },
  { key: "hard", n: 10, fleet: [4, 3, 3, 2, 2, 2, 1, 1, 1, 1], extra: 0, pool: 500 },
  { key: "expert", n: 12, fleet: [5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1], extra: 0, pool: 400 },
] as const;

const only = process.argv[2];
for (const cfg of CONFIGS) {
  if (only && only !== cfg.key) continue;
  const rnd = mulberry32(777 + cfg.n);
  const pool = new Map<string, Cand>();
  const t0 = Date.now();
  let tries = 0;
  while (pool.size < cfg.pool && tries < 20000 && Date.now() - t0 < 540000) {
    tries++;
    const c = build(cfg.n, [...cfg.fleet], cfg.extra, rnd);
    if (!c) continue;
    const key = c.sol.map((b) => (b ? 1 : 0)).join("");
    if (!pool.has(key)) pool.set(key, c);
  }
  const all = [...pool.values()].sort((a, b) => a.score - b.score);
  const hints = all.map((c) => c.hint.filter((h) => h !== ".").length);
  console.log(cfg.key, `${cfg.n}x${cfg.n}`, "pool", all.length, "tries", tries, "secs", ((Date.now() - t0) / 1000).toFixed(1), "hints", Math.min(...hints), "-", Math.max(...hints));
  if (all.length < 50) console.log("  題數不足 50，仍輸出", all.length);
  // 簡單、中等丟掉最送分的三分之一，再平均取 50 題
  const base = cfg.key === "easy" || cfg.key === "medium" ? all.slice(Math.floor(all.length / 3)) : all;
  const m = Math.min(50, base.length);
  const out: string[] = [];
  for (let i = 0; i < m; i++) {
    const c = base[Math.round((i * (base.length - 1)) / Math.max(1, m - 1))];
    out.push(c.sol.map((b) => (b ? 1 : 0)).join("") + "|" + c.hint.join(""));
  }
  writeFileSync(new URL(`../src/data/battleships-${cfg.key}.json`, import.meta.url), JSON.stringify(out));
}
