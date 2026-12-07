// 原創 Q 版企鵝（inline SVG）。同一副身體，以配件、動作、表情、腮紅與顏色區分；另有側面（走路時用）。
const LINE = 'stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const THIN = 'stroke="#4a3a2e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

export type PenguinId = string;
export type Kind =
  | 'chef' | 'scarf' | 'reader' | 'sleepy' | 'flag' | 'cocoa'
  | 'beanie' | 'bow' | 'crown' | 'shades' | 'phones' | 'party'
  | 'flower' | 'straw' | 'wizard' | 'catears' | 'bowtie' | 'sprout'
  | 'plain' | 'sheriff' | 'friend';
type Eyes = 'open' | 'closed' | 'happy' | 'wow' | 'wink' | 'sad' | 'angry' | 'cry' | 'love' | 'dizzy';
interface Col { name: string; b: string; d: string }

// 身體顏色（b 身體、d 翅膀）
export const COLORS: Col[] = [
  { name: '藍色', b: '#5c7396', d: '#44587a' },
  { name: '粉紅', b: '#e8a0b8', d: '#cc7f9a' },
  { name: '薄荷', b: '#7fc8a4', d: '#5ea884' },
  { name: '紫色', b: '#a592d0', d: '#8570b5' },
  { name: '橘色', b: '#f4a860', d: '#d98c42' },
  { name: '湖水', b: '#5fb8c8', d: '#3f9aab' },
  { name: '紅色', b: '#e8786e', d: '#c95c52' },
  { name: '黃色', b: '#f2cb5c', d: '#d4ac3c' },
  { name: '灰色', b: '#9aa6b4', d: '#7a8696' },
  { name: '黑色', b: '#3b3d48', d: '#2a2c35' },
];

// 只有藍色與黑色有牛仔帽（警長）版本；它們也有其他配件版本
export const HERO_COLORS = [0, 9];

// 動作（含表情）：一般企鵝與警長共用；salute／magnifier／whistle 只有警長有；side＝側面站姿
export type Pose =
  | 'stand' | 'wave' | 'cheer' | 'wow' | 'wink' | 'sad' | 'angry' | 'cry' | 'love' | 'dizzy' | 'sleep' | 'jump' | 'dance'
  | 'salute' | 'magnifier' | 'whistle' | 'side';
export const GENERIC_POSES: Pose[] = ['wave', 'cheer', 'wow', 'wink', 'sad', 'angry', 'cry', 'love', 'dizzy', 'sleep', 'jump', 'dance'];
export const SHERIFF_POSES: Pose[] = [...GENERIC_POSES, 'salute', 'magnifier', 'whistle'];

// 手臂（翅膀）。「上舉」的手畫在身體前面，才不會被身體擋住
const FL_DOWN = 'M11 48q-9 11-4 24q9-3 11-17Z';
const FR_DOWN = 'M69 48q9 11 4 24q-9-3-11-17Z';
// 上舉的手往外張開，不貼著身體（避免與身體重疊成一塊）
const FL_UP = 'M10 56q-16-2-14-28q8-1 11 6q2 8 3 14Z';
const FR_UP = 'M70 56q16-2 14-28q-8-1-11 6q-2 8-3 14Z';
const FL_OUT = 'M11 50q-10-2-9 10q6 3 12-4Z';
const FR_OUT = 'M69 50q10-2 9 10q-6 3-12-4Z';
const FR_SALUTE = 'M67 57q13-10 1-31q-8 3-10 15Z';

