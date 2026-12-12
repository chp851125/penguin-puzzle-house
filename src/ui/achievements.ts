// 成就系統：全部由通關紀錄（各關最佳時間）算出來，不另外存資料
// 一般成就（全看通關數，不看時間）＋每款遊戲的銅／銀／金徽章；最難的是「藍企鵝徽章」（全部遊戲、全部難度、全部關卡通關）
// 紀錄關閉時記憶體裡的通關仍會算成就（關掉網頁就沒了）
import { sfx } from '../audio/engine';
import { GAME_IDS, GameId, getClears, isEnabled, onClear } from '../game/records';
import { DiffKey, LEVELS, LEVEL_CAP, PLAYABLE, iconPath } from './screens';

type Tier = 'bronze' | 'silver' | 'gold' | 'blue' | 'black';
interface Prog { cur: number; max: number }
interface Ach { id: string; name: string; desc: string; tier: Tier; badge: string; prog: (c: Ctx) => Prog }

/** 一次算好的統計 */
interface Ctx {
  cnt: Record<GameId, Record<DiffKey, number>>; // 各遊戲各難度通關數
  tot: Record<GameId, Record<DiffKey, number>>; // 各遊戲各難度關卡數
}

const DK: DiffKey[] = ['easy', 'medium', 'hard', 'expert'];
const total = (g: GameId, d: DiffKey): number => LEVEL_CAP[`${g}-${d}`] ?? LEVELS;

function ctx(): Ctx {
  const cnt = {} as Ctx['cnt'];
  const tot = {} as Ctx['tot'];
  for (const g of GAME_IDS) {
    cnt[g] = { easy: 0, medium: 0, hard: 0, expert: 0 };
    tot[g] = { easy: 0, medium: 0, hard: 0, expert: 0 };
    for (const d of DK) tot[g][d] = total(g, d);
    for (const key of Object.keys(getClears(g))) {
      const [d, n] = key.split('-') as [DiffKey, string];
      if (!(d in cnt[g]) || Number(n) < 1 || Number(n) > tot[g][d]) continue;
      cnt[g][d]++;
    }
  }
  return { cnt, tot };
}

const sumG = (c: Ctx, g: GameId): number => DK.reduce((a, d) => a + c.cnt[g][d], 0);
const totG = (c: Ctx, g: GameId): number => DK.reduce((a, d) => a + c.tot[g][d], 0);
const sumAll = (c: Ctx): number => GAME_IDS.reduce((a, g) => a + sumG(c, g), 0);
const sumD = (c: Ctx, d: DiffKey): number => GAME_IDS.reduce((a, g) => a + c.cnt[g][d], 0);
const games = (c: Ctx, need: number): number => GAME_IDS.filter((g) => sumG(c, g) >= need).length;
/** 一組遊戲裡「各通關 need 關」：進度＝每款最多算 need 關 */
const group = (list: GameId[], need: number) => (c: Ctx): Prog =>
  ({ cur: list.reduce((a, g) => a + Math.min(need, sumG(c, g)), 0), max: list.length * need });
const atLeast = (cur: number, max: number): Prog => ({ cur: Math.min(cur, max), max });
const anyDiffDone = (c: Ctx, d: DiffKey): Prog =>
  atLeast(Math.max(...GAME_IDS.map((g) => (c.cnt[g][d] / c.tot[g][d]) * 100)), 100);

const ART = `${import.meta.env.BASE_URL}art/`;
/** 成就圖示（public/art/trophies），放在獎牌內圈 */
const pic = (n: string): string => `<image href="${ART}trophies/${n}.webp" x="15" y="28" width="34" height="34"/>`;
export const TROPHY = { steps: pic('steps'), map: pic('map'), crown: pic('crown'), bolt: pic('bolt'), clock: pic('clock'), glass: pic('magnifier'), books: pic('books'), fire: pic('fire'), cup: pic('cup') };
const txt = (t: string, size = 15): string =>
  `<text x="32" y="45" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="800" font-family="inherit" fill="#4a3a2e" stroke="none">${t}</text>`;
