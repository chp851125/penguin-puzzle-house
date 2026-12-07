// 數獨核心：唯一解檢查器（回溯）與依人類技巧解題的評分器。
// 僅用 Node 內建功能，供 generate.ts 與 verify.ts 共用。

export const ALL = 0x3fe; // 位元 1..9

export function popcount(x: number): number {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

// ---------- 單元（27 個）與同儕 ----------
export const UNITS: number[][] = [];
for (let r = 0; r < 9; r++) UNITS.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
for (let c = 0; c < 9; c++) UNITS.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
for (let b = 0; b < 9; b++) {
  const br = Math.floor(b / 3) * 3;
  const bc = (b % 3) * 3;
  const u: number[] = [];
  for (let k = 0; k < 9; k++) u.push((br + Math.floor(k / 3)) * 9 + bc + (k % 3));
  UNITS.push(u);
}
const ROWS = UNITS.slice(0, 9);
const COLS = UNITS.slice(9, 18);
const BOXES = UNITS.slice(18, 27);
const boxOf = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);

export const PEERS: number[][] = [];
for (let i = 0; i < 81; i++) {
  const s = new Set<number>();
  for (const u of [ROWS[Math.floor(i / 9)], COLS[i % 9], BOXES[boxOf(i)]]) for (const j of u) if (j !== i) s.add(j);
  PEERS.push([...s]);
}
const isPeer = (a: number, b: number) => a !== b && PEERS[a].includes(b);

// ---------- 回溯：計算解的數量（找到 limit 個即停） ----------
export function countSolutions(
  puzzle: string,
  limit = 2,
  rand?: () => number,
): { count: number; solution: string | null } {
  const g = new Uint8Array(81);
  const rowM = new Uint16Array(9);
  const colM = new Uint16Array(9);
  const boxM = new Uint16Array(9);
  for (let i = 0; i < 81; i++) {
    const d = puzzle.charCodeAt(i) - 48;
    if (d) {
      const bit = 1 << d;
      const r = Math.floor(i / 9);
      const c = i % 9;
      if (rowM[r] & bit || colM[c] & bit || boxM[boxOf(i)] & bit) return { count: 0, solution: null };
      g[i] = d;
      rowM[r] |= bit;
      colM[c] |= bit;
      boxM[boxOf(i)] |= bit;
    }
  }
  let count = 0;
  let solution: string | null = null;
  const rec = (): void => {
    let best = -1;
    let bestMask = 0;
    let bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = ALL & ~(rowM[Math.floor(i / 9)] | colM[i % 9] | boxM[boxOf(i)]);
      const n = popcount(m);
      if (n < bestN) {
        bestN = n;
        best = i;
        bestMask = m;
        if (n <= 1) break;
      }
    }
    if (best < 0) {
      count++;
      if (!solution) solution = Array.from(g).join("");
      return;
    }
    if (bestN === 0) return;
    const digits: number[] = [];
    for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d);
    if (rand) {
      for (let k = digits.length - 1; k > 0; k--) {
        const j = Math.floor(rand() * (k + 1));
        [digits[k], digits[j]] = [digits[j], digits[k]];
      }
    }
    const r = Math.floor(best / 9);
    const c = best % 9;
    const b = boxOf(best);
    for (const d of digits) {
      const bit = 1 << d;
      g[best] = d;
      rowM[r] |= bit;
      colM[c] |= bit;
      boxM[b] |= bit;
      rec();
      g[best] = 0;
      rowM[r] &= ~bit;
      colM[c] &= ~bit;
      boxM[b] &= ~bit;
      if (count >= limit) return;
    }
  };
  rec();
  return { count, solution };
}

// ---------- 人類技巧解題 ----------
type St = { g: Uint8Array; c: Uint16Array };

function place(st: St, i: number, d: number): void {
  const bit = 1 << d;
  st.g[i] = d;
  st.c[i] = 0;
  for (const p of PEERS[i]) st.c[p] &= ~bit;
}

function nakedSingle(st: St): boolean {
  for (let i = 0; i < 81; i++) {
    if (st.g[i] === 0 && popcount(st.c[i]) === 1) {
      place(st, i, 31 - Math.clz32(st.c[i]));
      return true;
    }
  }
  return false;
}