const WAVE_LINES = `<path d="M81 20q4 2 3 7M80 12q7 3 5 12" fill="none" ${THIN}/>`;
const STARS = `<path d="M-2 14l2 5l5 1l-4 3l1 5l-4-3l-4 3l1-5l-4-3l5-1Z" fill="#ffe9a8" ${THIN}/><path d="M82 8l2 4l4 1l-3 3l1 4l-4-2l-4 2l1-4l-3-3l4-1Z" fill="#ffe9a8" ${THIN}/>`;
const BANG = `<path d="M78 4v9M78 17v1M2 4v9M2 17v1" fill="none" stroke="#4a3a2e" stroke-width="3.5" stroke-linecap="round"/>`;
const HEART = `<path d="M74 24C66 19 66 11 71 11c2 0 3 1 3 3c0-2 1-3 3-3c5 0 5 8-3 13Z" fill="#ff9aa8" stroke-width="2"/>`;
const HEARTS = `${HEART}<path d="M6 22C-1 18 -1 11 3 11c2 0 3 1 3 3c0-2 1-3 3-3c4 0 4 7-3 11Z" fill="#ff9aa8" stroke-width="2"/>`;
const SWEAT = `<path d="M73 10q6 8 0 13q-6-5 0-13Z" fill="#bfe6f5" stroke-width="2"/>`;
const RAGE = `<path d="M64 3q5 0 5 5M76 3q-5 0-5 5M64 15q5 0 5-5M76 15q-5 0-5-5" fill="none" stroke="#e0523f" stroke-width="3"/>`;
const ZZZ = `<path d="M64 12h8l-8 8h8M75 -1h6l-6 6h6" fill="none" ${THIN}/>`;
const NOTE = `<path d="M75 20V4l8-3v15" fill="none" ${THIN}/><ellipse cx="71.5" cy="21" rx="4" ry="3" fill="#4a3a2e" stroke="none"/><ellipse cx="79.5" cy="17" rx="4" ry="3" fill="#4a3a2e" stroke="none"/>`;
const AIR = `<path d="M24 90v7M40 92v7M56 90v7" fill="none" ${THIN}/>`;

interface PoseDef { l: string; r: string; lf?: boolean; rf?: boolean; eye?: Eyes; extra: string; air?: boolean }
const POSES: Partial<Record<Pose, PoseDef>> = {
  stand: { l: FL_DOWN, r: FR_DOWN, extra: '' },
  wave: { l: FL_DOWN, r: FR_UP, rf: true, extra: WAVE_LINES },
  cheer: { l: FL_UP, r: FR_UP, lf: true, rf: true, eye: 'happy', extra: STARS },
  wow: { l: FL_OUT, r: FR_OUT, eye: 'wow', extra: BANG },
  wink: { l: FL_DOWN, r: FR_DOWN, eye: 'wink', extra: HEART },
  sad: { l: FL_DOWN, r: FR_DOWN, eye: 'sad', extra: SWEAT },
  angry: { l: FL_OUT, r: FR_OUT, eye: 'angry', extra: RAGE },
  cry: { l: FL_DOWN, r: FR_DOWN, eye: 'cry', extra: '' },
  love: { l: FL_DOWN, r: FR_DOWN, eye: 'love', extra: HEARTS },
  dizzy: { l: FL_OUT, r: FR_OUT, eye: 'dizzy', extra: STARS },
  sleep: { l: FL_DOWN, r: FR_DOWN, eye: 'closed', extra: ZZZ },
  jump: { l: FL_UP, r: FR_UP, lf: true, rf: true, eye: 'happy', extra: AIR, air: true },
  dance: { l: FL_UP, r: FR_DOWN, lf: true, eye: 'happy', extra: NOTE },
};

const feetSvg = (fill: string, a: number, b: number, up: boolean): string =>
  up
    ? `<ellipse cx="${a - 3}" cy="78" rx="9" ry="5" fill="${fill}"/><ellipse cx="${b + 3}" cy="78" rx="9" ry="5" fill="${fill}"/>`
    : `<ellipse cx="${a}" cy="83" rx="9" ry="5" fill="${fill}"/><ellipse cx="${b}" cy="83" rx="9" ry="5" fill="${fill}"/>`;

const BODY_PATH = 'M40 12c20 0 32 16 32 40 0 19-13 31-32 31S8 71 8 52C8 28 20 12 40 12Z';
const body = (c: Col) => `<path d="${BODY_PATH}" fill="${c.b}"/>
  <ellipse cx="40" cy="60" rx="19" ry="19" fill="#fffdf7" stroke-width="2"/>`;

