// 原創 Q 版企鵝（inline SVG）。同一副身體，以配件、動作、表情與顏色區分。
const LINE = 'stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const THIN = 'stroke="#4a3a2e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

export type PenguinId = string;
export type Kind =
  | 'chef' | 'scarf' | 'reader' | 'sleepy' | 'flag' | 'cocoa'
  | 'beanie' | 'bow' | 'crown' | 'shades' | 'phones' | 'party'
  | 'plain' | 'sheriff' | 'friend';
type Eyes = 'open' | 'closed' | 'happy' | 'wow' | 'wink';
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

// 動作：一般企鵝與警長共用名稱；salute／magnifier／whistle 只有警長有
export type Pose = 'stand' | 'wave' | 'cheer' | 'wow' | 'wink' | 'salute' | 'magnifier' | 'whistle';
export const SHERIFF_POSES: Pose[] = ['wave', 'salute', 'cheer', 'magnifier', 'whistle', 'wink', 'wow'];
export const GENERIC_POSES: Pose[] = ['stand', 'wave', 'cheer', 'wow', 'wink'];

const feet = `<ellipse cx="29" cy="83" rx="9" ry="5" fill="#ffb84d"/><ellipse cx="51" cy="83" rx="9" ry="5" fill="#ffb84d"/>`;

const body = (c: Col) => `<path d="M40 12c20 0 32 16 32 40 0 19-13 31-32 31S8 71 8 52C8 28 20 12 40 12Z" fill="${c.b}"/>
  <ellipse cx="40" cy="60" rx="19" ry="19" fill="#fffdf7" stroke-width="2"/>`;

const FL_DOWN = 'M11 48q-9 11-4 24q9-3 11-17Z';
const FR_DOWN = 'M69 48q9 11 4 24q-9-3-11-17Z';
const FL_UP = 'M11 46q-10-6-8-20q8 1 14 11Z';
const FR_UP = 'M69 46q10-6 8-20q-8 1-14 11Z';
const FL_OUT = 'M11 50q-10-2-9 10q6 3 12-4Z';
const FR_OUT = 'M69 50q10-2 9 10q-6 3-12-4Z';

const WAVE_LINES = `<path d="M81 20q4 2 3 7M80 12q7 3 5 12" fill="none" ${THIN}/>`;
const STARS = `<path d="M-2 14l2 5l5 1l-4 3l1 5l-4-3l-4 3l1-5l-4-3l5-1Z" fill="#ffe9a8" ${THIN}/><path d="M82 8l2 4l4 1l-3 3l1 4l-4-2l-4 2l1-4l-3-3l4-1Z" fill="#ffe9a8" ${THIN}/>`;
const BANG = `<path d="M78 4v9M78 17v1M2 4v9M2 17v1" fill="none" stroke="#4a3a2e" stroke-width="3.5" stroke-linecap="round"/>`;
const HEART = `<path d="M74 24C66 19 66 11 71 11c2 0 3 1 3 3c0-2 1-3 3-3c5 0 5 8-3 13Z" fill="#ff9aa8" stroke-width="2"/>`;

/** 一對眼睛。h＝閉眼弧線的半寬 */
const eyeSet = (kind: Eyes, lx: number, rx: number, y: number, h: number): string => {
  const dot = (x: number, r: number) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#4a3a2e" stroke="none"/><circle cx="${x + 1.2}" cy="${y - 1.2}" r="${(r * 0.32).toFixed(1)}" fill="#fff" stroke="none"/>`;
  const closed = (x: number) => `<path d="M${x - h} ${y}q${h} ${h * 0.75} ${2 * h} 0" fill="none" ${THIN}/>`;
  const happy = (x: number) => `<path d="M${x - h} ${y + 2}q${h} ${-h * 1.5} ${2 * h} 0" fill="none" ${THIN}/>`;
  if (kind === 'closed') return closed(lx) + closed(rx);
  if (kind === 'happy') return happy(lx) + happy(rx);
  if (kind === 'wow') return dot(lx, 4.6) + dot(rx, 4.6);
  if (kind === 'wink') return dot(lx, 3.4) + closed(rx);
  return dot(lx, 3.4) + dot(rx, 3.4);
};

const face = (kind: Eyes) => {
  const y = 38;
  const open = kind === 'happy' || kind === 'wow';
  const beak = open
    ? `<path d="M35 ${y + 6}q5-3 10 0q-1 9-5 9t-5-9Z" fill="#ffb84d" stroke-width="2"/><ellipse cx="40" cy="${y + 12}" rx="2.4" ry="2" fill="#e8787f" stroke="none"/>`
    : `<path d="M35 ${y + 6}q5-3 10 0q-5 8-10 0Z" fill="#ffb84d" stroke-width="2"/>`;
  return `${eyeSet(kind, 30, 50, y, 4)}
    <ellipse cx="22" cy="${y + 8}" rx="5" ry="3.4" fill="#ffc2c7" stroke="none"/><ellipse cx="58" cy="${y + 8}" rx="5" ry="3.4" fill="#ffc2c7" stroke="none"/>
    ${beak}`;
};