const glyph = (body: string): string => `<g transform="translate(20 33) scale(1)">${body}</g>`;
const G = {
  foot: glyph('<path d="M12 22c-5 0-7-4-5-8c1-3 3-4 5-4s4 1 5 4c2 4 0 8-5 8Z" fill="#4a3a2e" stroke="none"/><circle cx="5" cy="6" r="2.4" fill="#4a3a2e" stroke="none"/><circle cx="12" cy="3" r="2.4" fill="#4a3a2e" stroke="none"/><circle cx="19" cy="6" r="2.4" fill="#4a3a2e" stroke="none"/>'),
  map: glyph('<path d="M2 5l6-3l8 3l6-3v17l-6 3l-8-3l-6 3Z" fill="#fffdf7"/><path d="M8 2v17M16 5v17" fill="none"/><path d="M11 10l3 3M14 10l-3 3" fill="none" stroke="#e0523f"/>'),
  star: glyph('<path d="M12 1l3.2 6.6l7.2.9l-5.3 5l1.4 7.1L12 17l-6.5 3.6l1.4-7.1l-5.3-5l7.2-.9Z" fill="#ffd45c"/>'),
  bolt: glyph('<path d="M14 1L4 14h7l-2 9l10-13h-7Z" fill="#fffdf7"/>'),
  cap: glyph('<path d="M12 3l11 5l-11 5L1 8Z" fill="#7d8fb3"/><path d="M6 11v5q6 4 12 0v-5" fill="#6d7fa3"/><path d="M21 9v7" fill="none"/>'),
  num: glyph('<rect x="2" y="2" width="20" height="20" rx="4" fill="#fffdf7"/><path d="M9 2v20M15 2v20M2 9h20M2 15h20" fill="none" stroke-width="1.4"/>'),
  paint: glyph('<rect x="2" y="2" width="20" height="20" rx="4" fill="#fffdf7"/><path d="M2 9h7v6H2ZM9 15h6v7H9ZM15 2h7v7h-7Z" fill="#4a3a2e" stroke="none"/>'),
  link: glyph('<circle cx="5" cy="5" r="4" fill="#fffdf7"/><circle cx="19" cy="19" r="4" fill="#fffdf7"/><path d="M9 5h10v10" fill="none"/>'),
  ice: glyph('<rect x="3" y="5" width="18" height="16" rx="4" fill="#cfeaf5"/><path d="M7 10l4-3M7 15l8-6" fill="none" stroke="#fff" stroke-width="2"/>'),
  piece: glyph('<path d="M3 6h5c-2-5 8-5 6 0h5v5c5-2 5 8 0 6v5H3v-5c-5 2-5-8 0-6Z" fill="#ffc2c7"/>'),
  glass: glyph('<circle cx="10" cy="10" r="7" fill="#cfeaf5"/><path d="M15 15l7 7" fill="none" stroke-width="3"/>'),
  split: glyph('<rect x="2" y="2" width="20" height="20" rx="3" fill="#ffe3a3"/><path d="M10 2v11H2M10 13h12M15 13v9" fill="none" stroke-width="2.6"/>'),
  code: glyph('<rect x="4" y="10" width="16" height="12" rx="3" fill="#ffd45c"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none"/><circle cx="12" cy="16" r="1.8" fill="#4a3a2e" stroke="none"/>'),
  crown: glyph('<path d="M2 20l-1-14l7 6l4-9l4 9l7-6l-1 14Z" fill="#fffdf7"/>'),
};

const NUMS: GameId[] = ['sudoku', 'kakuro', 'futoshiki', 'skyscrapers', 'kenken'];
const PAINT: GameId[] = ['nonogram', 'nurikabe', 'lits', 'starbattle'];
const LINK: GameId[] = ['slitherlink', 'hashi'];
const ICE: GameId[] = ['sokoban', 'iceslide'];
const PIECE: GameId[] = ['slide', 'jigsaw', 'klotski', 'pentomino'];
const SPLIT: GameId[] = ['shikaku', 'fillomino', 'suguru'];
const MIND: GameId[] = ['hitori', 'binairo', 'codebreak'];
const MARK: GameId[] = ['tents', 'battleships', 'akari'];

