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

// 益智屋浮水印（電腦版頂部中央）：屋頂有拼圖塊、窗戶是數獨格、旁邊有骰子與數字積木
const ink = 'stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
export const HOUSE_SVG = `<svg viewBox="0 0 320 170" aria-hidden="true"><g ${ink}>
  <path d="M60 78L160 12l100 66Z" fill="#ffc2c7"/>
  <rect x="82" y="78" width="156" height="82" rx="6" fill="#fffdf7"/>
  <path d="M206 38V18h16v34Z" fill="#cfeaf5"/>
  <path d="M148 12c0-9 12-9 12 0c0 3 3 5 6 3c9-4 12 8 3 8c-3 0-4 4-1 6c6 6-5 14-9 6c-1-3-5-3-6 0c-4 8-15 0-9-6c3-2 2-6-1-6c-9 0-6-12 3-8c3 2 6 0 6-3Z" fill="#ffe9a8" transform="translate(0 20) scale(1)"/>
  <rect x="98" y="92" width="60" height="60" rx="4" fill="#e6f4fb"/>
  <path d="M118 92v60M138 92v60M98 112h60M98 132h60" fill="none" stroke-width="2"/>
  <g fill="#4a3a2e" stroke="none" font-family="sans-serif" font-weight="700" font-size="14" text-anchor="middle"><text x="108" y="108">5</text><text x="148" y="108">3</text><text x="128" y="128">9</text><text x="108" y="148">2</text><text x="148" y="148">7</text></g>
  <path d="M178 160v-44q0-14 14-14t14 14v44Z" fill="#ffd9c2"/>
  <circle cx="200" cy="134" r="2.2" fill="#4a3a2e" stroke="none"/>
  <rect x="22" y="120" width="40" height="40" rx="7" fill="#cfeedd"/>
  <g fill="#4a3a2e" stroke="none"><circle cx="34" cy="132" r="3.4"/><circle cx="50" cy="132" r="3.4"/><circle cx="42" cy="140" r="3.4"/><circle cx="34" cy="148" r="3.4"/><circle cx="50" cy="148" r="3.4"/></g>
  <rect x="254" y="132" width="32" height="28" rx="5" fill="#ffe9a8"/><rect x="274" y="108" width="32" height="28" rx="5" fill="#cfeaf5"/>
  <g fill="#4a3a2e" stroke="none" font-family="sans-serif" font-weight="700" font-size="18" text-anchor="middle"><text x="270" y="153">4</text><text x="290" y="129">8</text></g>
</g></svg>`;