interface Arms { l: string; r: string; eye?: Eyes; extra: string }
const ARMS: Record<string, Arms> = {
  stand: { l: FL_DOWN, r: FR_DOWN, extra: '' },
  wave: { l: FL_DOWN, r: FR_UP, extra: WAVE_LINES },
  cheer: { l: FL_UP, r: FR_UP, eye: 'happy', extra: STARS },
  wow: { l: FL_OUT, r: FR_OUT, eye: 'wow', extra: BANG },
  wink: { l: FL_DOWN, r: FR_DOWN, eye: 'wink', extra: HEART },
};

// hold：握住物品的短翅膀＋小手，畫在物品上層；lock：固定表情與動作（例如睡覺）
interface Parts { front: string; eye?: Eyes; hold?: string; lock?: boolean }
const penguin = (c: Col, p: Parts, pose: Pose): string => {
  const a = p.lock ? ARMS.stand : (ARMS[pose] ?? ARMS.stand);
  const eye = p.lock ? p.eye ?? 'open' : a.eye ?? p.eye ?? 'open';
  const arms = p.hold ? '' : `<path d="${a.l}" fill="${c.d}"/><path d="${a.r}" fill="${c.d}"/>`;
  const extra = p.hold || p.lock ? '' : a.extra;
  return `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>${feet}${arms}${body(c)}${face(eye)}${p.front}${p.hold ?? ''}${extra}</g></svg>`;
};

// 短短的翅膀＋小手，貼在物品邊緣
const stubL = (c: Col, hx: number, hy: number) =>
  `<path d="M10 50q-5 8 0 15q4 3 9 0q-1-7-3-14Z" fill="${c.d}"/><ellipse cx="${hx}" cy="${hy}" rx="5" ry="4.2" fill="${c.d}"/>`;
const stubR = (c: Col, hx: number, hy: number) =>
  `<path d="M70 50q5 8 0 15q-4 3-9 0q1-7 3-14Z" fill="${c.d}"/><ellipse cx="${hx}" cy="${hy}" rx="5" ry="4.2" fill="${c.d}"/>`;

// 配件顏色（避開與身體同色）
const ACC = ['#f08a7a', '#7fc8a4', '#f2cb5c', '#a592d0', '#5fb8c8', '#e8a0b8'];
const accent = (i: number): string => ACC[(i + 3) % ACC.length];

type SupportKind = Exclude<Kind, 'sheriff' | 'friend'>;
const BUILDERS: Record<SupportKind, { name: string; make: (c: Col, i: number) => Parts }> = {
  plain: { name: '企鵝', make: () => ({ front: '' }) },
  chef: {
    name: '廚師企鵝',
    make: () => ({
      front: `<path d="M24 20V12C14 10 14 -4 26 -3c4-6 24-6 28 0 12-1 12 13 2 15v8q-16-4-32 0Z" fill="#fff" stroke-width="3"/>
       <path d="M30 18v-8M40 18V8M50 18v-8" fill="none" ${THIN}/>`,
    }),
  },
  scarf: {
    name: '圍巾企鵝',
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
    make: (_c, i) => ({
      front: `<path d="M17 25Q17 2 40 2Q63 2 63 25Z" fill="${accent(i)}"/>
       <path d="M30 6v14M40 3v17M50 6v14" fill="none" stroke="#fffdf7" stroke-width="2"/>
       <path d="M14 27q26-9 52 0v-6q-26-9-52 0Z" fill="#fffdf7"/>
       <circle cx="40" cy="0" r="6" fill="#fffdf7"/>`,
    }),
  },
  bow: {
    name: '蝴蝶結企鵝',
    make: (_c, i) => ({
      eye: 'happy',
      front: `<path d="M52 17l11-8q4 4 1 11Z" fill="${accent(i)}"/><path d="M52 17l11 8q4-5 1-11Z" fill="${accent(i)}"/>
       <circle cx="52" cy="17" r="4" fill="#fffdf7" stroke-width="2"/>`,
    }),
  },
  crown: {
    name: '皇冠企鵝',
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
    make: (_c, i) => ({
      eye: 'happy',
      front: `<path d="M27 22L40 -9L53 22Q40 27 27 22Z" fill="${accent(i)}"/>
       <path d="M33 11l14 4M30 18l20 5" fill="none" stroke="#fffdf7" stroke-width="2.5"/>
       <circle cx="40" cy="-10" r="4.5" fill="#ffd45c"/>`,
    }),
  },
};

export const SUPPORT_KINDS = (Object.keys(BUILDERS) as SupportKind[]).filter((k) => k !== 'plain');

// 警長企鵝：白臉、黃嘴黃腳、牛仔帽、警長星星（藍色與黑色限定）
export const FRIEND_KINDS: SupportKind[] = ['chef', 'scarf', 'beanie', 'bow', 'crown', 'shades', 'phones', 'party'];

