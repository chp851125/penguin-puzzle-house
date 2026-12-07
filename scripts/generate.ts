// 題庫產生器：node scripts/generate.ts
// 固定亂數種子，輸出 src/data/{easy,medium,hard,expert}.json（每檔 50 題）。
import { mkdirSync, writeFileSync } from "node:fs";
import { countSolutions, rate } from "./solver.ts";

const PER_LEVEL = 50;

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

type Level = "easy" | "medium" | "hard" | "expert";
type Spec = {
  seed: number;
  maxTech: number; // 移除格子時允許使用的最高技巧層級
  clues?: [number, number]; // 提示數範圍（未指定則盡量挖空）
  accept: (p: string) => boolean; // 最終分級條件
};

const SPECS: Record<Level, Spec> = {
  easy: { seed: 1101, maxTech: 1, clues: [40, 46], accept: (p) => rate(p, 1).solved },
  medium: { seed: 2202, maxTech: 1, clues: [30, 36], accept: (p) => rate(p, 1).solved },
  hard: {
    seed: 3303,
    maxTech: 2,
    accept: (p) => !rate(p, 1).solved && rate(p, 2).solved,
  },
  expert: {
    seed: 4404,
    maxTech: 3,
    accept: (p) => !rate(p, 2).solved && rate(p, 3).solved,
  },
};

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makePuzzle(spec: Spec, rnd: () => number): { p: string; s: string } | null {
  const full = countSolutions("0".repeat(81), 1, rnd).solution!;
  const cells = Array.from(full, Number);
  const stopAt = spec.clues ? spec.clues[0] + Math.floor(rnd() * (spec.clues[1] - spec.clues[0] + 1)) : 0;
  let clues = 81;
  for (const i of shuffle([...Array(81).keys()], rnd)) {
    if (clues <= stopAt) break;
    const keep = cells[i];
    cells[i] = 0;
    // 能被人類技巧解開的題目必有唯一解，因此以評分器逐步檢查
    if (rate(cells.join(""), spec.maxTech).solved) clues--;
    else cells[i] = keep;
  }
  const p = cells.join("");
  if (spec.clues && (clues < spec.clues[0] || clues > spec.clues[1])) return null;
  if (!spec.accept(p)) return null;
  if (countSolutions(p, 2).count !== 1) return null; // 唯一解檢查
  return { p, s: full };
}

mkdirSync("src/data", { recursive: true });
const seen = new Set<string>();
for (const level of Object.keys(SPECS) as Level[]) {
  const spec = SPECS[level];
  const rnd = mulberry32(spec.seed);
  const out: { p: string; s: string }[] = [];
  let tries = 0;
  const t0 = Date.now();
  while (out.length < PER_LEVEL) {
    tries++;
    const pz = makePuzzle(spec, rnd);
    if (!pz || seen.has(pz.p)) continue;
    seen.add(pz.p);
    out.push(pz);
    if (tries > 20000) throw new Error(`${level}: 嘗試次數過多`);
  }
  const clueCounts = out.map((q) => 81 - [...q.p].filter((c) => c === "0").length);
  writeFileSync("src/data/" + level + ".json", "[\n" + out.map((q) => JSON.stringify(q)).join(",\n") + "\n]\n");
  console.log(
    `${level}: ${out.length} 題，嘗試 ${tries} 次，提示數 ${Math.min(...clueCounts)}–${Math.max(...clueCounts)}，` +
      `${((Date.now() - t0) / 1000).toFixed(1)} 秒`,
  );
}
