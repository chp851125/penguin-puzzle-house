// 數域題庫產生器：node scripts/gen-suguru.ts
// 輸出 src/data/suguru-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「解答|已給|區塊」：解答與已給每格一字元數字（已給 0＝空），區塊每格一字元 base36 區塊代號。
// 規則：k 格的區塊填入 1～k 各一次；相同數字不能相鄰（含斜角）。
// 做法：隨機切成 1～5 格的區塊，回溯填出解答，再逐一拿掉數字；只有「純推理仍解得完」才拿（必定唯一、不用猜）。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const MAXR = 5;
const LEVELS = [
  { key: 'easy', n: 5, pool: 150 },
  { key: 'medium', n: 6, pool: 150 },
  { key: 'hard', n: 8, pool: 100 },
  { key: 'expert', n: 10, pool: 80 },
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

/** 隨機切塊，大多是 4～5 格；1～2 格的小塊盡量併進旁邊的塊 */
function regions(n: number): number[] | null {
  const N = n * n;
  const reg = new Array(N).fill(-1);
  const near4 = (i: number): number[] => [i >= n ? i - n : -1, i < N - n ? i + n : -1, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0);
  let id = 0;
  for (const s of shuffle(Array.from({ length: N }, (_, k) => k))) {
    if (reg[s] >= 0) continue;
    const want = rand() < 0.6 ? MAXR : rand() < 0.75 ? 4 : 3;
    const cells = [s];
    reg[s] = id;
    while (cells.length < want) {
      const fr = shuffle(cells.flatMap((c) => near4(c).filter((j) => reg[j] < 0)));
      if (!fr.length) break;
      reg[fr[0]] = id;
      cells.push(fr[0]);
    }
    id++;
  }
  const sizeOf = (r: number): number => reg.filter((x) => x === r).length;
  for (let r = 0; r < id; r++) {
    const sz = sizeOf(r);
    if (!sz || sz > 2) continue;
    const nb = shuffle([...new Set(reg.flatMap((x, i) => (x === r ? near4(i).map((j) => reg[j]) : [])))].filter((x) => x !== r && sizeOf(x) + sz <= MAXR));
    if (nb.length) for (let i = 0; i < N; i++) if (reg[i] === r) reg[i] = nb[0];
  }
  // 重新編號
  const map = new Map<number, number>();
  for (let i = 0; i < N; i++) { if (!map.has(reg[i])) map.set(reg[i], map.size); reg[i] = map.get(reg[i])!; }
  const size = new Array(map.size).fill(0);
  for (const r of reg) size[r]++;
  if (size.filter((x) => x <= 2).length > Math.max(1, Math.floor(N / 30))) return null;
  if (map.size > 36) return null;
  return reg;
}

function near8Of(n: number): number[][] {
  return Array.from({ length: n * n }, (_, i) => {
    const r = Math.floor(i / n), c = i % n;
    const out: number[] = [];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const y = r + dr, x = c + dc;
      if (y >= 0 && x >= 0 && y < n && x < n) out.push(y * n + x);
    }
    return out;
  });
}

/** 回溯填出一組解答（每次挑候選最少的格子） */
function fill(n: number, reg: number[], near8: number[][]): number[] | null {
  const N = n * n;
  const size = new Map<number, number>();
  for (const r of reg) size.set(r, (size.get(r) ?? 0) + 1);
  const mates = reg.map((r, i) => reg.map((x, j) => (x === r && j !== i ? j : -1)).filter((j) => j >= 0));
  const g = new Array(N).fill(0);
  let steps = 0;
  const opts = (i: number): number[] => {
    const out: number[] = [];
    for (let v = 1; v <= size.get(reg[i])!; v++) {
      if (near8[i].some((j) => g[j] === v) || mates[i].some((j) => g[j] === v)) continue;
      out.push(v);
    }
    return out;
  };
  const rec = (left: number): boolean => {
    if (left === 0) return true;
    if (++steps > 50000) return false;
    let best = -1, bo: number[] = [];
    for (let i = 0; i < N; i++) {
      if (g[i]) continue;
      const o = opts(i);
      if (!o.length) return false;
      if (best < 0 || o.length < bo.length) { best = i; bo = o; if (o.length === 1) break; }
    }
    for (const v of shuffle(bo)) {
      g[best] = v;
      if (rec(left - 1)) return true;
      g[best] = 0;
    }
    return false;
  };
  return rec(N) ? g : null;
}