interface SheriffOpts { hat?: boolean; star?: boolean; front?: string }
export function sheriffSvg(c: string, pose: Pose = 'stand', o: SheriffOpts = {}): string {
  const { hat = true, star = true, front = '' } = o;
  let fl = FL_DOWN;
  let fr = FR_DOWN;
  let eye: Eyes = 'open';
  let before = '';
  let after = '';
  if (pose === 'wave') {
    fr = FR_UP;
    before = WAVE_LINES;
  } else if (pose === 'salute') {
    fr = 'M66 48q9-8 1-22q-9 3-7 12Z';
  } else if (pose === 'cheer') {
    fl = FL_UP;
    fr = FR_UP;
    eye = 'happy';
    before = STARS;
  } else if (pose === 'wow') {
    fl = FL_OUT;
    fr = FR_OUT;
    eye = 'wow';
    before = BANG;
  } else if (pose === 'wink') {
    eye = 'wink';
    before = HEART;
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
  return `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>
    <ellipse cx="28" cy="83" rx="9" ry="5" fill="#f6ee8a"/><ellipse cx="52" cy="83" rx="9" ry="5" fill="#f6ee8a"/>
    <path d="${fl}" fill="${c}"/>${fr ? `<path d="${fr}" fill="${c}"/>` : ''}
    <path d="M40 12c20 0 32 16 32 40 0 19-13 31-32 31S8 71 8 52C8 28 20 12 40 12Z" fill="${c}"/>
    <ellipse cx="40" cy="64" rx="19" ry="17" fill="#f4f9fc" stroke-width="2"/>
    <ellipse cx="27" cy="44" rx="12" ry="13" fill="#f4f9fc" stroke="none"/><ellipse cx="53" cy="44" rx="12" ry="13" fill="#f4f9fc" stroke="none"/>
    ${eyeSet(eye, 27, 53, 40, 5)}
    <ellipse cx="21" cy="50" rx="4.5" ry="3" fill="#ffc2c7" stroke="none"/><ellipse cx="59" cy="50" rx="4.5" ry="3" fill="#ffc2c7" stroke="none"/>
    <ellipse cx="40" cy="49" rx="7.5" ry="${eye === 'wow' || eye === 'happy' ? 6.5 : 5.5}" fill="#f6ee8a" stroke-width="2"/>
    ${star ? `<path d="M54 58l2.06 5.17l5.54.33l-4.27 3.58l2.37 5.42l-4.7-3l-4.7 3l1.37-5.42l-5.06-3.33l5.5-.33Z" fill="#e8bf94" stroke="#a0524a" stroke-width="2"/>` : ''}
    ${hat ? `<path d="M26 20C26 4 36 0 43 1c8 1 14 8 14 19Z" fill="#c58a45"/>
    <path d="M13 22q5-8 14-6h26q9-2 14 6q-14 7-27 5q-14 2-27-5Z" fill="#c58a45"/>
    <path d="M27 17q13 3 26 0" fill="none" stroke-width="2"/>` : ''}
    ${front}${before}${after}
  </g></svg>`;
}

export const sheriffColor = (i: number): string => (i === 0 ? '#2f7fd0' : COLORS[i].b);

export const PENGUINS: Record<PenguinId, { name: string; svg: string; kind: Kind; color: number; acc?: SupportKind }> = {};
const friendFront = (k: SupportKind, i: number): string => BUILDERS[k].make(COLORS[i], i).front;
COLORS.forEach((c, i) => {
  if (HERO_COLORS.includes(i)) PENGUINS[`sheriff:${i}`] = { name: `${c.name}警長企鵝`, svg: sheriffSvg(sheriffColor(i)), kind: 'sheriff', color: i };
  for (const k of FRIEND_KINDS) {
    PENGUINS[`friend-${k}:${i}`] = { name: `${c.name}${BUILDERS[k].name}（警長款）`, svg: sheriffSvg(sheriffColor(i), 'stand', { hat: false, star: false, front: friendFront(k, i) }), kind: 'friend', color: i, acc: k };
  }
  for (const k of Object.keys(BUILDERS) as SupportKind[]) {
    PENGUINS[`${k}:${i}`] = { name: `${c.name}${BUILDERS[k].name}`, svg: penguin(c, BUILDERS[k].make(c, i), 'stand'), kind: k, color: i };
  }
});

/** 指定動作的 SVG */
export function poseSvg(id: PenguinId, pose: Pose): string {
  const p = PENGUINS[id];
  if (p.kind === 'sheriff') return sheriffSvg(sheriffColor(p.color), pose);
  if (p.kind === 'friend') return sheriffSvg(sheriffColor(p.color), pose, { hat: false, star: false, front: friendFront(p.acc!, p.color) });
  return penguin(COLORS[p.color], BUILDERS[p.kind as SupportKind].make(COLORS[p.color], p.color), pose);
}
export const isSheriff = (id: PenguinId): boolean => PENGUINS[id].kind === 'sheriff' || PENGUINS[id].kind === 'friend';
/** 依角色挑一個隨機動作 */
export const randomPoseFor = (id: PenguinId): Pose => {
  const list = isSheriff(id) ? SHERIFF_POSES : GENERIC_POSES;
  return list[Math.floor(Math.random() * list.length)];
};

export const PENGUIN_IDS = Object.keys(PENGUINS) as PenguinId[];
