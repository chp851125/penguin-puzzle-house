// 燈謎題庫產生器：node scripts/gen-akari.ts
// 輸出 src/data/akari-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「盤面|解答」：盤面 '.'=白格、'#'=無數字的牆、'0'～'4'=數字牆；解答 1=燈。
// 做法：隨機牆面與燈位，先在所有牆標數字，再逐一拿掉；只有「不用猜、純推理仍能解完」才真的拿掉，所以必定唯一解。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', n: 7, walls: 0.24, extra: 0.2 },
  { key: 'medium', n: 10, walls: 0.23, extra: 0.1 },
  { key: 'hard', n: 14, walls: 0.23, extra: 0.05 },
  { key: 'expert', n: 20, walls: 0.23, extra: 0 },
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
const range = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

interface Board {
  white: number[];
  sees: number[][]; // 每個白格照得到的其他白格
  near: number[][]; // 每格上下左右的白格
}

function build(n: number, wall: boolean[]): Board {
  const white = range(n * n).filter((i) => !wall[i]);
  const sees: number[][] = range(n * n).map(() => []);
  const near: number[][] = range(n * n).map(() => []);
  for (let i = 0; i < n * n; i++) {
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      let r = Math.floor(i / n) + dr, c = (i % n) + dc;
      let first = true;
      while (r >= 0 && c >= 0 && r < n && c < n && !wall[r * n + c]) {
        if (first) near[i].push(r * n + c);
        first = false;
        if (!wall[i]) sees[i].push(r * n + c);
        r += dr; c += dc;
      }
    }
  }
  return { white, sees, near };
}

const UNKNOWN = 0, BULB = 1, NONE = 2;

/** 純推理解題。clues[i] < 0 表示沒有數字。回傳盤面狀態與推理回合數 */
function solve(b: Board, clues: number[]): { done: boolean; state: number[]; score: number } {
  const state: number[] = new Array(clues.length).fill(UNKNOWN);
  const lit: boolean[] = new Array(clues.length).fill(false);
  const numbered = range(clues.length).filter((i) => clues[i] >= 0);
  let score = 0;
  let changed = false;
  const exclude = (i: number): void => {
    if (state[i] === UNKNOWN) { state[i] = NONE; changed = true; }
  };
  const place = (i: number): void => {
    if (state[i] !== UNKNOWN) return;
    state[i] = BULB; lit[i] = true; changed = true;
    for (const j of b.sees[i]) { lit[j] = true; exclude(j); }
  };
  for (;;) {
    changed = false;
    // 1. 數字牆：燈數已滿則其餘排除；剩下的格子剛好夠就全放燈
    for (const w of numbered) {
      const bulbs = b.near[w].filter((i) => state[i] === BULB).length;
      const open = b.near[w].filter((i) => state[i] === UNKNOWN);
      if (!open.length) continue;
      if (bulbs === clues[w]) open.forEach(exclude);
      else if (bulbs + open.length === clues[w]) open.forEach(place);
    }
    if (changed) { score += 1; continue; }
    // 2. 某個暗格只剩一個位置能照到它
    for (const i of b.white) {
      if (lit[i]) continue;
      const from = [i, ...b.sees[i]].filter((j) => state[j] === UNKNOWN);
      if (from.length === 1) place(from[0]);
    }
    if (changed) { score += 3; continue; }
    // 3. 數字牆旁：某格放燈會讓這面牆湊不滿（斜角排除），所以不能放
    for (const w of numbered) {
      const need = clues[w] - b.near[w].filter((i) => state[i] === BULB).length;
      const open = b.near[w].filter((i) => state[i] === UNKNOWN);
      if (need <= 0) continue;
      for (const x of range(clues.length)) {
        if (state[x] !== UNKNOWN || open.includes(x)) continue;
        if (open.filter((i) => !b.sees[x].includes(i)).length < need) exclude(x);
      }
    }
    if (changed) { score += 6; continue; }
    const done = b.white.every((i) => lit[i]) && numbered.every((w) => b.near[w].filter((i) => state[i] === BULB).length === clues[w]);
    return { done, state, score };
  }
}

function randomWalls(n: number, density: number): boolean[] {
  const wall: boolean[] = new Array(n * n).fill(false);
  for (let i = 0; i < Math.ceil((n * n) / 2); i++) {
    if (rand() < density) wall[i] = wall[n * n - 1 - i] = true; // 180 度對稱
  }
  return wall;
}

/** 隨機擺燈直到全部照亮 */
function randomBulbs(b: Board, size: number): boolean[] {
  const bulb: boolean[] = new Array(size).fill(false);
  const lit: boolean[] = new Array(size).fill(false);
  for (const i of shuffle(b.white.slice())) {
    if (lit[i]) continue;
    bulb[i] = lit[i] = true;
    for (const j of b.sees[i]) lit[j] = true;
  }
  return bulb;
}

/** 產生一組「全部牆都有數字時可推理解完」的盤面；卡住就在卡住處加牆再試 */
function layout(n: number, density: number): { b: Board; wall: boolean[]; bulb: boolean[]; all: number[] } {
  for (;;) {
    const wall = randomWalls(n, density);
    for (let tries = 0; tries < n * 3; tries++) {
      const b = build(n, wall);
      const bulb = randomBulbs(b, n * n);
      const all = range(n * n).map((i) => (wall[i] ? b.near[i].filter((j) => bulb[j]).length : -1));
      const res = solve(b, all);
      if (res.done) return { b, wall, bulb, all };
      const stuck = b.white.filter((i) => res.state[i] === UNKNOWN);
      if (!stuck.length || wall.filter(Boolean).length > n * n * 0.35) break;
      const i = stuck[Math.floor(rand() * stuck.length)];
      wall[i] = wall[n * n - 1 - i] = true;
    }
  }
}

for (const lv of LEVELS) {
  const { n } = lv;
  const list: { text: string; score: number }[] = [];
  const seen = new Set<string>();
  const want = lv.key === 'easy' || lv.key === 'medium' ? COUNT * 3 : COUNT; // 簡單、中等多產生一些，丟掉最送分的
  while (list.length < want) {
    const { b, wall, bulb, all } = layout(n, lv.walls);
    const clues = all.slice();
    for (const i of shuffle(range(n * n).filter((k) => wall[k]))) {
      clues[i] = -1;
      if (!solve(b, clues).done) clues[i] = all[i];
    }
    // 較簡單的難度把部分數字補回來
    for (const i of range(n * n)) if (wall[i] && clues[i] < 0 && rand() < lv.extra) clues[i] = all[i];
    const res = solve(b, clues);
    const grid = range(n * n).map((i) => (!wall[i] ? '.' : clues[i] < 0 ? '#' : String(clues[i]))).join('');
    const text = `${grid}|${bulb.map(Number).join('')}`;
    if (!res.done || seen.has(grid)) continue;
    if (!b.white.every((i) => (res.state[i] === BULB) === bulb[i])) throw new Error('解答不符');
    seen.add(grid);
    list.push({ text, score: res.score });
  }
  list.sort((a, b) => a.score - b.score);
  list.splice(0, list.length - COUNT);
  writeFileSync(new URL(`../src/data/akari-${lv.key}.json`, import.meta.url), JSON.stringify(list.map((p) => p.text)));
  console.log(lv.key, list.length, `分數 ${list[0].score}～${list[list.length - 1].score}`);
}
