// 數黑題庫產生器：node scripts/gen-nurikabe.ts
// 輸出 src/data/nurikabe-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「盤面|解答」：盤面 '.'=空格、數字（36 進位）=島的大小；解答 1=黑格。
// 做法：隨機長出合法解答、每座島放一個數字，用推理解題器試解；解不完就微調島形或數字位置，
// 直到「不用猜、純推理能解完」為止，所以必定唯一解。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', n: 5, max: 5 },
  { key: 'medium', n: 7, max: 7 },
  { key: 'hard', n: 10, max: 9 },
  { key: 'expert', n: 12, max: 9 },
];

let seed = 20261210;
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(a: T[]): T => a[Math.floor(rand() * a.length)];
function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const range = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

interface Grid {
  n: number;
  near: number[][];
  blocks: number[][]; // 所有 2×2
}
function makeGrid(n: number): Grid {
  const near = range(n * n).map((i) => {
    const r = Math.floor(i / n), c = i % n;
    const out: number[] = [];
    if (r > 0) out.push(i - n);
    if (r < n - 1) out.push(i + n);
    if (c > 0) out.push(i - 1);
    if (c < n - 1) out.push(i + 1);
    return out;
  });
  const blocks: number[][] = [];
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const i = r * n + c;
      blocks.push([i, i + 1, i + n, i + n + 1]);
    }
  }
  return { n, near, blocks };
}

/** 從 start 出發、只走 ok 的格子，回傳連通的格子 */
function flood(g: Grid, start: number, ok: (i: number) => boolean, seen: Set<number> = new Set()): number[] {
  const out = [start];
  seen.add(start);
  for (let k = 0; k < out.length; k++) {
    for (const j of g.near[out[k]]) {
      if (!seen.has(j) && ok(j)) { seen.add(j); out.push(j); }
    }
  }
  return out;
}

const UNKNOWN = 0, SEA = 1, LAND = 2;

