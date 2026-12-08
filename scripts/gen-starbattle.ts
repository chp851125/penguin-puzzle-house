// 星戰題庫產生器：node scripts/gen-starbattle.ts
// 輸出 src/data/starbattle-{easy,medium,hard,expert}.json（每檔 50 題）。
// 題目格式："色塊編號(n*n 個字元，0-9a-z)|星星位置(n*n 個 0/1)"
// 做法：先隨機放好星星（每行列 k 顆、互不相鄰）→ 以星星為種子長出 n 個連通色塊（每塊剛好 k 顆星）
//       → 用求解器數解的個數，不是唯一解就微調色塊邊界，直到唯一解。
// 簡單、中等再要求「不用猜」：只靠基本推理＋一步反證就能解完；題目依解題難度由易到難排序。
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

type Rnd = () => number;
const shuffle = <T,>(a: T[], rnd: Rnd): T[] => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ===== 求解器 =====
// 狀態 st：-1 未知、0 空、1 星。群組＝每行、每列、每個色塊，各需 k 顆星。
class Solver {
  n: number;
  k: number;
  reg: number[];
  groups: number[][] = [];
  cellGroups: number[][] = [];
  nb: number[][] = [];
  constructor(n: number, k: number, reg: number[]) {
    this.n = n; this.k = k; this.reg = reg;
    for (let r = 0; r < n; r++) this.groups.push(Array.from({ length: n }, (_, c) => r * n + c));
    for (let c = 0; c < n; c++) this.groups.push(Array.from({ length: n }, (_, r) => r * n + c));
    for (let g = 0; g < n; g++) this.groups.push([]);
    reg.forEach((g, i) => this.groups[2 * n + g].push(i));
    this.cellGroups = Array.from({ length: n * n }, () => []);
    this.groups.forEach((g, gi) => g.forEach((i) => this.cellGroups[i].push(gi)));
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n), c = i % n, a: number[] = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && cc >= 0 && rr < n && cc < n) a.push(rr * n + cc);
      }
      this.nb.push(a);
    }
  }

  /** 基本傳播：放星→鄰格空；群組滿了→其餘空；群組剩的空間剛好→全是星。矛盾回傳 false */
  propagate(st: number[]): boolean {
    let changed = true;
    while (changed) {
      changed = false;
      for (const g of this.groups) {
        let stars = 0, unk = 0;
        for (const i of g) { if (st[i] === 1) stars++; else if (st[i] === -1) unk++; }
        if (stars > this.k || stars + unk < this.k) return false;
        if (unk === 0) continue;
        if (stars === this.k) { for (const i of g) if (st[i] === -1) { st[i] = 0; changed = true; } }
        else if (stars + unk === this.k) { for (const i of g) if (st[i] === -1) { st[i] = 1; changed = true; } }
      }
      // 包含關係：某群組剩下的候選格全落在另一個群組裡 → 另一個群組在這之外的格子都是空
      for (let ai = 0; ai < this.groups.length; ai++) {
        const A = this.groups[ai];
        let first = -1, cnt = 0;
        for (const i of A) if (st[i] !== 0) { cnt++; if (first < 0) first = i; }
        if (cnt === 0) return false;
        for (const bi of this.cellGroups[first]) {
          if (bi === ai) continue;
          let all = true;
          for (const i of A) if (st[i] !== 0 && !this.cellGroups[i].includes(bi)) { all = false; break; }
          if (!all) continue;
          for (const j of this.groups[bi]) if (st[j] === -1 && !this.cellGroups[j].includes(ai)) { st[j] = 0; changed = true; }
        }
      }
      for (let i = 0; i < st.length; i++) {
        if (st[i] !== 1) continue;
        for (const j of this.nb[i]) {
          if (st[j] === 1) return false;
          if (st[j] === -1) { st[j] = 0; changed = true; }
        }
      }
    }
    return true;
  }

  /** 數解（上限 limit）；回傳解的個數與搜尋節點數 */
  count(limit: number, first?: number[][], maxNodes = Infinity): { sols: number; nodes: number; capped: boolean } {
    let sols = 0, nodes = 0, capped = false;
    const dfs = (st: number[]): void => {
      if (sols >= limit) return;
      if (++nodes > maxNodes) { capped = true; sols = limit; return; }
      if (!this.propagate(st)) return;
      // 挑選未知格最少的群組分支
      let best = -1, bu = 1e9;
      for (let gi = 0; gi < this.groups.length; gi++) {
        let unk = 0, stars = 0;
        for (const i of this.groups[gi]) { if (st[i] === -1) unk++; else if (st[i] === 1) stars++; }
        if (unk > 0 && stars < this.k && unk < bu) { bu = unk; best = gi; }
      }
      if (best < 0) { sols++; first?.push(st.slice()); return; }
      const cell = this.groups[best].find((i) => st[i] === -1)!;
      const a = st.slice(); a[cell] = 1; dfs(a);
      const b = st.slice(); b[cell] = 0; dfs(b);
    };
    dfs(new Array(this.n * this.n).fill(-1));
    return { sols, nodes, capped };
  }

  /** 基本傳播＋一步反證（假設某格是星或空，傳播出矛盾就反過來）能否解完；回傳需要的輪數，-1 表示解不完 */
  logicRounds(): number {
    const st = new Array(this.n * this.n).fill(-1);
    if (!this.propagate(st)) return -1;
    let rounds = 0;
    for (;;) {
      if (!st.includes(-1)) return rounds;
      rounds++;
      let progress = false;
      for (let i = 0; i < st.length && !progress; i++) {
        if (st[i] !== -1) continue;
        for (const v of [1, 0]) {
          const t = st.slice(); t[i] = v;
          if (!this.propagate(t)) { st[i] = 1 - v; this.propagate(st); progress = true; break; }
        }
      }
      if (!progress) return -1;
    }
  }
}

