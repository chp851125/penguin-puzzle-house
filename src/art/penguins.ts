// 原創 Q 版企鵝（inline SVG）。同一副身體，以配件、動作與顏色區分。
const LINE = 'stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const THIN = 'stroke="#4a3a2e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

export type PenguinId = string;
export type Kind = 'chef' | 'scarf' | 'reader' | 'sleepy' | 'flag' | 'cocoa' | 'sheriff';
type Eyes = 'open' | 'closed' | 'happy';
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

const feet = `<ellipse cx="29" cy="83" rx="9" ry="5" fill="#ffb84d"/><ellipse cx="51" cy="83" rx="9" ry="5" fill="#ffb84d"/>`;
const flipperL = (c: Col) => `<path d="M11 48q-9 11-4 24q9-3 11-17Z" fill="${c.d}"/>`;
const flipperR = (c: Col) => `<path d="M69 48q9 11 4 24q-9-3-11-17Z" fill="${c.d}"/>`;

const body = (c: Col) => `<path d="M40 12c20 0 32 16 32 40 0 19-13 31-32 31S8 71 8 52C8 28 20 12 40 12Z" fill="${c.b}"/>
  <ellipse cx="40" cy="60" rx="19" ry="19" fill="#fffdf7" stroke-width="2"/>`;

const eyes = (kind: Eyes) => {
  const y = 38;
  const eye =
    kind === 'open'
      ? `<circle cx="30" cy="${y}" r="3.4" fill="#4a3a2e" stroke="none"/><circle cx="50" cy="${y}" r="3.4" fill="#4a3a2e" stroke="none"/>
         <circle cx="31.2" cy="${y - 1.2}" r="1.1" fill="#fff" stroke="none"/><circle cx="51.2" cy="${y - 1.2}" r="1.1" fill="#fff" stroke="none"/>`
      : kind === 'closed'
        ? `<path d="M26 ${y}q4 3 8 0M46 ${y}q4 3 8 0" fill="none" ${THIN}/>`
        : `<path d="M26 ${y + 2}q4-6 8 0M46 ${y + 2}q4-6 8 0" fill="none" ${THIN}/>`;
  return `${eye}
    <ellipse cx="22" cy="${y + 8}" rx="5" ry="3.4" fill="#ffc2c7" stroke="none"/><ellipse cx="58" cy="${y + 8}" rx="5" ry="3.4" fill="#ffc2c7" stroke="none"/>
    <path d="M35 ${y + 6}q5-3 10 0q-5 8-10 0Z" fill="#ffb84d" stroke-width="2"/>`;
};

interface Parts { front: string; kind?: Eyes; raised?: string; hold?: string }
// hold：握住物品的翅膀，畫在物品上層（手真的抓著東西）；raised：舉起的右翅膀
const penguin = (c: Col, p: Parts) =>
  `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>${feet}${p.hold ? '' : flipperL(c)}${p.hold || p.raised ? '' : flipperR(c)}${p.raised ?? ''}${body(c)}${eyes(p.kind ?? 'open')}${p.front}${p.hold ?? ''}</g></svg>`;

type SupportKind = Exclude<Kind, 'sheriff'>;
const BUILDERS: Record<SupportKind, { name: string; make: (c: Col, i: number) => Parts }> = {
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
      hold: `<path d="M12 48Q2 62 17 77Q25 76 23 69Q15 63 18 52Z" fill="${c.d}"/><path d="M68 48Q78 62 63 77Q55 76 57 69Q65 63 62 52Z" fill="${c.d}"/>`,
    }),
  },
  sleepy: {
    name: '瞌睡企鵝',
    make: () => ({
      kind: 'closed',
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
      kind: 'happy',
      front: '',
      hold: `${flipperL(c)}<path d="M76 -6V36" fill="none" stroke-width="3"/>
       <path d="M76 -6l-24 7 24 8Z" fill="#ffb84d" stroke-width="3"/>
       <path d="M69 46q10-6 9-20q-9 3-15 11Z" fill="${c.d}"/>`,
    }),
  },
  cocoa: {
    name: '熱飲企鵝',
    make: (c) => ({
      kind: 'happy',
      front: `<path d="M24 60h26v14q0 9-13 9t-13-9Z" fill="#ffe9a8"/>
       <path d="M50 64q9 0 7 7q-2 4-8 3" fill="none" stroke-width="2.5"/>
       <path d="M29 59q-2-5 1-8M37 59q-2-6 1-10M45 59q-2-4 1-7" fill="none" stroke="#8a7566" stroke-width="2"/>`,
      hold: `<path d="M12 48Q2 66 26 74Q30 70 27 67Q16 62 18 52Z" fill="${c.d}"/><path d="M68 48Q78 66 54 74Q50 70 53 67Q64 62 62 52Z" fill="${c.d}"/>`,
    }),
  },
};

export const SUPPORT_KINDS = Object.keys(BUILDERS) as SupportKind[];

// 警長企鵝：白臉、黃嘴黃腳、牛仔帽、警長星星；多種動作
export type SheriffPose = 'stand' | 'wave' | 'salute' | 'cheer' | 'magnifier' | 'whistle';
export const SHERIFF_POSES: SheriffPose[] = ['wave', 'salute', 'cheer', 'magnifier', 'whistle'];

const FL_DOWN = 'M11 48q-9 11-4 24q9-3 11-17Z';
const FR_DOWN = 'M69 48q9 11 4 24q-9-3-11-17Z';
const FL_UP = 'M11 46q-10-6-8-20q8 1 14 11Z';
const FR_UP = 'M69 46q10-6 8-20q-8 1-14 11Z';

