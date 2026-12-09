// 數和題庫產生器：node scripts/gen-kakuro.ts
// 輸出 src/data/kakuro-{easy,medium,hard,expert}.json（每檔 50 題）。
// 題目格式："遮罩(n*n 個字元，1＝白格 0＝黑格)|解答(n*n 個數字，黑格為 0)"
// 提示數字不存檔：黑格右邊連續白格的總和＝橫向提示，下方連續白格的總和＝縱向提示，由畫面從解答算出。
// 盤面尺寸 n 含最上列與最左行（那兩條一律是黑格，放提示用）。
// 做法：隨機排黑格 → 修正（每段白格長度 2～7）→ 隨機填出合法解 → 以「每段可行組合」推理求解；
//       沒解完就在還沒確定的格子加黑格，重複到只靠推理（不用猜）就能解完＝唯一解。
//       題目依推理回合數由易到難排序。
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

const ALL = 0x3fe; // 1..9
const pop = (m: number): number => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

interface Run { cells: number[]; sum: number }

/** 找出所有橫向、縱向的白格段 */
function runsOf(n: number, white: boolean[]): { cells: number[] }[] {
  const out: { cells: number[] }[] = [];
  for (let r = 0; r < n; r++) {
    let cur: number[] = [];
    for (let c = 0; c <= n; c++) {
      if (c < n && white[r * n + c]) cur.push(r * n + c);
      else { if (cur.length) out.push({ cells: cur }); cur = []; }
    }
  }
  for (let c = 0; c < n; c++) {
    let cur: number[] = [];
    for (let r = 0; r <= n; r++) {
      if (r < n && white[r * n + c]) cur.push(r * n + c);
      else { if (cur.length) out.push({ cells: cur }); cur = []; }
    }
  }
  return out;
}

/** 修正：每段白格長度要 2～7；太短的白格塗黑，太長的在中間塗黑，直到穩定 */
function repair(n: number, white: boolean[], rnd: Rnd): void {
  for (;;) {
    let changed = false;
    for (const run of runsOf(n, white)) {
      const L = run.cells.length;
      if (L === 1) { white[run.cells[0]] = false; changed = true; }
      else if (L > 7) { white[run.cells[3 + Math.floor(rnd() * (L - 6))]] = false; changed = true; }
    }
    if (!changed) return;
  }
}

/** 隨機填出合法解（同一段不重複）；失敗回傳 null */
function fill(n: number, white: boolean[], rnd: Rnd): number[] | null {
  const sol = new Array(n * n).fill(0);
  const cells: number[] = [];
  for (let i = 0; i < n * n; i++) if (white[i]) cells.push(i);
  let nodes = 0;
  const ok = (i: number, v: number): boolean => {
    const r = Math.floor(i / n), c = i % n;
    for (let cc = c - 1; cc >= 0 && white[r * n + cc]; cc--) if (sol[r * n + cc] === v) return false;
    for (let rr = r - 1; rr >= 0 && white[rr * n + c]; rr--) if (sol[rr * n + c] === v) return false;
    return true;
  };
  const dfs = (k: number): boolean => {
    if (k === cells.length) return true;
    if (++nodes > 20000) return false;
    const i = cells[k];
    for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd)) {
      if (!ok(i, v)) continue;
      sol[i] = v;
      if (dfs(k + 1)) return true;
      sol[i] = 0;
      if (nodes > 20000) return false;
    }
    return false;
  };
  return dfs(0) ? sol : null;
}

/**
 * 推理求解：每一段枚舉所有可行的數字組合（不重複、總和正確、符合各格候選），
 * 把沒有任何組合用到的候選刪掉；反覆做到不再變化。
 * 回傳每格候選與「回合數分數」；dom 全是單一數字＝解完（不用猜）。
 */
function propagate(n: number, white: boolean[], sol: number[]): { dom: number[]; solved: boolean; score: number; bad: boolean } {
  const runs: Run[] = runsOf(n, white).map((r) => ({ cells: r.cells, sum: r.cells.reduce((s, i) => s + sol[i], 0) }));
  const dom = new Array(n * n).fill(0);
  for (let i = 0; i < n * n; i++) if (white[i]) dom[i] = ALL;
  const stepOf = new Array(n * n).fill(0);
  let round = 0;
  let bad = false;
  for (;;) {
    let changed = false;
    round++;
    for (const run of runs) {
      const L = run.cells.length;
      const seen = new Array(L).fill(0);
      const cur: number[] = new Array(L).fill(0);
      const dfs = (k: number, used: number, left: number): void => {
        if (k === L) { if (left === 0) for (let j = 0; j < L; j++) seen[j] |= 1 << cur[j]; return; }
        const rem = L - k;
        if (left < rem || left > 9 * rem) return;
        const d = dom[run.cells[k]];
        for (let v = 1; v <= 9 && v <= left; v++) {
          if (!(d & (1 << v)) || (used & (1 << v))) continue;
          cur[k] = v;
          dfs(k + 1, used | (1 << v), left - v);
        }
      };
      dfs(0, 0, run.sum);
      for (let j = 0; j < L; j++) {
        const i = run.cells[j];
        const nd = dom[i] & seen[j];
        if (nd === 0) bad = true;
        if (nd !== dom[i]) {
          dom[i] = nd;
          changed = true;
          if (pop(nd) === 1) stepOf[i] = round;
        }
      }
    }
    if (!changed || bad) break;
  }
  let solved = !bad;
  let score = 0;
  for (let i = 0; i < n * n; i++) {
    if (!white[i]) continue;
    if (pop(dom[i]) !== 1) solved = false;
    score += stepOf[i] || 1;
  }
  return { dom, solved, score, bad };
}