const bits = (m: number): number => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
const low = (m: number): number => 31 - Math.clz32(m & -m);

/** 純推理解題；解得完回傳分數，否則 -1 */
function solve(n: number, reg: number[], near8: number[][], given: number[], sol: number[]): number {
  const N = n * n;
  const members = new Map<number, number[]>();
  reg.forEach((r, i) => { if (!members.has(r)) members.set(r, []); members.get(r)!.push(i); });
  const cand = given.map((v, i) => (v ? 1 << v : ((1 << (members.get(reg[i])!.length + 1)) - 2)));
  const placed = new Array(N).fill(false);
  let score = 0;
  for (let round = 0; round < 400; round++) {
    let changed = false;
    // 確定的數字：清掉周圍 8 格與同區塊
    for (let i = 0; i < N; i++) {
      if (placed[i] || bits(cand[i]) !== 1) continue;
      placed[i] = true;
      changed = true;
      const m = cand[i];
      for (const j of near8[i]) if (cand[j] & m) { cand[j] &= ~m; score += 0; }
      for (const j of members.get(reg[i])!) if (j !== i) cand[j] &= ~m;
    }
    if (cand.some((m) => m === 0)) return -1;
    if (changed) continue;
    // 區塊內某數字只剩一格能放
    for (const cells of members.values()) {
      for (let v = 1; v <= cells.length; v++) {
        const can = cells.filter((i) => cand[i] & (1 << v));
        if (!can.length) return -1;
        if (can.length === 1 && bits(cand[can[0]]) > 1) { cand[can[0]] = 1 << v; changed = true; score += 2; }
        // 區塊內能放 v 的格子都碰得到某格 X → X 不能是 v
        if (can.length > 1) {
          const common = near8[can[0]].filter((x) => reg[x] !== reg[can[0]] && can.every((c) => near8[c].includes(x)));
          for (const x of common) if (cand[x] & (1 << v)) { cand[x] &= ~(1 << v); changed = true; score += 4; }
        }
      }
      // 數對：區塊內兩格只剩同樣兩個候選 → 其他格不能是這兩個
      for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) {
        const m = cand[cells[a]];
        if (bits(m) !== 2 || cand[cells[b]] !== m) continue;
        for (const c of cells) if (c !== cells[a] && c !== cells[b] && cand[c] & m) { cand[c] &= ~m; changed = true; score += 5; }
      }
    }
    if (cand.some((m) => m === 0)) return -1;
    if (cand.every((m, i) => m === 1 << sol[i])) return score + round;
    if (!changed) return -1;
  }
  void low;
  return -1;
}

const out: Record<string, string[]> = {};
for (const lv of LEVELS) {
  const { n } = lv;
  const N = n * n;
  const near8 = near8Of(n);
  const found: { s: string; score: number }[] = [];
  let tries = 0;
  while (found.length < lv.pool && tries < 80000) {
    tries++;
    const reg = regions(n);
    if (!reg) continue;
    const sol = fill(n, reg, near8);
    if (!sol) continue;
    const given = sol.slice();
    let score = 0;
    for (const i of shuffle(Array.from({ length: N }, (_, k) => k))) {
      given[i] = 0;
      const s = solve(n, reg, near8, given, sol);
      if (s < 0) given[i] = sol[i];
      else score = s;
    }
    const ratio = given.filter((v) => v).length / N;
    found.push({ s: `${sol.join('')}|${given.join('')}|${reg.map((r) => r.toString(36)).join('')}`, score: score * (1.3 - ratio) });
  }
  found.sort((a, b) => a.score - b.score);
  const list = found.slice(-COUNT);
  out[lv.key] = list.map((x) => x.s);
  writeFileSync(`src/data/suguru-${lv.key}.json`, JSON.stringify(out[lv.key]));
  const gv = list.map((x) => x.s.split('|')[1].replace(/0/g, '').length / N);
  console.log(lv.key, n, `候選 ${found.length}（試 ${tries}）`, `已給 ${(Math.min(...gv) * 100).toFixed(0)}%～${(Math.max(...gv) * 100).toFixed(0)}%`, `共 ${list.length}`);
}