/** 累計通關里程碑：關數、名稱、等級、徽章字級 */
const MILES: [number, string, Tier][] = [
  [5, '暖身完成', 'bronze'], [10, '小有心得', 'bronze'], [20, '漸漸上手', 'bronze'], [30, '解謎常客', 'bronze'],
  [50, '益智愛好者', 'silver'], [75, '越玩越順', 'silver'], [100, '百關企鵝', 'silver'], [150, '熱愛解謎', 'silver'],
  [200, '益智狂熱', 'gold'], [300, '解謎達人', 'gold'], [500, '五百關大師', 'gold'],
  [750, '停不下來', 'gold'], [1000, '千關傳說', 'gold'], [1500, '益智屋長老', 'gold'], [2000, '解謎機器', 'gold'], [3000, '企鵝賢者', 'gold'], [4000, '最後一哩路', 'gold'],
];

/** 各難度的累計通關：關數、名稱、等級（中後期也一直有目標） */
const DIFF_MILES: [DiffKey, string, [number, string, Tier][]][] = [
  ['easy', '簡單', [[25, '輕鬆愉快', 'bronze'], [50, '得心應手', 'bronze'], [100, '信手拈來', 'silver'], [200, '基本功扎實', 'silver'], [400, '簡單制霸', 'gold'], [800, '簡單收藏家', 'gold']]],
  ['medium', '中等', [[25, '漸露鋒芒', 'bronze'], [50, '穩紮穩打', 'silver'], [100, '中流砥柱', 'silver'], [200, '實力派', 'gold'], [400, '中等制霸', 'gold'], [800, '中等收藏家', 'gold']]],
  ['hard', '困難', [[25, '不怕困難', 'silver'], [50, '硬派玩家', 'silver'], [100, '百鍊成鋼', 'gold'], [200, '難不倒我', 'gold'], [400, '困難制霸', 'gold'], [800, '困難收藏家', 'gold']]],
  ['expert', '專家', [[25, '專家認證', 'gold'], [50, '頂尖高手', 'gold'], [100, '燒腦狂人', 'gold'], [200, '燒腦大師', 'gold'], [400, '專家制霸', 'gold'], [800, '專家收藏家', 'gold']]],
];
/** 某難度至少過一關的遊戲數 */
const gamesD = (c: Ctx, d: DiffKey): number => GAME_IDS.filter((g) => c.cnt[g][d] > 0).length;
/** 四種難度都過關的遊戲數 */
const gamesAllD = (c: Ctx): number => GAME_IDS.filter((g) => DK.every((d) => c.cnt[g][d] > 0)).length;
const milesOf = (k: DiffKey): Ach[] => DIFF_MILES.filter(([d]) => d === k).flatMap(([d, dn, list]) =>
  list.map(([n, name, tier]): Ach => ({ id: `${d}${n}`, name, desc: `累計通關 ${n} 個「${dn}」關卡`, tier, badge: txt(String(n), n >= 100 ? 13 : 15), prog: (c) => atLeast(sumD(c, d), n) })));

