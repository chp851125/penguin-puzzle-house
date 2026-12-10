// LITS 題庫產生器：node scripts/gen-lits.ts
// 輸出 src/data/lits-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「區塊|解答」：區塊每格一個字母（同字母＝同一區）；解答 1=黑格。
// 做法：先在盤面上隨機放滿合法的四格方塊，再把剩下的格子分給各區，用推理解題器試解；
// 解不完就搬動區界，直到「不用猜、純推理能解完」為止，所以必定唯一解。
// 14×14 成功率低，所以分給多個執行緒同時產生（各用固定的亂數種子，結果可重現）。
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const COUNT = 50;
const WORKERS = 13;
const LEVELS = [
  { key: 'easy', n: 6, packs: 4 },
  { key: 'medium', n: 8, packs: 4 },
  { key: 'hard', n: 10, packs: 4 },
  { key: 'expert', n: 14, packs: 40 },
];
const IDS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

let seed = 20261210;
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(a: T[]): T => a[Math.floor(rand() * a.length)];
const range = (n: number): number[] => Array.from({ length: n }, (_, k) => k);

interface Grid {
  n: number;
  near: number[][];
  blocks: number[][]; // 所有 2×2
  blocksOf: number[][][]; // 含某格的 2×2
}
function makeGrid(n: number): Grid {
  const near = range(n * n).map((i) => {
    const r = Math.floor(i / n), c = i % n;
    const out: number[] = [];
    if (r > 0) out.push(i - n);
    if (r < n - 1) out.push(i + n);
    if (c > 0) out.push(i - 1);
    if (c < n - 1) out.push(i + 1);
    return out;
  });
  const blocks: number[][] = [];
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const i = r * n + c;
      blocks.push([i, i + 1, i + n, i + n + 1]);
    }
  }
  const blocksOf = range(n * n).map((i) => blocks.filter((b) => b.includes(i)));
  return { n, near, blocks, blocksOf };
}

interface Piece {
  id: number;
  cells: number[];
  type: string; // L I T S
  rests: number[][]; // 每個相交的 2×2 裡，方塊以外的格子；那些全黑就形成 2×2
}

/** 四個相連格子的形狀；2×2（O 形）回傳 'O' */
function typeOf(g: Grid, cells: number[]): string {
  const rows = cells.map((i) => Math.floor(i / g.n));
  const cols = cells.map((i) => i % g.n);
  const h = Math.max(...rows) - Math.min(...rows) + 1;
  const w = Math.max(...cols) - Math.min(...cols) + 1;
  if (h === 1 || w === 1) return 'I';
  if (h === 2 && w === 2) return 'O';
  const degrees = cells.map((i) => g.near[i].filter((j) => cells.includes(j)).length);
  if (Math.max(...degrees) === 3) return 'T';
  // 剩 L 與 S：L 有三格排成一直線
  const lines = w > h ? rows : cols;
  return lines.filter((v) => v === lines[0]).length === 2 ? 'S' : 'L';
}

interface Pieces {
  all: Piece[];
  byFirst: Piece[][]; // 依最小格號分組
  memo: Uint8Array; // 兩塊能否並存：0 未算 1 可 2 不可
}

/** 盤面上所有的四格相連形狀（不含 O） */
function allPieces(g: Grid): Pieces {
  let sets = new Map<string, number[]>(range(g.n * g.n).map((i) => [String(i), [i]]));
  for (let size = 1; size < 4; size++) {
    const next = new Map<string, number[]>();
    for (const s of sets.values()) {
      for (const i of s) {
        for (const j of g.near[i]) {
          if (s.includes(j)) continue;
          const t = [...s, j].sort((a, b) => a - b);
          next.set(t.join(), t);
        }
      }
    }
    sets = next;
  }
  const all: Piece[] = [];
  for (const cells of sets.values()) {
    const type = typeOf(g, cells);
    if (type === 'O') continue;
    const blocks = new Set(cells.flatMap((i) => g.blocksOf[i]));
    const rests = [...blocks].map((b) => b.filter((j) => !cells.includes(j)));
    all.push({ id: all.length, cells, type, rests });
  }
  const byFirst: Piece[][] = range(g.n * g.n).map(() => []);
  all.forEach((p) => byFirst[p.cells[0]].push(p));
  return { all, byFirst, memo: new Uint8Array(all.length * all.length) };
}

const touching = (g: Grid, a: number[], b: number[]): boolean => a.some((i) => g.near[i].some((j) => b.includes(j)));

/** 把方塊塗黑後（加上原本的黑格）會不會出現 2×2 */
const makesBlock = (p: Piece, black: (i: number) => boolean): boolean => p.rests.some((rest) => rest.every(black));

function compatible(g: Grid, ps: Pieces, a: Piece, b: Piece): boolean {
  const key = a.id * ps.all.length + b.id;
  let v = ps.memo[key];
  if (!v) {
    v = (a.type === b.type && touching(g, a.cells, b.cells)) || makesBlock(a, (j) => b.cells.includes(j)) ? 2 : 1;
    ps.memo[key] = v;
  }
  return v === 1;
}

