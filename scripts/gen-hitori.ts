// 刪數題庫產生器：node scripts/gen-hitori.ts
// 輸出 src/data/hitori-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「數字盤面|解答」：盤面每格一字元（1～9），解答每格 1＝塗黑、0＝留白。
// 規則：塗黑一些格子，讓每列每行留白的數字不重複；黑格不能上下左右相鄰；留白的格子要全部連在一起。
// 做法：隨機拉丁方陣＋隨機黑格（不相鄰、白格連通），黑格改成同列或同行已有的數字；
// 用純推理解題，解得完而且等於這組黑格才收（必定唯一、不用猜），再依推理分數挑較難的。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', n: 5, dens: 0.26, pool: 400 },
  { key: 'medium', n: 6, dens: 0.28, pool: 400 },
  { key: 'hard', n: 8, dens: 0.3, pool: 400 },
  { key: 'expert', n: 9, dens: 0.32, pool: 400 },
];

let seed = 20261211;
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function latin(n: number): number[] {
  const g: number[] = new Array(n * n).fill(0);
  const fill = (i: number): boolean => {
    if (i === n * n) return true;
    const r = Math.floor(i / n), c = i % n;
    for (const v of shuffle(Array.from({ length: n }, (_, k) => k + 1))) {
      let ok = true;
      for (let k = 0; k < n; k++) if (g[r * n + k] === v || g[k * n + c] === v) { ok = false; break; }
      if (!ok) continue;
      g[i] = v;
      if (fill(i + 1)) return true;
      g[i] = 0;
    }
    return false;
  };
  fill(0);
  return g;
}

const nearOf = (n: number): number[][] => Array.from({ length: n * n }, (_, i) =>
  [i >= n ? i - n : -1, i < n * n - n ? i + n : -1, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0));

/** 不是 0 的格子是否全部連通 */
function connected(n: number, near: number[][], st: number[]): boolean {
  const N = n * n;
  const start = st.findIndex((v) => v !== 1);
  if (start < 0) return false;
  const seen = new Uint8Array(N);
  seen[start] = 1;
  const q = [start];
  for (let k = 0; k < q.length; k++) for (const j of near[q[k]]) if (!seen[j] && st[j] !== 1) { seen[j] = 1; q.push(j); }
  let tot = 0;
  for (let i = 0; i < N; i++) if (st[i] !== 1) tot++;
  return q.length === tot;
}

/** 純推理解題；st：0 未知 1 黑 2 白。解得完回傳分數，否則 -1 */
function solve(n: number, near: number[][], g: number[], want: number[]): number {
  const N = n * n;
  const st = new Array(N).fill(0);
  const line = (i: number): number[] => {
    const r = Math.floor(i / n), c = i % n;
    const out: number[] = [];
    for (let k = 0; k < n; k++) { if (k !== c) out.push(r * n + k); if (k !== r) out.push(k * n + c); }
    return out;
  };
  const lines = Array.from({ length: N }, (_, i) => line(i));
  let score = 0;
  let bad = false;
  const set = (i: number, v: number, pts: number): void => {
    if (st[i] === v) return;
    if (st[i] !== 0) { bad = true; return; }
    st[i] = v;
    score += pts;
  };
  // 不重複的數字一定留白
  for (let i = 0; i < N; i++) if (!lines[i].some((j) => g[j] === g[i])) st[i] = 2;
  // 樣式：a b a → b 留白；a a ... a → 其他的 a 塗黑
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const i = r * n + c;
    if (c + 2 < n && g[i] === g[i + 2]) set(i + 1, 2, 1);
    if (r + 2 < n && g[i] === g[i + 2 * n]) set(i + n, 2, 1);
    if (c + 1 < n && g[i] === g[i + 1]) for (let k = 0; k < n; k++) if (k !== c && k !== c + 1 && g[r * n + k] === g[i]) set(r * n + k, 1, 1);
    if (r + 1 < n && g[i] === g[i + n]) for (let k = 0; k < n; k++) if (k !== r && k !== r + 1 && g[k * n + c] === g[i]) set(k * n + c, 1, 1);
  }
  for (let round = 0; round < 300; round++) {
    let changed = false;
    const before = score;
    for (let i = 0; i < N; i++) {
      if (st[i] === 1) for (const j of near[i]) set(j, 2, 1); // 黑格旁邊留白
      if (st[i] === 2) for (const j of lines[i]) if (g[j] === g[i]) set(j, 1, 1); // 白格同列同行同數字塗黑
    }
    if (bad) return -1;
    if (score !== before) { changed = true; }
    if (!changed) {
      // 連通：塗黑會把白格切開的格子一定留白
      for (let i = 0; i < N; i++) {
        if (st[i] !== 0) continue;
        st[i] = 1;
        const ok = connected(n, near, st);
        st[i] = 0;
        if (!ok) { set(i, 2, 4); changed = true; }
      }
    }
    if (bad) return -1;
    if (st.every((v) => v !== 0)) return st.every((v, i) => (v === 1) === (want[i] === 1)) ? score + round : -1;
    if (!changed) return -1;
  }
  return -1;
}

const out: Record<string, string[]> = {};
for (const lv of LEVELS) {
  const { n } = lv;
  const N = n * n;
  const near = nearOf(n);
  const found: { s: string; score: number }[] = [];
  const seen = new Set<string>();
  let tries = 0;
  while (found.length < lv.pool && tries < 400000) {
    tries++;
    const g = latin(n);
    // 隨機黑格：不相鄰、白格連通
    const black = new Array(N).fill(0);
    for (const i of shuffle(Array.from({ length: N }, (_, k) => k))) {
      if (black.filter((v) => v).length >= N * lv.dens) break;
      if (near[i].some((j) => black[j])) continue;
      black[i] = 1;
      if (!connected(n, near, black)) black[i] = 0;
    }
    // 黑格改成同列或同行（白格）已有的數字
    let ok = true;
    for (let i = 0; i < N; i++) {
      if (!black[i]) continue;
      const r = Math.floor(i / n), c = i % n;
      const opts: number[] = [];
      for (let k = 0; k < n; k++) {
        if (!black[r * n + k] && k !== c) opts.push(g[r * n + k]);
        if (!black[k * n + c] && k !== r) opts.push(g[k * n + c]);
      }
      if (!opts.length) { ok = false; break; }
      g[i] = opts[Math.floor(rand() * opts.length)];
    }
    if (!ok) continue;
    const key = g.join('');
    if (seen.has(key)) continue;
    const score = solve(n, near, g, black);
    if (score < 0) continue;
    seen.add(key);
    found.push({ s: `${key}|${black.join('')}`, score });
  }
  found.sort((a, b) => a.score - b.score);
  const list = found.slice(-COUNT);
  out[lv.key] = list.map((x) => x.s);
  writeFileSync(`src/data/hitori-${lv.key}.json`, JSON.stringify(out[lv.key]));
  console.log(lv.key, n, `候選 ${found.length}（試 ${tries}）`, `分數 ${list[0]?.score}～${list[list.length - 1]?.score}`, `共 ${list.length}`);
}
