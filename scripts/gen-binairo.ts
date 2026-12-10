// 二進位題庫產生器：node scripts/gen-binairo.ts
// 輸出 src/data/binairo-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「解答|已給」：每格一字元，1＝藍、2＝黑；已給的 0＝空格。
// 規則：同一列（行）不能有 3 個同色連在一起；每列每行藍黑各半；任兩列（兩行）不能完全一樣。
// 做法：隨機產生完整盤面，再逐一拿掉格子；只有「純推理仍解得完」才拿（必定唯一、不用猜）。
// 推理分兩級：基本（連三、各半）與整排推算（列出整排所有可能，取共同的格子）；用到整排推算越多越難。
import { writeFileSync } from 'node:fs';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', n: 6, pool: 200 },
  { key: 'medium', n: 8, pool: 200 },
  { key: 'hard', n: 10, pool: 120 },
  { key: 'expert', n: 12, pool: 80 },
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

/** 一排（長度 n）所有合法的填法：不連三、各半 */
function allLines(n: number): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  const rec = (k: number, a: number, b: number): void => {
    if (k === n) { out.push(cur.slice()); return; }
    for (const v of [1, 2]) {
      if (v === 1 ? a >= n / 2 : b >= n / 2) continue;
      if (k >= 2 && cur[k - 1] === v && cur[k - 2] === v) continue;
      cur[k] = v;
      rec(k + 1, a + (v === 1 ? 1 : 0), b + (v === 2 ? 1 : 0));
    }
  };
  rec(0, 0, 0);
  return out;
}

/** 隨機完整盤面：一列一列從合法排中挑，行也要合法且不重複 */
function fullGrid(n: number, lines: number[][]): number[] | null {
  const rows: number[][] = [];
  const rec = (r: number): boolean => {
    if (r === n) {
      const cols = Array.from({ length: n }, (_, c) => rows.map((row) => row[c]).join(''));
      return new Set(cols).size === n;
    }
    for (const L of shuffle(lines.slice()).slice(0, 40)) {
      if (rows.some((x) => x.join('') === L.join(''))) continue;
      let ok = true;
      for (let c = 0; c < n && ok; c++) {
        const col = rows.map((row) => row[c]).concat(L[c]);
        const a = col.filter((v) => v === 1).length, b = col.length - a;
        if (a > n / 2 || b > n / 2) ok = false;
        const k = col.length;
        if (k >= 3 && col[k - 1] === col[k - 2] && col[k - 2] === col[k - 3]) ok = false;
      }
      if (!ok) continue;
      rows.push(L);
      if (rec(r + 1)) return true;
      rows.pop();
    }
    return false;
  };
  return rec(0) ? rows.flat() : null;
}

/** 純推理解題；解得完回傳分數，否則 -1 */
function solve(n: number, lines: number[][], given: number[], sol: number[]): number {
  const g = given.slice();
  const idx = (k: number, t: number, vert: boolean): number => (vert ? t * n + k : k * n + t);
  let score = 0;
  for (let round = 0; round < 500; round++) {
    let changed = false;
    // 基本規則
    for (let vert = 0; vert < 2; vert++) for (let k = 0; k < n; k++) {
      const at = (t: number): number => idx(k, t, vert === 1);
      for (let t = 0; t < n; t++) {
        if (g[at(t)]) continue;
        for (const v of [1, 2]) {
          const o = 3 - v;
          const two = (a: number, b: number): boolean => a >= 0 && b >= 0 && a < n && b < n && g[at(a)] === v && g[at(b)] === v;
          if (two(t - 1, t - 2) || two(t + 1, t + 2) || two(t - 1, t + 1)) { g[at(t)] = o; changed = true; score += 1; break; }
        }
      }
      for (const v of [1, 2]) {
        let cnt = 0;
        for (let t = 0; t < n; t++) if (g[at(t)] === v) cnt++;
        if (cnt === n / 2) for (let t = 0; t < n; t++) if (!g[at(t)]) { g[at(t)] = 3 - v; changed = true; score += 1; }
      }
    }
    if (changed) continue;
    // 整排推算：列出符合目前格子、且和已完成的排不重複的所有填法，大家都一樣的格子就確定
    for (let vert = 0; vert < 2 && !changed; vert++) for (let k = 0; k < n && !changed; k++) {
      const at = (t: number): number => idx(k, t, vert === 1);
      const cur = Array.from({ length: n }, (_, t) => g[at(t)]);
      if (cur.every((v) => v)) continue;
      const done: string[] = [];
      for (let k2 = 0; k2 < n; k2++) {
        const other = Array.from({ length: n }, (_, t) => g[idx(k2, t, vert === 1)]);
        if (other.every((v) => v)) done.push(other.join(''));
      }
      const fits = lines.filter((L) => L.every((v, t) => !cur[t] || cur[t] === v) && !done.includes(L.join('')));
      if (!fits.length) return -1;
      for (let t = 0; t < n; t++) {
        if (cur[t]) continue;
        if (fits.every((L) => L[t] === fits[0][t])) { g[at(t)] = fits[0][t]; changed = true; score += 6; }
      }
    }
    if (g.every((v) => v)) return g.every((v, i) => v === sol[i]) ? score : -1;
    if (!changed) return -1;
  }
  return -1;
}

const out: Record<string, string[]> = {};
for (const lv of LEVELS) {
  const { n } = lv;
  const N = n * n;
  const lines = allLines(n);
  const found: { s: string; score: number }[] = [];
  let tries = 0;
  while (found.length < lv.pool && tries < 5000) {
    tries++;
    const sol = fullGrid(n, lines);
    if (!sol) continue;
    const given = sol.slice();
    let score = 0;
    for (const i of shuffle(Array.from({ length: N }, (_, k) => k))) {
      given[i] = 0;
      const s = solve(n, lines, given, sol);
      if (s < 0) given[i] = sol[i];
      else score = s;
    }
    found.push({ s: `${sol.join('')}|${given.join('')}`, score });
  }
  found.sort((a, b) => a.score - b.score);
  const list = found.slice(-COUNT);
  out[lv.key] = list.map((x) => x.s);
  writeFileSync(`src/data/binairo-${lv.key}.json`, JSON.stringify(out[lv.key]));
  const gv = list.map((x) => x.s.split('|')[1].replace(/0/g, '').length / N);
  console.log(lv.key, n, `候選 ${found.length}（試 ${tries}）`, `分數 ${list[0]?.score}～${list[list.length - 1]?.score}`, `已給 ${(Math.min(...gv) * 100).toFixed(0)}%～${(Math.max(...gv) * 100).toFixed(0)}%`);
}
