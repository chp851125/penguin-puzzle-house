// 推冰塊：關卡解析、移動規則與求解器（題庫產生器 scripts/gen-sokoban.ts 與畫面的提示共用）
// 關卡字串：列與列以 "/" 分開；# 牆、- 地板、. 目標（冰洞）、$ 冰塊、* 目標上的冰塊、@ 企鵝、+ 目標上的企鵝
// 方向編號：0 上、1 右、2 下、3 左

export interface Level {
  w: number;
  h: number;
  wall: boolean[];
  target: boolean[];
  boxes: number[];
  player: number;
}

export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

export function parseLevel(s: string): Level {
  const rows = s.split("/");
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const wall: boolean[] = new Array(w * h).fill(true);
  const target: boolean[] = new Array(w * h).fill(false);
  const boxes: number[] = [];
  let player = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x] ?? "#";
      const i = y * w + x;
      wall[i] = ch === "#";
      if (ch === "." || ch === "*" || ch === "+") target[i] = true;
      if (ch === "$" || ch === "*") boxes.push(i);
      if (ch === "@" || ch === "+") player = i;
    }
  }
  return { w, h, wall, target, boxes, player };
}

export function encodeLevel(L: Level): string {
  const rows: string[] = [];
  for (let y = 0; y < L.h; y++) {
    let r = "";
    for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x;
      if (L.wall[i]) r += "#";
      else {
        const b = L.boxes.includes(i);
        const t = L.target[i];
        r += i === L.player ? (t ? "+" : "@") : b ? (t ? "*" : "$") : t ? "." : "-";
      }
    }
    rows.push(r);
  }
  return rows.join("/");
}

/** 沿方向 d 走一步的新位置；超出邊界回傳 -1 */
export function step(L: Level, i: number, d: number): number {
  const x = (i % L.w) + DX[d];
  const y = Math.floor(i / L.w) + DY[d];
  return x < 0 || y < 0 || x >= L.w || y >= L.h ? -1 : y * L.w + x;
}

/** 從 from 走到 to 的最短路徑（方向陣列）；boxes 視為障礙，找不到回傳 null */
function walkPath(L: Level, blocked: Set<number>, from: number, to: number): number[] | null {
  if (from === to) return [];
  const prev = new Int32Array(L.w * L.h).fill(-2);
  const pd = new Int8Array(L.w * L.h);
  prev[from] = -1;
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const c = q[h];
    for (let d = 0; d < 4; d++) {
      const n = step(L, c, d);
      if (n < 0 || L.wall[n] || blocked.has(n) || prev[n] !== -2) continue;
      prev[n] = c;
      pd[n] = d;
      if (n === to) {
        const path: number[] = [];
        for (let k = to; k !== from; k = prev[k]) path.push(pd[k]);
        return path.reverse();
      }
      q.push(n);
    }
  }
  return null;
}

/** 冰塊還有救的格子：從某個目標「往回拉」能到達的格子（其餘格子推進去就無解） */
export function aliveSquares(L: Level): boolean[] {
  const alive: boolean[] = new Array(L.w * L.h).fill(false);
  const q: number[] = [];
  L.target.forEach((t, i) => { if (t) { alive[i] = true; q.push(i); } });
  for (let h = 0; h < q.length; h++) {
    const c = q[h];
    for (let d = 0; d < 4; d++) {
      const b = step(L, c, d); // 冰塊被拉到 b，企鵝站在 b 的更後面
      if (b < 0 || L.wall[b] || alive[b]) continue;
      const p = step(L, b, d);
      if (p < 0 || L.wall[p]) continue;
      alive[b] = true;
      q.push(b);
    }
  }
  return alive;
}

export const isSolved = (L: Level, boxes: number[]): boolean => boxes.every((b) => L.target[b]);

/**
 * 求最少步數的解（企鵝每走一格或推一次算一步）。回傳方向陣列；無解或超過 cap 個狀態回傳 null。
 * 以「推一次冰塊」為單位做最短路徑搜尋（花費＝走過去的步數＋1）。
 */
export function solve(L: Level, boxes: number[], player: number, cap = 300000): number[] | null {
  const alive = aliveSquares(L);
  const size = L.w * L.h;
  const keyOf = (bs: number[], p: number): string => bs.join(",") + "|" + p;
  const sb: number[][] = [];
  const sp: number[] = [];
  const cost: number[] = [];
  const parent: number[] = [];
  const pushFrom: number[] = [];
  const pushDir: number[] = [];
  const seen = new Map<string, number>();
  const start = boxes.slice().sort((a, b) => a - b);
  sb.push(start); sp.push(player); cost.push(0); parent.push(-1); pushFrom.push(-1); pushDir.push(-1);
  seen.set(keyOf(start, player), 0);
  const buckets: number[][] = [[0]];
  const dist = new Int32Array(size);
  const queue = new Int32Array(size);
  for (let c = 0; c < buckets.length; c++) {
    const list = buckets[c];
    if (!list) continue;
    for (let li = 0; li < list.length; li++) {
      const id = list[li];
      if (cost[id] !== c) continue;
      const bs = sb[id];
      if (bs.every((b) => L.target[b])) {
        // 還原路徑
        const chain: number[] = [];
        for (let k = id; k > 0; k = parent[k]) chain.push(k);
        chain.reverse();
        const out: number[] = [];
        for (const k of chain) {
          const pr = parent[k];
          const blocked = new Set(sb[pr]);
          const walk = walkPath(L, blocked, sp[pr], pushFrom[k]);
          if (!walk) return null;
          out.push(...walk, pushDir[k]);
        }
        return out;
      }
      const occupied = new Set(bs);
      dist.fill(-1);
      let qh = 0, qt = 0;
      queue[qt++] = sp[id];
      dist[sp[id]] = 0;
      while (qh < qt) {
        const cur = queue[qh++];
        for (let d = 0; d < 4; d++) {
          const n = step(L, cur, d);
          if (n < 0 || L.wall[n] || occupied.has(n) || dist[n] >= 0) continue;
          dist[n] = dist[cur] + 1;
          queue[qt++] = n;
        }
      }
      for (let bi = 0; bi < bs.length; bi++) {
        const b = bs[bi];
        for (let d = 0; d < 4; d++) {
          const dest = step(L, b, d);
          const stand = step(L, b, (d + 2) % 4);
          if (dest < 0 || stand < 0 || L.wall[dest] || occupied.has(dest) || !alive[dest] || dist[stand] < 0) continue;
          const nb = bs.slice();
          nb[bi] = dest;
          nb.sort((x, y) => x - y);
          const key = keyOf(nb, b);
          const nc = c + dist[stand] + 1;
          const old = seen.get(key);
          if (old !== undefined && cost[old] <= nc) continue;
          let nid = old;
          if (nid === undefined) {
            if (sb.length >= cap) return null;
            nid = sb.length;
            sb.push(nb); sp.push(b); cost.push(nc); parent.push(id); pushFrom.push(stand); pushDir.push(d);
            seen.set(key, nid);
          } else {
            cost[nid] = nc; parent[nid] = id; pushFrom[nid] = stand; pushDir[nid] = d;
          }
          (buckets[nc] ??= []).push(nid);
        }
      }
    }
  }
  return null;
}
