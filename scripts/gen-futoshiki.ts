// 不等式題庫產生器：node scripts/gen-futoshiki.ts
// 輸出 src/data/futoshiki-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「解答|已給數字(0=空)|橫向符號|縱向符號」；橫向每列 n-1 個、縱向共 (n-1) 列每列 n 個，
// 符號 < ＝左(上)小於右(下)，> ＝左(上)大於右(下)，. ＝沒有符號。
// 做法：隨機拉丁方陣先放上全部提示，再逐一拿掉；只有「不用猜、純推理仍能解完」才真的拿掉，所以必定唯一解。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', n: 4, pairs: false, extra: 0 },
  { key: 'medium', n: 5, pairs: false, extra: 0 },
  { key: 'hard', n: 7, pairs: true, extra: 0 },
  { key: 'expert', n: 9, pairs: true, extra: 0 },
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

interface Less { a: number; b: number } // 格 a < 格 b

const count = (m: number): number => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
const low = (m: number): number => 31 - Math.clz32(m & -m);
const high = (m: number): number => 31 - Math.clz32(m);

/** 純推理解題；解得完回傳推理難度分數，否則回傳 -1 */
function solve(n: number, givens: number[], less: Less[], pairs: boolean): number {
  const full = ((1 << n) - 1) << 1;
  const cand = givens.map((v) => (v ? 1 << v : full));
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
    if (cand.every((m) => count(m) === 1)) return score;
    // 1. 確定的數字從同列同行刪掉
    changed = false;
    for (const u of units) for (const i of u) if (count(cand[i]) === 1) for (const j of u) if (j !== i) cut(j, ~cand[i]);
    if (changed) { score += 1; continue; }
    // 2. 大小關係：小的那格要小於大的最大值，反之亦然
    for (const { a, b } of less) {
      cut(a, (1 << high(cand[b])) - 1);
      cut(b, ~((1 << (low(cand[a]) + 1)) - 1));
    }
    if (changed) { score += 2; continue; }
    // 3. 某數字在這列(行)只剩一格能放
    for (const u of units) {
      for (let v = 1; v <= n; v++) {
        const at = u.filter((i) => cand[i] & (1 << v));
        if (at.length === 1) cut(at[0], 1 << v);
      }
    }
    if (changed) { score += 3; continue; }
    // 4. 兩格只有同樣兩個候選 → 其他格刪掉
    if (pairs) {
      for (const u of units) {
        for (const i of u) {
          if (count(cand[i]) !== 2) continue;
          const j = u.find((x) => x !== i && cand[x] === cand[i]);
          if (j !== undefined) for (const x of u) if (x !== i && x !== j) cut(x, ~cand[i]);
        }
      }
      if (changed) { score += 6; continue; }
    }
    return -1;
  }
}

for (const lv of LEVELS) {
  const { n } = lv;
  const list: { text: string; score: number }[] = [];
  const seen = new Set<string>();
  const want = lv.key === 'easy' || lv.key === 'medium' ? COUNT * 3 : COUNT; // 簡單、中等多產生一些，丟掉最送分的
  while (list.length < want) {
    const sol = latin(n);
    const edges: [number, number][] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c + 1 < n; c++) edges.push([r * n + c, r * n + c + 1]);
    for (let r = 0; r + 1 < n; r++) for (let c = 0; c < n; c++) edges.push([r * n + c, (r + 1) * n + c]);
    const on = edges.map(() => true);
    const givens = sol.slice();
    const lessOf = (): Less[] => edges.filter((_, k) => on[k]).map(([a, b]) => (sol[a] < sol[b] ? { a, b } : { a: b, b: a }));
    // 先拿數字（讓盤面以不等號為主），再拿多餘的不等號
    for (const i of shuffle(givens.map((_, i) => i))) {
      givens[i] = 0;
      if (solve(n, givens, lessOf(), lv.pairs) < 0) givens[i] = sol[i];
    }
    for (const k of shuffle(edges.map((_, k) => k))) {
      on[k] = false;
      if (solve(n, givens, lessOf(), lv.pairs) < 0) on[k] = true;
    }
    // 較簡單的難度多送幾個數字
    shuffle(givens.map((_, i) => i).filter((i) => !givens[i])).slice(0, lv.extra).forEach((i) => { givens[i] = sol[i]; });
    const score = solve(n, givens, lessOf(), lv.pairs);
    const sign = ([a, b]: [number, number], k: number): string => (!on[k] ? '.' : sol[a] < sol[b] ? '<' : '>');
    const signs = edges.map(sign).join('');
    const h = n * (n - 1);
    const text = `${sol.join('')}|${givens.join('')}|${signs.slice(0, h)}|${signs.slice(h)}`;
    if (score < 0 || seen.has(text)) continue;
    seen.add(text);
    list.push({ text, score });
  }
  list.sort((a, b) => a.score - b.score);
  list.splice(0, list.length - COUNT);
  writeFileSync(new URL(`../src/data/futoshiki-${lv.key}.json`, import.meta.url), JSON.stringify(list.map((p) => p.text)));
  console.log(lv.key, list.length, `分數 ${list[0].score}～${list[list.length - 1].score}`);
}
