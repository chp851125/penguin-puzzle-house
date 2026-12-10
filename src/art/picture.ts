// 圖片拼圖的圖：依種子畫出一張 600×600 的圖（同一個種子永遠是同一張）
// 共 10 種風格（企鵝雪原、海底、城市夜景、花園、太空、甜點、彩繪玻璃、熱氣球、秋天森林、極光），相鄰關卡不會同風格
// 圖案細碎、顏色相近的區塊多，片數多時才有挑戰性
import { PENGUIN_IDS, Pose, poseSvg } from './penguins';

const INK = 'stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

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

interface R { f: () => number; int: (n: number) => number; pick: <T>(a: readonly T[]) => T; range: (a: number, b: number) => number }
const mk = (seed: number): R => {
  const f = mulberry32(seed * 2654435761);
  return { f, int: (n) => Math.floor(f() * n), pick: (a) => a[Math.floor(f() * a.length)], range: (a, b) => a + f() * (b - a) };
};
const n1 = (v: number): string => v.toFixed(1);
const grad = (id: string, a: string, b: string, vertical = true): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const PASTEL = ['#f08a7a', '#7fc8a4', '#f2cb5c', '#a592d0', '#5fb8c8', '#e8a0b8', '#f4a860', '#8ccff0', '#ffd45c', '#9fdcb8'];
const POSES: Pose[] = ['stand', 'wave', 'cheer', 'wink', 'love', 'jump', 'dance', 'wow', 'cube', 'book', 'star', 'idea'];
const penguin = (r: R, x: number, y: number, w: number, pose?: Pose): string =>
  poseSvg(r.pick(PENGUIN_IDS), pose ?? r.pick(POSES)).replace('<svg ', `<svg x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(w * 1.125)}" `);
const star5 = (x: number, y: number, s: number, fill: string): string =>
  `<path transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s)})" d="M0-10l2.9 6l6.6.8l-4.9 4.5l1.3 6.5L0 4.6l-5.9 3.2l1.3-6.5l-4.9-4.5l6.6-.8Z" fill="${fill}"/>`;
const cloud = (x: number, y: number, s: number, fill = '#fffdf7'): string =>
  `<path transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s)})" d="M-30 10q-10-18 10-20q6-16 24-8q20-4 22 14q10 14-10 14h-36q-12 2-10 0Z" fill="${fill}"/>`;

// ===== 1. 企鵝雪原 =====
function snowland(r: R): string {
  const theme = r.pick([
    { sky: ['#bfe6f5', '#fff3cf'], hill: ['#cfeedd', '#a8dcc0'], ground: '#fffdf7' },
    { sky: ['#b9a8e0', '#ffc9a8'], hill: ['#e8a0b8', '#cc7f9a'], ground: '#ffe9d8' },
    { sky: ['#ffd9c2', '#cfeaf5'], hill: ['#f2d08a', '#e0b45c'], ground: '#fff1c4' },
  ]);
  let h = `<defs>${grad('pz-a', theme.sky[0], theme.sky[1])}</defs><rect width="600" height="600" fill="url(#pz-a)"/><g ${INK}>`;
  for (let i = 0; i < 9; i++) h += cloud(r.range(20, 580), r.range(20, 260), r.range(0.7, 1.5));
  const a = 330 + r.int(60), b = 400 + r.int(50);
  h += `<path d="M-10 ${a + 40}Q${100 + r.int(100)} ${a - 80} ${300 + r.int(60)} ${a + 20}T610 ${a - r.int(60)}V610H-10Z" fill="${theme.hill[0]}"/>`;
  h += `<path d="M-10 ${b - r.int(40)}Q${200 + r.int(120)} ${b + 60} ${420 + r.int(60)} ${b - 20}T610 ${b + 20}V610H-10Z" fill="${theme.hill[1]}"/>`;
  h += `<path d="M-10 510Q150 ${465 + r.int(40)} 310 515T610 ${490 + r.int(30)}V610H-10Z" fill="${theme.ground}"/>`;
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * 125 + r.int(50), y = 380 + r.int(80);
    h += `<g transform="translate(${x} ${y})"><path d="M0 20v22" fill="none" stroke-width="7"/><path d="M0-48l26 40h-13l21 32h-68l21-32h-13Z" fill="${r.pick(['#7fc8a4', '#5ea884', '#a8dcc0'])}"/><path d="M-8-30l8-12l8 12" fill="#fffdf7" stroke-width="2"/></g>`;
  }
  const ix = 70 + r.int(420);
  h += `<g transform="translate(${ix} 560)"><path d="M-55 20q0-65 55-65t55 65Z" fill="#fffdf7"/><path d="M-48-8h96M-24-36v28M20-37v29M0-8v28" fill="none" stroke-width="2"/><path d="M-17 20q0-26 17-26t17 26Z" fill="${r.pick(PASTEL)}"/></g>`;
  for (let i = 0; i < 40; i++) h += `<circle cx="${r.int(600)}" cy="${r.int(600)}" r="${r.range(2, 5).toFixed(1)}" fill="#fffdf7" stroke-width="1.5"/>`;
  h += '</g>';
  h += penguin(r, 200 + r.int(60), 280 + r.int(40), 160 + r.int(30));
  for (let i = 0; i < 6; i++) h += penguin(r, r.range(10, 500), r.range(230, 470), r.range(70, 110));
  return h;
}

