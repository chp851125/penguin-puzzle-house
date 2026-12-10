// 數方題庫產生器：node scripts/gen-shikaku.ts
// 輸出 src/data/shikaku-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「數字盤面|解答」：盤面每格一字元（. 空、base36 數字＝面積），解答是每塊長方形「左上格號-右下格號」以逗號分隔。
// 做法：隨機把盤面切成長方形、每塊放一個數字，用純推理解題，解得完才收（必定唯一解、不用猜），再依推理分數挑較難的。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', n: 6, maxA: 8, pool: 150 },
  { key: 'medium', n: 8, maxA: 10, pool: 150 },
  { key: 'hard', n: 10, maxA: 12, pool: 100 },
  { key: 'expert', n: 14, maxA: 16, pool: 80 },
];

let seed = 20261211;
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(a: T[]): T => a[Math.floor(rand() * a.length)];

interface Rect { r: number; c: number; h: number; w: number }

/** 隨機切成長方形：每次從第一個空格開始，挑一個放得下的大小 */
function partition(n: number, maxA: number): Rect[] | null {
  const used = new Array(n * n).fill(false);
  const out: Rect[] = [];
  for (let i = 0; i < n * n; i++) {
    if (used[i]) continue;
    const r = Math.floor(i / n), c = i % n;
    const opts: Rect[] = [];
    for (let h = 1; r + h <= n; h++) {
      for (let w = 1; c + w <= n; w++) {
        if (h * w > maxA) break;
        let ok = true;
        for (let y = r; y < r + h && ok; y++) for (let x = c; x < c + w; x++) if (used[y * n + x]) { ok = false; break; }
        if (!ok) break;
        if (h * w >= 2) opts.push({ r, c, h, w });
      }
    }
    if (!opts.length) return null; // 只剩 1 格的空位：重來（不要太多 1）
    // 偏好中等大小、不要太細長
    const weighted = opts.flatMap((o) => (Math.max(o.h, o.w) / Math.min(o.h, o.w) > 4 ? [o] : [o, o, o]));
    const p = pick(weighted);
    for (let y = p.r; y < p.r + p.h; y++) for (let x = p.c; x < p.c + p.w; x++) used[y * n + x] = true;
    out.push(p);
  }
  return out;
}

/** 純推理解題；解得完回傳分數，否則 -1 */
function solve(n: number, clues: { cell: number; v: number }[]): number {
  const N = n * n;
  const clueAt = new Array(N).fill(-1);
  clues.forEach((q, k) => { clueAt[q.cell] = k; });
  // 每個數字的候選長方形（含數字格、不含別的數字）
  const cand: number[][][] = clues.map((q) => {
    const list: number[][] = [];
    const r0 = Math.floor(q.cell / n), c0 = q.cell % n;
    for (let h = 1; h <= q.v; h++) {
      if (q.v % h) continue;
      const w = q.v / h;
      for (let r = r0 - h + 1; r <= r0; r++) for (let c = c0 - w + 1; c <= c0; c++) {
        if (r < 0 || c < 0 || r + h > n || c + w > n) continue;
        const cells: number[] = [];
        let ok = true;
        for (let y = r; y < r + h && ok; y++) for (let x = c; x < c + w; x++) {
          const j = y * n + x;
          if (clueAt[j] >= 0 && j !== q.cell) { ok = false; break; }
          cells.push(j);
        }
        if (ok) list.push(cells);
      }
    }
    return list;
  });
  let score = 0;
  for (let round = 0; round < 200; round++) {
    let changed = false;
    // 每格：哪些數字的候選能蓋到它
    const owners: Set<number>[] = Array.from({ length: N }, () => new Set());
    cand.forEach((list, k) => list.forEach((cells) => cells.forEach((j) => owners[j].add(k))));
    for (let j = 0; j < N; j++) if (owners[j].size === 0) return -1;
    // 規則 1：某數字所有候選都蓋到的格子＝一定屬於它，別的數字不能蓋
    cand.forEach((list, k) => {
      const cnt = new Map<number, number>();
      for (const cells of list) for (const j of cells) cnt.set(j, (cnt.get(j) ?? 0) + 1);
      for (const [j, c] of cnt) {
        if (c !== list.length) continue;
        for (const o of owners[j]) {
          if (o === k) continue;
          const before = cand[o].length;
          cand[o] = cand[o].filter((cells) => !cells.includes(j));
          if (cand[o].length !== before) { changed = true; score += list.length > 1 ? 2 : 1; }
        }
      }
    });
    // 規則 2：某格只有一個數字蓋得到＝那個數字的長方形一定要蓋到它
    for (let j = 0; j < N; j++) {
      if (owners[j].size !== 1) continue;
      const k = [...owners[j]][0];
      const before = cand[k].length;
      cand[k] = cand[k].filter((cells) => cells.includes(j));
      if (cand[k].length !== before) { changed = true; score += 3; }
    }
    if (cand.some((l) => l.length === 0)) return -1;
    if (cand.every((l) => l.length === 1)) return score + round * 2;
    if (!changed) return -1;
  }
  return -1;
}

const out: Record<string, string[]> = {};
for (const lv of LEVELS) {
  const { n } = lv;
  const found: { s: string; score: number }[] = [];
  const seen = new Set<string>();
  let tries = 0;
  while (found.length < lv.pool && tries < 200000) {
    tries++;
    const rects = partition(n, lv.maxA);
    if (!rects) continue;
    const clues = rects.map((q) => ({ cell: (q.r + Math.floor(rand() * q.h)) * n + q.c + Math.floor(rand() * q.w), v: q.h * q.w }));
    const score = solve(n, clues);
    if (score < 0) continue;
    const grid = new Array(n * n).fill('.');
    for (const q of clues) grid[q.cell] = q.v.toString(36);
    const g = grid.join('');
    if (seen.has(g)) continue;
    seen.add(g);
    const sol = rects.map((q) => `${q.r * n + q.c}-${(q.r + q.h - 1) * n + q.c + q.w - 1}`).join(',');
    found.push({ s: `${g}|${sol}`, score });
  }
  // 留下最難的 50 題，再由易到難排
  found.sort((a, b) => a.score - b.score);
  const list = found.slice(-COUNT);
  out[lv.key] = list.map((x) => x.s);
  writeFileSync(`src/data/shikaku-${lv.key}.json`, JSON.stringify(out[lv.key]));
  console.log(lv.key, n, `候選 ${found.length}（試 ${tries}）`, `分數 ${list[0]?.score}～${list[list.length - 1]?.score}`, `共 ${list.length}`);
}