// 全部依通關數計算，不看時間；除了最後的黑／藍企鵝徽章，都是一般玩家玩一陣子就拿得到的
export const ACHIEVEMENTS: Ach[] = [
  { id: 'clear1', name: '第一步', desc: '第一次過關', tier: 'bronze', badge: TROPHY.steps, prog: (c) => atLeast(sumAll(c), 1) },
  ...MILES.map(([n, name, tier]): Ach => ({ id: `clear${n}`, name, desc: `累計通關 ${n} 關`, tier, badge: txt(String(n), n >= 1000 ? 10.5 : n >= 100 ? 13 : 15), prog: (c) => atLeast(sumAll(c), n) })),
  { id: 'try3', name: '到處看看', desc: '3 款不同的遊戲都過關', tier: 'bronze', badge: TROPHY.map, prog: (c) => atLeast(games(c, 1), 3) },
  { id: 'try5', name: '好奇寶寶', desc: '5 款不同的遊戲都過關', tier: 'bronze', badge: TROPHY.map, prog: (c) => atLeast(games(c, 1), 5) },
  { id: 'try10', name: '館內探險家', desc: '10 款不同的遊戲都過關', tier: 'silver', badge: TROPHY.map, prog: (c) => atLeast(games(c, 1), 10) },
  { id: 'tryall', name: '全館走透透', desc: `${GAME_IDS.length} 款遊戲都至少過一關`, tier: 'gold', badge: TROPHY.map, prog: (c) => atLeast(games(c, 1), GAME_IDS.length) },
  { id: 'fav10', name: '找到最愛', desc: '同一款遊戲通關 10 關', tier: 'bronze', badge: G.foot, prog: (c) => atLeast(Math.max(...GAME_IDS.map((g) => sumG(c, g))), 10) },
  { id: 'fav30', name: '死忠玩家', desc: '同一款遊戲通關 30 關', tier: 'silver', badge: G.foot, prog: (c) => atLeast(Math.max(...GAME_IDS.map((g) => sumG(c, g))), 30) },
  { id: 'five5', name: '多才多藝', desc: '5 款遊戲各通關 5 關', tier: 'silver', badge: TROPHY.crown, prog: (c) => atLeast(games(c, 5), 5) },
  { id: 'ten10', name: '十項全能', desc: '10 款遊戲各通關 10 關', tier: 'gold', badge: TROPHY.crown, prog: (c) => atLeast(games(c, 10), 10) },
  ...milesOf('easy'),
  { id: 'medium1', name: '漸入佳境', desc: '通關一個「中等」關卡', tier: 'bronze', badge: G.star, prog: (c) => atLeast(sumD(c, 'medium'), 1) },
  { id: 'medium10', name: '穩定進步', desc: '累計通關 10 個「中等」關卡', tier: 'bronze', badge: txt('10'), prog: (c) => atLeast(sumD(c, 'medium'), 10) },
  ...milesOf('medium'),
  { id: 'hard1', name: '迎接挑戰', desc: '通關一個「困難」關卡', tier: 'silver', badge: G.star, prog: (c) => atLeast(sumD(c, 'hard'), 1) },
  { id: 'hard10', name: '越挫越勇', desc: '累計通關 10 個「困難」關卡', tier: 'silver', badge: txt('10'), prog: (c) => atLeast(sumD(c, 'hard'), 10) },
  ...milesOf('hard'),
  { id: 'expert1', name: '專家登場', desc: '通關一個「專家」關卡', tier: 'gold', badge: G.star, prog: (c) => atLeast(sumD(c, 'expert'), 1) },
  { id: 'expert10', name: '專家常客', desc: '累計通關 10 個「專家」關卡', tier: 'gold', badge: txt('10'), prog: (c) => atLeast(sumD(c, 'expert'), 10) },
  ...milesOf('expert'),
  { id: 'all4x1', name: '四級跳', desc: '同一款遊戲的四種難度都過關', tier: 'bronze', badge: TROPHY.fire, prog: (c) => atLeast(Math.max(...GAME_IDS.map((g) => DK.filter((d) => c.cnt[g][d] > 0).length)), 4) },
  { id: 'all4x5', name: '難易通吃', desc: '5 款遊戲的四種難度都過關', tier: 'silver', badge: TROPHY.fire, prog: (c) => atLeast(gamesAllD(c), 5) },
  { id: 'all4x15', name: '全方位玩家', desc: '15 款遊戲的四種難度都過關', tier: 'gold', badge: TROPHY.fire, prog: (c) => atLeast(gamesAllD(c), 15) },
  { id: 'all4xall', name: '無所不能', desc: `${GAME_IDS.length} 款遊戲的四種難度都過關`, tier: 'gold', badge: TROPHY.fire, prog: (c) => atLeast(gamesAllD(c), GAME_IDS.length) },
  { id: 'hardGames10', name: '到處踢館', desc: '10 款遊戲的「困難」都過關', tier: 'silver', badge: TROPHY.bolt, prog: (c) => atLeast(gamesD(c, 'hard'), 10) },
  { id: 'expertGames10', name: '跨界專家', desc: '10 款遊戲的「專家」都過關', tier: 'gold', badge: TROPHY.bolt, prog: (c) => atLeast(gamesD(c, 'expert'), 10) },
  { id: 'gradEasy', name: '簡單畢業', desc: '任一款遊戲的「簡單」全部通關', tier: 'silver', badge: TROPHY.books, prog: (c) => anyDiffDone(c, 'easy') },
  { id: 'gradMedium', name: '中等畢業', desc: '任一款遊戲的「中等」全部通關', tier: 'gold', badge: TROPHY.books, prog: (c) => anyDiffDone(c, 'medium') },
  { id: 'gradHard', name: '困難畢業', desc: '任一款遊戲的「困難」全部通關', tier: 'gold', badge: TROPHY.books, prog: (c) => anyDiffDone(c, 'hard') },
  { id: 'gradExpert', name: '專家畢業', desc: '任一款遊戲的「專家」全部通關', tier: 'gold', badge: TROPHY.books, prog: (c) => anyDiffDone(c, 'expert') },
  { id: 'nums', name: '數字小精靈', desc: '數獨、數和、不等式、摩天樓、聰明格各通關 5 關', tier: 'silver', badge: G.num, prog: group(NUMS, 5) },
  { id: 'paint', name: '塗格小畫家', desc: '數織、數黑、LITS、星戰各通關 5 關', tier: 'silver', badge: G.paint, prog: group(PAINT, 5) },
  { id: 'link', name: '連線高手', desc: '數迴、數橋各通關 5 關', tier: 'bronze', badge: G.link, prog: group(LINK, 5) },
  { id: 'ice', name: '冰上好手', desc: '推冰塊、冰面滑行各通關 5 關', tier: 'bronze', badge: G.ice, prog: group(ICE, 5) },
  { id: 'piece', name: '拼圖迷', desc: '滑動拼圖、圖片拼圖、華容道、五格拼板各通關 5 關', tier: 'bronze', badge: G.piece, prog: group(PIECE, 5) },
  { id: 'mark', name: '小小偵探', desc: '帳篷、海戰棋、燈謎各通關 5 關', tier: 'bronze', badge: TROPHY.glass, prog: group(MARK, 5) },
  { id: 'split', name: '分割達人', desc: '數方、數塊、數域各通關 5 關', tier: 'bronze', badge: G.split, prog: group(SPLIT, 5) },
  { id: 'mind', name: '解碼高手', desc: '刪數、二進位、猜密碼各通關 5 關', tier: 'bronze', badge: G.code, prog: group(MIND, 5) },
  { id: 'black', name: '黑企鵝徽章', desc: `${GAME_IDS.length} 款遊戲的「專家」關卡全部通關`, tier: 'black', badge: '', prog: (c) => ({ cur: sumD(c, 'expert'), max: GAME_IDS.reduce((a, g) => a + c.tot[g].expert, 0) }) },
  { id: 'blue', name: '藍企鵝徽章', desc: `最高榮譽：${GAME_IDS.length} 款遊戲、四種難度的所有關卡全部通關`, tier: 'blue', badge: '', prog: (c) => ({ cur: sumAll(c), max: GAME_IDS.reduce((a, g) => a + totG(c, g), 0) }) },
];