/** 一對眼睛。h＝閉眼弧線的半寬 */
const eyeSet = (kind: Eyes, lx: number, rx: number, y: number, h: number): string => {
  const dot = (x: number, r: number) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#4a3a2e" stroke="none"/><circle cx="${x + 1.2}" cy="${y - 1.2}" r="${(r * 0.32).toFixed(1)}" fill="#fff" stroke="none"/>`;
  const closed = (x: number) => `<path d="M${x - h} ${y}q${h} ${h * 0.75} ${2 * h} 0" fill="none" ${THIN}/>`;
  const happy = (x: number) => `<path d="M${x - h} ${y + 2}q${h} ${-h * 1.5} ${2 * h} 0" fill="none" ${THIN}/>`;
  const heart = (x: number) => `<path d="M${x} ${y + 5}C${x - 10} ${y - 1} ${x - 4} ${y - 8} ${x} ${y - 3}C${x + 4} ${y - 8} ${x + 10} ${y - 1} ${x} ${y + 5}Z" fill="#ff6f91" stroke="none"/>`;
  const cross = (x: number) => `<path d="M${x - 3.2} ${y - 3.2}l6.4 6.4M${x + 3.2} ${y - 3.2}l-6.4 6.4" fill="none" ${THIN}/>`;
  const brows = (sad: boolean) => sad
    ? `<path d="M${lx - 5} ${y - 5}l9-4M${rx + 5} ${y - 5}l-9-4" fill="none" ${THIN}/>`
    : `<path d="M${lx - 5} ${y - 9}l9 4M${rx + 5} ${y - 9}l-9 4" fill="none" ${THIN}/>`;
  const tears = `<path d="M${lx - 2} ${y + 4}q-3 6-2 12M${rx + 2} ${y + 4}q3 6 2 12" fill="none" stroke="#8ccbe8" stroke-width="4"/>`;
  if (kind === 'closed') return closed(lx) + closed(rx);
  if (kind === 'happy') return happy(lx) + happy(rx);
  if (kind === 'wow') return dot(lx, 4.6) + dot(rx, 4.6);
  if (kind === 'wink') return dot(lx, 3.4) + closed(rx);
  if (kind === 'sad') return dot(lx, 3.4) + dot(rx, 3.4) + brows(true);
  if (kind === 'angry') return dot(lx, 3.2) + dot(rx, 3.2) + brows(false);
  if (kind === 'cry') return tears + dot(lx, 3.4) + dot(rx, 3.4) + brows(true);
  if (kind === 'love') return heart(lx) + heart(rx);
  if (kind === 'dizzy') return cross(lx) + cross(rx);
  return dot(lx, 3.4) + dot(rx, 3.4);
};

const OPEN_MOUTH: Eyes[] = ['happy', 'wow', 'cry', 'love'];
const BLUSH = '#ffc2c7';

const face = (kind: Eyes, blush: boolean) => {
  const y = 38;
  const beak = OPEN_MOUTH.includes(kind)
    ? `<path d="M35 ${y + 6}q5-3 10 0q-1 9-5 9t-5-9Z" fill="#ffb84d" stroke-width="2"/><ellipse cx="40" cy="${y + 12}" rx="2.4" ry="2" fill="#e8787f" stroke="none"/>`
    : `<path d="M35 ${y + 6}q5-3 10 0q-5 8-10 0Z" fill="#ffb84d" stroke-width="2"/>`;
  return `${eyeSet(kind, 30, 50, y, 4)}
    ${blush ? `<ellipse cx="22" cy="${y + 8}" rx="5" ry="3.4" fill="${BLUSH}" stroke="none"/><ellipse cx="58" cy="${y + 8}" rx="5" ry="3.4" fill="${BLUSH}" stroke="none"/>` : ''}
    ${beak}`;
};