// ===== 2. 海底世界 =====
function ocean(r: R): string {
  let h = `<defs>${grad('pz-a', '#9fdcf4', '#2f6fa8')}${grad('pz-b', 'rgba(255,255,255,.45)', 'rgba(255,255,255,0)')}</defs><rect width="600" height="600" fill="url(#pz-a)"/>`;
  for (let i = 0; i < 6; i++) { const x = r.range(-50, 550); h += `<path d="M${n1(x)} 0h${n1(r.range(30, 70))}l${n1(r.range(60, 140))} 600h-${n1(r.range(60, 120))}Z" fill="url(#pz-b)"/>`; }
  h += `<g ${INK}>`;
  h += `<path d="M-10 500Q120 ${460 + r.int(30)} 260 500T610 ${485 + r.int(30)}V610H-10Z" fill="#f2dca6"/>`;
  for (let i = 0; i < 9; i++) {
    const x = r.range(10, 590), base = r.range(510, 590), hgt = r.range(110, 260);
    h += `<path d="M${n1(x)} ${n1(base)}q-20-${n1(hgt / 4)} 0-${n1(hgt / 2)}t0-${n1(hgt / 2)}" fill="none" stroke="#4a3a2e" stroke-width="9"/><path d="M${n1(x)} ${n1(base)}q-20-${n1(hgt / 4)} 0-${n1(hgt / 2)}t0-${n1(hgt / 2)}" fill="none" stroke="${r.pick(['#5ea884', '#7fc8a4', '#9fdcb8'])}" stroke-width="5"/>`;
  }
  for (let i = 0; i < 6; i++) {
    const x = r.range(20, 580), y = r.range(520, 590), c = r.pick(['#f08a7a', '#e8a0b8', '#f4a860', '#a592d0']);
    for (let k = 0; k < 5; k++) h += `<circle cx="${n1(x + r.range(-26, 26))}" cy="${n1(y - r.range(0, 40))}" r="${n1(r.range(8, 15))}" fill="${c}" stroke-width="2"/>`;
  }
  for (let i = 0; i < 8; i++) h += star5(r.range(10, 590), r.range(530, 595), r.range(1, 1.6), r.pick(['#f4a860', '#f08a7a', '#ffd45c']));
  for (let i = 0; i < 30; i++) {
    const x = r.range(20, 580), y = r.range(30, 480), s = r.range(0.5, 1.3), dir = r.f() < 0.5 ? 1 : -1, c = r.pick(PASTEL);
    h += `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s * dir)} ${n1(s)})"><path d="M-26 0q18-22 40 0q-22 22-40 0ZM14 0l15-13v26Z" fill="${c}"/><path d="M-6-14q4 14 0 28" fill="none" stroke-width="2"/><circle cx="-14" cy="-3" r="3" fill="#4a3a2e" stroke="none"/></g>`;
  }
  for (let i = 0; i < 45; i++) h += `<circle cx="${n1(r.range(0, 600))}" cy="${n1(r.range(0, 500))}" r="${n1(r.range(3, 9))}" fill="rgba(255,255,255,.35)" stroke-width="2"/>`;
  h += '</g>';
  h += penguin(r, r.range(150, 380), r.range(150, 300), 120, 'jump');
  return h;
}