/** 純推理解題。clue[i] = 0 表示沒有數字。回傳盤面狀態、是否解完、推理分數 */
function solve(g: Grid, clue: number[]): { done: boolean; state: number[]; score: number } {
  const N = g.n * g.n;
  const state: number[] = clue.map((v) => (v ? LAND : UNKNOWN));
  const seaTotal = N - clue.reduce((a, b) => a + b, 0);
  let score = 0;
  let changed = false;
  let broken = false;
  const set = (i: number, v: number): void => {
    if (state[i] === v) return;
    if (state[i] !== UNKNOWN) { broken = true; return; }
    state[i] = v;
    changed = true;
  };

  for (;;) {
    changed = false;
    // 目前的陸地群
    const comp: number[] = new Array(N).fill(-1);
    const comps: { cells: number[]; want: number; clues: number }[] = [];
    for (let i = 0; i < N; i++) {
      if (state[i] !== LAND || comp[i] >= 0) continue;
      const cells = flood(g, i, (j) => state[j] === LAND);
      const nums = cells.filter((j) => clue[j]);
      cells.forEach((j) => { comp[j] = comps.length; });
      comps.push({ cells, want: nums.length ? clue[nums[0]] : 0, clues: nums.length });
    }
    if (comps.some((c) => c.clues > 1 || (c.want && c.cells.length > c.want))) broken = true;
    if (broken) return { done: false, state, score };

    // 1. 島已滿則四周塗黑；同時貼著兩座島的格子塗黑
    for (let i = 0; i < N; i++) {
      if (state[i] !== UNKNOWN) continue;
      const touch = new Set(g.near[i].map((j) => comp[j]).filter((k) => k >= 0 && comps[k].want));
      if (touch.size > 1 || [...touch].some((k) => comps[k].cells.length === comps[k].want)) set(i, SEA);
    }
    if (changed) { score += 1; continue; }
    // 2. 2×2 裡已有三黑，第四格是島
    for (const b of g.blocks) {
      const open = b.filter((i) => state[i] === UNKNOWN);
      const seas = b.filter((i) => state[i] === SEA).length;
      if (seas === 4) return { done: false, state, score };
      if (seas === 3 && open.length === 1) set(open[0], LAND);
    }
    if (changed) { score += 2; continue; }
    // 3. 黑格或島的總數已滿
    const seaCount = state.filter((v) => v === SEA).length;
    const unknown = range(N).filter((i) => state[i] === UNKNOWN);
    if (unknown.length && seaCount === seaTotal) unknown.forEach((i) => set(i, LAND));
    else if (unknown.length && seaCount + unknown.length === seaTotal) unknown.forEach((i) => set(i, SEA));
    if (changed) { score += 1; continue; }
    // 4. 沒有任何島長得到的格子塗黑
    const reached: boolean[] = new Array(N).fill(false);
    const reach: { k: number; cells: number[]; allowed: (j: number) => boolean }[] = [];
    comps.forEach((c, k) => {
      if (!c.want) return;
      const allowed = (j: number): boolean =>
        state[j] !== SEA && (comp[j] < 0 || !comps[comp[j]].want || comp[j] === k) &&
        g.near[j].every((x) => comp[x] < 0 || !comps[comp[x]].want || comp[x] === k);
      const seen = new Set(c.cells);
      let edge = c.cells;
      for (let step = c.cells.length; step < c.want; step++) {
        const next: number[] = [];
        for (const i of edge) for (const j of g.near[i]) if (!seen.has(j) && allowed(j)) { seen.add(j); next.push(j); }
        edge = next;
      }
      seen.forEach((j) => { reached[j] = true; });
      reach.push({ k, cells: [...seen], allowed });
    });
    for (let i = 0; i < N; i++) if (!reached[i] && state[i] !== SEA) set(i, SEA);
    if (broken) return { done: false, state, score };
    if (changed) { score += 4; continue; }
    // 5. 黑格要連在一起、島要長得出去：只剩一個出口就一定走那裡
    for (const c of comps) {
      if (c.want && c.cells.length === c.want) continue;
      const exits = new Set(c.cells.flatMap((i) => g.near[i].filter((j) => state[j] === UNKNOWN)));
      if (exits.size === 1) { set([...exits][0], LAND); break; } // 島的資料已過期，重算後再推
    }
    if (changed) { score += 3; continue; }
    if (seaTotal > 1) {
      const seen = new Set<number>();
      for (let i = 0; i < N; i++) {
        if (state[i] !== SEA || seen.has(i)) continue;
        const cells = flood(g, i, (j) => state[j] === SEA, seen);
        if (cells.length === seaTotal) continue;
        const exits = new Set(cells.flatMap((x) => g.near[x].filter((j) => state[j] === UNKNOWN)));
        if (exits.size === 1) { set([...exits][0], SEA); break; }
      }
    }
    if (changed) { score += 3; continue; }
    // 6. 少了某格島就長不到指定大小 → 那格是島
    for (const r of reach) {
      const c = comps[r.k];
      if (c.cells.length === c.want) continue;
      for (const x of r.cells) {
        if (state[x] !== UNKNOWN) continue;
        const seen = new Set(c.cells);
        let edge = c.cells;
        for (let step = c.cells.length; step < c.want; step++) {
          const next: number[] = [];
          for (const i of edge) for (const j of g.near[i]) if (j !== x && !seen.has(j) && r.allowed(j)) { seen.add(j); next.push(j); }
          edge = next;
        }
        if (seen.size < c.want) set(x, LAND);
      }
    }
    if (changed) { score += 8; continue; }
    // 7. 把某格當成島會讓黑格被切開 → 那格是黑格
    const seas = range(N).filter((i) => state[i] === SEA);
    if (seas.length > 1) {
      for (let x = 0; x < N; x++) {
        if (state[x] !== UNKNOWN) continue;
        const seen = new Set<number>();
        flood(g, seas[0], (j) => j !== x && state[j] !== LAND, seen);
        if (seas.some((s) => !seen.has(s))) set(x, SEA);
      }
    }
    if (changed) { score += 8; continue; }
    const done = state.every((v) => v !== UNKNOWN);
    return { done, state, score };
  }
}

/** 解答是否合法：無 2×2、黑格連通、每座島不超過上限 */
function valid(g: Grid, sea: boolean[], max: number): boolean {
  if (g.blocks.some((b) => b.every((i) => sea[i]))) return false;
  const first = sea.indexOf(true);
  if (first < 0 || flood(g, first, (j) => sea[j]).length !== sea.filter(Boolean).length) return false;
  return islands(g, sea).every((c) => c.length <= max);
}

