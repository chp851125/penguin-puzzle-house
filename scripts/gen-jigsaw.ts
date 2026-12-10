// 圖片拼圖題庫產生器：node scripts/gen-jigsaw.ts
// 輸出 src/data/jigsaw-{easy,medium,hard,expert}.json（每檔 50 題，字串＝「圖片種子|盤面」）。
// 盤面第 i 個字元（36 進位）＝第 i 格目前放的是哪一塊；全部照順序就完成。
// 難度＝片數：簡單 3×3、中等 4×4、困難 5×5、專家 6×6。
// 同一難度內由易到難：一開始就放對（固定不動）的片數隨關卡遞減，第 50 關全部打亂。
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
const SIZES = { easy: 3, medium: 4, hard: 5, expert: 6 };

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
    const fixed = Math.round(n * (1 - lv / (LEVELS - 1)));
    const loose = shuffle(Array.from({ length: N }, (_, i) => i), rnd).slice(fixed).sort((a, b) => a - b);
    let mix: number[];
    do mix = shuffle(loose.slice(), rnd);
    while (mix.some((p, i) => p === loose[i])); // 打亂的片一定都不在原位
    const board = Array.from({ length: N }, (_, i) => i);
    loose.forEach((pos, i) => { board[pos] = mix[i]; });
    out.push(`${(di + 1) * 1000 + lv}|${board.map((p) => p.toString(36)).join("")}`);
  }
  writeFileSync(new URL(`../src/data/jigsaw-${name}.json`, import.meta.url), JSON.stringify(out) + "\n");
  console.log(name, out.length);
});
