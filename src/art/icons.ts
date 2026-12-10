// 遊戲卡片圖示（手繪風 inline SVG，64×64）
const g = (body: string) =>
  `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></svg>`;
const num = (x: number, y: number, t: string, fill = '#4a3a2e') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="15" font-weight="800" font-family="sans-serif" fill="${fill}" stroke="none">${t}</text>`;

export const GAME_ICONS: Record<string, string> = {
  // 更多遊戲（補位，讓每列都是兩張）
  more: g(`<rect x="8" y="8" width="48" height="48" rx="14" fill="#fffdf7" stroke-dasharray="6 5"/><path d="M32 22v20M22 32h20" stroke-width="4"/>`),
  // 數獨：3×3 小盤面
  sudoku: g(`<rect x="8" y="8" width="48" height="48" rx="8" fill="#fffdf7"/>
    <path d="M24 8v48M40 8v48M8 24h48M8 40h48" stroke-width="2"/>
    ${num(16, 21, '5')}${num(32, 37, '3', '#5c7396')}${num(48, 53, '8')}${num(48, 21, '1', '#5c7396')}${num(16, 53, '9', '#5c7396')}`),
  // 數織：格子＋提示數字＋塗黑的格子
  nonogram: g(`<rect x="6" y="6" width="52" height="52" rx="8" fill="#fffdf7"/>
    <path d="M20 6v52M6 20h52" stroke-width="2"/>
    <path d="M26 26h8v8h-8ZM34 34h8v8h-8ZM42 26h8v8h-8ZM26 42h8v8h-8Z" fill="#5c7396" stroke-width="2"/>
    ${num(27, 17, '2').replace('font-size="15"', 'font-size="11"')}${num(13, 35, '1').replace('font-size="15"', 'font-size="11"')}`),
  // 數迴：點與一圈迴路，裡面有提示數字
  slitherlink: g(`<path d="M14 14h24v12h12v24H26V38H14Z" stroke="#e0705f" stroke-width="4" fill="#ffe9e1"/>
    <g fill="#4a3a2e" stroke="none"><circle cx="14" cy="14" r="2.6"/><circle cx="26" cy="14" r="2.6"/><circle cx="38" cy="14" r="2.6"/><circle cx="50" cy="14" r="2.6"/><circle cx="14" cy="26" r="2.6"/><circle cx="26" cy="26" r="2.6"/><circle cx="38" cy="26" r="2.6"/><circle cx="50" cy="26" r="2.6"/><circle cx="14" cy="38" r="2.6"/><circle cx="26" cy="38" r="2.6"/><circle cx="38" cy="38" r="2.6"/><circle cx="50" cy="38" r="2.6"/><circle cx="14" cy="50" r="2.6"/><circle cx="26" cy="50" r="2.6"/><circle cx="38" cy="50" r="2.6"/><circle cx="50" cy="50" r="2.6"/></g>
    ${num(32, 36, '3').replace('font-size="15"', 'font-size="12"')}`),
  // 數橋：三座島與單橋、雙橋
  hashi: g(`<path d="M22 20h22M20 26v18M24 26v18M26 50h18" stroke-width="3"/><circle cx="18" cy="20" r="9" fill="#fffdf7"/><circle cx="48" cy="20" r="9" fill="#fffdf7"/><circle cx="22" cy="50" r="9" fill="#fffdf7"/>${num(18, 25, '3')}${num(48, 25, '2')}${num(22, 55, '3')}`),
  // 星戰：一顆星
  starbattle: g(`<rect x="8" y="8" width="48" height="48" rx="8" fill="#fffdf7"/><path d="M32 14l5.4 11 12.1 1.8-8.8 8.5 2.1 12L32 41.6 21.2 47.3l2.1-12-8.8-8.5 12.1-1.8Z" fill="#ffd84d"/>`),
  // 推冰塊：冰塊與箭頭
  sokoban: g(`<rect x="10" y="22" width="28" height="28" rx="6" fill="#cfeaf5"/><path d="M16 30l6-4M16 38l12-8" stroke-width="2" stroke="#fffdf7"/><path d="M42 36h14M51 30l6 6-6 6" stroke-width="3.5"/><circle cx="52" cy="14" r="5" stroke-dasharray="3 3" stroke-width="2.5"/>`),
  // 冰面滑行：滑行軌跡與魚
  iceslide: g(`<path d="M10 46h30M10 36h18" stroke-width="2.5" stroke="#8fb8d4"/><ellipse cx="44" cy="40" rx="11" ry="13" fill="#4a3a2e"/><ellipse cx="44" cy="43" rx="7" ry="9" fill="#fffdf7" stroke="none"/><path d="M50 22l8 6M38 22l-8 6" stroke-width="2.5"/><path d="M8 16q8-6 16 0q-8 6-16 0Zm16 0l6-4v8Z" fill="#ffb4a0" stroke-width="2"/>`),
  // 數和：交叉提示格
  kakuro: g(`<rect x="8" y="8" width="48" height="48" rx="8" fill="#fffdf7"/><path d="M8 8l24 24M32 8v48M8 32h48" stroke-width="2"/><rect x="8" y="8" width="24" height="24" rx="6" fill="#4a3a2e" stroke="none"/><path d="M8 8l24 24" stroke="#fffdf7" stroke-width="2"/>${num(44, 26, '9')}${num(20, 50, '7')}${num(44, 50, '4', '#5c7396')}`),
  // 帳篷：帳篷與樹
  tents: g(`<path d="M8 50L26 18l18 32Z" fill="#ffd9c2"/><path d="M26 18v32" stroke-width="2.5"/><path d="M48 52V40" stroke-width="4"/><path d="M48 14l9 14H39Z M48 24l10 14H38Z" fill="#a9d9a8" stroke-width="2.5"/>`),
  // 海戰棋：浪與冰山
  battleships: g(`<path d="M10 34l8-14 8 14Z M24 38l10-20 10 20Z" fill="#cfeaf5"/><path d="M6 44q6-5 12 0t12 0t12 0t12 0M6 52q6-5 12 0t12 0t12 0t12 0" stroke="#5c7396" stroke-width="3"/>`),
  // 燈謎：燈泡
  akari: g(`<path d="M32 8a16 16 0 0 0-9 29c2 2 3 4 3 7h12c0-3 1-5 3-7a16 16 0 0 0-9-29Z" fill="#ffe9a8"/><path d="M26 49h12M28 55h8" stroke-width="3"/><path d="M32 2v-0M8 22l-4-2M56 22l4-2M12 8l-3-3M52 8l3-3" stroke-width="2.5"/>`),
  // 數黑：黑塊牆與島數字
  nurikabe: g(`<rect x="8" y="8" width="48" height="48" rx="8" fill="#fffdf7"/><path d="M8 32h32v-8h16" stroke="none"/><rect x="20" y="8" width="14" height="14" fill="#4a3a2e" stroke="none"/><rect x="20" y="22" width="14" height="14" fill="#4a3a2e" stroke="none"/><rect x="34" y="36" width="14" height="14" fill="#4a3a2e" stroke="none"/><rect x="20" y="36" width="14" height="14" fill="#4a3a2e" stroke="none"/>${num(14, 24, '2')}${num(49, 24, '1')}`),
  // LITS：L 形四格方塊
  lits: g(`<rect x="8" y="8" width="48" height="48" rx="8" fill="#fffdf7"/><path d="M20 14h12v24h12v12H20Z" fill="#e4daf5" stroke-width="3"/><path d="M32 14v24M20 26h12M20 38h24" stroke-width="1.5"/>`),
  // 摩天樓：高低不同的樓
  skyscrapers: g(`<rect x="8" y="30" width="12" height="26" fill="#cfeaf5"/><rect x="22" y="14" width="12" height="42" fill="#ffe9a8"/><rect x="36" y="38" width="12" height="18" fill="#ffd9c2"/><rect x="50" y="24" width="8" height="32" fill="#cfeedd"/><path d="M6 56h52" stroke-width="3"/>`),
  // 不等式：兩格與大於符號
  futoshiki: g(`<rect x="6" y="20" width="22" height="22" rx="6" fill="#fffdf7"/><rect x="36" y="20" width="22" height="22" rx="6" fill="#fffdf7"/><path d="M26 31l10-5v10Z" fill="#4a3a2e"/>${num(17, 37, '4')}${num(47, 37, '2')}`),
  // 華容道：大小不同的滑塊
  klotski: g(`<rect x="8" y="8" width="22" height="30" rx="5" fill="#ffd9c2"/><rect x="34" y="8" width="22" height="14" rx="5" fill="#cfeaf5"/><rect x="34" y="26" width="22" height="12" rx="5" fill="#cfeedd"/><rect x="8" y="42" width="22" height="14" rx="5" fill="#ffe9a8"/><rect x="34" y="42" width="22" height="14" rx="5" stroke-dasharray="4 4" stroke-width="2"/>`),
  // 聰明格：粗框區塊與算式
  kenken: g(`<rect x="8" y="8" width="48" height="48" rx="8" fill="#fffdf7"/><path d="M32 8v48M32 32h24" stroke-width="3.5"/><path d="M8 32h24" stroke-width="1.5"/>${num(20, 27, '6×')}${num(44, 27, '3')}${num(44, 51, '1−')}`),
  // 滑動拼圖：四塊方塊與一個空格
  slide: g(`<rect x="7" y="7" width="23" height="23" rx="6" fill="#cfeaf5"/><rect x="34" y="7" width="23" height="23" rx="6" fill="#ffe9a8"/>
    <rect x="7" y="34" width="23" height="23" rx="6" fill="#cfeedd"/><rect x="34" y="34" width="23" height="23" rx="6" stroke-dasharray="4 5" stroke-width="2"/>
    ${num(18.5, 25, '1')}${num(45.5, 25, '2')}${num(18.5, 52, '3')}<path d="M40 46h12M47 41l5 5l-5 5" stroke-width="2.5"/>`),
  // 圖片拼圖：一塊拼圖片
  jigsaw: g(`<path d="M12 14h14a6 6 0 1 1 12 0h14v14a6 6 0 1 0 0 12v14H38a6 6 0 1 1-12 0H12V40a6 6 0 1 0 0-12Z" fill="#ffc2c7"/>
    <circle cx="26" cy="32" r="2.4" fill="#4a3a2e" stroke="none"/><circle cx="38" cy="32" r="2.4" fill="#4a3a2e" stroke="none"/><path d="M29 38q3 3 6 0" stroke-width="2.5"/>`),
};

// 卡片底色
export const GAME_COLORS: Record<string, string> = {
  sudoku: '#cfeaf5', nonogram: '#cfeedd', slitherlink: '#ffd9c2', slide: '#ffe9a8', jigsaw: '#e4daf5', more: '#fffdf7',
  hashi: '#d4e8f7', starbattle: '#fff1b8', sokoban: '#d9efff', iceslide: '#cdeeee', kakuro: '#e6dcf5', tents: '#d6efc9',
  battleships: '#c9e2f5', akari: '#fff0c4', nurikabe: '#e3e3e3', lits: '#f0dcf0', skyscrapers: '#d7e5f7', futoshiki: '#ffe3d1', klotski: '#f7dcc4', kenken: '#dcefd2',
};