function hiddenSingle(st: St): boolean {
  for (const u of UNITS) {
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      let n = 0;
      let at = -1;
      for (const i of u) {
        if (st.g[i] === d) {
          n = -1;
          break;
        }
        if (st.c[i] & bit) {
          n++;
          at = i;
        }
      }
      if (n === 1) {
        place(st, at, d);
        return true;
      }
    }
  }
  return false;
}

// 區塊排除：pointing（宮內 → 列/行）與 claiming（列/行 → 宮）
function lockedCandidates(st: St): boolean {
  let changed = false;
  for (let d = 1; d <= 9; d++) {
    const bit = 1 << d;
    for (const box of BOXES) {
      const cells = box.filter((i) => st.c[i] & bit);
      if (cells.length < 2) continue;
      const rs = new Set(cells.map((i) => Math.floor(i / 9)));
      const cs = new Set(cells.map((i) => i % 9));
      const lines: number[][] = [];
      if (rs.size === 1) lines.push(ROWS[[...rs][0]]);
      if (cs.size === 1) lines.push(COLS[[...cs][0]]);
      for (const line of lines) {
        for (const j of line) {
          if (!box.includes(j) && st.c[j] & bit) {
            st.c[j] &= ~bit;
            changed = true;
          }
        }
      }
    }
    for (const line of [...ROWS, ...COLS]) {
      const cells = line.filter((i) => st.c[i] & bit);
      if (cells.length < 2) continue;
      const bs = new Set(cells.map(boxOf));
      if (bs.size !== 1) continue;
      for (const j of BOXES[[...bs][0]]) {
        if (!line.includes(j) && st.c[j] & bit) {
          st.c[j] &= ~bit;
          changed = true;
        }
      }
    }
    if (changed) return true;
  }
  return false;
}

function combos<T>(arr: T[], k: number, fn: (c: T[]) => boolean): boolean {
  const cur: T[] = [];
  const rec = (s: number): boolean => {
    if (cur.length === k) return fn(cur);
    for (let i = s; i < arr.length; i++) {
      cur.push(arr[i]);
      if (rec(i + 1)) return true;
      cur.pop();
    }
    return false;
  };
  return rec(0);
}

// 顯性數組（k=2 pair、k=3 triple）
function nakedSubset(st: St, k: number): boolean {
  for (const u of UNITS) {
    const cells = u.filter((i) => st.g[i] === 0 && popcount(st.c[i]) <= k);
    const done = combos(cells, k, (cs) => {
      const mask = cs.reduce((m, i) => m | st.c[i], 0);
      if (popcount(mask) !== k) return false;
      let ch = false;
      for (const j of u) {
        if (st.g[j] === 0 && !cs.includes(j) && st.c[j] & mask) {
          st.c[j] &= ~mask;
          ch = true;
        }
      }
      return ch;
    });
    if (done) return true;
  }
  return false;
}

// 隱性數組（k=2 pair、k=3 triple）
function hiddenSubset(st: St, k: number): boolean {
  for (const u of UNITS) {
    const where: number[] = [0];
    for (let d = 1; d <= 9; d++) where.push(u.reduce((m, i, idx) => (st.c[i] & (1 << d) ? m | (1 << idx) : m), 0));
    const digits: number[] = [];
    for (let d = 1; d <= 9; d++) if (where[d] && popcount(where[d]) <= k) digits.push(d);
    const done = combos(digits, k, (ds) => {
      const cellMask = ds.reduce((m, d) => m | where[d], 0);
      if (popcount(cellMask) !== k) return false;
      const dm = ds.reduce((m, d) => m | (1 << d), 0);
      let ch = false;
      for (let idx = 0; idx < 9; idx++) {
        if (cellMask & (1 << idx) && st.c[u[idx]] & ~dm) {
          st.c[u[idx]] &= dm;
          ch = true;
        }
      }
      return ch;
    });
    if (done) return true;
  }
  return false;
}

