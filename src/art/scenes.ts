// 4 款淡色場景裝飾：只放在空白處，低對比，不干擾文字
const LINE = 'stroke="#4a3a2e" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';

const scene = (body: string) => `<svg viewBox="0 0 200 120" aria-hidden="true"><g ${LINE}>${body}</g></svg>`;

export type SceneId = 'snow' | 'beach' | 'study' | 'stars';

export const SCENES: Record<SceneId, { name: string; svg: string }> = {
  snow: {
    name: '雪地',
    svg: scene(`
      <path d="M8 116q8-30 58-30t58 30Z" fill="#e6f4fb"/>
      <path d="M96 116q6-20 46-20t46 20Z" fill="#fffdf7"/>
      <g fill="#cfeedd"><path d="M126 70l14-34 14 34Z"/><path d="M120 90l20-34 20 34Z"/></g>
      <path d="M140 92v8" fill="none"/>
      <circle cx="52" cy="64" r="14" fill="#fffdf7"/><circle cx="52" cy="44" r="10" fill="#fffdf7"/>
      <path d="M52 44l8 2" fill="none" stroke="#ffb84d" stroke-width="3"/>
      <g fill="none"><path d="M26 18v14M19 25h14M21 20l10 10M31 20l-10 10"/><path d="M96 10v10M91 15h10"/><path d="M170 22v8M166 26h8"/></g>`),
  },
  beach: {
    name: '海邊',
    svg: scene(`
      <circle cx="150" cy="30" r="16" fill="#ffe9a8"/>
      <path d="M96 116q4-26 48-26t48 26Z" fill="#cfeaf5"/>
      <path d="M8 116q8-28 56-28t56 28Z" fill="#ffe9a8"/>
      <path d="M118 104q8-8 16 0M150 100q8-8 16 0" fill="none"/>
      <path d="M44 110c-8-4-6-14 4-14s12 10 4 14Z" fill="#ffd9c2"/>
      <path d="M48 98v10M44 101l4 4M52 101l-4 4" fill="none" stroke-width="1.5"/>
      <path d="M22 50q8-8 16 0M62 40q8-8 16 0" fill="none"/>`),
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

// 上方天空裝飾（電腦版頂部）：小型、淡色
const sky = (body: string) => `<svg viewBox="0 0 100 60" aria-hidden="true"><g ${LINE}>${body}</g></svg>`;
export const SKY_ITEMS: string[] = [
  sky(`<circle cx="50" cy="30" r="16" fill="#ffe9a8"/><path d="M50 4v6M50 50v6M24 30h6M70 30h6M32 12l4 4M68 12l-4 4M32 48l4-4M68 48l-4-4" fill="none"/>`),
  sky(`<path d="M44 12a18 18 0 1 0 22 28a14 14 0 1 1-22-28Z" fill="#ffe9a8"/><path d="M76 16l2 5l5 1l-4 3l1 5l-4-3l-4 3l1-5l-4-3l5-1Z" fill="#ffe9a8" stroke-width="2"/>`),
  sky(`<path d="M18 44q-12 0-12-9t10-9q2-12 16-12q10 0 14 8q16-2 20 10q12 0 12 12Z" fill="#fffdf7"/>`),
  sky(`<path d="M20 36l3 7l7 1l-5 5l1 7l-6-4l-6 4l1-7l-5-5l7-1Z" fill="#ffe9a8" stroke-width="2"/><path d="M62 14l2 5l5 1l-4 3l1 5l-4-3l-4 3l1-5l-4-3l5-1Z" fill="#ffe9a8" stroke-width="2"/>`),
  sky(`<g fill="none"><path d="M30 12v22M19 23h22M22 15l16 16M38 15l-16 16"/><path d="M72 28v14M65 35h14"/></g>`),
];
