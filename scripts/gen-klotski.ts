// 華容道題庫產生器：node scripts/gen-klotski.ts
// 輸出 src/data/klotski-{easy,medium,hard,expert}.json（每檔 50 題），格式見 src/game/klotski.ts。
// 做法：傳統棋子組合（1 個大塊、5 個長條（直橫比例不同）、4 個小塊、2 個空格），列出全部擺法，
// 從所有過關盤面反向廣度優先搜尋，得到每個盤面的最少步數，再依步數分級。
import { writeFileSync } from 'node:fs';
import { H, SHAPES, W, isSolved, neighbors } from '../src/game/klotski.ts';

const COUNT = 50;
const LEVELS = [
  { key: 'easy', min: 20, max: 40 },
  { key: 'medium', min: 41, max: 70 },
  { key: 'hard', min: 71, max: 100 },
  { key: 'expert', min: 101, max: 999 },
];

let seed = 20261210;
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** 列出某種棋子組合的全部擺法 */
function layouts(counts: Record<string, number>): string[] {
  const cells: string[] = new Array(W * H).fill('');
  const out: string[] = [];
  const fill = (i: number): void => {
    while (i < W * H && cells[i]) i++;
    if (i === W * H) { out.push(cells.join('')); return; }
    for (const k in counts) {
      if (!counts[k]) continue;
      const [w, h] = k === '.' ? [1, 1] : SHAPES[k];
      if ((i % W) + w > W || Math.floor(i / W) + h > H) continue;
      const at: number[] = [];
      for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) at.push(i + r * W + c);
      if (at.some((p) => cells[p])) continue;
      at.forEach((p, n) => { cells[p] = n ? 'x' : k; });
      counts[k]--;
      fill(i + 1);
      counts[k]++;
      at.forEach((p) => { cells[p] = ''; });
    }
  };
  fill(0);
  return out;
}

/** 左右鏡射後的盤面（鏡射題視為同一題） */
function mirror(b: string): string {
  const out: string[] = new Array(W * H).fill('x');
  for (let i = 0; i < b.length; i++) {
    if (b[i] === 'x') continue;
    const w = b[i] === '.' ? 1 : SHAPES[b[i]][0];
    out[Math.floor(i / W) * W + (W - (i % W) - w)] = b[i];
  }
  return out.join('');
}

const all: { b: string; dist: number }[] = [];
for (let horizontal = 0; horizontal <= 5; horizontal++) {
  const states = layouts({ C: 1, V: 5 - horizontal, H: horizontal, S: 4, '.': 2 });
  const dist = new Map<string, number>();
  let queue = states.filter(isSolved);
  queue.forEach((b) => dist.set(b, 0));
  for (let d = 1; queue.length; d++) {
    const next: string[] = [];
    for (const b of queue) {
      for (const s of neighbors(b)) {
        if (dist.has(s.next)) continue;
        dist.set(s.next, d);
        next.push(s.next);
      }
    }
    queue = next;
  }
  for (const [b, d] of dist) all.push({ b, dist: d });
  console.log(`橫塊 ${horizontal}：${states.length} 種擺法，可解 ${dist.size}，最長 ${Math.max(...dist.values())} 步`);
}

const differs = (a: string, b: string): number => {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
};

for (const lv of LEVELS) {
  const pool = all.filter((p) => p.dist >= lv.min && p.dist <= lv.max);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const top = Math.max(...pool.map((p) => p.dist));
  const picked: { b: string; dist: number }[] = [];
  // 步數平均分布在該難度範圍內；盤面彼此至少差 gap 格，找不到才放寬
  for (let k = 0; k < COUNT; k++) {
    const want = Math.round(lv.min + ((top - lv.min) * k) / (COUNT - 1));
    let found: { b: string; dist: number } | undefined;
    for (let gap = 8; !found && gap > 0; gap--) {
      for (let off = 0; !found && off <= 3; off++) {
        found = pool.find((p) => Math.abs(p.dist - want) === off
          && picked.every((q) => differs(p.b, q.b) >= gap && differs(mirror(p.b), q.b) >= gap));
      }
    }
    if (!found) throw new Error(`${lv.key} 第 ${k + 1} 題找不到`);
    picked.push(found);
  }
  picked.sort((a, b) => a.dist - b.dist);
  writeFileSync(new URL(`../src/data/klotski-${lv.key}.json`, import.meta.url), JSON.stringify(picked.map((p) => p.b)));
  console.log(lv.key, picked.length, `步數 ${picked[0].dist}～${picked[COUNT - 1].dist}`);
}