// ===== 產生 =====
/** 隨機星星位置：每行每列 k 顆、星星互不相鄰（含斜角） */
function randomStars(n: number, k: number, rnd: Rnd): number[] | null {
  const star = new Array(n * n).fill(0);
  const colCnt = new Array(n).fill(0);
  let budget = 20000;
  const rowDfs = (r: number): boolean => {
    if (r === n) return colCnt.every((x) => x === k);
    if (--budget < 0) return false;
    const prev = r > 0 ? [...Array(n).keys()].filter((c) => star[(r - 1) * n + c]) : [];
    const pick = (start: number, left: number, chosen: number[]): boolean => {
      if (left === 0) {
        for (const c of chosen) { star[r * n + c] = 1; colCnt[c]++; }
        if (rowDfs(r + 1)) return true;
        for (const c of chosen) { star[r * n + c] = 0; colCnt[c]--; }
        return false;
      }
      const cols = shuffle([...Array(n - start).keys()].map((x) => x + start), rnd);
      for (const c of cols) {
        if (colCnt[c] >= k) continue;
        if (chosen.some((x) => Math.abs(x - c) <= 1)) continue;
        if (prev.some((x) => Math.abs(x - c) <= 1)) continue;
        // 為避免重複組合，只選比已選更大的欄位
        if (chosen.some((x) => x > c)) continue;
        if (pick(c + 1, left - 1, [...chosen, c])) return true;
        if (budget < 0) return false;
      }
      return false;
    };
    return pick(0, k, []);
  };
  return rowDfs(0) ? star : null;
}

const adj4 = (n: number, i: number): number[] => {
  const r = Math.floor(i / n), c = i % n, a: number[] = [];
  if (r > 0) a.push(i - n);
  if (r < n - 1) a.push(i + n);
  if (c > 0) a.push(i - 1);
  if (c < n - 1) a.push(i + 1);
  return a;
};

/** 以星星為種子隨機長出 n*k 個小塊，再把相鄰的 k 個小塊併成一個色塊 */
function growRegions(n: number, k: number, star: number[], rnd: Rnd): number[] | null {
  const seeds = star.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  const piece = new Array(n * n).fill(-1);
  seeds.forEach((s, p) => { piece[s] = p; });
  let frontier: number[] = seeds.slice();
  let left = n * n - seeds.length;
  while (left > 0) {
    if (!frontier.length) return null;
    const idx = Math.floor(rnd() * frontier.length);
    const i = frontier[idx];
    const opts = adj4(n, i).filter((j) => piece[j] < 0);
    if (!opts.length) { frontier.splice(idx, 1); continue; }
    const j = opts[Math.floor(rnd() * opts.length)];
    piece[j] = piece[i];
    frontier.push(j);
    left--;
  }
  const P = seeds.length;
  const padj: Set<number>[] = Array.from({ length: P }, () => new Set());
  for (let i = 0; i < n * n; i++) for (const j of adj4(n, i)) if (piece[i] !== piece[j]) padj[piece[i]].add(piece[j]);
  if (k === 1) return piece;
  for (let attempt = 0; attempt < 500; attempt++) {
    const group = new Array(P).fill(-1);
    let g = 0, ok = true;
    for (const p0 of shuffle([...Array(P).keys()], rnd)) {
      if (group[p0] >= 0) continue;
      const members = [p0];
      group[p0] = g;
      while (members.length < k) {
        const cand: number[] = [];
        for (const m of members) for (const q of padj[m]) if (group[q] < 0 && !cand.includes(q)) cand.push(q);
        if (!cand.length) { ok = false; break; }
        const q = cand[Math.floor(rnd() * cand.length)];
        group[q] = g;
        members.push(q);
      }
      if (!ok) break;
      g++;
    }
    if (ok && g === n) return piece.map((p) => group[p]);
  }
  return null;
}

