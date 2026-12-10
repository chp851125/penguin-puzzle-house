// 滑動拼圖題庫產生器：node scripts/gen-slide.ts
// 輸出 src/data/slide-{easy,medium,hard,expert}.json（每檔 50 題，字串＝每格一個字元，0 是空格）。
// 難度＝盤面大小：簡單 3×3、中等 4×4、困難 5×5、專家 6×6；同一難度內由易到難排序。
// 簡單：從完成盤面 BFS 算出「最少步數」，第 1 關約 12 步，第 50 關 31 步（3×3 最難是 31 步）。
// 其他：從完成盤面隨機走（不回頭）到指定的曼哈頓距離，距離隨關卡遞增；一定可解，並用解法驗證。
import { writeFileSync } from "node:fs";
import { encodeSlide, isSolved, manhattan, solveSlide, step } from "../src/game/slide.ts";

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

const LEVELS = 50;
const goal = (n: number): number[] => Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));

/** 3×3：BFS 求每個盤面離完成幾步，各深度各挑一個 */
function easySet(): string[] {
  const rnd = mulberry32(3333);
  const n = 3;
  const seen = new Map<string, number>();
  const g = goal(n);
  seen.set(encodeSlide(g), 0);
  let frontier = [g];
  const byDepth: string[][] = [[]];
  while (frontier.length) {
    const next: number[][] = [];
    for (const s of frontier) {
      const dep = seen.get(encodeSlide(s))!;
      for (let d = 0; d < 4; d++) {
        const t = s.slice();
        if (!step(t, n, d)) continue;
        const key = encodeSlide(t);
        if (seen.has(key)) continue;
        seen.set(key, dep + 1);
        (byDepth[dep + 1] ??= []).push(key);
        next.push(t);
      }
    }
    frontier = next;
  }
  const out: string[] = [];
  const used = new Set<string>();
  for (let k = 0; k < LEVELS; k++) {
    const depth = Math.round(12 + (k * 19) / (LEVELS - 1));
    const pool = byDepth[depth];
    let s = pool[Math.floor(rnd() * pool.length)];
    while (used.has(s)) s = pool[Math.floor(rnd() * pool.length)];
    used.add(s);
    out.push(s);
  }
  return out;
}

function walkSet(n: number, lo: number, hi: number, seed: number): string[] {
  const rnd = mulberry32(seed);
  const out: string[] = [];
  const used = new Set<string>();
  for (let k = 0; k < LEVELS; k++) {
    const target = Math.round(lo + (k * (hi - lo)) / (LEVELS - 1));
    for (;;) {
      const a = goal(n);
      let last = -1;
      let ok = false;
      for (let i = 0; i < 4000; i++) {
        const d = Math.floor(rnd() * 4);
        if (last >= 0 && d === (last + 2) % 4) continue;
        if (!step(a, n, d)) continue;
        last = d;
        if (manhattan(a, n) === target) {
          ok = true;
          break;
        }
      }
      if (!ok) continue;
      const key = encodeSlide(a);
      if (used.has(key) || isSolved(a)) continue;
      used.add(key);
      out.push(key);
      break;
    }
  }
  return out;
}

const sets: Record<string, string[]> = {
  easy: easySet(),
  medium: walkSet(4, 18, 46, 4444),
  hard: walkSet(5, 34, 90, 5555),
  expert: walkSet(6, 50, 120, 6666),
};

for (const [name, list] of Object.entries(sets)) {
  const n = Math.round(Math.sqrt(list[0].length));
  let maxSol = 0;
  for (const s of list) {
    const a = [...s].map((c) => "0123456789abcdefghijklmnopqrstuvwxyz".indexOf(c));
    const sol = solveSlide(a, n);
    if (!sol) throw new Error(`${name}: 無解 ${s}`);
    const b = a.slice();
    for (const d of sol) step(b, n, d);
    if (!isSolved(b)) throw new Error(`${name}: 解法錯誤 ${s}`);
    maxSol = Math.max(maxSol, sol.length);
  }
  writeFileSync(new URL(`../src/data/slide-${name}.json`, import.meta.url), JSON.stringify(list));
  console.log(name, list.length, "題；曼哈頓", manhattan([...list[0]].map((c) => "0123456789abcdefghijklmnopqrstuvwxyz".indexOf(c)), n), "→", manhattan([...list[LEVELS - 1]].map((c) => "0123456789abcdefghijklmnopqrstuvwxyz".indexOf(c)), n), "；提示解法最長", maxSol, "步");
}