// hold：握住物品的短翅膀＋小手，畫在物品上層；lock：固定表情與動作（例如睡覺）
interface Parts { front: string; eye?: Eyes; hold?: string; lock?: boolean }
const arm = (d: string, fill: string) => (d ? `<path d="${d}" fill="${fill}"/>` : '');
const penguin = (c: Col, p: Parts, pose: Pose, blush: boolean): string => {
  const a = (p.lock ? POSES.stand : POSES[pose] ?? POSES.stand)!;
  const eye = p.lock ? p.eye ?? 'open' : a.eye ?? p.eye ?? 'open';
  const noArms = !!p.hold;
  const back = noArms ? '' : (a.lf ? '' : arm(a.l, c.d)) + (a.rf ? '' : arm(a.r, c.d));
  const front = noArms ? '' : (a.lf ? arm(a.l, c.d) : '') + (a.rf ? arm(a.r, c.d) : '');
  const extra = p.hold || p.lock ? '' : a.extra;
  const up = !p.hold && !p.lock && !!a.air;
  return `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>${feetSvg('#ffb84d', 29, 51, up)}${back}${body(c)}${face(eye, blush)}${front}${p.front}${p.hold ?? ''}${extra}</g></svg>`;
};

// 側面（朝右）：走路時使用
interface SideOpts { b: string; d: string; belly: string; beak: string; feet: string; front: string; blush: boolean; extra?: string }
const sideSvg = (o: SideOpts): string => `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>
  <path d="M14 62q-14 2-12 14q11 1 19-8Z" fill="${o.d}"/>
  <ellipse cx="33" cy="83" rx="10" ry="5" fill="${o.feet}"/><ellipse cx="53" cy="83" rx="10" ry="5" fill="${o.feet}"/>
  <path d="${BODY_PATH}" fill="${o.b}"/>
  <ellipse cx="53" cy="60" rx="17" ry="20" fill="${o.belly}" stroke-width="2"/>
  <path d="M30 47q-11 11-4 27q13-2 14-18Z" fill="${o.d}"/>
  <circle cx="55" cy="34" r="3.6" fill="#4a3a2e" stroke="none"/><circle cx="56.3" cy="32.8" r="1.2" fill="#fff" stroke="none"/>
  ${o.blush ? `<ellipse cx="49" cy="44" rx="4.5" ry="3.2" fill="${BLUSH}" stroke="none"/>` : ''}
  <path d="M62 37q15 0 17 8q-9 5-17 3Z" fill="${o.beak}" stroke-width="2.5"/>
  ${o.extra ?? ''}${o.front}</g></svg>`;

// 短短的翅膀＋小手，貼在物品邊緣
const stubL = (c: Col, hx: number, hy: number) =>
  `<path d="M10 50q-5 8 0 15q4 3 9 0q-1-7-3-14Z" fill="${c.d}"/><ellipse cx="${hx}" cy="${hy}" rx="5" ry="4.2" fill="${c.d}"/>`;
const stubR = (c: Col, hx: number, hy: number) =>
  `<path d="M70 50q5 8 0 15q-4 3-9 0q1-7 3-14Z" fill="${c.d}"/><ellipse cx="${hx}" cy="${hy}" rx="5" ry="4.2" fill="${c.d}"/>`;

// 配件顏色（避開與身體同色）
const ACC = ['#f08a7a', '#7fc8a4', '#f2cb5c', '#a592d0', '#5fb8c8', '#e8a0b8'];
const accent = (i: number): string => ACC[(i + 3) % ACC.length];