// ===== 3. 城市夜景 =====
function city(r: R): string {
  let h = `<defs>${grad('pz-a', '#1d2550', '#7a64b8')}${grad('pz-b', '#2a3b70', '#16204a')}</defs><rect width="600" height="600" fill="url(#pz-a)"/>`;
  for (let i = 0; i < 90; i++) h += `<circle cx="${n1(r.range(0, 600))}" cy="${n1(r.range(0, 330))}" r="${n1(r.range(0.8, 2.4))}" fill="#fff6c8"/>`;
  h += `<g ${INK}><path d="M${470 + r.int(60)} 60a40 40 0 1 0 30 70a32 32 0 1 1-30-70Z" fill="#ffe9a8"/>`;
  for (let i = 0; i < 4; i++) {
    const cx = r.range(60, 540), cy = r.range(60, 220), c = r.pick(['#ffab9e', '#9fdcb8', '#ffd45c', '#c3b2ea']);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2, l = r.range(22, 38); h += `<path d="M${n1(cx + Math.cos(a) * 8)} ${n1(cy + Math.sin(a) * 8)}L${n1(cx + Math.cos(a) * l)} ${n1(cy + Math.sin(a) * l)}" stroke="${c}" stroke-width="3"/>`; }
  }
  const BLD = ['#5c6b9e', '#6f5f9e', '#4d5c8c', '#7d6aa8', '#58789e', '#8a6f9e'];
  for (const [base, hMin, hMax] of [[520, 180, 330], [530, 90, 230]] as const) {
    for (let x = -10; x < 600;) {
      const w = r.range(45, 95), ht = r.range(hMin, hMax), c = r.pick(BLD);
      h += `<rect x="${n1(x)}" y="${n1(base - ht)}" width="${n1(w)}" height="${n1(ht + 10)}" fill="${c}"/>`;
      if (r.f() < 0.4) h += `<path d="M${n1(x + w / 2)} ${n1(base - ht)}v-${n1(r.range(15, 40))}" fill="none" stroke-width="2.5"/>`;
      const cols = Math.max(2, Math.floor(w / 18)), rows = Math.floor(ht / 24);
      for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < cols; xx++) {
        if (r.f() < 0.35) continue;
        h += `<rect x="${n1(x + 6 + xx * ((w - 12) / cols))}" y="${n1(base - ht + 10 + yy * 24)}" width="${n1((w - 12) / cols - 5)}" height="12" rx="2" fill="${r.pick(['#ffe27a', '#ffd9a8', '#fff3cf', '#ffc2c7'])}" stroke-width="1.4"/>`;
      }
      x += w + r.range(-4, 6);
    }
  }
  h += `<rect x="-10" y="525" width="620" height="90" fill="url(#pz-b)"/>`;
  for (let i = 0; i < 26; i++) h += `<path d="M${n1(r.range(0, 580))} ${n1(r.range(540, 595))}h${n1(r.range(15, 45))}" stroke="${r.pick(['#ffe27a', '#ffc2c7', '#c3b2ea'])}" stroke-width="3" fill="none"/>`;
  h += '</g>';
  return h;
}

