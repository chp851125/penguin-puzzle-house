// 冰面滑行：關卡解析、滑動規則與最短解（題庫產生器 scripts/gen-iceslide.ts 與畫面的提示共用）
// 關卡字串：列與列以 "/" 分開；# 冰塊（擋路）、- 冰面、@ 企鵝起點、G 終點（冰洞，滑到就停）
// 方向編號：0 上、1 右、2 下、3 左；企鵝一滑到底，撞到冰塊或邊界才停

export interface Level {
  w: number;
  h: number;
  rock: boolean[];
  start: number;
  goal: number;
}

export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

export function parseLevel(s: string): Level {
  const rows = s.split("/");
  const h = rows.length;
  const w = rows[0].length;
  const rock: boolean[] = new Array(w * h).fill(false);
  let start = 0;
  let goal = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      const i = y * w + x;
      if (ch === "#") rock[i] = true;
      else if (ch === "@") start = i;
      else if (ch === "G") goal = i;
    }
  }
  return { w, h, rock, start, goal };
}

export function encodeLevel(L: Level): string {
  const rows: string[] = [];
  for (let y = 0; y < L.h; y++) {
    let r = "";
    for (let x = 0; x < L.w; x++) {
      const i = y * L.w + x;
      r += i === L.start ? "@" : i === L.goal ? "G" : L.rock[i] ? "#" : "-";
    }
    rows.push(r);
  }
  return rows.join("/");
}

/** 從 pos 往 d 滑，回傳停下的格子（沒動就回傳 pos） */
export function slide(L: Level, pos: number, d: number): number {
  let x = pos % L.w;
  let y = Math.floor(pos / L.w);
  for (;;) {
    const nx = x + DX[d];
    const ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= L.w || ny >= L.h || L.rock[ny * L.w + nx]) break;
    x = nx;
    y = ny;
    if (y * L.w + x === L.goal) break;
  }
  return y * L.w + x;
}

/** 從 from 到終點的最短滑法（方向序列）；到不了回傳 null */
export function solve(L: Level, from: number): number[] | null {
  if (from === L.goal) return [];
  const prev = new Int32Array(L.w * L.h).fill(-2);
  const how = new Int8Array(L.w * L.h);
  prev[from] = -1;
  const q = [from];
  for (let k = 0; k < q.length; k++) {
    const p = q[k];
    for (let d = 0; d < 4; d++) {
      const n = slide(L, p, d);
      if (n === p || prev[n] !== -2) continue;
      prev[n] = p;
      how[n] = d;
      if (n === L.goal) {
        const out: number[] = [];
        for (let c = n; c !== from; c = prev[c]) out.push(how[c]);
        return out.reverse();
      }
      q.push(n);
    }
  }
  return null;
}