type SupportKind = Exclude<Kind, 'sheriff' | 'friend'>;
const BUILDERS: Record<SupportKind, { name: string; side?: boolean; make: (c: Col, i: number) => Parts }> = {
  plain: { name: '企鵝', side: true, make: () => ({ front: '' }) },
  chef: {
    name: '廚師企鵝',
    side: true,
    make: () => ({
      front: `<path d="M24 20V12C14 10 14 -4 26 -3c4-6 24-6 28 0 12-1 12 13 2 15v8q-16-4-32 0Z" fill="#fff" stroke-width="3"/>
       <path d="M30 18v-8M40 18V8M50 18v-8" fill="none" ${THIN}/>`,
    }),
  },
  scarf: {
    name: '圍巾企鵝',
    side: true,
    make: (_c, i) => {
      const f = i === 6 ? '#cfeaf5' : '#f08a7a';
      return {
        front: `<path d="M14 54q26 12 52 0l-2 11q-24 10-48 0Z" fill="${f}"/>
       <path d="M52 62l6 22q6 2 8-2l-4-20Z" fill="${f}"/>
       <path d="M22 59v4M32 63v4M42 63v4M52 61v4" fill="none" stroke="#fff" stroke-width="2"/>`,
      };
    },
  },
  reader: {
    name: '讀書企鵝',
    make: (c) => ({
      front: `<circle cx="30" cy="38" r="8.5" fill="#fff" fill-opacity=".35" stroke-width="2.5"/><circle cx="50" cy="38" r="8.5" fill="#fff" fill-opacity=".35" stroke-width="2.5"/>
       <path d="M38.5 38h3M21.5 36l-6-3M58.5 36l6-3" fill="none" stroke-width="2.5"/>
       <path d="M18 64l22 4 22-4v18l-22 4-22-4Z" fill="#cfeedd"/>
       <path d="M40 68v18" fill="none" ${THIN}/>
       <path d="M26 71l10 2M26 76l10 2M44 73l10-2M44 78l10-2" fill="none" stroke-width="1.5"/>`,
      hold: stubL(c, 19, 70) + stubR(c, 61, 70),
    }),
  },
  sleepy: {
    name: '瞌睡企鵝',
    make: () => ({
      eye: 'closed',
      lock: true,
      front: `<path d="M20 22Q22 -2 52 2q14 2 18 18q-14-8-50 2Z" fill="#cfeaf5"/>
       <path d="M16 24q26-8 52 0" fill="none" stroke-width="5" stroke="#4a3a2e"/>
       <path d="M16 24q26-8 52 0" fill="none" stroke-width="2" stroke="#fffdf7"/>
       <circle cx="70" cy="20" r="6" fill="#fffdf7"/>
       <path d="M62 8h8l-8 7h8" fill="none" stroke-width="2"/>`,
    }),
  },
  flag: {
    name: '舉旗企鵝',
    make: (c) => ({
      eye: 'happy',
      front: '',
      hold: `<path d="${FL_DOWN}" fill="${c.d}"/><path d="M76 -6V36" fill="none" stroke-width="3"/>
       <path d="M76 -6l-24 7 24 8Z" fill="#ffb84d" stroke-width="3"/>
       <path d="M69 46q8-4 8-14q-7 2-13 8Z" fill="${c.d}"/>`,
    }),
  },
  cocoa: {
    name: '熱飲企鵝',
    make: (c) => ({
      eye: 'happy',
      front: `<path d="M24 60h26v14q0 9-13 9t-13-9Z" fill="#ffe9a8"/>
       <path d="M50 64q9 0 7 7q-2 4-8 3" fill="none" stroke-width="2.5"/>
       <path d="M29 59q-2-5 1-8M37 59q-2-6 1-10M45 59q-2-4 1-7" fill="none" stroke="#8a7566" stroke-width="2"/>`,
      hold: stubL(c, 25, 70) + stubR(c, 55, 68),
    }),
  },
  beanie: {
    name: '毛帽企鵝',
    side: true,
    make: (_c, i) => ({
      front: `<path d="M17 25Q17 2 40 2Q63 2 63 25Z" fill="${accent(i)}"/>
       <path d="M30 6v14M40 3v17M50 6v14" fill="none" stroke="#fffdf7" stroke-width="2"/>
       <path d="M14 27q26-9 52 0v-6q-26-9-52 0Z" fill="#fffdf7"/>
       <circle cx="40" cy="0" r="6" fill="#fffdf7"/>`,
    }),
  },
  bow: {
    name: '蝴蝶結企鵝',
    side: true,
    make: (_c, i) => ({
      eye: 'happy',
      front: `<path d="M52 17l11-8q4 4 1 11Z" fill="${accent(i)}"/><path d="M52 17l11 8q4-5 1-11Z" fill="${accent(i)}"/>
       <circle cx="52" cy="17" r="4" fill="#fffdf7" stroke-width="2"/>`,
    }),
  },
  crown: {
    name: '皇冠企鵝',
    side: true,
    make: () => ({
      front: `<path d="M24 22l-2-17l10 8l8-13l8 13l10-8l-2 17q-16 5-32 0Z" fill="#ffd45c"/>
       <circle cx="40" cy="17" r="2.6" fill="#e8786e" stroke-width="1.5"/><circle cx="29" cy="18" r="2" fill="#5fb8c8" stroke-width="1.5"/><circle cx="51" cy="18" r="2" fill="#7fc8a4" stroke-width="1.5"/>`,
    }),
  },
  shades: {
    name: '墨鏡企鵝',
    make: () => ({
      front: `<rect x="19" y="32" width="20" height="12" rx="5" fill="#2f2f38"/><rect x="41" y="32" width="20" height="12" rx="5" fill="#2f2f38"/>
       <path d="M39 36h2M19 35l-6-2M61 35l6-2" fill="none" stroke-width="2.5"/>
       <path d="M23 36h4M45 36h4" fill="none" stroke="#fff" stroke-width="1.8"/>`,
    }),
  },
  phones: {
    name: '耳機企鵝',
    make: (_c, i) => ({
      eye: 'happy',
      front: `<path d="M11 42Q11 8 40 8Q69 8 69 42" fill="none" stroke-width="8"/>
       <path d="M11 42Q11 8 40 8Q69 8 69 42" fill="none" stroke="${accent(i)}" stroke-width="4"/>
       <rect x="4" y="34" width="11" height="17" rx="5" fill="${accent(i)}"/><rect x="65" y="34" width="11" height="17" rx="5" fill="${accent(i)}"/>
       <path d="M60 -2q6-2 7 4M64 -8q9-2 10 8" fill="none" ${THIN}/>`,
    }),
  },
  party: {
    name: '派對企鵝',
    side: true,
    make: (_c, i) => ({
      eye: 'happy',
      front: `<path d="M27 22L40 -9L53 22Q40 27 27 22Z" fill="${accent(i)}"/>
       <path d="M33 11l14 4M30 18l20 5" fill="none" stroke="#fffdf7" stroke-width="2.5"/>
       <circle cx="40" cy="-10" r="4.5" fill="#ffd45c"/>`,
    }),
  },
  flower: {
    name: '花朵企鵝',
    side: true,
    make: (_c, i) => ({
      front: `<g fill="${accent(i)}" stroke-width="2"><circle cx="56" cy="9" r="4.6"/><circle cx="62" cy="14" r="4.6"/><circle cx="60" cy="21" r="4.6"/><circle cx="52" cy="21" r="4.6"/><circle cx="50" cy="14" r="4.6"/></g>
       <circle cx="56" cy="16" r="3.6" fill="#ffd45c" stroke-width="2"/>`,
    }),
  },
  straw: {
    name: '草帽企鵝',
    side: true,
    make: (_c, i) => ({
      front: `<ellipse cx="40" cy="21" rx="35" ry="8" fill="#f2d08a"/>
       <path d="M24 20Q24 -1 40 -1Q56 -1 56 20Q40 25 24 20Z" fill="#f2d08a"/>
       <path d="M24 15q16 5 32 0v5q-16 5-32 0Z" fill="${accent(i)}" stroke-width="2"/>`,
    }),
  },
  wizard: {
    name: '魔法帽企鵝',
    side: true,
    make: () => ({
      front: `<ellipse cx="40" cy="22" rx="31" ry="7" fill="#6f62a8"/>
       <path d="M26 21Q30 2 45 -17Q48 4 54 21Q40 26 26 21Z" fill="#8574c4"/>
       <path d="M33 12l1.6 3.2l3.4.5l-2.5 2.4l.6 3.4l-3.1-1.7l-3.1 1.7l.6-3.4l-2.5-2.4l3.4-.5Z" fill="#ffe9a8" stroke-width="1.5"/>
       <circle cx="46" cy="6" r="2" fill="#ffe9a8" stroke-width="1.5"/>`,
    }),
  },
  catears: {
    name: '貓耳企鵝',
    side: true,
    make: (c) => ({
      front: `<path d="M19 25L17 0L37 12Z" fill="${c.b}"/><path d="M61 25L63 0L43 12Z" fill="${c.b}"/>
       <path d="M22 17L21 7L30 12Z" fill="#ffc2c7" stroke="none"/><path d="M58 17L59 7L50 12Z" fill="#ffc2c7" stroke="none"/>`,
    }),
  },
  bowtie: {
    name: '領結企鵝',
    side: true,
    make: (_c, i) => ({
      front: `<path d="M40 63L26 55V71Z" fill="${accent(i)}"/><path d="M40 63L54 55V71Z" fill="${accent(i)}"/>
       <circle cx="40" cy="63" r="4" fill="#fffdf7" stroke-width="2"/>`,
    }),
  },
  sprout: {
    name: '發芽企鵝',
    side: true,
    make: () => ({
      front: `<path d="M40 14q-1-8 2-13" fill="none" stroke-width="3"/>
       <path d="M42 3q8-9 16-3q-3 10-16 3Z" fill="#7fc8a4"/><path d="M41 5q-7-9-15-4q3 10 15 4Z" fill="#9fdcb8"/>`,
    }),
  },
};

