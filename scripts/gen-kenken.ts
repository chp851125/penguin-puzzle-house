// 聰明格（KenKen）題庫產生器：node scripts/gen-kenken.ts
// 輸出 src/data/kenken-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「解答|每格的區塊代號|各區塊提示(逗號分隔，依代號順序)」；代號用 CODES 的字元，
// 提示為「目標數字＋運算」，運算是 + - x / 或 =（單格，直接給數字）。
// 做法：隨機拉丁方陣切成區塊；只收「不用猜、純推理能解完」的題目（推理成立＝唯一解），
// 解不完就把卡住的格子切成單格再試。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const CODES = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const LEVELS = [
  { key: 'easy', n: 4, max: 3, tricks: 1, singles: 1 },
  { key: 'medium', n: 5, max: 3, tricks: 1, singles: 1 },
  { key: 'hard', n: 7, max: 4, tricks: 3, singles: 5 },
  { key: 'expert', n: 9, max: 4, tricks: 3, singles: 8 },
];

let seed = 20261210;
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

/** 回溯填出隨機拉丁方陣 */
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

interface Cage { cells: number[]; op: string; target: number }

const neighbors = (n: number, i: number): number[] => {
  const r = Math.floor(i / n), c = i % n;
  return [r > 0 ? i - n : -1, r < n - 1 ? i + n : -1, c > 0 ? i - 1 : -1, c < n - 1 ? i + 1 : -1].filter((x) => x >= 0);
};

/** 隨機把盤面切成相連的區塊 */
function partition(n: number, max: number): number[][] {
  const used = new Set<number>();
  const out: number[][] = [];
  for (const start of shuffle(Array.from({ length: n * n }, (_, i) => i))) {
    if (used.has(start)) continue;
    const cells = [start];
    used.add(start);
    const r = rand();
    const want = max === 3 ? (r < 0.7 ? 2 : 3) : r < 0.5 ? 2 : r < 0.85 ? 3 : 4;
    while (cells.length < want) {
      const free = cells.flatMap((c) => neighbors(n, c)).filter((c) => !used.has(c));
      if (!free.length) break;
      const next = free[Math.floor(rand() * free.length)];
      cells.push(next);
      used.add(next);
    }
    out.push(cells);
  }
  return out;
}

function makeCage(cells: number[], sol: number[]): Cage {
  const v = cells.map((i) => sol[i]);
  if (v.length === 1) return { cells, op: '=', target: v[0] };
  const sum = v.reduce((a, b) => a + b, 0);
  const product = v.reduce((a, b) => a * b, 1);
  const ops: Cage[] = [{ cells, op: '+', target: sum }, { cells, op: 'x', target: product }];
  if (v.length === 2) {
    const big = Math.max(...v), small = Math.min(...v);
    ops.push({ cells, op: '-', target: big - small });
    if (big % small === 0) ops.push({ cells, op: '/', target: big / small }, { cells, op: '/', target: big / small });
  }
  return ops[Math.floor(rand() * ops.length)];
}

const count = (m: number): number => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

/** 列出區塊所有可行填法（同行列不可重複） */
function combos(n: number, cage: Cage, cand: number[]): number[][] {
  const { cells, op, target } = cage;
  const out: number[][] = [];
  const pick: number[] = [];
  const ok = (): boolean => {
    if (op === '=') return pick[0] === target;
    if (op === '+') return pick.reduce((a, b) => a + b, 0) === target;
    if (op === 'x') return pick.reduce((a, b) => a * b, 1) === target;
    const big = Math.max(...pick), small = Math.min(...pick);
    return op === '-' ? big - small === target : big === small * target;
  };
  const go = (k: number): void => {
    if (k === cells.length) { if (ok()) out.push(pick.slice()); return; }
    const i = cells[k];
    for (let v = 1; v <= n; v++) {
      if (!(cand[i] & (1 << v))) continue;
      if (pick.some((p, j) => p === v && (Math.floor(cells[j] / n) === Math.floor(i / n) || cells[j] % n === i % n))) continue;
      pick[k] = v;
      go(k + 1);
      pick.length = k;
    }
  };
  go(0);
  return out;
}