// ===== 4. 花園 =====
function garden(r: R): string {
  let h = `<defs>${grad('pz-a', '#cfeaf5', '#fff3cf')}${grad('pz-b', '#b8e6c8', '#6fb88f')}</defs><rect width="600" height="600" fill="url(#pz-a)"/><g ${INK}>`;
  for (let i = 0; i < 4; i++) h += cloud(r.range(40, 560), r.range(30, 120), r.range(0.8, 1.3));
  h += `<path d="M-10 200Q300 ${170 + r.int(30)} 610 205V610H-10Z" fill="url(#pz-b)"/>`;
  h += `<path d="M-10 230h620M-10 262h620" fill="none" stroke-width="4"/>`;
  for (let x = 6; x < 600; x += 34) h += `<path d="M${x} 280v-74l10-12l10 12v74Z" fill="#fffdf7" stroke-width="2.5"/>`;
  const items: [number, string][] = [];
  for (let i = 0; i < 85; i++) {
    const x = r.range(0, 600), y = r.range(270, 600), s = r.range(0.6, 1.25), c = r.pick(PASTEL), k = r.int(3);
    let f = `<path d="M0 6v${n1(30 * s)}" fill="none" stroke="#5ea884" stroke-width="3"/>`;
    if (k === 0) f += [0, 72, 144, 216, 288].map((a) => `<circle cx="${n1(Math.cos((a * Math.PI) / 180) * 9 * s)}" cy="${n1(Math.sin((a * Math.PI) / 180) * 9 * s)}" r="${n1(7 * s)}" fill="${c}" stroke-width="2"/>`).join('') + `<circle r="${n1(5 * s)}" fill="#ffe27a" stroke-width="2"/>`;
    else if (k === 1) f += `<path d="M0 ${n1(4 * s)}c${n1(-14 * s)} 0 ${n1(-14 * s)} ${n1(-20 * s)} ${n1(-8 * s)} ${n1(-22 * s)}l${n1(8 * s)} ${n1(6 * s)}l${n1(8 * s)} ${n1(-6 * s)}c${n1(6 * s)} ${n1(2 * s)} ${n1(6 * s)} ${n1(22 * s)} ${n1(-8 * s)} ${n1(22 * s)}Z" fill="${c}" stroke-width="2"/>`;
    else f += `<circle r="${n1(10 * s)}" fill="${c}" stroke-width="2"/><circle r="${n1(5 * s)}" fill="#fffdf7" stroke-width="1.5"/>`;
    items.push([y, `<g transform="translate(${n1(x)} ${n1(y)})">${f}</g>`]);
  }
  items.sort((a, b) => a[0] - b[0]);
  h += items.map((x) => x[1]).join('');
  for (let i = 0; i < 7; i++) {
    const x = r.range(30, 570), y = r.range(60, 560), c = r.pick(PASTEL);
    h += `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${r.int(60) - 30})"><path d="M0 0c-14-16-26-4-18 6c-10 6 0 16 18-6ZM0 0c14-16 26-4 18 6c10 6 0 16-18-6Z" fill="${c}" stroke-width="2"/><path d="M0-8v14" fill="none" stroke-width="3"/></g>`;
  }
  h += '</g>';
  h += penguin(r, r.range(80, 420), r.range(300, 430), 110, 'love');
  return h;
}

