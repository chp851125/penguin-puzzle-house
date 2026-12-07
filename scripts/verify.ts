// 題庫驗證：node scripts/verify.ts（有任何錯誤時以非 0 結束）
import { readFileSync } from "node:fs";
import { TECHS, UNITS, countSolutions, rate } from "./solver.ts";

type Item = { p: string; s: string };
const LEVELS = ["easy", "medium", "hard", "expert"] as const;
const techLevel = new Map(TECHS.map((t) => [t.name, t.level]));
const errors: string[] = [];
const all = new Set<string>();

for (const lv of LEVELS) {
  const data: Item[] = JSON.parse(readFileSync(`src/data/${lv}.json`, "utf8"));
  const err = (i: number, msg: string) => errors.push(`${lv}[${i}] ${msg}`);
  if (data.length !== 50) errors.push(`${lv}: 題數 ${data.length} ≠ 50`);
  const seen = new Set<string>();
  const solutions = new Set<string>();
  let minC = 81;
  let maxC = 0;
  data.forEach(({ p, s }, i) => {
    if (!/^[0-9]{81}$/.test(p) || !/^[1-9]{81}$/.test(s)) return err(i, "格式錯誤");
    // 正解本身合法，且與題目提示相符
    if (!UNITS.every((u) => new Set(u.map((k) => s[k])).size === 9)) err(i, "正解不合法");
    for (let k = 0; k < 81; k++) if (p[k] !== "0" && p[k] !== s[k]) return err(i, "提示與正解不符");
    // 唯一解且等於 s
    const r = countSolutions(p, 2);
    if (r.count !== 1) err(i, `解的數量 ${r.count}`);
    else if (r.solution !== s) err(i, "回溯解與 s 不同");
    // 分級
    const clues = [...p].filter((c) => c !== "0").length;
    minC = Math.min(minC, clues);
    maxC = Math.max(maxC, clues);
    const full = rate(p, 3);
    if (!full.solved || full.grid !== s) err(i, "人類技巧無法解開（需猜測）");
    const top = Math.max(0, ...[...full.used].map((n) => techLevel.get(n)!));
    if (lv === "easy" && (top !== 1 || clues < 40 || clues > 46)) err(i, `easy 條件不符（L${top}、${clues} 提示）`);
    if (lv === "medium" && (top !== 1 || clues < 30 || clues > 36)) err(i, `medium 條件不符（L${top}、${clues} 提示）`);
    if (lv === "hard" && top !== 2) err(i, `hard 條件不符（最高 L${top}）`);
    if (lv === "expert" && top !== 3) err(i, `expert 條件不符（最高 L${top}）`);
    // 不重複（同檔與跨檔，題目與正解皆不可重複）
    if (seen.has(p) || all.has(p)) err(i, "題目重複");
    if (solutions.has(s)) err(i, "正解重複");
    seen.add(p);
    solutions.add(s);
    all.add(p);
  });
  console.log(`${lv}: ${data.length} 題，提示數 ${minC}–${maxC}`);
}

if (errors.length) {
  console.error(`驗證失敗：${errors.length} 項錯誤`);
  for (const e of errors.slice(0, 20)) console.error("  " + e);
  process.exit(1);
}
console.log("驗證通過：題數、唯一解、正解相符、分級條件、無重複");
