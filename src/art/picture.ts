// 圖片拼圖的圖：依種子組出一張 600×600 的企鵝風景（同一個種子永遠是同一張）
// 畫面切到 6×6 時每片也要認得出來，所以天空每一小區都放一個不同顏色的小物
import { PENGUIN_IDS, Pose, poseSvg } from './penguins';

const INK = 'stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

const THEMES = [
  { sky: ['#bfe6f5', '#fff3cf'], hill: ['#cfeedd', '#a8dcc0'], ground: '#fffdf7' }, // 晴天
  { sky: ['#b9a8e0', '#ffc9a8'], hill: ['#e8a0b8', '#cc7f9a'], ground: '#ffe9d8' }, // 黃昏
  { sky: ['#3f4f7a', '#8570b5'], hill: ['#5c7396', '#44587a'], ground: '#cfe0f0' }, // 夜晚
  { sky: ['#a8e6d4', '#cfd8ff'], hill: ['#9fd4e4', '#7fbcd4'], ground: '#f4fbff' }, // 極光
  { sky: ['#ffd9c2', '#cfeaf5'], hill: ['#f2d08a', '#e0b45c'], ground: '#fff1c4' }, // 沙灘
];

const COLORS = ['#f08a7a', '#7fc8a4', '#f2cb5c', '#a592d0', '#5fb8c8', '#e8a0b8', '#f4a860', '#fffdf7'];

/** 天空小物：以 (0,0) 為中心、約 60×60 */
const ITEMS: ((c: string) => string)[] = [
  (c) => `<path d="M0-26l7 17l19 2l-14 12l4 19l-16-10l-16 10l4-19l-14-12l19-2Z" fill="${c}"/>`, // 星星
  (c) => `<ellipse cy="-6" rx="19" ry="23" fill="${c}"/><path d="M0 17l-4 6h8Z" fill="${c}"/><path d="M0 23q8 6 0 12" fill="none"/>`, // 氣球
  (c) => `<path d="M-24 12q-8-16 10-18q4-16 22-8q20-2 18 14q8 14-10 14h-30q-8 2-10-2Z" fill="${c}"/>`, // 雲
  (c) => `<path d="M-26 0q18-22 40 0q-22 22-40 0ZM14 0l15-13v26Z" fill="${c}"/><circle cx="-14" cy="-3" r="3" fill="#4a3a2e" stroke="none"/>`, // 魚
  (c) => `<rect x="-21" y="-12" width="42" height="34" rx="4" fill="${c}"/><path d="M0-12v34M-21 3h42" fill="none"/><path d="M0-12q-18-18-14-2M0-12q18-18 14-2" fill="none"/>`, // 禮物
  (c) => `<path d="M0 22C-34 2-26-24-10-20q8 2 10 10q2-8 10-10c16-4 24 22-10 42Z" fill="${c}"/>`, // 愛心
  (c) => `<path d="M0-26L20-2L0 22L-20-2Z" fill="${c}"/><path d="M0-26v48M-20-2h40M0 22q-8 8 2 12" fill="none"/>`, // 風箏
  (c) => `<circle r="14" fill="${c}"/><path d="M0-27v7M0 20v7M-27 0h7M20 0h7M-19-19l5 5M14 14l5 5M19-19l-5 5M-14 14l-5 5" fill="none"/>`, // 太陽
  (c) => `<path d="M6-22a23 23 0 1 0 16 34a18 18 0 1 1-16-34Z" fill="${c}"/>`, // 月亮
  (c) => `<path d="M-22 2q0-26 22-26t22 26Z" fill="${c}"/><path d="M0 2v22q-2 8-10 4" fill="none"/>`, // 雨傘
  (c) => `<circle r="22" fill="${c}"/><circle r="8" fill="#fffdf7"/><circle cx="-12" cy="-10" r="2.5" fill="#4a3a2e" stroke="none"/><circle cx="13" cy="7" r="2.5" fill="#4a3a2e" stroke="none"/>`, // 甜甜圈
  (c) => `<path d="M-14 2L0 28L14 2Z" fill="#f2d08a"/><circle cy="-7" r="16" fill="${c}"/><circle cy="-24" r="4" fill="#e8786e"/>`, // 冰淇淋
];

const POSES: Pose[] = ['stand', 'wave', 'cheer', 'wink', 'love', 'jump', 'dance', 'wow'];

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