// ===== 5. 太空 =====
function space(r: R): string {
  let h = `<defs><radialGradient id="pz-a" cx="${r.range(0.2, 0.8).toFixed(2)}" cy="${r.range(0.2, 0.8).toFixed(2)}" r="0.9"><stop offset="0" stop-color="#4b3a8a"/><stop offset="1" stop-color="#141236"/></radialGradient>`;
  for (let i = 0; i < 3; i++) h += `<radialGradient id="pz-n${i}"><stop offset="0" stop-color="${r.pick(['#ff9ac2', '#7fe0d8', '#c3b2ea', '#ffd9a8'])}" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;
  h += `</defs><rect width="600" height="600" fill="url(#pz-a)"/>`;
  for (let i = 0; i < 3; i++) h += `<ellipse cx="${n1(r.range(80, 520))}" cy="${n1(r.range(80, 520))}" rx="${n1(r.range(120, 220))}" ry="${n1(r.range(70, 150))}" fill="url(#pz-n${i})" transform="rotate(${r.int(180)} 300 300)"/>`;
  for (let i = 0; i < 160; i++) h += `<circle cx="${n1(r.range(0, 600))}" cy="${n1(r.range(0, 600))}" r="${n1(r.range(0.6, 2.2))}" fill="#fff6d8"/>`;
  h += `<g ${INK}>`;
  for (let i = 0; i < 12; i++) h += star5(r.range(0, 600), r.range(0, 600), r.range(0.7, 1.4), '#ffe9a8');
  for (let i = 0; i < 6; i++) {
    const x = r.range(40, 560), y = r.range(40, 560), rad = r.range(24, 70), c = r.pick(PASTEL), c2 = r.pick(PASTEL);
    h += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(rad)}" fill="${c}"/>`;
    h += `<path d="M${n1(x - rad * 0.9)} ${n1(y - rad * 0.2)}q${n1(rad * 0.9)} ${n1(rad * 0.3)} ${n1(rad * 1.8)} 0M${n1(x - rad * 0.8)} ${n1(y + rad * 0.35)}q${n1(rad * 0.8)} ${n1(rad * 0.25)} ${n1(rad * 1.6)} 0" fill="none" stroke="${c2}" stroke-width="${n1(rad / 6)}"/>`;
    if (r.f() < 0.45) h += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rad * 1.7)}" ry="${n1(rad * 0.4)}" fill="none" stroke="#ffe9a8" stroke-width="5" transform="rotate(${r.int(50) - 25} ${n1(x)} ${n1(y)})"/>`;
  }
  const rx = r.range(120, 420), ry = r.range(150, 380);
  h += `<g transform="translate(${n1(rx)} ${n1(ry)}) rotate(${r.int(60) - 30})"><path d="M-12 40q-6 22 12 40q18-18 12-40Z" fill="#ffab9e"/><path d="M-26 0q0-50 26-80q26 30 26 80v40h-52Z" fill="#fffdf7"/><circle cy="-20" r="12" fill="#8ccff0"/><path d="M-26 10l-16 34h16ZM26 10l16 34h-16Z" fill="#f08a7a"/></g>`;
  h += '</g>';
  h += penguin(r, rx - 24, ry - 52, 48, 'cheer');
  return h;
}