/** 遊戲徽章：銅＝10 關、銀＝50 關、金＝全部通關 */
const gameTier = (c: Ctx, g: GameId): { tier: Tier | null; next: number } => {
  const n = sumG(c, g), all = totG(c, g);
  if (n >= all) return { tier: 'gold', next: all };
  if (n >= 50) return { tier: 'silver', next: all };
  if (n >= 10) return { tier: 'bronze', next: 50 };
  return { tier: null, next: 10 };
};
const TIER_NAME: Record<string, string> = { bronze: '銅', silver: '銀', gold: '金' };

const done = (p: Prog): boolean => p.cur >= p.max;

/** 目前已獲得的（成就 id、遊戲徽章「遊戲:等級」） */
function unlocked(c = ctx()): Set<string> {
  const s = new Set<string>();
  for (const a of ACHIEVEMENTS) if (done(a.prog(c))) s.add(a.id);
  for (const g of GAME_IDS) {
    const t = gameTier(c, g).tier;
    if (!t) continue;
    for (const x of ['bronze', 'silver', 'gold']) {
      s.add(`${g}:${x}`);
      if (x === t) break;
    }
  }
  return s;
}

/** 手繪獎牌框（public/art/medals）：圖寬高與內圈圓心、半徑（原圖像素） */
const FRAME: Record<Tier, [number, number, number, number, number]> = {
  bronze: [173, 200, 85, 86, 50],
  silver: [200, 198, 100, 98, 60],
  gold: [200, 198, 100, 98, 60],
  blue: [161, 200, 80, 121, 49],
  black: [161, 200, 80, 121, 49],
};