interface Made { mask: string; sol: string; whites: number; score: number }

/** 還沒確定的程度：每格候選數減 1 的總和（0＝解完） */
const ambiguity = (dom: number[], white: boolean[]): number => { let a = 0; for (let i = 0; i < dom.length; i++) if (white[i]) a += pop(dom[i]) - 1; return a; };

/** 同一段內已有的數字（不含 i 自己） */
function usedAround(n: number, white: boolean[], sol: number[], i: number): number {
  const r = Math.floor(i / n), c = i % n;
  let m = 0;
  for (let cc = c - 1; cc >= 0 && white[r * n + cc]; cc--) m |= 1 << sol[r * n + cc];
  for (let cc = c + 1; cc < n && white[r * n + cc]; cc++) m |= 1 << sol[r * n + cc];
  for (let rr = r - 1; rr >= 0 && white[rr * n + c]; rr--) m |= 1 << sol[rr * n + c];
  for (let rr = r + 1; rr < n && white[rr * n + c]; rr++) m |= 1 << sol[rr * n + c];
  return m;
}

function make(n: number, density: number, minFrac: number, rnd: Rnd): Made | null {
  const white = new Array(n * n).fill(false);
  for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) white[r * n + c] = rnd() > density;
  repair(n, white, rnd);
  const interior = (n - 1) * (n - 1);
  const count = (): number => white.filter(Boolean).length;
  if (count() < interior * minFrac) return null;
  const sol = fill(n, white, rnd);
  if (!sol) return null;
  // 爬山法：隨機改一格的數字（段內不重複），只要「不確定程度」沒變差就保留；卡住太久就塗黑一格
  let res = propagate(n, white, sol);
  let cur = ambiguity(res.dom, white);
  let stuck = 0;
  for (let it = 0; it < 4000 && cur > 0; it++) {
    const open: number[] = [];
    for (let i = 0; i < n * n; i++) if (white[i] && pop(res.dom[i]) > 1) open.push(i);
    const i = open[Math.floor(rnd() * open.length)];
    const used = usedAround(n, white, sol, i);
    const choices = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => v !== sol[i] && !(used & (1 << v)));
    if (!choices.length) continue;
    const old = sol[i];
    sol[i] = choices[Math.floor(rnd() * choices.length)];
    const r2 = propagate(n, white, sol);
    const a2 = ambiguity(r2.dom, white);
    if (a2 <= cur) {
      if (a2 < cur) stuck = 0;
      res = r2; cur = a2;
    } else sol[i] = old;
    if (++stuck > 150 && count() > interior * minFrac + 1) {
      white[i] = false;
      repair(n, white, rnd);
      res = propagate(n, white, sol);
      cur = ambiguity(res.dom, white);
      stuck = 0;
    }
  }
  if (cur > 0 || res.bad) return null;
  if (count() < interior * minFrac) return null;
  return { mask: white.map((w) => (w ? "1" : "0")).join(""), sol: sol.map((v, i) => (white[i] ? v : 0)).join(""), whites: count(), score: res.score };
}

// 難度：盤面尺寸（含提示列與行）。簡單 6、中等 8、困難 10、專家 12
const LEVELS: { key: string; n: number; density: number; minFrac: number }[] = [
  { key: "easy", n: 6, density: 0.2, minFrac: 0.62 },
  { key: "medium", n: 8, density: 0.22, minFrac: 0.6 },
  { key: "hard", n: 10, density: 0.24, minFrac: 0.58 },
  { key: "expert", n: 12, density: 0.26, minFrac: 0.56 },
];

const only = process.argv[2];
for (const lv of LEVELS) {
  if (only && only !== lv.key) continue;
  const rnd = mulberry32(20260101 + lv.n * 7919);
  const found = new Map<string, Made>();
  let tries = 0;
  const t0 = Date.now();
  while (found.size < 50 && tries < 400000 && Date.now() - t0 < 40 * 60 * 1000) {
    tries++;
    const m = make(lv.n, lv.density, lv.minFrac, rnd);
    if (m && !found.has(m.mask)) found.set(m.mask, m);
  }
  const list = [...found.values()].sort((a, b) => a.score / a.whites - b.score / b.whites || a.whites - b.whites).slice(0, 50);
  writeFileSync(new URL(`../src/data/kakuro-${lv.key}.json`, import.meta.url), JSON.stringify(list.map((m) => `${m.mask}|${m.sol}`)));
  console.log(lv.key, `${lv.n}x${lv.n}`, "題數", list.length, "嘗試", tries, "白格", list[0]?.whites, "~", list[list.length - 1]?.whites);
}