export function sheriffSvg(c: string, pose: SheriffPose = 'stand'): string {
  let fl = FL_DOWN;
  let fr = FR_DOWN;
  let happy = false;
  let before = '';
  let after = '';
  if (pose === 'wave') {
    fr = FR_UP;
    before = `<path d="M81 20q4 2 3 7M80 12q7 3 5 12" fill="none" ${THIN}/>`;
  } else if (pose === 'salute') {
    fr = 'M66 48q10-10 0-27q-10 5-6 16Z';
  } else if (pose === 'cheer') {
    fl = FL_UP;
    fr = FR_UP;
    happy = true;
    before = `<path d="M-2 14l2 5l5 1l-4 3l1 5l-4-3l-4 3l1-5l-4-3l5-1Z" fill="#ffe9a8" ${THIN}/><path d="M82 8l2 4l4 1l-3 3l1 4l-4-2l-4 2l1-4l-3-3l4-1Z" fill="#ffe9a8" ${THIN}/>`;
  } else if (pose === 'magnifier') {
    fr = '';
    before = `<path d="M70 66l-9 9" fill="none" stroke-width="4"/><circle cx="75" cy="58" r="9" fill="#cfeaf5" fill-opacity=".7"/><path d="M70 54q2-3 6-2" fill="none" stroke="#fff" stroke-width="2"/>`;
    after = `<path d="M69 48q9 8-3 26q-7-1-7-7q6-6 3-14Z" fill="${c}"/>`;
  } else if (pose === 'whistle') {
    happy = true;
    fr = '';
    before = `<path d="M46 52h10q4 0 4 4t-4 4h-10Z" fill="#c9ced6" stroke-width="2.5"/><circle cx="52" cy="56" r="1.5" fill="#4a3a2e" stroke="none"/>`;
    after = `<path d="M69 48q3 7-5 11l-7 1q-2-4 3-6q4-1 5-7Z" fill="${c}"/>`;
  }
  const eyes = happy
    ? `<path d="M22 42q5-7 10 0M48 42q5-7 10 0" fill="none" ${THIN}/>`
    : `<circle cx="27" cy="40" r="3.4" fill="#4a3a2e" stroke="none"/><circle cx="53" cy="40" r="3.4" fill="#4a3a2e" stroke="none"/>
    <circle cx="28.2" cy="38.8" r="1.1" fill="#fff" stroke="none"/><circle cx="54.2" cy="38.8" r="1.1" fill="#fff" stroke="none"/>`;
  return `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>
    <ellipse cx="28" cy="83" rx="9" ry="5" fill="#f6ee8a"/><ellipse cx="52" cy="83" rx="9" ry="5" fill="#f6ee8a"/>
    <path d="${fl}" fill="${c}"/>${fr ? `<path d="${fr}" fill="${c}"/>` : ''}
    <path d="M40 12c20 0 32 16 32 40 0 19-13 31-32 31S8 71 8 52C8 28 20 12 40 12Z" fill="${c}"/>
    <ellipse cx="40" cy="64" rx="19" ry="17" fill="#f4f9fc" stroke-width="2"/>
    <ellipse cx="27" cy="44" rx="12" ry="13" fill="#f4f9fc" stroke="none"/><ellipse cx="53" cy="44" rx="12" ry="13" fill="#f4f9fc" stroke="none"/>
    ${eyes}
    <ellipse cx="21" cy="50" rx="4.5" ry="3" fill="#ffc2c7" stroke="none"/><ellipse cx="59" cy="50" rx="4.5" ry="3" fill="#ffc2c7" stroke="none"/>
    <ellipse cx="40" cy="49" rx="7.5" ry="5.5" fill="#f6ee8a" stroke-width="2"/>
    <path d="M54 58l2.06 5.17l5.54.33l-4.27 3.58l2.37 5.42l-4.7-3l-4.7 3l1.37-5.42l-5.06-3.33l5.5-.33Z" fill="#e8bf94" stroke="#a0524a" stroke-width="2"/>
    <path d="M26 20C26 4 36 0 43 1c8 1 14 8 14 19Z" fill="#c58a45"/>
    <path d="M13 22q5-8 14-6h26q9-2 14 6q-14 7-27 5q-14 2-27-5Z" fill="#c58a45"/>
    <path d="M27 17q13 3 26 0" fill="none" stroke-width="2"/>
    ${before}${after}
  </g></svg>`;
}

const sheriffColor = (i: number): string => (i === 0 ? '#2f7fd0' : COLORS[i].b);

export const PENGUINS: Record<PenguinId, { name: string; svg: string; kind: Kind; color: number }> = {};
COLORS.forEach((c, i) => {
  PENGUINS[`sheriff:${i}`] = { name: `${c.name}警長企鵝`, svg: sheriffSvg(sheriffColor(i)), kind: 'sheriff', color: i };
  for (const k of SUPPORT_KINDS) {
    PENGUINS[`${k}:${i}`] = { name: `${c.name}${BUILDERS[k].name}`, svg: penguin(c, BUILDERS[k].make(c, i)), kind: k, color: i };
  }
});

/** 警長指定動作的 SVG（非警長回傳原圖） */
export function poseSvg(id: PenguinId, pose: SheriffPose): string {
  const p = PENGUINS[id];
  return p.kind === 'sheriff' ? sheriffSvg(sheriffColor(p.color), pose) : p.svg;
}
export const isSheriff = (id: PenguinId): boolean => PENGUINS[id].kind === 'sheriff';

export const PENGUIN_IDS = Object.keys(PENGUINS) as PenguinId[];
