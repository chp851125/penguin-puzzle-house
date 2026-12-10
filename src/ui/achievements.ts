// 成就系統：全部由通關紀錄（各關最佳時間）算出來，不另外存資料
// 一般成就 26 個＋每款遊戲的銅／銀／金徽章；最難的是「藍企鵝徽章」（全部遊戲、全部難度、全部關卡通關）
// 紀錄關閉時記憶體裡的通關仍會算成就（關掉網頁就沒了）
import { GAME_ICONS } from '../art/icons';
import { GAME_IDS, GameId, getClears, isEnabled, onClear } from '../game/records';
import { DiffKey, LEVELS, LEVEL_CAP, PLAYABLE } from './screens';
import { heroSvg } from './stage';

type Tier = 'bronze' | 'silver' | 'gold' | 'blue' | 'black';
interface Prog { cur: number; max: number }
interface Ach { id: string; name: string; desc: string; tier: Tier; badge: string; prog: (c: Ctx) => Prog }

/** 一次算好的統計 */
interface Ctx {
  cnt: Record<GameId, Record<DiffKey, number>>; // 各遊戲各難度通關數
  tot: Record<GameId, Record<DiffKey, number>>; // 各遊戲各難度關卡數
  times: { d: DiffKey; t: number }[]; // 所有通關的最佳時間
}

const DK: DiffKey[] = ['easy', 'medium', 'hard', 'expert'];
const total = (g: GameId, d: DiffKey): number => LEVEL_CAP[`${g}-${d}`] ?? LEVELS;