export const SUPPORT_KINDS = (Object.keys(BUILDERS) as SupportKind[]).filter((k) => k !== 'plain');

// 警長臉型的配件款（帽類與臉部以外的配件）
export const FRIEND_KINDS: SupportKind[] = ['chef', 'scarf', 'beanie', 'bow', 'crown', 'shades', 'phones', 'party', 'flower', 'straw', 'wizard', 'catears', 'bowtie', 'sprout'];

const SHERIFF_HAT = `<path d="M26 20C26 4 36 0 43 1c8 1 14 8 14 19Z" fill="#c58a45"/>
    <path d="M13 22q5-8 14-6h26q9-2 14 6q-14 7-27 5q-14 2-27-5Z" fill="#c58a45"/>
    <path d="M27 17q13 3 26 0" fill="none" stroke-width="2"/>`;
const SHERIFF_STAR = `<path d="M54 58l2.06 5.17l5.54.33l-4.27 3.58l2.37 5.42l-4.7-3l-4.7 3l1.37-5.42l-5.06-3.33l5.5-.33Z" fill="#e8bf94" stroke="#a0524a" stroke-width="2"/>`;

interface SheriffOpts { hat?: boolean; star?: boolean; front?: string; blush?: boolean }
export function sheriffSvg(c: string, pose: Pose = 'stand', o: SheriffOpts = {}): string {
  const { hat = true, star = true, front = '', blush = true } = o;
  if (pose === 'side') return sideSvg({ b: c, d: c, belly: '#f4f9fc', beak: '#f6ee8a', feet: '#f6ee8a', blush, front: `${star ? SHERIFF_STAR.replace('M54 58', 'M58 56') : ''}${hat ? SHERIFF_HAT : ''}${front}` });
  let d: PoseDef = POSES[pose] ?? POSES.stand!;
  let eye: Eyes = d.eye ?? 'open';
  let before = d.extra;
  let after = '';
  let fr = d.r;
  let rFront = !!d.rf;
  if (pose === 'salute') {
    fr = FR_SALUTE;
    rFront = true;
    d = { ...d, r: fr };
  } else if (pose === 'magnifier') {
    fr = '';
    before = `<path d="M72 59l-6 6" fill="none" stroke-width="4"/><circle cx="76" cy="52" r="9" fill="#cfeaf5" fill-opacity=".7"/><path d="M71 48q2-3 6-2" fill="none" stroke="#fff" stroke-width="2"/>`;
    after = `<path d="M69 48q9 7 0 17q-5 1-7-3q3-6 0-12Z" fill="${c}"/>`;
  } else if (pose === 'whistle') {
    eye = 'happy';
    fr = '';
    before = `<path d="M46 52h10q4 0 4 4t-4 4h-10Z" fill="#c9ced6" stroke-width="2.5"/><circle cx="52" cy="56" r="1.5" fill="#4a3a2e" stroke="none"/>`;
    after = `<path d="M69 48q4 6-4 10l-6 1q-1-3 2-5q3-1 4-6Z" fill="${c}"/>`;
  }
  const up = !!d.air;
  const back = (d.lf ? '' : arm(d.l, c)) + (rFront || !fr ? '' : arm(fr, c));
  const frontArms = (d.lf ? arm(d.l, c) : '') + (rFront ? arm(fr, c) : '');
  return `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>
    ${feetSvg('#f6ee8a', 28, 52, up)}
    ${back}
    <path d="${BODY_PATH}" fill="${c}"/>
    <ellipse cx="40" cy="64" rx="19" ry="17" fill="#f4f9fc" stroke-width="2"/>
    <ellipse cx="27" cy="44" rx="12" ry="13" fill="#f4f9fc" stroke="none"/><ellipse cx="53" cy="44" rx="12" ry="13" fill="#f4f9fc" stroke="none"/>
    ${eyeSet(eye, 27, 53, 40, 5)}
    ${blush ? `<ellipse cx="21" cy="50" rx="4.5" ry="3" fill="${BLUSH}" stroke="none"/><ellipse cx="59" cy="50" rx="4.5" ry="3" fill="${BLUSH}" stroke="none"/>` : ''}
    <ellipse cx="40" cy="49" rx="7.5" ry="${OPEN_MOUTH.includes(eye) ? 6.5 : 5.5}" fill="#f6ee8a" stroke-width="2"/>
    ${star ? SHERIFF_STAR : ''}
    ${hat ? SHERIFF_HAT : ''}
    ${front}${frontArms}${before}${after}
  </g></svg>`;
}

