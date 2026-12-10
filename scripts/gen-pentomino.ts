// 五格拼板題庫產生器：node scripts/gen-pentomino.ts
// 輸出 src/data/pentomino-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「寬,高|形狀|拼板字母|一組解答」：形狀每格 # 或 .；解答每格是蓋住它的拼板字母（. ＝框外）。
// 規則：把給的拼板（可旋轉、翻面）全部放進框裡，剛好填滿、不重疊。
// 做法：隨機挑不同的拼板，一塊一塊緊貼著拼出一個緊密的形狀，再算這個形狀有幾種拼法；
// 拼法越少越難，每個難度留拼法最少的 50 題（簡單 4 塊、中等 6 塊、困難 8 塊、專家 10 塊）。
import { writeFileSync } from 'node:fs';
import { LETTERS, orients, shape } from '../src/game/pentomino.ts';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', k: 4, pool: 300, maxSol: 40 },
  { key: 'medium', k: 6, pool: 250, maxSol: 40 },
  { key: 'hard', k: 8, pool: 150, maxSol: 40 },
  { key: 'expert', k: 10, pool: 100, maxSol: 40 },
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

const ORI = new Map<string, [number, number][][]>();
for (const L of LETTERS) ORI.set(L, orients(L).map((o) => shape(L, o)));

/** 拼出形狀：回傳 {w,h,cells: Map<格號, 字母>} */
function build(k: number): { w: number; h: number; sol: string[] } | null {
  const S = 24;
  const g = new Map<number, string>();
  const letters = shuffle([...LETTERS]).slice(0, k);
  const key = (r: number, c: number): number => r * S + c;
  for (const [idx, L] of letters.entries()) {
    const opts: { cells: number[]; score: number }[] = [];
    for (const cs of ORI.get(L)!) {
      for (let r = 2; r < S - 6; r++) for (let c = 2; c < S - 6; c++) {
        const cells = cs.map(([y, x]) => key(r + y, c + x));
        if (cells.some((j) => g.has(j))) continue;
        let touch = 0;
        for (const j of cells) for (const d of [-S, S, -1, 1]) if (g.has(j + d)) touch++;
        if (idx > 0 && !touch) continue;
        if (idx === 0 && (r !== 10 || c !== 10)) continue;
        opts.push({ cells, score: touch + rand() * 2.5 });
      }
    }
    if (!opts.length) return null;
    opts.sort((a, b) => b.score - a.score);
    const p = opts[Math.floor(rand() * Math.min(4, opts.length))];
    for (const j of p.cells) g.set(j, L);
  }
  const rs = [...g.keys()].map((j) => Math.floor(j / S)), cs = [...g.keys()].map((j) => j % S);
  const r0 = Math.min(...rs), c0 = Math.min(...cs);
  const h = Math.max(...rs) - r0 + 1, w = Math.max(...cs) - c0 + 1;
  if (w > 10 || h > 10) return null;
  const sol: string[] = new Array(w * h).fill('.');
  for (const [j, L] of g) sol[(Math.floor(j / S) - r0) * w + (j % S) - c0] = L;
  return { w, h, sol };
}

/** 數拼法（數到 cap 就停） */
function countTilings(w: number, h: number, mask: boolean[], letters: string[], cap: number): number {
  const filled = mask.map((m) => !m);
  const used = new Array(letters.length).fill(false);
  let cnt = 0;
  const rec = (): void => {
    if (cnt >= cap) return;
    const i = filled.indexOf(false);
    if (i < 0) { cnt++; return; }
    const r = Math.floor(i / w), c = i % w;
    for (let p = 0; p < letters.length; p++) {
      if (used[p]) continue;
      for (const cs of ORI.get(letters[p])!) {
        // 讓形狀的第一格（列優先）對到 i
        const [fr, fc] = cs[0];
        const cells: number[] = [];
        let ok = true;
        for (const [y, x] of cs) {
          const rr = r + y - fr, cc = c + x - fc;
          if (rr < 0 || cc < 0 || rr >= h || cc >= w || filled[rr * w + cc]) { ok = false; break; }
          cells.push(rr * w + cc);
        }
        if (!ok) continue;
        for (const j of cells) filled[j] = true;
        used[p] = true;
        rec();
        used[p] = false;
        for (const j of cells) filled[j] = false;
        if (cnt >= cap) return;
      }
    }
  };
  rec();
  return cnt;
}

const out: Record<string, string[]> = {};
for (const lv of LEVELS) {
  const found: { s: string; sols: number }[] = [];
  const seen = new Set<string>();
  let tries = 0;
  while (found.length < lv.pool && tries < 20000) {
    tries++;
    const b = build(lv.k);
    if (!b) continue;
    const mask = b.sol.map((ch) => ch !== '.');
    const shapeStr = mask.map((m) => (m ? '#' : '.')).join('');
    if (seen.has(shapeStr)) continue;
    seen.add(shapeStr);
    const letters = [...new Set(b.sol.filter((ch) => ch !== '.'))].sort();
    const sols = countTilings(b.w, b.h, mask, letters, lv.maxSol);
    if (sols >= lv.maxSol) continue;
    found.push({ s: `${b.w},${b.h}|${shapeStr}|${letters.join('')}|${b.sol.join('')}`, sols });
  }
  // 拼法越少越難：留最難的 50 題，再由易到難排
  found.sort((a, b) => b.sols - a.sols);
  const list = found.slice(-COUNT);
  out[lv.key] = list.map((x) => x.s);
  writeFileSync(`src/data/pentomino-${lv.key}.json`, JSON.stringify(out[lv.key]));
  console.log(lv.key, `${lv.k} 塊`, `候選 ${found.length}（試 ${tries}）`, `拼法 ${list[0]?.sols}～${list[list.length - 1]?.sols}`, `共 ${list.length}`);
}