function ctx(): Ctx {
  const cnt = {} as Ctx['cnt'];
  const tot = {} as Ctx['tot'];
  const times: Ctx['times'] = [];
  for (const g of GAME_IDS) {
    cnt[g] = { easy: 0, medium: 0, hard: 0, expert: 0 };
    tot[g] = { easy: 0, medium: 0, hard: 0, expert: 0 };
    for (const d of DK) tot[g][d] = total(g, d);
    for (const [key, t] of Object.entries(getClears(g))) {
      const [d, n] = key.split('-') as [DiffKey, string];
      if (!(d in cnt[g]) || Number(n) < 1 || Number(n) > tot[g][d]) continue;
      cnt[g][d]++;
      if (typeof t === 'number') times.push({ d, t });
    }
  }
  return { cnt, tot, times };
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
const fast = (c: Ctx, ds: DiffKey[], secs: number, need: number): Prog =>
  atLeast(c.times.filter((x) => ds.includes(x.d) && x.t <= secs).length, need);

const txt = (t: string, size = 15): string =>
  `<text x="32" y="45" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="800" font-family="inherit" fill="#4a3a2e" stroke="none">${t}</text>`;
const glyph = (body: string): string => `<g transform="translate(20 33) scale(1)">${body}</g>`;
const G = {
  foot: glyph('<path d="M12 22c-5 0-7-4-5-8c1-3 3-4 5-4s4 1 5 4c2 4 0 8-5 8Z" fill="#4a3a2e" stroke="none"/><circle cx="5" cy="6" r="2.4" fill="#4a3a2e" stroke="none"/><circle cx="12" cy="3" r="2.4" fill="#4a3a2e" stroke="none"/><circle cx="19" cy="6" r="2.4" fill="#4a3a2e" stroke="none"/>'),
  map: glyph('<path d="M2 5l6-3l8 3l6-3v17l-6 3l-8-3l-6 3Z" fill="#fffdf7"/><path d="M8 2v17M16 5v17" fill="none"/><path d="M11 10l3 3M14 10l-3 3" fill="none" stroke="#e0523f"/>'),
  star: glyph('<path d="M12 1l3.2 6.6l7.2.9l-5.3 5l1.4 7.1L12 17l-6.5 3.6l1.4-7.1l-5.3-5l7.2-.9Z" fill="#fffdf7"/>'),
  bolt: glyph('<path d="M14 1L4 14h7l-2 9l10-13h-7Z" fill="#fffdf7"/>'),
  cap: glyph('<path d="M12 3l11 5l-11 5L1 8Z" fill="#7d8fb3"/><path d="M6 11v5q6 4 12 0v-5" fill="#6d7fa3"/><path d="M21 9v7" fill="none"/>'),
  num: glyph('<rect x="2" y="2" width="20" height="20" rx="4" fill="#fffdf7"/><path d="M9 2v20M15 2v20M2 9h20M2 15h20" fill="none" stroke-width="1.4"/>'),
  paint: glyph('<rect x="2" y="2" width="20" height="20" rx="4" fill="#fffdf7"/><path d="M2 9h7v6H2ZM9 15h6v7H9ZM15 2h7v7h-7Z" fill="#4a3a2e" stroke="none"/>'),
  link: glyph('<circle cx="5" cy="5" r="4" fill="#fffdf7"/><circle cx="19" cy="19" r="4" fill="#fffdf7"/><path d="M9 5h10v10" fill="none"/>'),
  ice: glyph('<rect x="3" y="5" width="18" height="16" rx="4" fill="#cfeaf5"/><path d="M7 10l4-3M7 15l8-6" fill="none" stroke="#fff" stroke-width="2"/>'),
  piece: glyph('<path d="M3 6h5c-2-5 8-5 6 0h5v5c5-2 5 8 0 6v5H3v-5c-5 2-5-8 0-6Z" fill="#ffc2c7"/>'),
  glass: glyph('<circle cx="10" cy="10" r="7" fill="#cfeaf5"/><path d="M15 15l7 7" fill="none" stroke-width="3"/>'),
  crown: glyph('<path d="M2 20l-1-14l7 6l4-9l4 9l7-6l-1 14Z" fill="#fffdf7"/>'),
};

const NUMS: GameId[] = ['sudoku', 'kakuro', 'futoshiki', 'skyscrapers', 'kenken'];
const PAINT: GameId[] = ['nonogram', 'nurikabe', 'lits', 'starbattle'];
const LINK: GameId[] = ['slitherlink', 'hashi'];
const ICE: GameId[] = ['sokoban', 'iceslide'];
const PIECE: GameId[] = ['slide', 'jigsaw', 'klotski'];
const MARK: GameId[] = ['tents', 'battleships', 'akari'];

export const ACHIEVEMENTS: Ach[] = [
  { id: 'clear1', name: '第一步', desc: '第一次過關', tier: 'bronze', badge: G.foot, prog: (c) => atLeast(sumAll(c), 1) },
  { id: 'clear10', name: '小有心得', desc: '累計通關 10 關', tier: 'bronze', badge: txt('10'), prog: (c) => atLeast(sumAll(c), 10) },
  { id: 'clear50', name: '益智常客', desc: '累計通關 50 關', tier: 'silver', badge: txt('50'), prog: (c) => atLeast(sumAll(c), 50) },
  { id: 'clear150', name: '熱愛解謎', desc: '累計通關 150 關', tier: 'silver', badge: txt('150', 13), prog: (c) => atLeast(sumAll(c), 150) },
  { id: 'clear400', name: '益智狂熱', desc: '累計通關 400 關', tier: 'gold', badge: txt('400', 13), prog: (c) => atLeast(sumAll(c), 400) },
  { id: 'clear1000', name: '千關企鵝', desc: '累計通關 1000 關', tier: 'gold', badge: txt('1000', 11), prog: (c) => atLeast(sumAll(c), 1000) },
  { id: 'try5', name: '好奇寶寶', desc: '5 款不同的遊戲都過關', tier: 'bronze', badge: G.map, prog: (c) => atLeast(games(c, 1), 5) },
  { id: 'tryall', name: '全館走透透', desc: '19 款遊戲都至少過一關', tier: 'silver', badge: G.map, prog: (c) => atLeast(games(c, 1), GAME_IDS.length) },
  { id: 'ten10', name: '十項全能', desc: '10 款遊戲各通關 10 關', tier: 'gold', badge: G.crown, prog: (c) => atLeast(games(c, 10), 10) },
  { id: 'medium1', name: '漸入佳境', desc: '通關一個「中等」關卡', tier: 'bronze', badge: G.star, prog: (c) => atLeast(sumD(c, 'medium'), 1) },
  { id: 'hard1', name: '迎接挑戰', desc: '通關一個「困難」關卡', tier: 'silver', badge: G.star, prog: (c) => atLeast(sumD(c, 'hard'), 1) },
  { id: 'expert1', name: '專家登場', desc: '通關一個「專家」關卡', tier: 'gold', badge: G.star, prog: (c) => atLeast(sumD(c, 'expert'), 1) },
  { id: 'expert30', name: '專家常客', desc: '累計通關 30 個「專家」關卡', tier: 'gold', badge: txt('30'), prog: (c) => atLeast(sumD(c, 'expert'), 30) },
  { id: 'gradEasy', name: '簡單畢業', desc: '任一款遊戲的「簡單」全部通關', tier: 'silver', badge: G.cap, prog: (c) => anyDiffDone(c, 'easy') },
  { id: 'gradExpert', name: '專家畢業', desc: '任一款遊戲的「專家」全部通關', tier: 'gold', badge: G.cap, prog: (c) => anyDiffDone(c, 'expert') },
  { id: 'nums', name: '數字小精靈', desc: '數獨、數和、不等式、摩天樓、聰明格各通關 10 關', tier: 'silver', badge: G.num, prog: group(NUMS, 10) },
  { id: 'paint', name: '塗格小畫家', desc: '數織、數黑、LITS、星戰各通關 10 關', tier: 'silver', badge: G.paint, prog: group(PAINT, 10) },
  { id: 'link', name: '連線高手', desc: '數迴、數橋各通關 10 關', tier: 'bronze', badge: G.link, prog: group(LINK, 10) },
  { id: 'ice', name: '冰上好手', desc: '推冰塊、冰面滑行各通關 10 關', tier: 'bronze', badge: G.ice, prog: group(ICE, 10) },
  { id: 'piece', name: '拼圖迷', desc: '滑動拼圖、圖片拼圖、華容道各通關 10 關', tier: 'silver', badge: G.piece, prog: group(PIECE, 10) },
  { id: 'mark', name: '小小偵探', desc: '帳篷、海戰棋、燈謎各通關 10 關', tier: 'silver', badge: G.glass, prog: group(MARK, 10) },
  { id: 'fast1', name: '手腳俐落', desc: '「中等」以上的關卡在 1 分鐘內過關', tier: 'bronze', badge: G.bolt, prog: (c) => fast(c, ['medium', 'hard', 'expert'], 60, 1) },
  { id: 'fast2', name: '閃電企鵝', desc: '「困難」以上的關卡在 2 分鐘內過關', tier: 'silver', badge: G.bolt, prog: (c) => fast(c, ['hard', 'expert'], 120, 1) },
  { id: 'fast3', name: '專家神速', desc: '5 個「專家」關卡各在 5 分鐘內過關', tier: 'gold', badge: G.bolt, prog: (c) => fast(c, ['expert'], 300, 5) },
  { id: 'black', name: '黑企鵝徽章', desc: '19 款遊戲的「專家」關卡全部通關', tier: 'black', badge: '', prog: (c) => ({ cur: sumD(c, 'expert'), max: GAME_IDS.reduce((a, g) => a + c.tot[g].expert, 0) }) },
  { id: 'blue', name: '藍企鵝徽章', desc: '最高榮譽：19 款遊戲、四種難度的所有關卡全部通關', tier: 'blue', badge: '', prog: (c) => ({ cur: sumAll(c), max: GAME_IDS.reduce((a, g) => a + totG(c, g), 0) }) },
];

/** 遊戲徽章：銅＝10 關、銀＝100 關、金＝全部通關 */
const gameTier = (c: Ctx, g: GameId): { tier: Tier | null; next: number } => {
  const n = sumG(c, g), all = totG(c, g);
  if (n >= all) return { tier: 'gold', next: all };
  if (n >= 100) return { tier: 'silver', next: all };
  if (n >= 10) return { tier: 'bronze', next: 100 };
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

const COLORS: Record<Tier, [string, string]> = {
  bronze: ['#e8b48a', '#f8dcc4'],
  silver: ['#c9d3df', '#eef2f7'],
  gold: ['#ffd45c', '#fff0b8'],
  blue: ['#2f7fd0', '#cfeaf5'],
  black: ['#3b3d48', '#e6e8ee'],
};

/** 獎牌：緞帶＋圓牌；藍／黑企鵝徽章是星形大徽章，中間是主角 */
export function medal(tier: Tier, inner: string): string {
  const [c, l] = COLORS[tier];
  if (tier === 'blue' || tier === 'black') {
    const pts = Array.from({ length: 20 }, (_, i) => {
      const r = i % 2 ? 23 : 31, a = (Math.PI * i) / 10 - Math.PI / 2;
      return `${(32 + r * Math.cos(a)).toFixed(1)},${(42 + r * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
    const face = heroSvg(tier === 'blue' ? 0 : 1, 'star').replace('<svg ', '<svg x="14" y="22" width="36" height="40" ');
    return `<svg viewBox="0 0 64 76" aria-hidden="true"><g stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M18 2l-6 30h14l6-26Z" fill="#ffab9e"/><path d="M46 2l6 30H38l-6-26Z" fill="#8ccff0"/>
      <polygon points="${pts}" fill="#ffd45c"/><circle cx="32" cy="42" r="21" fill="${c}"/><circle cx="32" cy="42" r="17" fill="${l}" stroke-width="1.5"/></g>${face}</svg>`;
  }
  return `<svg viewBox="0 0 64 76" aria-hidden="true"><g stroke="#4a3a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="M20 2l-6 28h12l6-24Z" fill="#8ccff0"/><path d="M44 2l6 28H38l-6-24Z" fill="#ffab9e"/>
    <circle cx="32" cy="45" r="23" fill="${c}"/><circle cx="32" cy="45" r="17" fill="${l}" stroke-width="1.6" stroke-dasharray="3 3"/>${inner}</g></svg>`;
}

const gameBadge = (g: GameId, tier: Tier): string =>
  medal(tier, GAME_ICONS[g].replace('<svg ', '<svg x="17" y="30" width="30" height="30" '));

/** 大廳按鈕上的數字 */
export function achSummary(): string {
  const s = unlocked();
  return `${ACHIEVEMENTS.filter((a) => s.has(a.id)).length}/${ACHIEVEMENTS.length}`;
}

const bar = (p: Prog): string =>
  `<span class="ach-bar"><i style="width:${Math.round((Math.min(p.cur, p.max) / p.max) * 100)}%"></i></span><small>${Math.floor(Math.min(p.cur, p.max))} / ${p.max}</small>`;

function card(a: Ach, c: Ctx): string {
  const p = a.prog(c), ok = done(p);
  const pct = a.id === 'gradEasy' || a.id === 'gradExpert';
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
      <h3>遊戲徽章 <small>銅＝通關 10 關、銀＝100 關、金＝全部通關</small></h3>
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
