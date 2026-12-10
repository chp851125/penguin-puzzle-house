// 推冰塊題庫產生器：node scripts/gen-sokoban.ts
// 輸出 src/data/sokoban-{easy,medium,hard,expert}.json（每檔 50 題）。
// 題目格式見 src/game/sokoban.ts（# 牆、- 地板、. 目標、$ 冰塊、@ 企鵝）。
// 做法：隨機房間＋冰塊放在目標上 → 從「完成狀態」反向搜尋（企鵝走路、或倒退著把冰塊拉回來），
//       搜到的每個狀態的深度就是它的「最少步數」（企鵝每走一格或推一次算一步）；
//       依最少步數分級：簡單 30～45、中等 48～68、困難 70～92、專家 ≥93；每張地圖只出一關（不重複），各級挑 50 題，依步數由少到多排序。
import { writeFileSync } from "node:fs";
import { type Level, encodeLevel, parseLevel, solve, step } from "../src/game/sokoban.ts";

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
const rnd = mulberry32(Number(process.env.SEED ?? 20260610)); // SEED／OUT：可多開幾個行程用不同種子平行產生，再合併
const ri = (a: number, b: number): number => a + Math.floor(rnd() * (b - a + 1));
const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)];

interface Band { key: string; min: number; max: number; size: [number, number]; boxes: [number, number]; walls: number; cap: number; per: number }
const BANDS: Band[] = [
  { key: "easy", min: 30, max: 45, size: [6, 7], boxes: [2, 3], walls: 0.12, cap: 800000, per: 1 },
  { key: "medium", min: 48, max: 68, size: [7, 8], boxes: [3, 3], walls: 0.13, cap: 1500000, per: 1 },
  { key: "hard", min: 70, max: 92, size: [8, 9], boxes: [3, 3], walls: 0.13, cap: 1500000, per: 1 },
  { key: "expert", min: 93, max: 400, size: [8, 9], boxes: [3, 3], walls: 0.12, cap: 2000000, per: 1 },
];
const PER = Number(process.env.PER ?? 50);

function makeLayout(b: Band): { L: Level; k: number } | null {
  const w = ri(...b.size), h = ri(...b.size);
  const wall: boolean[] = new Array(w * h).fill(false);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || rnd() < b.walls) wall[i] = true;
  }
  const L: Level = { w, h, wall, target: new Array(w * h).fill(false), boxes: [], player: 0 };
  const floors = wall.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  const comp = new Int32Array(w * h).fill(-1);
  let best: number[] = [];
  for (const s of floors) {
    if (comp[s] >= 0) continue;
    const q = [s];
    comp[s] = s;
    for (let k = 0; k < q.length; k++) for (let d = 0; d < 4; d++) {
      const n = step(L, q[k], d);
      if (n >= 0 && !wall[n] && comp[n] < 0) { comp[n] = s; q.push(n); }
    }
    if (q.length > best.length) best = q;
  }
  if (best.length < 16) return null;
  const inBest = new Set(best);
  for (const i of floors) if (!inBest.has(i)) wall[i] = true;
  const k = ri(...b.boxes);
  const spots = best.slice();
  for (let i = spots.length - 1; i > 0; i--) { const j = ri(0, i); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  spots.slice(0, k).forEach((i) => { L.target[i] = true; });
  L.boxes = spots.slice(0, k);
  return { L, k };
}