/** 純推理解題。tricks：1 基本、2 加上區塊佔行列、3 再加數對 */
function solve(n: number, cages: Cage[], tricks: number): { done: boolean; score: number; cand: number[] } {
  const full = ((1 << n) - 1) << 1;
  const cand: number[] = new Array(n * n).fill(full);
  const units: number[][] = [];
  for (let i = 0; i < n; i++) {
    units.push(Array.from({ length: n }, (_, k) => i * n + k));
    units.push(Array.from({ length: n }, (_, k) => k * n + i));
  }
  let score = 0;
  let changed = false;
  const cut = (i: number, keep: number): void => {
    const next = cand[i] & keep;
    if (next !== cand[i]) { cand[i] = next; changed = true; }
  };
  for (;;) {
    if (cand.every((m) => count(m) === 1)) return { done: true, score, cand };
    // 1. 確定的數字從同列同行刪掉
    changed = false;
    for (const u of units) for (const i of u) if (count(cand[i]) === 1) for (const j of u) if (j !== i) cut(j, ~cand[i]);
    if (changed) { score += 1; continue; }
    // 2. 區塊算式：只留下湊得出目標的數字
    const all = cages.map((c) => combos(n, c, cand));
    cages.forEach((c, k) => c.cells.forEach((i, j) => cut(i, all[k].reduce((m, p) => m | (1 << p[j]), 0))));
    if (changed) { score += 3; continue; }
    // 3. 某數字在這列(行)只剩一格能放
    for (const u of units) {
      for (let v = 1; v <= n; v++) {
        const at = u.filter((i) => cand[i] & (1 << v));
        if (at.length === 1) cut(at[0], 1 << v);
      }
    }
    if (changed) { score += 3; continue; }
    // 4. 區塊每種填法都在某列(行)用掉某數字 → 該列(行)其他格刪掉
    if (tricks >= 2) {
      cages.forEach((c, k) => {
        for (const u of units) {
          const inside = c.cells.map((i, j) => (u.includes(i) ? j : -1)).filter((j) => j >= 0);
          if (!inside.length) continue;
          for (let v = 1; v <= n; v++) {
            if (all[k].every((p) => inside.some((j) => p[j] === v))) for (const x of u) if (!c.cells.includes(x)) cut(x, ~(1 << v));
          }
        }
      });
      if (changed) { score += 6; continue; }
    }
    // 5. 兩格只有同樣兩個候選 → 其他格刪掉
    if (tricks >= 3) {
      for (const u of units) {
        for (const i of u) {
          if (count(cand[i]) !== 2) continue;
          const j = u.find((x) => x !== i && cand[x] === cand[i]);
          if (j !== undefined) for (const x of u) if (x !== i && x !== j) cut(x, ~cand[i]);
        }
      }
      if (changed) { score += 6; continue; }
    }
    return { done: false, score, cand };
  }
}

for (const lv of LEVELS) {
  const { n } = lv;
  const list: { text: string; score: number }[] = [];
  const seen = new Set<string>();
  const want = lv.key === 'easy' || lv.key === 'medium' ? COUNT * 3 : COUNT; // 簡單、中等多產生一些，丟掉最送分的
  while (list.length < want) {
    const sol = latin(n);
    let cages = partition(n, lv.max).map((c) => makeCage(c, sol));
    let res = solve(n, cages, lv.tricks);
    while (!res.done) {
      // 從含有未定格子的區塊切出一格當單格，剩下相連的部分重新出算式
      const open = shuffle(cages.flatMap((c) => (c.cells.length > 1 ? c.cells.filter((i) => count(res.cand[i]) > 1) : [])));
      const cell = open[0];
      const old = cages.find((c) => c.cells.includes(cell))!;
      const rest = new Set(old.cells.filter((i) => i !== cell));
      const parts: number[][] = [[cell]];
      for (const s of rest) {
        const part = [s];
        rest.delete(s);
        for (let k = 0; k < part.length; k++) for (const x of neighbors(n, part[k])) if (rest.delete(x)) part.push(x);
        parts.push(part);
      }
      cages = cages.filter((c) => c !== old).concat(parts.map((p) => makeCage(p, sol)));
      res = solve(n, cages, lv.tricks);
    }
    // 單格太多的題目太送分，丟掉
    if (cages.filter((c) => c.cells.length === 1).length > lv.singles) continue;
    cages.sort((a, b) => Math.min(...a.cells) - Math.min(...b.cells));
    const map: string[] = new Array(n * n);
    cages.forEach((c, k) => c.cells.forEach((i) => { map[i] = CODES[k]; }));
    const text = `${sol.join('')}|${map.join('')}|${cages.map((c) => `${c.target}${c.op}`).join(',')}`;
    if (cages.length > CODES.length || seen.has(text)) continue;
    seen.add(text);
    list.push({ text, score: res.score });
  }
  list.sort((a, b) => a.score - b.score);
  list.splice(0, list.length - COUNT);
  writeFileSync(new URL(`../src/data/kenken-${lv.key}.json`, import.meta.url), JSON.stringify(list.map((p) => p.text)));
  console.log(lv.key, list.length, `分數 ${list[0].score}～${list[list.length - 1].score}`);
}
