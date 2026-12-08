// 驗證星戰題庫：node scripts/verify-starbattle.ts
// 檢查：50 題、色塊連通且各含 k 顆星、星星合法（行列 k 顆、不相鄰）、求解器證明唯一解且等於答案
import { readFileSync, existsSync } from "node:fs";
import { Solver, SPECS } from "./gen-starbattle.ts";

let bad = 0;
for (const s of SPECS) {
  const f = `src/data/starbattle-${s.name}.json`;
  if (!existsSync(f)) { console.log(s.name, "missing"); continue; }
  const list: string[] = JSON.parse(readFileSync(f, "utf8"));
  if (list.length !== 50) { console.log(s.name, "count", list.length); bad++; }
  const { n, k } = s;
  list.forEach((q, qi) => {
    const [rs, ss] = q.split("|");
    const reg = Array.from(rs, (c) => parseInt(c, 36));
    const sol = Array.from(ss, Number);
    const err = (m: string) => { console.log(s.name, qi + 1, m); bad++; };
    if (reg.length !== n * n || sol.length !== n * n) return err("length");
    for (let g = 0; g < n; g++) {
      const cells = reg.map((x, i) => (x === g ? i : -1)).filter((i) => i >= 0);
      if (cells.filter((i) => sol[i]).length !== k) err("region stars " + g);
      const seen = new Set([cells[0]]); const st = [cells[0]];
      while (st.length) {
        const i = st.pop()!, r = Math.floor(i / n), c = i % n;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const rr = r + dr, cc = c + dc, j = rr * n + cc;
          if (rr >= 0 && cc >= 0 && rr < n && cc < n && reg[j] === g && !seen.has(j)) { seen.add(j); st.push(j); }
        }
      }
      if (seen.size !== cells.length) err("region disconnected " + g);
    }
    for (let r = 0; r < n; r++) {
      let rc = 0, cc2 = 0;
      for (let c = 0; c < n; c++) { rc += sol[r * n + c]; cc2 += sol[c * n + r]; }
      if (rc !== k || cc2 !== k) err("line stars");
    }
    for (let i = 0; i < n * n; i++) if (sol[i]) for (const j of [i + 1, i + n, i + n - 1, i + n + 1]) {
      if (j < n * n && sol[j] && Math.abs((j % n) - (i % n)) <= 1) err("adjacent");
    }
    const found: number[][] = [];
    const res = new Solver(n, k, reg).count(2, found);
    if (res.sols !== 1 || found[0].some((v, i) => v !== sol[i])) err("not unique");
    if (s.logic && new Solver(n, k, reg).logicRounds() < 0) err("needs guessing");
  });
  console.log(s.name, "checked", list.length);
}
console.log(bad ? `FAIL ${bad}` : "OK");