/** 從完成狀態反向廣度搜尋，回傳深度落在 [min,max] 的狀態（player, boxes） */
function reverseSearch(L: Level, b: Band): { p: number; boxes: number[]; d: number }[] {
  const floors: number[] = [];
  L.wall.forEach((v, i) => { if (!v) floors.push(i); });
  const enc = (p: number, bs: number[]): string => String.fromCharCode(p, ...bs);
  const seen = new Set<string>();
  let layer: { p: number; bs: number[] }[] = [];
  const goal = L.boxes.slice().sort((x, y) => x - y);
  for (const p of floors) if (!goal.includes(p)) { seen.add(enc(p, goal)); layer.push({ p, bs: goal }); }
  const out: { p: number; boxes: number[]; d: number }[] = [];
  for (let depth = 1; depth <= b.max && layer.length; depth++) {
    const next: { p: number; bs: number[] }[] = [];
    for (const { p, bs } of layer) {
      for (let d = 0; d < 4; d++) {
        const n = step(L, p, d);
        if (n < 0 || L.wall[n] || bs.includes(n)) continue;
        const behind = step(L, p, (d + 2) % 4);
        const variants: number[][] = [bs];
        if (behind >= 0 && bs.includes(behind)) variants.push(bs.map((x) => (x === behind ? p : x)).sort((x, y) => x - y));
        for (const nb of variants) {
          const key = enc(n, nb);
          if (seen.has(key)) continue;
          seen.add(key);
          next.push({ p: n, bs: nb });
        }
      }
    }
    layer = next;
    if (seen.size > b.cap) break;
    if (depth >= b.min) for (const s of layer) if (s.bs.some((x) => !L.target[x])) out.push({ p: s.p, boxes: s.bs, d: depth });
  }
  return out;
}

const pool: Record<string, Map<string, number>> = Object.fromEntries(BANDS.map((b) => [b.key, new Map<string, number>()]));
const WANT = Number(process.env.WANT ?? 120);
const t0 = Date.now();
let tries = 0;
for (;;) {
  const b = BANDS.filter((x) => pool[x.key].size < WANT && (!process.env.BAND || x.key === process.env.BAND)).sort((x, y) => pool[x.key].size - pool[y.key].size)[0];
  if (!b) break;
  tries++;
  const lay = makeLayout(b);
  if (!lay) continue;
  const cands = reverseSearch(lay.L, b).filter((c) => c.boxes.every((x) => !lay.L.target[x]));
  // 專家：優先取最深（步數最多）的狀態，讓步數分布往上延伸
  if (b.key === "expert") cands.sort((x, y) => y.d - x.d);
  for (let n = 0; n < b.per && cands.length; n++) {
    const c = cands.splice(b.key === "expert" ? Math.floor(rnd() * Math.min(cands.length, 40)) : Math.floor(rnd() * cands.length), 1)[0];
    const L: Level = { ...lay.L, boxes: c.boxes, player: c.p };
    pool[b.key].set(encodeLevel(L), c.d);
  }
  if (tries % 20 === 0) console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`, BANDS.map((x) => `${x.key}:${pool[x.key].size}`).join(" "));
  if (Date.now() - t0 > Number(process.env.MINUTES ?? 25) * 60 * 1000) break;
}
// 抽查：求解器算出的最少步數要等於反向搜尋的深度
let checked = 0;
for (const b of BANDS) {
  for (const [s, d] of [...pool[b.key].entries()].slice(0, 3)) {
    const L = parseLevel(s);
    const sol = solve(L, L.boxes, L.player, 2000000);
    if (!sol || sol.length !== d) console.log("抽查不符", b.key, d, sol?.length);
    else checked++;
  }
}
console.log("抽查相符", checked);
for (const b of BANDS.filter((x) => !process.env.BAND || x.key === process.env.BAND)) {
  const all = [...pool[b.key].entries()].sort((x, y) => x[1] - y[1]);
  const n = Math.min(PER, all.length);
  const out = Array.from({ length: n }, (_, i) => all[Math.round((i * (all.length - 1)) / Math.max(1, n - 1))]);
  console.log(b.key, "題數", out.length, "步數", out[0]?.[1], "～", out[out.length - 1]?.[1]);
  if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(all));
  else writeFileSync(new URL(`../src/data/sokoban-${b.key}.json`, import.meta.url), JSON.stringify(out.map((e) => e[0])));
}