export const sheriffColor = (i: number): string => (i === 0 ? '#2f7fd0' : COLORS[i].b);

/** 同一隻企鵝固定有或沒有腮紅（約一半有） */
const blushOf = (id: PenguinId): boolean => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return (h >> 3) % 2 === 0;
};

export const PENGUINS: Record<PenguinId, { name: string; readonly svg: string; kind: Kind; color: number; acc?: SupportKind }> = {};
const friendFront = (k: SupportKind, i: number): string => BUILDERS[k].make(COLORS[i], i).front;
const add = (id: PenguinId, name: string, kind: Kind, color: number, acc?: SupportKind): void => {
  PENGUINS[id] = { name, kind, color, acc, get svg() { return poseSvg(id, 'stand'); } };
};
COLORS.forEach((c, i) => {
  if (HERO_COLORS.includes(i)) add(`sheriff:${i}`, `${c.name}警長企鵝`, 'sheriff', i);
  for (const k of FRIEND_KINDS) add(`friend-${k}:${i}`, `${c.name}${BUILDERS[k].name}（警長款）`, 'friend', i, k);
  for (const k of Object.keys(BUILDERS) as SupportKind[]) add(`${k}:${i}`, `${c.name}${BUILDERS[k].name}`, k, i);
});

/** 指定動作的 SVG（pose＝side 時為側面朝右；不支援側面的造型改回正面站姿） */
export function poseSvg(id: PenguinId, pose: Pose): string {
  const p = PENGUINS[id];
  const blush = blushOf(id);
  if (pose === 'side' && !canSide(id)) pose = 'stand';
  if (p.kind === 'sheriff') return sheriffSvg(sheriffColor(p.color), pose, { blush });
  if (p.kind === 'friend') return sheriffSvg(sheriffColor(p.color), pose, { hat: false, star: false, front: friendFront(p.acc!, p.color), blush });
  const c = COLORS[p.color];
  const parts = BUILDERS[p.kind as SupportKind].make(c, p.color);
  if (pose === 'side') return sideSvg({ b: c.b, d: c.d, belly: '#fffdf7', beak: '#ffb84d', feet: '#ffb84d', front: parts.front, blush });
  return penguin(c, parts, pose, blush);
}
export const isSheriff = (id: PenguinId): boolean => PENGUINS[id].kind === 'sheriff' || PENGUINS[id].kind === 'friend';
/** 有側面版本的造型（頭部配件、圍巾等；臉部配件與手持物不做側面） */
export const canSide = (id: PenguinId): boolean => {
  const p = PENGUINS[id];
  if (p.kind === 'sheriff') return true;
  if (p.kind === 'friend') return !!BUILDERS[p.acc!].side;
  return !!BUILDERS[p.kind as SupportKind].side;
};
/** 依角色挑一個隨機動作（含表情） */
export const randomPoseFor = (id: PenguinId): Pose => {
  const list = isSheriff(id) ? SHERIFF_POSES : GENERIC_POSES;
  return list[Math.floor(Math.random() * list.length)];
};

export const PENGUIN_IDS = Object.keys(PENGUINS) as PenguinId[];
