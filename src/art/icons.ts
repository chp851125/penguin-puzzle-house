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
};
