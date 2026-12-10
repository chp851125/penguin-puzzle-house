// 數織題庫產生器：node scripts/gen-nonogram.ts
// 固定亂數種子，輸出 src/data/nonogram-{easy,medium,hard,expert}.json（每檔 50 題，每題是 n*n 的 0/1 字串）。
// 只收「單靠逐行推理就能完全解開」的題目 → 保證唯一解、不用猜。
import { writeFileSync } from "node:fs";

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

export const clueOf = (line: number[]): number[] => {
  const r: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) run++;
    else if (run) { r.push(run); run = 0; }
  }
  if (run) r.push(run);
  return r;
};

/** 對單一行做推理：known 為 -1 未知／0 空／1 填。回傳 false 代表矛盾。 */
function solveLine(clue: number[], known: number[]): boolean {
  const L = known.length, k = clue.length;
  const memo = new Map<number, boolean>();
  const suf = (i: number, j: number): boolean => {
    const key = i * 64 + j;
    const m = memo.get(key);
    if (m !== undefined) return m;
    let ok = false;
    if (j === k) {
      ok = true;
      for (let x = i; x < L; x++) if (known[x] === 1) { ok = false; break; }
    } else {
      if (i < L && known[i] !== 1 && suf(i + 1, j)) ok = true;
      if (!ok && i + clue[j] <= L) {
        let fit = true;
        for (let x = i; x < i + clue[j]; x++) if (known[x] === 0) { fit = false; break; }
        if (fit) {
          const e = i + clue[j];
          if (e === L) ok = suf(L, j + 1);
          else if (known[e] !== 1) ok = suf(e + 1, j + 1);
        }
      }
    }
    memo.set(key, ok);
    return ok;
  };
  if (!suf(0, 0)) return false;
  const can0 = new Array(L).fill(false), can1 = new Array(L).fill(false);
  const seen = new Set<number>();
  const walk = (i: number, j: number): void => {
    const key = i * 64 + j;
    if (seen.has(key)) return;
    seen.add(key);
    if (j === k) { for (let x = i; x < L; x++) can0[x] = true; return; }
    if (i < L && known[i] !== 1 && suf(i + 1, j)) { can0[i] = true; walk(i + 1, j); }
    if (i + clue[j] <= L) {
      let fit = true;
      for (let x = i; x < i + clue[j]; x++) if (known[x] === 0) { fit = false; break; }
      if (!fit) return;
      const e = i + clue[j];
      if (e === L) { if (suf(L, j + 1)) { for (let x = i; x < e; x++) can1[x] = true; walk(L, j + 1); } }
      else if (known[e] !== 1 && suf(e + 1, j + 1)) {
        for (let x = i; x < e; x++) can1[x] = true;
        can0[e] = true;
        walk(e + 1, j + 1);
      }
    }
  };
  walk(0, 0);
  for (let x = 0; x < L; x++) {
    if (can0[x] && !can1[x]) known[x] = 0;
    else if (can1[x] && !can0[x]) known[x] = 1;
  }
  return true;
}

/** 只用逐行推理是否能解完（解完 = 唯一解） */
export function lineSolvable(g: number[][]): boolean {
  return linePasses(g) > 0;
}

/** 逐行推理要掃幾輪才解完（解不完回傳 -1）；輪數越多越需要來回推理 */
export function linePasses(g: number[][]): number {
  const n = g.length;
  const rows = g.map(clueOf);
  const cols = Array.from({ length: n }, (_, c) => clueOf(g.map((r) => r[c])));
  const st = Array.from({ length: n }, () => new Array(n).fill(-1));
  let changed = true;
  let passes = 0;
  while (changed) {
    changed = false;
    passes++;
    for (let r = 0; r < n; r++) {
      const line = st[r].slice();
      if (!solveLine(rows[r], line)) return -1;
      for (let c = 0; c < n; c++) if (line[c] !== st[r][c]) { st[r][c] = line[c]; changed = true; }
    }
    for (let c = 0; c < n; c++) {
      const line = st.map((r) => r[c]);
      if (!solveLine(cols[c], line)) return -1;
      for (let r = 0; r < n; r++) if (line[r] !== st[r][c]) { st[r][c] = line[r]; changed = true; }
    }
  }
  return st.every((r, i) => r.every((v, j) => v === g[i][j])) ? passes : -1;
}

// 隨機圖案：先撒雜訊，再用鄰居多數決平滑成一塊一塊，看起來像小圖
function randomPicture(n: number, rnd: () => number, density: number, smooth: number): number[][] {
  let g = Array.from({ length: n }, () => Array.from({ length: n }, () => (rnd() < density ? 1 : 0)));
  for (let t = 0; t < smooth; t++) {
    g = g.map((row, r) => row.map((v, c) => {
      let s = 0, cnt = 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        s += g[rr][cc]; cnt++;
      }
      const x = s / cnt + (rnd() - 0.5) * 0.35;
      return x > 0.5 ? 1 : x < 0.4 ? 0 : v;
    }));
  }
  return g;
}

const SPECS = [
  { name: "easy", n: 5, seed: 5101, dens: [0.4, 0.55], smooth: 0 },
  { name: "medium", n: 10, seed: 5202, dens: [0.4, 0.55], smooth: 1 },
  { name: "hard", n: 15, seed: 5303, dens: [0.4, 0.55], smooth: 1 },
  { name: "expert", n: 20, seed: 5404, dens: [0.4, 0.55], smooth: 1 },
];

if (process.argv[1]?.endsWith("gen-nonogram.ts")) {
  for (const s of SPECS) {
    const rnd = mulberry32(s.seed);
    const found: { str: string; passes: number }[] = [];
    const seen = new Set<string>();
    let tries = 0;
    // 簡單、中等多產生一些，丟掉一眼就能塗完的；全部依推理輪數由易到難排序
    const want = s.name === "easy" || s.name === "medium" ? 150 : 50;
    while (found.length < want) {
      tries++;
      const d = s.dens[0] + rnd() * (s.dens[1] - s.dens[0]);
      const g = randomPicture(s.n, rnd, d, s.smooth);
      const str = g.map((r) => r.join("")).join("");
      const total = str.split("1").length - 1;
      if (total < s.n * s.n * 0.3 || total > s.n * s.n * 0.8 || seen.has(str)) continue;
      if (g.some((r) => r.every((v) => v === 0)) || g.some((_, c) => g.every((r) => r[c] === 0))) continue;
      const passes = linePasses(g);
      if (passes < 0) continue;
      seen.add(str);
      found.push({ str, passes });
    }
    found.sort((a, b) => a.passes - b.passes);
    const out = found.slice(found.length - 50).map((f) => f.str);
    console.log(s.name, "passes", found[found.length - 50].passes, "~", found[found.length - 1].passes);
    writeFileSync(`src/data/nonogram-${s.name}.json`, "[\n" + out.map((q) => JSON.stringify(q)).join(",\n") + "\n]\n");
    console.log(s.name, s.n, "tries", tries);
  }
}
