// 4 款淡色場景裝飾：只放在空白處，低對比，不干擾文字
const LINE = 'stroke="#4a3a2e" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';

const scene = (body: string) => `<svg viewBox="0 0 200 120" aria-hidden="true"><g ${LINE}>${body}</g></svg>`;

export type SceneId = 'snow' | 'beach' | 'study' | 'stars';

export const SCENES: Record<SceneId, { name: string; svg: string }> = {
  snow: {
    name: '雪地',
    svg: scene(`
      <path d="M0 120V84q40-24 80-4t120-8v48Z" fill="#e6f4fb"/>
      <path d="M0 120v-18q50-14 100 0t100-6v24Z" fill="#fffdf7"/>
      <g fill="#fffdf7"><path d="M150 76l14-30 14 30Z"/><path d="M144 92l20-34 20 34Z" fill="#e6f4fb"/></g>
      <g fill="none"><path d="M40 20v14M33 27h14M35 22l10 10M45 22l-10 10"/><path d="M110 8v10M105 13h10"/><path d="M80 40v8M76 44h8"/></g>`),
  },
  beach: {
    name: '海邊',
    svg: scene(`
      <circle cx="160" cy="26" r="14" fill="#ffe9a8"/>
      <path d="M0 120V80q25-10 50 0t50 0t50 0t50 0v40Z" fill="#cfeaf5"/>
      <path d="M0 120v-18q25 6 50 0t50 0t50 0t50 0v18Z" fill="#ffe9a8"/>
      <path d="M20 90q8-8 16 0M70 86q8-8 16 0" fill="none"/>
      <path d="M130 108c-8-4-6-14 4-14s12 10 4 14Z" fill="#ffd9c2"/>
      <path d="M134 96v10M130 99l4 4M138 99l-4 4" fill="none" stroke-width="1.5"/>`),
  },
  study: {
    name: '書房',
    svg: scene(`
      <rect x="10" y="30" width="90" height="84" rx="8" fill="#ffe9a8" fill-opacity=".7"/>
      <path d="M10 72h90" fill="none"/>
      <g><rect x="18" y="40" width="12" height="30" rx="2" fill="#cfeedd"/><rect x="32" y="46" width="12" height="24" rx="2" fill="#ffd9c2"/><rect x="46" y="38" width="12" height="32" rx="2" fill="#cfeaf5"/>
      <rect x="62" y="44" width="12" height="26" rx="2" fill="#ffc2c7"/><rect x="76" y="40" width="12" height="30" rx="2" fill="#cfeedd"/></g>
      <rect x="20" y="82" width="34" height="10" rx="2" fill="#cfeaf5"/><rect x="26" y="94" width="40" height="10" rx="2" fill="#ffd9c2"/>
      <path d="M150 112v-36M138 112h24" fill="none"/><path d="M130 76l20-26l20 26Z" fill="#ffe9a8"/>`),
  },
  stars: {
    name: '星空',
    svg: scene(`
      <path d="M60 18a26 26 0 1 0 28 38a20 20 0 1 1-28-38Z" fill="#ffe9a8"/>
      <g fill="#ffe9a8"><path d="M130 20l4 9l9 1l-7 6l2 9l-8-5l-8 5l2-9l-7-6l9-1Z"/><path d="M170 62l3 6l6 1l-5 4l1 6l-5-3l-5 3l1-6l-5-4l6-1Z"/><path d="M118 82l2 5l5 1l-4 3l1 5l-4-3l-4 3l1-5l-4-3l5-1Z"/></g>
      <path d="M20 108q4-10 16-8q4-8 16-4q10-2 12 12Z" fill="#e6f4fb"/>
      <g fill="#4a3a2e" fill-opacity=".4" stroke="none"><circle cx="100" cy="44" r="1.8"/><circle cx="184" cy="30" r="1.8"/><circle cx="150" cy="104" r="1.8"/><circle cx="96" cy="100" r="1.8"/></g>`),
  },
};

export const SCENE_IDS = Object.keys(SCENES) as SceneId[];
