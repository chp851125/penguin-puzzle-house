// 冰面滑行題庫產生器：node scripts/gen-iceslide.ts
// 輸出 src/data/iceslide-{easy,medium,hard,expert}.json（每檔 50 題）。
// 做法：隨機放冰塊、起點、終點，用爬山法調整（增減冰塊、移動起終點）讓「最少滑動次數」落在各難度範圍，
//       每題保證有解（BFS 算最短解）；依最少步數分級：簡單 9～12 次、中等 13～17、困難 18～24、專家 ≥26。
import { writeFileSync } from "node:fs";
import { type Level, encodeLevel, solve } from "../src/game/iceslide.ts";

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
const rnd = mulberry32(20261209);
const ri = (a: number, b: number): number => a + Math.floor(rnd() * (b - a + 1));

interface Band { key: string; size: number; min: number; max: number; rocks: number; iters: number }
const BANDS: Band[] = [
  { key: "easy", size: 8, min: 9, max: 12, rocks: 0.16, iters: 200 },
  { key: "medium", size: 10, min: 13, max: 17, rocks: 0.18, iters: 400 },
  { key: "hard", size: 12, min: 18, max: 24, rocks: 0.2, iters: 700 },
  { key: "expert", size: 14, min: 26, max: 60, rocks: 0.22, iters: 1200 },
];
const PER = 50;
const WANT = 200;

const dist = (L: Level): number => {
  const s = solve(L, L.start);
  return s ? s.length : -1;
};

const pool: Record<string, Map<string, number>> = Object.fromEntries(BANDS.map((b) => [b.key, new Map<string, number>()]));
const t0 = Date.now();
let runs = 0;
for (;;) {
  const b = BANDS.filter((x) => pool[x.key].size < WANT).sort((x, y) => pool[x.key].size - pool[y.key].size)[0];
  if (!b) break;
  runs++;
  const n = b.size;
  const L: Level = { w: n, h: n, rock: new Array(n * n).fill(false), start: 0, goal: 0 };
  for (let i = 0; i < n * n; i++) L.rock[i] = rnd() < b.rocks;
  L.start = ri(0, n * n - 1);
  do { L.goal = ri(0, n * n - 1); } while (L.goal === L.start);
  L.rock[L.start] = false;
  L.rock[L.goal] = false;
  let cur = dist(L);
  let taken = 0;
  for (let it = 0; it < b.iters && taken < 4; it++) {
    const m: Level = { ...L, rock: L.rock.slice() };
    const r = rnd();
    if (r < 0.75) {
      const i = ri(0, n * n - 1);
      if (i === m.start || i === m.goal) continue;
      m.rock[i] = !m.rock[i];
    } else if (r < 0.88) {
      const i = ri(0, n * n - 1);
      if (i === m.goal) continue;
      m.rock[i] = false;
      m.start = i;
    } else {
      const i = ri(0, n * n - 1);
      if (i === m.start) continue;
      m.rock[i] = false;
      m.goal = i;
    }
    const d = dist(m);
    if (d < 0 || d > b.max || d < cur) continue;
    const grew = d > cur;
    L.rock = m.rock; L.start = m.start; L.goal = m.goal; cur = d;
    if (grew && d >= b.min) {
      const key = encodeLevel(L);
      if (!pool[b.key].has(key)) { pool[b.key].set(key, d); taken++; }
    }
  }
  if (runs % 200 === 0) console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`, BANDS.map((x) => `${x.key}:${pool[x.key].size}`).join(" "));
  if (Date.now() - t0 > 10 * 60 * 1000) break;
}
for (const b of BANDS) {
  const all = [...pool[b.key].entries()].sort((x, y) => x[1] - y[1]);
  const k = Math.min(PER, all.length);
  const out = Array.from({ length: k }, (_, i) => all[Math.round((i * (all.length - 1)) / Math.max(1, k - 1))]);
  console.log(b.key, "題數", out.length, "步數", out[0]?.[1], "～", out[out.length - 1]?.[1]);
  writeFileSync(new URL(`../src/data/iceslide-${b.key}.json`, import.meta.url), JSON.stringify(out.map((e) => e[0])));
}