/** 獎牌：手繪獎牌框，內圈放圖示（inner 以 64×76 座標、圓心 32,45、半徑 17 繪製） */
export function medal(tier: Tier, inner: string): string {
  const [w, h, cx, cy, r] = FRAME[tier];
  const k = Math.min(64 / w, 76 / h);
  const ox = (64 - w * k) / 2, oy = (76 - h * k) / 2;
  const X = ox + cx * k, Y = oy + cy * k, R = r * k;
  const body = tier === 'blue' ? TROPHY.crown : tier === 'black' ? TROPHY.cup : inner;
  return `<svg viewBox="0 0 64 76" aria-hidden="true"><image href="${ART}medals/${tier}.webp" x="${ox.toFixed(1)}" y="${oy.toFixed(1)}" width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}"/>
    <g transform="translate(${X.toFixed(1)} ${Y.toFixed(1)}) scale(${((R * 0.92) / 17).toFixed(3)}) translate(-32 -45)">${body}</g></svg>`;
}

const gameBadge = (g: GameId, tier: Tier): string =>
  medal(tier, `<image href="${ART}${iconPath(g)}" x="15" y="28" width="34" height="34"/>`);

/** 大廳按鈕上的數字 */
export function achSummary(): string {
  const s = unlocked();
  return `${ACHIEVEMENTS.filter((a) => s.has(a.id)).length}/${ACHIEVEMENTS.length}`;
}

const bar = (p: Prog): string =>
  `<span class="ach-bar"><i style="width:${Math.round((Math.min(p.cur, p.max) / p.max) * 100)}%"></i></span><small>${Math.floor(Math.min(p.cur, p.max))} / ${p.max}</small>`;

function card(a: Ach, c: Ctx): string {
  const p = a.prog(c), ok = done(p);
  const pct = a.id.startsWith('grad');
  return `<div class="ach${ok ? ' got' : ''} t-${a.tier}"><div class="ach-medal">${medal(a.tier, a.badge)}</div>
    <div class="ach-info"><b>${a.name}</b><span>${a.desc}</span>${ok ? '<em>已獲得 ✓</em>' : pct ? bar({ cur: Math.floor(p.cur), max: 100 }).replace(/<small>.*<\/small>/, `<small>最多完成 ${Math.floor(p.cur)}%</small>`) : bar(p)}</div></div>`;
}

let open: HTMLElement | null = null;
export function closeAchievements(): void { open?.remove(); open = null; }