function islands(g: Grid, sea: boolean[]): number[][] {
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let i = 0; i < sea.length; i++) if (!sea[i] && !seen.has(i)) out.push(flood(g, i, (j) => !sea[j], seen));
  return out;
}

/** 從全黑開始挖島，直到沒有 2×2 */
function randomSea(g: Grid, max: number): boolean[] | null {
  const sea: boolean[] = new Array(g.n * g.n).fill(true);
  for (let guard = 0; guard < g.n * g.n * 4; guard++) {
    const full = g.blocks.filter((b) => b.every((i) => sea[i]));
    if (!full.length) return valid(g, sea, max) ? sea : null;
    const i = pick(pick(full));
    sea[i] = false;
    const first = sea.indexOf(true);
    if (flood(g, first, (j) => sea[j]).length !== sea.filter(Boolean).length || islands(g, sea).some((c) => c.length > max)) sea[i] = true;
  }
  return null;
}

/** 每座島一個數字；盡量沿用原本的位置 */
function cluesFor(g: Grid, sea: boolean[], prev: number[]): number[] {
  const clue: number[] = new Array(sea.length).fill(0);
  for (const c of islands(g, sea)) {
    const old = c.filter((i) => prev[i]);
    clue[old.length ? pick(old) : pick(c)] = c.length;
  }
  return clue;
}

function generate(g: Grid, max: number): { clue: number[]; sea: boolean[]; score: number } | null {
  const N = g.n * g.n;
  let sea = randomSea(g, max);
  if (!sea) return null;
  let clue = cluesFor(g, sea, new Array(N).fill(0));
  let res = solve(g, clue);
  const known = (s: number[]): number => s.filter((v) => v !== UNKNOWN).length;
  for (let step = 0; step < N * 6 && !res.done; step++) {
    const stuck = range(N).filter((i) => res.state[i] === UNKNOWN);
    const at = stuck.length ? pick(stuck) : Math.floor(rand() * N);
    const nextSea: boolean[] = sea.slice();
    let nextClue: number[];
    if (rand() < 0.35) {
      // 在卡住的島裡換數字位置
      const isle = islands(g, sea).find((c) => c.includes(at)) ?? pick(islands(g, sea));
      nextClue = clue.slice();
      isle.forEach((i) => { nextClue[i] = 0; });
      nextClue[pick(isle)] = isle.length;
    } else {
      // 翻轉卡住處附近的一兩格
      const around = [at, ...g.near[at]];
      const x = pick(around);
      nextSea[x] = !nextSea[x];
      if (!valid(g, nextSea, max)) {
        const y = pick(shuffle(around.flatMap((i) => g.near[i])));
        nextSea[y] = !nextSea[y];
        if (!valid(g, nextSea, max)) continue;
      }
      nextClue = cluesFor(g, nextSea, clue);
    }
    const nextRes = solve(g, nextClue);
    if (nextRes.done || known(nextRes.state) >= known(res.state) - 1) {
      sea = nextSea;
      clue = nextClue;
      res = nextRes;
    }
  }
  if (!res.done) return null;
  if (!valid(g, sea, max) || !res.state.every((v, i) => (v === SEA) === sea![i])) throw new Error('解答不符');
  return { clue, sea, score: res.score };
}

for (const lv of LEVELS) {
  const g = makeGrid(lv.n);
  const list: { text: string; score: number }[] = [];
  const seen = new Set<string>();
  const t0 = Date.now();
  while (list.length < COUNT) {
    const p = generate(g, lv.max);
    if (!p) continue;
    // 太多大小 1 的島會很無聊
    const ones = p.clue.filter((v) => v === 1).length;
    if (ones > p.clue.filter(Boolean).length * 0.4) continue;
    const grid = p.clue.map((v) => (v ? v.toString(36) : '.')).join('');
    if (seen.has(grid)) continue;
    seen.add(grid);
    list.push({ text: `${grid}|${p.sea.map(Number).join('')}`, score: p.score });
    if (list.length % 10 === 0) console.log(lv.key, list.length, `${Math.round((Date.now() - t0) / 1000)} 秒`);
  }
  list.sort((a, b) => a.score - b.score);
  writeFileSync(new URL(`../src/data/nurikabe-${lv.key}.json`, import.meta.url), JSON.stringify(list.map((p) => p.text)));
  console.log(lv.key, list.length, `分數 ${list[0].score}～${list[list.length - 1].score}`);
}