function xWing(st: St): boolean {
  for (let d = 1; d <= 9; d++) {
    const bit = 1 << d;
    for (const lines of [ROWS, COLS]) {
      const other = lines === ROWS ? COLS : ROWS;
      const pos = lines.map((line) => {
        const idx: number[] = [];
        line.forEach((i, k) => {
          if (st.c[i] & bit) idx.push(k);
        });
        return idx;
      });
      for (let a = 0; a < 9; a++) {
        if (pos[a].length !== 2) continue;
        for (let b = a + 1; b < 9; b++) {
          if (pos[b].length !== 2 || pos[a][0] !== pos[b][0] || pos[a][1] !== pos[b][1]) continue;
          let ch = false;
          for (const k of pos[a]) {
            for (const j of other[k]) {
              if (j !== lines[a][k] && j !== lines[b][k] && st.c[j] & bit) {
                // 只清除不在這兩條線上的格
                const onLines = lines[a].includes(j) || lines[b].includes(j);
                if (!onLines) {
                  st.c[j] &= ~bit;
                  ch = true;
                }
              }
            }
          }
          if (ch) return true;
        }
      }
    }
  }
  return false;
}

function xyWing(st: St): boolean {
  const bi: number[] = [];
  for (let i = 0; i < 81; i++) if (st.g[i] === 0 && popcount(st.c[i]) === 2) bi.push(i);
  for (const p of bi) {
    const pm = st.c[p];
    const wings = bi.filter((w) => isPeer(p, w) && popcount(st.c[w] & pm) === 1);
    for (let a = 0; a < wings.length; a++) {
      for (let b = a + 1; b < wings.length; b++) {
        const wa = wings[a];
        const wb = wings[b];
        const ma = st.c[wa];
        const mb = st.c[wb];
        const z = ma & mb & ~pm;
        if (popcount(z) !== 1) continue;
        if ((ma | mb | pm) !== (pm | z) || popcount(ma & pm) !== 1 || popcount(mb & pm) !== 1) continue;
        if ((ma & pm) === (mb & pm)) continue;
        let ch = false;
        for (const j of PEERS[wa]) {
          if (j !== p && j !== wb && st.c[j] & z && isPeer(j, wb)) {
            st.c[j] &= ~z;
            ch = true;
          }
        }
        if (ch) return true;
      }
    }
  }
  return false;
}

export type Tech = { level: 1 | 2 | 3; name: string; fn: (st: St) => boolean };
export const TECHS: Tech[] = [
  { level: 1, name: "naked-single", fn: nakedSingle },
  { level: 1, name: "hidden-single", fn: hiddenSingle },
  { level: 2, name: "locked-candidates", fn: lockedCandidates },
  { level: 2, name: "naked-pair", fn: (s) => nakedSubset(s, 2) },
  { level: 2, name: "hidden-pair", fn: (s) => hiddenSubset(s, 2) },
  { level: 3, name: "naked-triple", fn: (s) => nakedSubset(s, 3) },
  { level: 3, name: "hidden-triple", fn: (s) => hiddenSubset(s, 3) },
  { level: 3, name: "x-wing", fn: xWing },
  { level: 3, name: "xy-wing", fn: xyWing },
];

export type Rating = { solved: boolean; maxLevel: number; used: Set<string>; grid: string };

// 由低階到高階解題（每步都先用最低階技巧），最高只用到 maxLevel
export function rate(puzzle: string, maxLevel = 3): Rating {
  const st: St = { g: new Uint8Array(81), c: new Uint16Array(81).fill(ALL) };
  for (let i = 0; i < 81; i++) {
    const d = puzzle.charCodeAt(i) - 48;
    if (d) place(st, i, d);
  }
  const used = new Set<string>();
  let top = 0;
  for (;;) {
    if (st.g.every((v) => v)) break;
    let progressed = false;
    for (const t of TECHS) {
      if (t.level > maxLevel) break;
      if (t.fn(st)) {
        used.add(t.name);
        top = Math.max(top, t.level);
        progressed = true;
        break;
      }
    }
    if (!progressed) break;
  }
  return { solved: st.g.every((v) => v), maxLevel: top, used, grid: Array.from(st.g).join("") };
}
