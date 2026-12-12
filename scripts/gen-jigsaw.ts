// 圖片拼圖題庫產生器：node scripts/gen-jigsaw.ts
// 輸出 src/data/jigsaw-{easy,medium,hard,expert}.json（每檔 50 題，字串＝「圖片種子|盤面」）。
// 盤面是拼片編號排列（每片 2 位 36 進位），遊戲裡當作拼片散放在框外的順序；所有拼片一開始都在框外。
// 難度＝片數：簡單 8×8（64 片）、中等 10×10（100 片）、困難 12×12（144 片）、專家 14×14（196 片）。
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

const LEVELS = 50;
const SIZES = { easy: 8, medium: 10, hard: 12, expert: 14 };

function shuffle(a: number[], rnd: () => number): number[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

Object.entries(SIZES).forEach(([name, n], di) => {
  const rnd = mulberry32(9000 + n);
  const N = n * n;
  const out: string[] = [];
  for (let lv = 0; lv < LEVELS; lv++) {
    const board = shuffle(Array.from({ length: N }, (_, i) => i), rnd);
    out.push(`${(di + 1) * 1000 + lv}|${board.map((p) => p.toString(36).padStart(2, "0")).join("")}`);
  }
  writeFileSync(new URL(`../src/data/jigsaw-${name}.json`, import.meta.url), JSON.stringify(out) + "\n");
  console.log(name, out.length);
});