/** 純推理解題。回傳各區剩下的候選、是否解完、推理分數 */
function solve(g: Grid, ps: Pieces, region: number[], areas: number[][]): { done: boolean; cands: Piece[][]; score: number } {
  const N = g.n * g.n;
  const R = areas.length;
  const cands = areas.map((a, r) => a.flatMap((i) => ps.byFirst[i].filter((p) => p.cells.every((j) => region[j] === r))));
  const adj = areas.map((a, r) => [...new Set(a.flatMap((i) => g.near[i].map((j) => region[j])))].filter((s) => s !== r));
  let score = 0;
  const fail = () => ({ done: false, cands, score });

  const count = new Int32Array(N); // 有幾個候選蓋到這格
  cands.forEach((list) => list.forEach((p) => p.cells.forEach((i) => { count[i]++; })));
  const seen = new Uint8Array(N);
  const hit = new Uint8Array(R);
  const queue = new Int32Array(N);

  for (;;) {
    if (cands.some((c) => !c.length)) return fail();
    const black = (i: number): boolean => count[i] === cands[region[i]].length;
    let changed = false;
    const filter = (r: number, ok: (p: Piece) => boolean): void => {
      const next: Piece[] = [];
      const gone: Piece[] = [];
      for (const p of cands[r]) (ok(p) ? next : gone).push(p);
      if (!gone.length) return;
      gone.forEach((p) => p.cells.forEach((i) => { count[i]--; }));
      cands[r] = next;
      changed = true;
    };

    // 1. 和確定的黑格組成 2×2 的擺法刪掉
    for (let r = 0; r < R; r++) {
      filter(r, (p) => !makesBlock(p, (j) => region[j] !== r && count[j] > 0 && black(j)));
    }
    if (changed) { score += 1; continue; }

    // 2. 鄰區找不到任何能搭配的擺法 → 刪掉
    for (let r = 0; r < R; r++) {
      for (const s of adj[r]) filter(r, (p) => cands[s].some((q) => compatible(g, ps, p, q)));
    }
    if (changed) { score += 3; continue; }

    // 3. 連通性：從 start 沿著還可能是黑的格子走，每區都要走得到、確定的黑格也要全部走得到
    // skip：整區只留 keep 這個擺法（keep 為 null 時改成拿掉 skip 這一格）
    const connected = (start: number, r: number, keep: Piece | null, skip: number): boolean => {
      seen.fill(0);
      hit.fill(0);
      queue[0] = start;
      seen[start] = 1;
      let len = 1, regions = 0;
      for (let k = 0; k < len; k++) {
        const i = queue[k];
        if (!hit[region[i]]) { hit[region[i]] = 1; regions++; }
        for (const j of g.near[i]) {
          if (seen[j] || !count[j] || j === skip || (keep && region[j] === r && !keep.cells.includes(j))) continue;
          seen[j] = 1;
          queue[len++] = j;
        }
      }
      if (regions < R) return false;
      for (let i = 0; i < N; i++) {
        if (!seen[i] && i !== skip && count[i] && black(i) && !(keep && region[i] === r)) return false;
      }
      return true;
    };
    for (let r = 0; r < R && !changed; r++) {
      filter(r, (p) => connected(p.cells[0], r, p, -1));
    }
    if (changed) { score += 6; continue; }

    // 4. 少了某格就連不起來 → 那格一定是黑的
    for (let x = 0; x < N && !changed; x++) {
      const r = region[x];
      if (!count[x] || black(x)) continue;
      let start = 0;
      while (start < N && (start === x || !count[start] || !black(start))) start++;
      if (start === N) break;
      if (!connected(start, r, null, x)) filter(r, (p) => p.cells.includes(x));
    }
    if (changed) { score += 10; continue; }

    return { done: cands.every((c) => c.length === 1), cands, score };
  }
}

/** 隨機放方塊直到放不下：彼此相連、不重疊、無 2×2、同形不相鄰 */
function randomPieces(g: Grid, ps: Pieces): Piece[] {
  const placed: Piece[] = [];
  const black = new Set<number>();
  let open = ps.all;
  while (open.length) {
    const fits = open.filter((p) => !placed.length || p.cells.some((i) => g.near[i].some((j) => black.has(j))));
    if (!fits.length) break;
    // 先挑形狀再挑位置，讓四種形狀出現得平均
    const type = pick([...new Set(fits.map((p) => p.type))]);
    const p = pick(fits.filter((q) => q.type === type));
    placed.push(p);
    p.cells.forEach((i) => black.add(i));
    open = open.filter((q) =>
      !q.cells.some((i) => black.has(i)) &&
      !makesBlock(q, (j) => black.has(j)) &&
      !(q.type === p.type && touching(g, q.cells, p.cells)));
  }
  return placed;
}