/** 回傳 600×600 畫布裡的 SVG 內容（不含外層 <svg>） */
export function pictureSvg(seed: number): string {
  const rnd = mulberry32(seed * 2654435761);
  const int = (n: number) => Math.floor(rnd() * n);
  const pick = <T>(a: T[]): T => a[int(a.length)];
  const theme = pick(THEMES);
  let h = `<defs><linearGradient id="jg-sky" x1="${int(2)}" y1="0" x2="${rnd().toFixed(2)}" y2="1"><stop offset="0" stop-color="${theme.sky[0]}"/><stop offset="1" stop-color="${theme.sky[1]}"/></linearGradient></defs><rect width="600" height="600" fill="url(#jg-sky)"/><g ${INK}>`;

  // 天空小物：6 欄 × 4 列，種類與顏色相鄰不重複
  let kinds: number[] = [];
  for (let i = 0; i < 24; i++) {
    if (!kinds.length) kinds = ITEMS.map((_, k) => k).sort(() => rnd() - 0.5);
    const x = (i % 6) * 100 + 36 + int(29);
    const y = Math.floor(i / 6) * 100 + 36 + int(29);
    const s = (0.8 + rnd() * 0.45).toFixed(2);
    h += `<g transform="translate(${x} ${y}) rotate(${int(51) - 25}) scale(${s})">${ITEMS[kinds.pop()!](pick(COLORS))}</g>`;
  }

  // 兩層山丘與地面
  const a = 330 + int(60), b = 400 + int(50);
  h += `<path d="M-10 ${a + 40}Q${100 + int(100)} ${a - 80} ${300 + int(60)} ${a + 20}T610 ${a - int(60)}V610H-10Z" fill="${theme.hill[0]}"/>`;
  h += `<path d="M-10 ${b - int(40)}Q${200 + int(120)} ${b + 60} ${420 + int(60)} ${b - 20}T610 ${b + 20}V610H-10Z" fill="${theme.hill[1]}"/>`;
  h += `<path d="M-10 510Q150 ${465 + int(40)} 310 515T610 ${490 + int(30)}V610H-10Z" fill="${theme.ground}"/>`;

  // 地上的小花、石頭、雪花：下半部也每一小區放一個，純色的拼片才分得出來
  for (let i = 0; i < 18; i++) {
    const x = (i % 6) * 100 + 30 + int(41);
    const y = 300 + Math.floor(i / 6) * 100 + 30 + int(41);
    const c = pick(COLORS.slice(0, 7));
    const deco = [
      `<path d="M0 6v12" fill="none"/><circle cx="-7" r="6" fill="${c}"/><circle cx="7" r="6" fill="${c}"/><circle cy="-7" r="6" fill="${c}"/><circle cy="7" r="6" fill="${c}"/><circle r="4" fill="#ffe9a8"/>`,
      `<ellipse cx="-6" rx="14" ry="9" fill="${c}"/><ellipse cx="13" cy="5" rx="8" ry="6" fill="#fffdf7"/>`,
      `<path d="M0-14v28M-12-7l24 14M-12 7l24-14" fill="none" stroke="${c}" stroke-width="5"/>`,
      `<path d="M-14 10q2-24 14-24t14 24Z" fill="${c}"/><path d="M0-14v24M-7-9l-2 19M7-9l2 19" fill="none" stroke-width="2"/>`,
    ];
    h += `<g transform="translate(${x} ${y}) rotate(${int(61) - 30})">${deco[int(deco.length)]}</g>`;
  }

  // 樹與冰屋
  for (let i = 0; i < 3; i++) {
    const x = 60 + i * 210 + int(80), y = 400 + int(50);
    h += `<g transform="translate(${x} ${y})"><path d="M0 20v22" fill="none" stroke-width="7"/><path d="M0-48l26 40h-13l21 32h-68l21-32h-13Z" fill="${pick(['#7fc8a4', '#5ea884', '#a8dcc0', '#f4a860'])}"/></g>`;
  }
  const ix = 70 + int(420);
  h += `<g transform="translate(${ix} 560)"><path d="M-55 20q0-65 55-65t55 65Z" fill="#fffdf7"/><path d="M-48-8h96M-24-36v28M20-37v29M0-8v28" fill="none" stroke-width="2"/><path d="M-17 20q0-26 17-26t17 26Z" fill="${pick(COLORS.slice(0, 7))}"/></g>`;
  h += '</g>';

  // 企鵝：一隻大的主角＋四隻小的，各在不同位置
  const spots = [[20, 250], [430, 240], [30, 430], [420, 420]];
  const penguin = (x: number, y: number, w: number): string =>
    poseSvg(pick(PENGUIN_IDS), pick(POSES)).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${Math.round(w * 1.125)}" `);
  h += penguin(190 + int(60), 270 + int(50), 170 + int(30));
  for (const [x, y] of spots) h += penguin(x + int(40), y + int(30), 95 + int(35));
  return h;
}
