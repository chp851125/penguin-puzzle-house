// 原創 Q 版企鵝（inline SVG）。同一副身體，以配件與動作區分。
const LINE = 'stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const THIN = 'stroke="#4a3a2e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';

export type PenguinId = 'chef' | 'scarf' | 'reader' | 'sleepy' | 'flag' | 'cocoa' | 'sheriff' | 'sheriffBlack';

type Eyes = 'open' | 'closed' | 'happy';

const feet = `<ellipse cx="29" cy="83" rx="9" ry="5" fill="#ffb84d"/><ellipse cx="51" cy="83" rx="9" ry="5" fill="#ffb84d"/>`;

const flipperL = `<path d="M11 48q-9 11-4 24q9-3 11-17Z" fill="#44587a"/>`;
const flipperR = `<path d="M69 48q9 11 4 24q-9-3-11-17Z" fill="#44587a"/>`;

const body = `<path d="M40 12c20 0 32 16 32 40 0 19-13 31-32 31S8 71 8 52C8 28 20 12 40 12Z" fill="#5c7396"/>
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

const penguin = (back: string, front: string, kind: Eyes = 'open', raised = '') =>
  `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>${back}${feet}${raised ? '' : flipperL}${raised ? flipperL : flipperR}${body}${eyes(kind)}${front}${raised}</g></svg>`;

export const PENGUINS = {
  // 廚師帽
  chef: {
    name: '廚師企鵝',
    svg: penguin(
      '',
      `<path d="M24 20V12C14 10 14 -4 26 -3c4-6 24-6 28 0 12-1 12 13 2 15v8q-16-4-32 0Z" fill="#fff" stroke-width="3"/>
       <path d="M30 18v-8M40 18V8M50 18v-8" fill="none" ${THIN}/>`,
    ),
  },
  // 圍巾
  scarf: {
    name: '圍巾企鵝',
    svg: penguin(
      '',
      `<path d="M14 54q26 12 52 0l-2 11q-24 10-48 0Z" fill="#f08a7a"/>
       <path d="M52 62l6 22q6 2 8-2l-4-20Z" fill="#f08a7a"/>
       <path d="M22 59v4M32 63v4M42 63v4M52 61v4" fill="none" stroke="#fff" stroke-width="2"/>`,
    ),
  },
  // 眼鏡看書
  reader: {
    name: '讀書企鵝',
    svg: penguin(
      '',
      `<circle cx="30" cy="38" r="8.5" fill="#fff" fill-opacity=".35" stroke-width="2.5"/><circle cx="50" cy="38" r="8.5" fill="#fff" fill-opacity=".35" stroke-width="2.5"/>
       <path d="M38.5 38h3M21.5 36l-6-3M58.5 36l6-3" fill="none" stroke-width="2.5"/>
       <path d="M18 64l22 4 22-4v18l-22 4-22-4Z" fill="#cfeedd"/>
       <path d="M40 68v18" fill="none" ${THIN}/>
       <path d="M24 70l12 2M24 75l12 2M44 72l12-2M44 77l12-2" fill="none" stroke-width="1.5"/>`,
    ),
  },
  // 睡帽
  sleepy: {
    name: '瞌睡企鵝',
    svg: penguin(
      '',
      `<path d="M20 22Q22 -2 52 2q14 2 18 18q-14-8-50 2Z" fill="#cfeaf5"/>
       <path d="M16 24q26-8 52 0" fill="none" stroke-width="5" stroke="#4a3a2e"/>
       <path d="M16 24q26-8 52 0" fill="none" stroke-width="2" stroke="#fffdf7"/>
       <circle cx="70" cy="20" r="6" fill="#fffdf7"/>
       <path d="M62 8h8l-8 7h8" fill="none" stroke-width="2"/>`,
      'closed',
    ),
  },
  // 舉旗
  flag: {
    name: '舉旗企鵝',
    svg: penguin(
      '',
      '',
      'happy',
      `<path d="M69 46q10-6 8-20q-8 1-14 11Z" fill="#44587a"/>
       <path d="M76 28V-6" fill="none" stroke-width="3"/>
       <path d="M76 -6l-24 7 24 8Z" fill="#ffb84d" stroke-width="3"/>`,
    ),
  },
  // 喝熱飲
  cocoa: {
    name: '熱飲企鵝',
    svg: penguin(
      '',
      `<path d="M26 60h22v14q0 8-11 8t-11-8Z" fill="#ffe9a8"/>
       <path d="M48 64q9 0 7 7q-2 4-8 3" fill="none" stroke-width="2.5"/>
       <path d="M29 60q-2-5 1-8M37 60q-2-6 1-10M44 60q-2-4 1-7" fill="none" stroke="#8a7566" stroke-width="2"/>`,
      'happy',
    ),
  },
} as Record<PenguinId, { name: string; svg: string }>;

// 警長企鵝：藍身體、白臉、黃嘴黃腳、牛仔帽、警長星星；多種動作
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
  let extra = '';
  if (pose === 'wave') {
    fr = FR_UP;
    extra = `<path d="M81 20q4 2 3 7M80 12q7 3 5 12" fill="none" ${THIN}/>`;
  } else if (pose === 'salute') {
    fr = 'M66 48q10-10 0-27q-10 5-6 16Z';
  } else if (pose === 'cheer') {
    fl = FL_UP;
    fr = FR_UP;
    happy = true;
    extra = `<path d="M-2 14l2 5l5 1l-4 3l1 5l-4-3l-4 3l1-5l-4-3l5-1Z" fill="#ffe9a8" ${THIN}/><path d="M82 8l2 4l4 1l-3 3l1 4l-4-2l-4 2l1-4l-3-3l4-1Z" fill="#ffe9a8" ${THIN}/>`;
  } else if (pose === 'magnifier') {
    fr = 'M69 48q9 2 8 12q-8 2-12-6Z';
    extra = `<path d="M68 70l-9 9" fill="none" stroke-width="4"/><circle cx="73" cy="64" r="9" fill="#cfeaf5" fill-opacity=".7"/><path d="M68 60q2-3 6-2" fill="none" stroke="#fff" stroke-width="2"/>`;
  } else if (pose === 'whistle') {
    happy = true;
    extra = `<path d="M46 52h10q4 0 4 4t-4 4h-10Z" fill="#c9ced6" stroke-width="2.5"/><circle cx="52" cy="56" r="1.5" fill="#4a3a2e" stroke="none"/><path d="M64 48q4 3 1 7M68 45q7 6 1 13" fill="none" ${THIN}/>`;
  }
  const eyes = happy
    ? `<path d="M22 42q5-7 10 0M48 42q5-7 10 0" fill="none" ${THIN}/>`
    : `<circle cx="27" cy="40" r="3.4" fill="#4a3a2e" stroke="none"/><circle cx="53" cy="40" r="3.4" fill="#4a3a2e" stroke="none"/>
    <circle cx="28.2" cy="38.8" r="1.1" fill="#fff" stroke="none"/><circle cx="54.2" cy="38.8" r="1.1" fill="#fff" stroke="none"/>`;
  return `<svg viewBox="-8 -12 96 108" overflow="visible" aria-hidden="true"><g ${LINE}>
    <ellipse cx="28" cy="83" rx="9" ry="5" fill="#f6ee8a"/><ellipse cx="52" cy="83" rx="9" ry="5" fill="#f6ee8a"/>
    <path d="${fl}" fill="${c}"/><path d="${fr}" fill="${c}"/>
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
    ${extra}
  </g></svg>`;
}

const BLUE = '#2f7fd0';
const BLACK = '#3b3d48';
PENGUINS.sheriff = { name: '警長企鵝', svg: sheriffSvg(BLUE) };
PENGUINS.sheriffBlack = { name: '黑色警長企鵝', svg: sheriffSvg(BLACK) };

/** 警長指定動作的 SVG（非警長回傳原圖） */
export function poseSvg(id: PenguinId, pose: SheriffPose): string {
  if (id === 'sheriff') return sheriffSvg(BLUE, pose);
  if (id === 'sheriffBlack') return sheriffSvg(BLACK, pose);
  return PENGUINS[id].svg;
}

export const PENGUIN_IDS = Object.keys(PENGUINS) as PenguinId[];

// 主角：警長企鵝（藍色版、黑色版）；其餘為配角，同一畫面最多 2 隻，主角優先
export const MAIN_PENGUINS: PenguinId[] = ['sheriff', 'sheriffBlack'];
export const SUPPORT_PENGUINS: PenguinId[] = PENGUIN_IDS.filter((id) => !MAIN_PENGUINS.includes(id));