/** 把方塊以外的格子隨機分給相鄰的區 */
function growRegions(g: Grid, pieces: Piece[]): number[] {
  const region: number[] = new Array(g.n * g.n).fill(-1);
  pieces.forEach((p, r) => p.cells.forEach((i) => { region[i] = r; }));
  for (;;) {
    const edges: [number, number][] = [];
    region.forEach((r, i) => {
      if (r < 0) for (const j of g.near[i]) if (region[j] >= 0) edges.push([i, region[j]]);
    });
    if (!edges.length) return region;
    const [i, r] = pick(edges);
    region[i] = r;
  }
}

const areasOf = (region: number[], count: number): number[][] => {
  const areas: number[][] = range(count).map(() => []);
  region.forEach((r, i) => areas[r].push(i));
  return areas;
};

function isConnected(g: Grid, cells: number[]): boolean {
  const inside = new Set(cells);
  const q = [cells[0]];
  inside.delete(cells[0]);
  for (let k = 0; k < q.length; k++) {
    for (const j of g.near[q[k]]) if (inside.delete(j)) q.push(j);
  }
  return !inside.size;
}

function generate(g: Grid, ps: Pieces, packs: number): { region: number[]; black: boolean[]; score: number } | null {
  const N = g.n * g.n;
  // 取幾次裡塊數最多的：區越小，線索越多
  let pieces = randomPieces(g, ps);
  for (let k = 1; k < packs; k++) {
    const other = randomPieces(g, ps);
    if (other.length > pieces.length) pieces = other;
  }
  if (pieces.length < Math.floor(N / 7) || pieces.length > IDS.length) return null;
  const black: boolean[] = new Array(N).fill(false);
  pieces.forEach((p) => p.cells.forEach((i) => { black[i] = true; }));
  let region = growRegions(g, pieces);
  let res = solve(g, ps, region, areasOf(region, pieces.length));
  const left = (c: Piece[][]): number => c.reduce((a, list) => a + list.length - 1, 0);
  for (let step = 0; step < N * 20 && !res.done; step++) {
    // 在還沒確定的區附近搬一格空白格到隔壁區
    const stuck = range(N).filter((i) => !black[i] && g.near[i].some((j) => region[j] !== region[i]) &&
      [i, ...g.near[i]].some((j) => res.cands[region[j]].length > 1));
    if (!stuck.length) break;
    const next = region.slice();
    const moves = rand() < 0.5 ? 1 : 2;
    let ok = true;
    for (let k = 0; k < moves; k++) {
      const x = pick(stuck);
      const others = g.near[x].map((j) => next[j]).filter((r) => r !== next[x]);
      if (!others.length) continue;
      const from = next[x];
      next[x] = pick(others);
      if (!isConnected(g, range(N).filter((i) => next[i] === from))) ok = false;
    }
    if (!ok) continue;
    const nextRes = solve(g, ps, next, areasOf(next, pieces.length));
    if (nextRes.done || (nextRes.cands.every((c) => c.length) && left(nextRes.cands) <= left(res.cands))) {
      region = next;
      res = nextRes;
    }
  }
  if (!res.done) return null;
  if (!res.cands.every(([p]) => p.cells.every((i) => black[i]))) throw new Error('解答不符');
  return { region, black, score: res.score };
}

/** 區塊依出現順序重新編號 */
function encode(region: number[]): string {
  const seen: number[] = [];
  return region.map((r) => {
    if (!seen.includes(r)) seen.push(r);
    return IDS[seen.indexOf(r)];
  }).join('');
}

interface Job {
  n: number;
  packs: number;
  seed: number;
  quota: number;
}
interface Puzzle {
  text: string;
  score: number;
}

if (!isMainThread) {
  const job = workerData as Job;
  seed = job.seed;
  const g = makeGrid(job.n);
  const ps = allPieces(g);
  for (let made = 0; made < job.quota; ) {
    const p = generate(g, ps, job.packs);
    if (!p) continue;
    made++;
    parentPort!.postMessage({ text: `${encode(p.region)}|${p.black.map(Number).join('')}`, score: p.score });
  }
} else {
  for (const lv of LEVELS) {
    if (process.argv[2] && process.argv[2] !== lv.key) continue;
    const t0 = Date.now();
    let made = 0;
    const results = await Promise.all(Array.from({ length: WORKERS }, (_, k) => new Promise<Puzzle[]>((resolve, reject) => {
      const job: Job = { n: lv.n, packs: lv.packs, seed: seed + lv.n * 1000 + k, quota: Math.ceil(COUNT / WORKERS) };
      const out: Puzzle[] = [];
      const w = new Worker(new URL(import.meta.url), { workerData: job });
      w.on('message', (p: Puzzle) => {
        out.push(p);
        if (++made % 5 === 0) console.log(lv.key, made, `${Math.round((Date.now() - t0) / 1000)} 秒`);
      });
      w.on('error', reject);
      w.on('exit', () => resolve(out));
    })));
    const list = results.flat().slice(0, COUNT);
    list.sort((a, b) => a.score - b.score);
    writeFileSync(new URL(`../src/data/lits-${lv.key}.json`, import.meta.url), JSON.stringify(list.map((p) => p.text)));
    console.log(lv.key, list.length, `分數 ${list[0].score}～${list[list.length - 1].score}`);
  }
}