function connected(n: number, reg: number[], g: number): boolean {
  const cells = reg.map((x, i) => (x === g ? i : -1)).filter((i) => i >= 0);
  if (!cells.length) return false;
  const seen = new Set([cells[0]]);
  const q = [cells[0]];
  while (q.length) {
    const i = q.pop()!;
    for (const j of adj4(n, i)) if (reg[j] === g && !seen.has(j)) { seen.add(j); q.push(j); }
  }
  return seen.size === cells.length;
}

/** 色塊微調：找出另一組解，把「那組解有星、原解沒星」的格子換到相鄰色塊，讓那組解失效；重複到唯一解 */
function makeUnique(n: number, k: number, star: number[], reg0: number[], rnd: Rnd, maxIter: number): number[] | null {
  const reg = reg0.slice();
  for (let it = 0; it < maxIter; it++) {
    const found: number[][] = [];
    const res = new Solver(n, k, reg).count(2, found, 300000);
    if (res.capped || res.sols === 0) return null;
    const other = found.find((f) => f.some((v, i) => (v === 1) !== (star[i] === 1)));
    if (!other) return reg;
    const diff = shuffle(other.map((v, i) => (v === 1 && !star[i] ? i : -1)).filter((i) => i >= 0), rnd);
    let moved = false;
    for (const c of diff) {
      const nbs = shuffle(adj4(n, c).filter((j) => reg[j] !== reg[c]), rnd);
      for (const j of nbs) {
        const from = reg[c];
        reg[c] = reg[j];
        if (connected(n, reg, from)) { moved = true; break; }
        reg[c] = from;
      }
      if (moved) break;
    }
    if (!moved) return null;
  }
  return null;
}

export const SPECS = [
  { name: "easy", n: 6, k: 1, seed: 7101, logic: true },
  { name: "medium", n: 8, k: 1, seed: 7202, logic: true },
  { name: "hard", n: 10, k: 2, seed: 7303, logic: false },
  { name: "expert", n: 14, k: 3, seed: 7404, logic: false },
];

const ALPHA = "0123456789abcdefghijklmnopqrstuvwxyz";

if (process.argv[1]?.endsWith("gen-starbattle.ts")) {
  for (const s of SPECS.filter((x) => !process.env.ONLY || x.name === process.env.ONLY)) {
    const part = Number(process.env.PART ?? -1), want = part >= 0 ? Number(process.env.WANT ?? 4) : 50;
    const rnd = mulberry32(s.seed + (part >= 0 ? part * 1000 : 0));
    const found: { str: string; score: number }[] = [];
    const seen = new Set<string>();
    let tries = 0;
    while (found.length < want) {
      tries++;
      const t0=Date.now();const star = randomStars(s.n, s.k, rnd);if(process.env.DBG)console.error("stars",!!star,Date.now()-t0);
      if (!star) continue;
      const reg0 = growRegions(s.n, s.k, star, rnd);if(process.env.DBG)console.error("grow",!!reg0);
      if (!reg0) continue;
      const t1=Date.now();const reg = makeUnique(s.n, s.k, star, reg0, rnd, s.n * s.n * 3);
      if(process.env.DBG)console.error("uniq",!!reg,Date.now()-t1);if (!reg) continue;
      const solver = new Solver(s.n, s.k, reg);
      const rounds = solver.logicRounds();
      if (s.logic && rounds < 0) continue;
      const str = reg.map((g) => ALPHA[g]).join("") + "|" + star.join("");
      if (seen.has(str)) continue;
      seen.add(str);
      found.push({ str, score: rounds < 0 ? 999 + solver.count(2).nodes : rounds * 1000 + solver.count(2).nodes });
      if (tries % 20 === 0) process.stderr.write(`${s.name}: ${found.length}/50 (tries ${tries})\n`);
    }
    found.sort((a, b) => a.score - b.score);
    writeFileSync(part >= 0 ? `${process.env.TEMP}/sb-${s.name}-${part}.json` : `src/data/starbattle-${s.name}.json`, "[\n" + found.map((q) => JSON.stringify(q.str)).join(",\n") + "\n]\n");
    console.log(s.name, s.n, `k=${s.k}`, "tries", tries);
  }
}

export { Solver };
