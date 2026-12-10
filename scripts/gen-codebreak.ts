// 猜密碼題庫產生器：node scripts/gen-codebreak.ts
// 輸出 src/data/codebreak-{easy,medium,hard,expert}.json（每檔 50 題）。
// 格式「密碼|線索1,線索2,…」：每個都是一串顏色編號（0 起算）；線索的回饋由密碼算出。
// 規則：密碼可以有重複顏色。盤面先給幾組「線索猜測」與回饋，光靠這些線索就能推出唯一的密碼；
// 玩家也可以自己再猜，每次會得到回饋。
// 做法：隨機密碼，一直加入隨機線索到只剩一個可能，再逐一拿掉多餘的線索（拿掉後仍唯一才拿）。
// 難度＝位數與顏色數（4 位 5 色、4 位 6 色、5 位 7 色、6 位 8 色）；同難度依「每條線索單獨能刪掉多少」排序。
import { writeFileSync } from 'node:fs';
import { CODE_SPEC, feedback } from '../src/game/codebreak.ts';

const COUNT = 50;
const POOL = 120;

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

const out: Record<string, string[]> = {};
for (const [key, { len, colors }] of Object.entries(CODE_SPEC)) {
  // 全部可能的密碼
  const all: number[][] = [];
  const total = colors ** len;
  for (let x = 0; x < total; x++) {
    const c: number[] = [];
    let y = x;
    for (let k = 0; k < len; k++) { c.push(y % colors); y = Math.floor(y / colors); }
    all.push(c);
  }
  const randCode = (): number[] => Array.from({ length: len }, () => Math.floor(rand() * colors));
  const consistent = (clues: number[][], code: number[]): number[][] => {
    const fb = clues.map((g) => feedback(code, g));
    return all.filter((c) => clues.every((g, k) => { const f = feedback(c, g); return f[0] === fb[k][0] && f[1] === fb[k][1]; }));
  };
  const found: { s: string; score: number }[] = [];
  const seen = new Set<string>();
  while (found.length < POOL) {
    const code = randCode();
    const clues: number[][] = [];
    let left = all;
    while (left.length > 1) {
      // 線索不要直接是密碼；從剩下的可能裡挑一半機率，避免太亂
      let g = rand() < 0.5 ? left[Math.floor(rand() * left.length)] : randCode();
      if (g.join('') === code.join('')) g = randCode();
      if (g.join('') === code.join('')) continue;
      const f = feedback(code, g);
      const next = left.filter((c) => { const x = feedback(c, g); return x[0] === f[0] && x[1] === f[1]; });
      if (next.length === left.length) continue;
      clues.push(g);
      left = next;
    }
    // 拿掉多餘的線索
    for (const g of shuffle(clues.slice())) {
      const rest = clues.filter((x) => x !== g);
      if (consistent(rest, code).length === 1) clues.splice(clues.indexOf(g), 1);
    }
    // 回饋全是 0 的線索太好用（直接刪掉好幾色），最多 1 條
    if (clues.filter((g) => { const f = feedback(code, g); return f[0] + f[1] === 0; }).length > 1) continue;
    const s = `${code.join('')}|${clues.map((g) => g.join('')).join(',')}`;
    if (seen.has(code.join(''))) continue;
    seen.add(code.join(''));
    // 難度：拿掉任一條線索後剩下的可能數（越多代表每條都很關鍵），加上線索數
    let score = clues.length * 10;
    for (const g of clues) score += Math.log2(consistent(clues.filter((x) => x !== g), code).length);
    found.push({ s, score });
  }
  found.sort((a, b) => a.score - b.score);
  const list = found.slice(-COUNT);
  out[key] = list.map((x) => x.s);
  writeFileSync(`src/data/codebreak-${key}.json`, JSON.stringify(out[key]));
  const nc = list.map((x) => x.s.split('|')[1].split(',').length);
  console.log(key, `${len} 位 ${colors} 色`, `線索 ${Math.min(...nc)}～${Math.max(...nc)} 條`, `共 ${list.length}`);
}
