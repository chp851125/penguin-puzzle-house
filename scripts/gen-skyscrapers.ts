// 摩天樓題庫產生器：node scripts/gen-skyscrapers.ts
// 輸出 src/data/skyscrapers-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「解答|已給數字(0=空)|外圍提示(0=沒有)」；提示共 4n 個，依序是上、下（由左到右）、左、右（由上到下）。
// 做法：隨機拉丁方陣先放上全部提示，再逐一拿掉；只有「不用猜、純推理仍能解完」才真的拿掉，所以必定唯一解。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', n: 4, extraNums: 0, extraClues: 1 },
  { key: 'medium', n: 5, extraNums: 0, extraClues: 1 },
  { key: 'hard', n: 6, extraNums: 0, extraClues: 0 },
  { key: 'expert', n: 7, extraNums: 0, extraClues: 0 },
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
const range = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

/** 回溯填出隨機拉丁方陣 */
function latin(n: number): number[] {
  const g: number[] = new Array(n * n).fill(0);
  const fill = (i: number): boolean => {
    if (i === n * n) return true;
    const r = Math.floor(i / n), c = i % n;
    for (const v of shuffle(range(n).map((k) => k + 1))) {
      if (range(n).some((k) => g[r * n + k] === v || g[k * n + c] === v)) continue;
      g[i] = v;
      if (fill(i + 1)) return true;
      g[i] = 0;
    }
    return false;
  };
  fill(0);
  return g;
}

/** 從前端看過去看得到幾棟 */
function visible(line: number[]): number {
  let max = 0, seen = 0;
  for (const v of line) if (v > max) { max = v; seen++; }
  return seen;
}

function permutations(n: number): number[][] {
  const out: number[][] = [];
  const go = (head: number[]): void => {
    if (head.length === n) { out.push(head); return; }
    for (let v = 1; v <= n; v++) if (!head.includes(v)) go([...head, v]);
  };
  go([]);
  return out;
}

/** table[a][b]：前端看到 a 棟、後端看到 b 棟的所有排法（0 = 不限） */
function lineTable(n: number): number[][][][] {
  const table = range(n + 1).map(() => range(n + 1).map((): number[][] => []));
  for (const p of permutations(n)) {
    const a = visible(p), b = visible([...p].reverse());
    for (const x of [0, a]) for (const y of [0, b]) table[x][y].push(p);
  }
  return table;
}

const count = (m: number): number => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

/** 每一列、每一行的格子與兩端提示在 clues 裡的位置 */
function lines(n: number): { cells: number[]; head: number; tail: number }[] {
  return [
    ...range(n).map((r) => ({ cells: range(n).map((c) => r * n + c), head: 2 * n + r, tail: 3 * n + r })),
    ...range(n).map((c) => ({ cells: range(n).map((r) => r * n + c), head: c, tail: n + c })),
  ];
}

/** 純推理解題；解得完回傳推理難度分數，否則回傳 -1 */
function solve(n: number, givens: number[], clues: number[], table: number[][][][]): number {
  const full = ((1 << n) - 1) << 1;
  const cand = givens.map((v) => (v ? 1 << v : full));
  const units = lines(n);
  let score = 0;
  let changed = false;
  const cut = (i: number, keep: number): void => {
    const next = cand[i] & keep;
    if (next !== cand[i]) { cand[i] = next; changed = true; }
  };
  for (;;) {
    if (cand.every((m) => count(m) === 1)) return score;
    changed = false;
    // 1. 確定的數字從同列同行刪掉
    for (const { cells } of units) for (const i of cells) if (count(cand[i]) === 1) for (const j of cells) if (j !== i) cut(j, ~cand[i]);
    if (changed) { score += 1; continue; }
    // 2. 某數字在這列(行)只剩一格能放
    for (const { cells } of units) {
      for (let v = 1; v <= n; v++) {
        const at = cells.filter((i) => cand[i] & (1 << v));
        if (at.length === 1) cut(at[0], 1 << v);
      }
    }
    if (changed) { score += 2; continue; }
    // 3. 看提示：這一列(行)符合兩端提示的排法裡，每格出現過哪些高度
    for (const { cells, head, tail } of units) {
      const union: number[] = new Array(n).fill(0);
      for (const p of table[clues[head]][clues[tail]]) {
        if (p.every((v, k) => cand[cells[k]] & (1 << v))) p.forEach((v, k) => { union[k] |= 1 << v; });
      }
      cells.forEach((i, k) => cut(i, union[k]));
      if (changed) break; // 一次只推一行，分數才能反映步驟多寡
    }
    if (changed) { score += 5; continue; }
    return -1;
  }
}

for (const lv of LEVELS) {
  const { n } = lv;
  const table = lineTable(n);
  const list: { text: string; score: number }[] = [];
  const seen = new Set<string>();
  const want = lv.key === 'easy' || lv.key === 'medium' ? COUNT * 3 : COUNT; // 簡單、中等多產生一些，丟掉最送分的
  while (list.length < want) {
    const sol = latin(n);
    const all: number[] = new Array(4 * n).fill(0);
    for (const { cells, head, tail } of lines(n)) {
      const v = cells.map((i) => sol[i]);
      all[head] = visible(v);
      all[tail] = visible(v.reverse());
    }
    const clues = all.slice();
    const givens = sol.slice();
    // 先拿數字（讓盤面以外圍提示為主），再拿多餘的提示
    for (const i of shuffle(range(n * n))) {
      givens[i] = 0;
      if (solve(n, givens, clues, table) < 0) givens[i] = sol[i];
    }
    for (const k of shuffle(range(4 * n))) {
      clues[k] = 0;
      if (solve(n, givens, clues, table) < 0) clues[k] = all[k];
    }
    // 較簡單的難度多送幾個提示與數字
    shuffle(range(4 * n).filter((k) => !clues[k])).slice(0, lv.extraClues).forEach((k) => { clues[k] = all[k]; });
    shuffle(range(n * n).filter((i) => !givens[i])).slice(0, lv.extraNums).forEach((i) => { givens[i] = sol[i]; });
    const score = solve(n, givens, clues, table);
    const text = `${sol.join('')}|${givens.join('')}|${clues.join('')}`;
    if (score < 0 || seen.has(text)) continue;
    seen.add(text);
    list.push({ text, score });
  }
  list.sort((a, b) => a.score - b.score);
  list.splice(0, list.length - COUNT);
  writeFileSync(new URL(`../src/data/skyscrapers-${lv.key}.json`, import.meta.url), JSON.stringify(list.map((p) => p.text)));
  console.log(lv.key, list.length, `分數 ${list[0].score}～${list[list.length - 1].score}`);
}
