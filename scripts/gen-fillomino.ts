// 數塊題庫產生器：node scripts/gen-fillomino.ts
// 輸出 src/data/fillomino-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「解答|已給」：每格一字元數字，已給的 0＝空格。
// 規則：每格填數字，相連的同數字格子組成一塊，塊的格數＝數字；同樣大小的兩塊不能上下左右相鄰。
// 做法：隨機切塊（同大小不相鄰）當解答，先給全部數字再逐一拿掉，只有「純推理仍解得完」才拿（必定唯一解、不用猜）；
// 每一塊至少留一個數字。再依推理分數挑較難的。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const KEEP_ONE = false; // 不強制每塊留數字：只要純推理解得完就拿掉
const LEVELS = [
  { key: 'easy', n: 6, maxV: 5, pool: 150 },
  { key: 'medium', n: 8, maxV: 6, pool: 150 },
  { key: 'hard', n: 10, maxV: 7, pool: 80 },
  { key: 'expert', n: 12, maxV: 9, pool: 60 },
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

function nearOf(n: number): number[][] {
  return Array.from({ length: n * n }, (_, i) =>
    [i >= n ? i - n : -1, i < n * n - n ? i + n : -1, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0));
}

/** 隨機切塊：回傳每格的數字（＝所屬塊大小），同大小的塊不相鄰 */
function partition(n: number, maxV: number, near: number[][]): number[] | null {
  const N = n * n;
  const reg = new Array(N).fill(-1);
  const size: number[] = [];
  for (let i = 0; i < N; i++) {
    if (reg[i] >= 0) continue;
    const id = size.length;
    // 目標大小：偏好 2～maxV，少量 1
    const want = rand() < 0.08 ? 1 : 2 + Math.floor(rand() * (maxV - 1));
    const cells = [i];
    reg[i] = id;
    while (cells.length < want) {
      const fr = shuffle(cells.flatMap((c) => near[c].filter((j) => reg[j] < 0)));
      if (!fr.length) break;
      reg[fr[0]] = id;
      cells.push(fr[0]);
    }
    size.push(cells.length);
    // 和相鄰的同大小塊撞到：試著再長一格，長不了就整張重來
    const clash = (): boolean => cells.some((c) => near[c].some((j) => reg[j] >= 0 && reg[j] !== id && size[reg[j]] === cells.length));
    let guard = 0;
    while (clash()) {
      if (cells.length >= maxV || guard++ > 3) return null;
      const fr = shuffle(cells.flatMap((c) => near[c].filter((j) => reg[j] < 0)));
      if (!fr.length) return null;
      reg[fr[0]] = id;
      cells.push(fr[0]);
      size[id] = cells.length;
    }
  }
  return reg.map((r) => size[r]);
}

/** 基本規則推到不能再推（直接改 cand）；回傳分數，矛盾回傳 -1 */
function prop(n: number, maxV: number, near: number[][], cand: number[]): number {
  const N = n * n;
  const val = (i: number): number => (cand[i] & (cand[i] - 1)) === 0 ? 31 - Math.clz32(cand[i]) : 0;
  let score = 0;
  for (let round = 0; round < 400; round++) {
    let changed = false;
    const remove = (i: number, v: number, pts: number): boolean => {
      if (!(cand[i] & (1 << v))) return true;
      cand[i] &= ~(1 << v);
      changed = true;
      score += pts;
      return cand[i] !== 0;
    };
    // 已確定的同數字群
    const grp = new Array(N).fill(-1);
    const groups: number[][] = [];
    for (let i = 0; i < N; i++) {
      const v = val(i);
      if (!v || grp[i] >= 0) continue;
      const q = [i];
      grp[i] = groups.length;
      for (let k = 0; k < q.length; k++) for (const j of near[q[k]]) if (grp[j] < 0 && val(j) === v) { grp[j] = groups.length; q.push(j); }
      groups.push(q);
    }
    for (const g of groups) {
      const v = val(g[0]);
      if (g.length > v) return -1;
      const exits = [...new Set(g.flatMap((c) => near[c].filter((j) => !val(j))))];
      if (g.length === v) {
        // 規則 1：塊滿了，旁邊的空格不能是同數字
        for (const j of exits) if (!remove(j, v, 1)) return -1;
      } else {
        const can = exits.filter((j) => cand[j] & (1 << v));
        if (!can.length) return -1;
        // 規則 3：還沒滿、只剩一個出口 → 出口一定是同數字
        if (can.length === 1) { cand[can[0]] = 1 << v; changed = true; score += 2; }
        // 塊能長到的最大範圍不夠大 → 矛盾
        const seen = new Set(g);
        const q = [...g];
        for (let k = 0; k < q.length && seen.size < v; k++) for (const j of near[q[k]]) {
          if (seen.has(j) || !(cand[j] & (1 << v))) continue;
          seen.add(j);
          q.push(j);
        }
        if (seen.size < v) return -1;
      }
    }
    if (changed) continue; // 群組有變，下一輪重算
    // 規則 2：空格填 v 時，連上的已知同數字群加總太大、或能長到的範圍不夠 v 格 → 不能是 v
    for (let i = 0; i < N; i++) {
      if (val(i)) continue;
      for (let v = 1; v <= maxV; v++) {
        if (!(cand[i] & (1 << v))) continue;
        const adj = new Set(near[i].filter((j) => val(j) === v && grp[j] >= 0).map((j) => grp[j]));
        let tot = 1;
        for (const a of adj) tot += groups[a].length;
        if (tot > v) { if (!remove(i, v, 2)) return -1; continue; }
        const seen = new Set([i]);
        const q = [i];
        for (let k = 0; k < q.length && seen.size < v; k++) for (const j of near[q[k]]) {
          if (seen.has(j) || !(cand[j] & (1 << v))) continue;
          seen.add(j);
          q.push(j);
        }
        if (seen.size < v) { if (!remove(i, v, 3)) return -1; }
      }
    }
    if (!changed) return score + round;
  }
  return -1;
}

/** 純推理解題；解得完（且等於 sol）回傳分數，否則 -1。
 *  基本規則卡住時才「試填排除」：某格假設填 v，只用基本規則推下去就矛盾 → 這格不是 v（分數加重） */
function solve(n: number, maxV: number, near: number[][], given: number[], sol: number[]): number {
  const FULL = ((1 << (maxV + 1)) - 1) & ~1;
  const cand = given.map((v) => (v ? 1 << v : FULL));
  let score = 0;
  for (let pass = 0; pass < 300; pass++) {
    const s = prop(n, maxV, near, cand);
    if (s < 0) return -1;
    score += s;
    if (cand.every((m, i) => m === 1 << sol[i])) return score;
    let hit = false;
    for (let i = 0; i < cand.length && !hit; i++) {
      const m = cand[i];
      if (!(m & (m - 1))) continue;
      for (let v = 1; v <= maxV; v++) {
        if (!(m & (1 << v))) continue;
        const c = cand.slice();
        c[i] = 1 << v;
        if (prop(n, maxV, near, c) < 0) { cand[i] &= ~(1 << v); hit = true; score += 8; }
      }
    }
    if (!hit) return -1;
  }
  return -1;
}

const out: Record<string, string[]> = {};
for (const lv of LEVELS) {
  const { n, maxV } = lv;
  const N = n * n;
  const near = nearOf(n);
  const found: { s: string; score: number }[] = [];
  let tries = 0;
  while (found.length < lv.pool && tries < 50000) {
    tries++;
    const sol = partition(n, maxV, near);
    if (!sol) continue;
    // 塊編號：每塊至少留一個數字
    const reg = new Array(N).fill(-1);
    let rc = 0;
    for (let i = 0; i < N; i++) {
      if (reg[i] >= 0) continue;
      const q = [i];
      reg[i] = rc;
      for (let k = 0; k < q.length; k++) for (const j of near[q[k]]) if (reg[j] < 0 && sol[j] === sol[i]) { reg[j] = rc; q.push(j); }
      rc++;
    }
    const given = sol.slice();
    const left = new Array(rc).fill(0);
    for (let i = 0; i < N; i++) left[reg[i]]++;
    let score = solve(n, maxV, near, given, sol);
    if (score < 0) continue;
    for (const i of shuffle(Array.from({ length: N }, (_, k) => k))) {
      if (KEEP_ONE && left[reg[i]] <= 1) continue;
      given[i] = 0;
      const s = solve(n, maxV, near, given, sol);
      if (s < 0) given[i] = sol[i];
      else { left[reg[i]]--; score = s; }
    }
    const ratio = given.filter((v) => v).length / N;
    found.push({ s: `${sol.join('')}|${given.join('')}`, score: score * (1.2 - ratio) });
  }
  found.sort((a, b) => a.score - b.score);
  const list = found.slice(-COUNT);
  out[lv.key] = list.map((x) => x.s);
  writeFileSync(`src/data/fillomino-${lv.key}.json`, JSON.stringify(out[lv.key]));
  const gv = list.map((x) => x.s.split('|')[1].replace(/0/g, '').length / N);
  console.log(lv.key, n, `候選 ${found.length}（試 ${tries}）`, `已給 ${(Math.min(...gv) * 100).toFixed(0)}%～${(Math.max(...gv) * 100).toFixed(0)}%`, `共 ${list.length}`);
}