export function showAchievements(): void {
  closeAchievements();
  const c = ctx();
  const s = unlocked(c);
  const normal = ACHIEVEMENTS.filter((a) => a.tier !== 'blue' && a.tier !== 'black');
  const special = ACHIEVEMENTS.filter((a) => a.tier === 'blue' || a.tier === 'black').reverse();
  const tiers = GAME_IDS.map((g) => gameTier(c, g).tier);
  const n = (t: string) => tiers.filter((x) => x === t).length;
  const el = document.createElement('div');
  el.className = 'modal ach-modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '成就');
  el.innerHTML = `<div class="modal-card ach-card">
    <h2>成就</h2>
    <p class="ach-sum">已獲得 <b>${ACHIEVEMENTS.filter((a) => s.has(a.id)).length}</b> / ${ACHIEVEMENTS.length} 個成就・遊戲徽章 金 <b>${n('gold')}</b>・銀 <b>${n('silver')}</b>・銅 <b>${n('bronze')}</b></p>
    ${isEnabled() ? '' : '<p class="ach-tip">紀錄是關閉的：成就只保留到關閉網頁為止。到右上角開啟「紀錄」就能一直保存。</p>'}
    <div class="ach-body">
      <div class="ach-special">${special.map((a) => {
        const p = a.prog(c), ok = done(p);
        return `<div class="ach-big${ok ? ' got' : ''}"><div class="ach-medal">${medal(a.tier, '')}</div><b>${a.name}</b><span>${a.desc}</span>${ok ? '<em>已獲得 ✓</em>' : bar(p)}</div>`;
      }).join('')}</div>
      <h3>成就</h3>
      <div class="ach-grid">${normal.map((a) => card(a, c)).join('')}</div>
      <h3>遊戲徽章 <small>銅＝通關 10 關、銀＝50 關、金＝全部通關</small></h3>
      <div class="ach-games">${GAME_IDS.map((g, i) => {
        const t = tiers[i], cur = DK.reduce((a, d) => a + c.cnt[g][d], 0), all = DK.reduce((a, d) => a + c.tot[g][d], 0);
        return `<div class="ach-game${t ? ' got' : ''}" title="${PLAYABLE[g]}：${cur} / ${all}"><div class="ach-medal">${gameBadge(g, t ?? 'bronze')}</div><b>${PLAYABLE[g]}</b><small>${t ? `${TIER_NAME[t]}徽章` : '未獲得'}・${cur}/${all}</small></div>`;
      }).join('')}</div>
    </div>
    <div class="modal-btns"><button class="btn" data-close>關閉</button></div>
  </div>`;
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === el || t.closest('[data-close]')) closeAchievements();
  });
  document.body.append(el);
  open = el;
  el.querySelector<HTMLElement>('[data-close]')?.focus();
}

// ===== 獲得成就時的小通知（右上方滑入，數秒後消失） =====
let queue: string[] = [];
let toastBusy = false;
function nextToast(): void {
  const html = queue.shift();
  if (!html) { toastBusy = false; return; }
  toastBusy = true;
  sfx('achieve');
  const el = document.createElement('div');
  el.className = 'ach-toast';
  el.setAttribute('role', 'status');
  el.innerHTML = html;
  document.body.append(el);
  window.setTimeout(() => el.classList.add('out'), 3000);
  window.setTimeout(() => { el.remove(); nextToast(); }, 3400);
}
function toast(medalSvg: string, title: string, name: string): void {
  queue.push(`<div class="ach-medal">${medalSvg}</div><div><small>${title}</small><b>${name}</b></div>`);
  if (!toastBusy) nextToast();
}

let before = new Set<string>();
export function installAchievements(): void {
  onClear(() => { before = unlocked(); }, () => {
    const now = unlocked();
    for (const a of ACHIEVEMENTS) if (now.has(a.id) && !before.has(a.id)) toast(medal(a.tier, a.badge), '獲得成就！', a.name);
    for (const g of GAME_IDS) {
      for (const t of ['bronze', 'silver', 'gold'] as Tier[]) {
        if (now.has(`${g}:${t}`) && !before.has(`${g}:${t}`)) toast(gameBadge(g, t), '獲得遊戲徽章！', `${PLAYABLE[g]}・${TIER_NAME[t]}徽章`);
      }
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAchievements(); });
}