// ===== 6. 甜點 =====
function sweets(r: R): string {
  const a = r.pick(['#ffd6dc', '#d6f0ff', '#e4f7d8', '#fff0c2']);
  let h = `<defs><pattern id="pz-a" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="#fffdf7"/><rect width="25" height="25" fill="${a}"/><rect x="25" y="25" width="25" height="25" fill="${a}"/></pattern></defs><rect width="600" height="600" fill="url(#pz-a)"/><g ${INK}>`;
  const ITEMS = [
    (c: string) => `<path d="M-24 0h48l-6 30h-36Z" fill="#f2d08a"/><path d="M-16 0v30M0 0v30M16 0v30" fill="none" stroke-width="2"/><path d="M-28 2q-6-24 28-30q34 6 28 30Z" fill="${c}"/><circle cy="-32" r="7" fill="#f08a7a"/>`,
    (c: string) => `<circle r="28" fill="#f2c78a"/><circle r="26" fill="${c}"/><circle r="10" fill="#fffdf7"/><path d="M-14-14l4 3M10-18l2 4M16 8l-4 2M-18 8l4-2M2 18l-1-4" fill="none" stroke="#fffdf7" stroke-width="3"/>`,
    (c: string) => `<ellipse cy="-10" rx="24" ry="11" fill="${c}"/><rect x="-22" y="-6" width="44" height="10" rx="5" fill="#fffdf7"/><ellipse cy="10" rx="24" ry="11" fill="${c}"/>`,
    (c: string) => `<circle r="26" fill="#e9c08a"/><circle cx="-10" cy="-8" r="4" fill="#7a5238" stroke="none"/><circle cx="10" cy="-2" r="4" fill="#7a5238" stroke="none"/><circle cx="-2" cy="12" r="4" fill="#7a5238" stroke="none"/><circle cx="12" cy="14" r="3" fill="${c}" stroke="none"/>`,
    (c: string) => `<path d="M-10 0l-16-10v20ZM10 0l16-10v20Z" fill="${c}"/><circle r="12" fill="${c}"/><path d="M-6-6q6 6 0 12M2-8q6 8 0 16" fill="none" stroke="#fffdf7" stroke-width="2.5"/>`,
    (c: string) => `<path d="M-30 20l30-48l30 48Z" fill="#fff0c2"/><path d="M-30 20l30-48l30 48" fill="none"/><path d="M-22 8h44M-14-6h28" fill="none" stroke="${c}" stroke-width="5"/><circle cy="-30" r="6" fill="#f08a7a"/>`,
    (c: string) => `<path d="M-4 30l-14-60h36l-14 60Z" fill="#fffdf7"/><circle cy="-36" r="18" fill="${c}"/><circle cx="-8" cy="-50" r="12" fill="${r.pick(PASTEL)}"/>`,
  ];
  for (let i = 0; i < 40; i++) {
    const x = r.range(20, 580), y = r.range(20, 580);
    h += `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${r.int(70) - 35}) scale(${n1(r.range(0.75, 1.3))})">${r.pick(ITEMS)(r.pick(PASTEL))}</g>`;
  }
  for (let i = 0; i < 60; i++) h += `<path d="M${n1(r.range(0, 600))} ${n1(r.range(0, 600))}l${n1(r.range(-6, 6))} ${n1(r.range(4, 8))}" stroke="${r.pick(PASTEL)}" stroke-width="4" fill="none"/>`;
  h += '</g>';
  return h;
}

// ===== 7. 彩繪玻璃（三角形馬賽克，顏色慢慢漸變） =====
function mosaic(r: R): string {
  const n = 10, s = 60;
  const hue0 = r.range(0, 360), hs = r.range(16, 34), vs = r.range(10, 26);
  const col = (x: number, y: number): string => {
    const hue = (hue0 + x * hs * 0.1 * n / 3 + y * vs * 0.1 * n / 3 + r.range(-14, 14) + 360) % 360;
    return `hsl(${hue.toFixed(0)} ${(55 + r.range(-10, 15)).toFixed(0)}% ${(72 + r.range(-10, 10)).toFixed(0)}%)`;
  };
  let h = `<rect width="600" height="600" fill="#fffdf7"/><g stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round">`;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const x0 = x * s, y0 = y * s, x1 = x0 + s, y1 = y0 + s;
    if (r.f() < 0.5) {
      h += `<path d="M${x0} ${y0}H${x1}V${y1}Z" fill="${col(x + 0.6, y)}"/><path d="M${x0} ${y0}V${y1}H${x1}Z" fill="${col(x, y + 0.6)}"/>`;
    } else {
      h += `<path d="M${x1} ${y0}H${x0}V${y1}Z" fill="${col(x, y)}"/><path d="M${x1} ${y0}V${y1}H${x0}Z" fill="${col(x + 0.6, y + 0.6)}"/>`;
    }
  }
  const cx = r.range(180, 420), cy = r.range(180, 420);
  h += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r.range(70, 110))}" fill="none" stroke-width="7"/>`;
  for (let k = 0; k < 8; k++) h += star5(r.range(30, 570), r.range(30, 570), r.range(1.2, 2.2), '#fffdf7');
  h += '</g>';
  return h;
}

