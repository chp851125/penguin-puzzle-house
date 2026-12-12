// 圖片拼圖的形狀與拼接邏輯。座標用圖片座標（600×600）。
// 每片的狀態只有「位移」：位移 (0,0) 就是在框裡的正確位置；相鄰兩片位移相同就是接起來了。

export const PIC = 600;

/** 手繪圖網址（public/art/jigsaw/0～199.webp）：每個難度、每一關各用一張，不重複 */
export function jigsawPicUrl(diff: string, level: number): string {
  const di = Math.max(0, ['easy', 'medium', 'hard', 'expert'].indexOf(diff));
  return `${import.meta.env.BASE_URL}art/jigsaw/${di * 50 + level - 1}.webp`;
}

const warm = new Map<string, HTMLImageElement>();
/** 預先載入拼圖圖片（選關頁就先抓，進關卡時多半已在快取裡） */
export function preloadJigsawPic(diff: string, level: number): HTMLImageElement {
  const url = jigsawPicUrl(diff, level);
  let img = warm.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = url;
    warm.set(url, img);
  }
  return img;
}

export type Pt = [number, number];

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

// 一條有凸耳的邊：沿邊方向 0→1、垂直方向以邊長為單位（4 段三次貝茲曲線）
const KNOB: Pt[] = [
  [0, 0],
  [0.25, 0], [0.4, 0.02], [0.39, -0.06],
  [0.36, -0.13], [0.36, -0.22], [0.5, -0.22],
  [0.64, -0.22], [0.64, -0.13], [0.61, -0.06],
  [0.6, 0.02], [0.75, 0], [1, 0],
];

const curve = (p: Pt[]): string => {
  const f = (q: Pt): string => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  if (p.length === 2) return `L${f(p[1])}`;
  let d = '';
  for (let i = 1; i < p.length; i += 3) d += `C${f(p[i])} ${f(p[i + 1])} ${f(p[i + 2])}`;
  return d;
};

export interface PieceShape {
  outline: string; // 封閉外框
  sides: string[]; // 上、右、下、左各一段（畫邊線用）
}

/** n×n 的拼片形狀；相鄰兩片共用同一條曲線，凹凸一定吻合 */
export function pieceShapes(n: number, seed: number): PieceShape[] {
  const rnd = mulberry32(seed * 31 + n);
  const s = PIC / n;
  const line = (x: number, y: number, vertical: boolean, border: boolean): Pt[] => {
    if (border) return [[x, y], vertical ? [x, y + s] : [x + s, y]];
    const sign = rnd() < 0.5 ? 1 : -1;
    return KNOB.map(([t, v]) => (vertical ? [x + v * s * sign, y + t * s] : [x + t * s, y + v * s * sign]));
  };
  // h[r][c]＝第 r 條橫線的第 c 段；w[r][c]＝第 r 列的第 c 條直線
  const h = Array.from({ length: n + 1 }, (_, r) => Array.from({ length: n }, (_, c) => line(c * s, r * s, false, r === 0 || r === n)));
  const w = Array.from({ length: n }, (_, r) => Array.from({ length: n + 1 }, (_, c) => line(c * s, r * s, true, c === 0 || c === n)));
  return Array.from({ length: n * n }, (_, i) => {
    const r = Math.floor(i / n), c = i % n;
    const parts = [h[r][c], w[r][c + 1], [...h[r + 1][c]].reverse(), [...w[r][c]].reverse()];
    const start = (p: Pt[]): string => `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    return {
      outline: start(parts[0]) + parts.map(curve).join('') + 'Z',
      sides: parts.map((p) => start(p) + curve(p)),
    };
  });
}

/** 第 i 片四個方向（上、右、下、左）的鄰片，沒有就是 -1 */
export function neighbors(i: number, n: number): number[] {
  const r = Math.floor(i / n), c = i % n;
  return [r > 0 ? i - n : -1, c < n - 1 ? i + 1 : -1, r < n - 1 ? i + n : -1, c > 0 ? i - 1 : -1];
}

export interface JigsawState {
  n: number;
  off: Pt[]; // 每片的位移
  group: number[]; // 同號＝已接成一塊
  locked: boolean[]; // 已放進框裡的正確位置
}

export const members = (st: JigsawState, g: number): number[] =>
  st.group.reduce<number[]>((a, x, i) => (x === g ? (a.push(i), a) : a), []);

function lock(st: JigsawState, g: number): void {
  for (const i of members(st, g)) {
    st.off[i] = [0, 0];
    st.locked[i] = true;
  }
}

/**
 * 放下第 p 片所在的那一塊：靠近鄰片就吸附黏在一起，靠近框裡的正確位置就固定。
 * 回傳是否有接上或固定。
 */
export function settle(st: JigsawState, p: number): boolean {
  const tol = Math.max((PIC / st.n) * 0.22, 16); // 片數多時拼片很小，吸附範圍不能跟著太小
  const near = (a: Pt, b: Pt): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) < tol;
  const g = st.group[p];
  let snapped = false;
  if (!st.locked[p] && near(st.off[p], [0, 0])) {
    lock(st, g);
    snapped = true;
  }
  for (let again = true; again;) {
    again = false;
    for (const i of members(st, g)) {
      for (const q of neighbors(i, st.n)) {
        if (q < 0 || st.group[q] === g || !near(st.off[i], st.off[q])) continue;
        // 固定的那邊不動，否則讓剛放下的這塊靠過去
        const fixed = st.locked[i] || st.locked[q];
        const to: Pt = st.locked[i] ? [0, 0] : [st.off[q][0], st.off[q][1]];
        for (const j of members(st, st.group[q])) st.group[j] = g;
        for (const j of members(st, g)) st.off[j] = [to[0], to[1]];
        if (fixed) lock(st, g);
        snapped = again = true;
        break;
      }
      if (again) break;
    }
  }
  // 固定在框裡的拼片視為同一塊
  if (st.locked[p]) {
    st.locked.forEach((l, i) => {
      if (l && st.group[i] !== g && neighbors(i, st.n).some((q) => q >= 0 && st.group[q] === g)) {
        for (const j of members(st, st.group[i])) st.group[j] = g;
      }
    });
  }
  // 全部接成一塊就直接放進框裡
  if (st.group.every((x) => x === g)) lock(st, g);
  return snapped;
}