// ===== 8. 熱氣球峽谷 =====
function balloons(r: R): string {
  let h = `<defs>${grad('pz-a', '#bfe6f5', '#ffd9c2')}</defs><rect width="600" height="600" fill="url(#pz-a)"/><g ${INK}>`;
  h += `<circle cx="${n1(r.range(80, 520))}" cy="${n1(r.range(260, 330))}" r="46" fill="#ffe27a"/>`;
  const layers = [['#c3b2ea', 300], ['#a592d0', 360], ['#8570b5', 420]] as const;
  for (const [c, base] of layers) {
    let d = `M-10 ${base}`;
    for (let x = 0; x <= 620; x += 60) d += `L${x} ${n1(base - r.range(0, 110))}`;
    h += `<path d="${d}V610H-10Z" fill="${c}"/>`;
  }
  for (let y = 470; y < 600; y += 26) {
    let x = -10;
    while (x < 610) {
      const w = r.range(50, 130);
      h += `<path d="M${n1(x)} ${y}h${n1(w)}l${n1(r.range(-8, 8))} 30h-${n1(w)}Z" fill="${r.pick(['#cfeedd', '#ffe9a8', '#9fdcb8', '#ffd9c2', '#f2d08a'])}" stroke-width="2"/>`;
      x += w;
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = r.range(40, 560), y = r.range(40, 380), s = r.range(0.55, 1.2), a = r.pick(PASTEL), b = r.pick(PASTEL);
    h += `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s)})"><path d="M-12 42l-6-14M12 42l6-14" fill="none" stroke-width="2"/><rect x="-12" y="42" width="24" height="16" rx="3" fill="#e9c08a"/>
      <path d="M0 34c-30-10-40-36-40-56c0-24 18-40 40-40s40 16 40 40c0 20-10 46-40 56Z" fill="${a}"/>
      <path d="M0 34c-14-12-18-36-18-56c0-24 8-40 18-40s18 16 18 40c0 20-4 44-18 56Z" fill="${b}"/><path d="M0-62v96" fill="none" stroke-width="2"/></g>`;
  }
  h += '</g>';
  return h;
}

// ===== 9. 秋天森林 =====
function forest(r: R): string {
  let h = `<defs>${grad('pz-a', '#fff3cf', '#ffc9a0')}</defs><rect width="600" height="600" fill="url(#pz-a)"/><g ${INK}>`;
  const LEAF = ['#f4a860', '#f08a7a', '#f2cb5c', '#e8786e', '#d98c42', '#ffd45c'];
  for (const [base, s, cnt] of [[330, 0.7, 9], [440, 0.95, 7], [560, 1.25, 5]] as const) {
    h += `<path d="M-10 ${base}Q300 ${base - 30} 610 ${base}V610H-10Z" fill="${base === 560 ? '#e9c08a' : base === 440 ? '#f2d08a' : '#f6deb0'}"/>`;
    for (let i = 0; i < cnt; i++) {
      const x = r.range(0, 600), c = r.pick(LEAF);
      h += `<g transform="translate(${n1(x)} ${base}) scale(${n1(s * r.range(0.85, 1.15))})"><path d="M-6 0v-70h12V0Z" fill="#a9774e"/>`;
      for (let k = 0; k < 6; k++) h += `<circle cx="${n1(r.range(-40, 40))}" cy="${n1(r.range(-140, -70))}" r="${n1(r.range(22, 34))}" fill="${k % 2 ? c : r.pick(LEAF)}"/>`;
      h += `</g>`;
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = r.range(20, 580), y = r.range(470, 590), c = r.pick(['#f08a7a', '#e8a0b8', '#f4a860']);
    h += `<g transform="translate(${n1(x)} ${n1(y)})"><path d="M-6 0v-14h12V0Z" fill="#fffdf7"/><path d="M-18-12q0-18 18-18t18 18Z" fill="${c}"/><circle cx="-6" cy="-20" r="3" fill="#fffdf7" stroke-width="1.5"/><circle cx="7" cy="-18" r="2.5" fill="#fffdf7" stroke-width="1.5"/></g>`;
  }
  for (let i = 0; i < 55; i++) {
    h += `<path transform="translate(${n1(r.range(0, 600))} ${n1(r.range(0, 600))}) rotate(${r.int(360)})" d="M0-9q9 0 0 18q-9-18 0-18Z" fill="${r.pick(LEAF)}" stroke-width="2"/>`;
  }
  h += '</g>';
  h += penguin(r, r.range(80, 440), r.range(400, 460), 100, 'book');
  return h;
}

// ===== 10. 極光雪山 =====
function aurora(r: R): string {
  let h = `<defs>${grad('pz-a', '#0f2a44', '#3a6f8a')}`;
  for (let i = 0; i < 3; i++) h += grad(`pz-g${i}`, ['#7fe0b8', '#c3b2ea', '#8ccff0'][i], 'rgba(255,255,255,0)');
  h += `</defs><rect width="600" height="600" fill="url(#pz-a)"/>`;
  for (let i = 0; i < 110; i++) h += `<circle cx="${n1(r.range(0, 600))}" cy="${n1(r.range(0, 360))}" r="${n1(r.range(0.6, 2))}" fill="#fff6d8"/>`;
  for (let i = 0; i < 4; i++) {
    const y = r.range(50, 220);
    h += `<path d="M-20 ${n1(y)}C150 ${n1(y - r.range(40, 120))} 300 ${n1(y + r.range(20, 100))} 620 ${n1(y - r.range(0, 80))}V${n1(y + 90)}C300 ${n1(y + 140)} 150 ${n1(y + 30)} -20 ${n1(y + 110)}Z" fill="url(#pz-g${i % 3})" opacity=".65"/>`;
  }
  h += `<g ${INK}>`;
  for (const [base, c] of [[380, '#cfe0f0'], [450, '#e6f4fb']] as const) {
    let d = `M-10 ${base}`;
    for (let x = 0; x <= 620; x += r.range(80, 140)) { d += `L${n1(x + 40)} ${n1(base - r.range(80, 200))}L${n1(x + 80)} ${n1(base - r.range(0, 30))}`; }
    h += `<path d="${d}V610H-10Z" fill="${c}"/>`;
  }
  h += `<path d="M-10 500Q300 470 610 500V610H-10Z" fill="#fffdf7"/>`;
  for (let i = 0; i < 12; i++) {
    const x = r.range(0, 600), y = r.range(430, 590), s = r.range(0.6, 1.2);
    h += `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s)})"><path d="M0-60l20 30h-10l16 24h-52l16-24h-10Z" fill="#3f7a6a"/><path d="M-8-44l8-14l8 14Z" fill="#fffdf7" stroke-width="2"/><path d="M0-6v10" fill="none" stroke-width="5"/></g>`;
  }
  h += `<g transform="translate(${n1(r.range(90, 510))} 570)"><path d="M-50 20q0-60 50-60t50 60Z" fill="#fffdf7"/><path d="M-44-6h88M-22-32v26M18-34v28" fill="none" stroke-width="2"/><path d="M-15 20q0-24 15-24t15 24Z" fill="#ffe27a"/></g>`;
  h += '</g>';
  for (let i = 0; i < 3; i++) h += penguin(r, r.range(20, 500), r.range(470, 500), r.range(60, 85));
  return h;
}

const STYLES = [snowland, ocean, city, garden, space, sweets, mosaic, balloons, forest, aurora];

/** 回傳 600×600 畫布裡的 SVG 內容（不含外層 <svg>） */
export function pictureSvg(seed: number): string {
  // 連續關卡（種子差 1）風格一定不同；不同難度同關號也錯開
  const style = STYLES[(seed * 7 + Math.floor(seed / 1000) * 3) % STYLES.length];
  return style(mk(seed));
}
