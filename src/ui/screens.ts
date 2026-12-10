// 大廳、玩法介紹、難度、選關
import { decorHtml } from './decor';
import { heroHtml, preloadHeroArt } from './stage';
import { preloadJigsawPic } from '../game/jigsaw';
import { GameId, clearAll, fmtTime, getBest, getSavedRef, isEnabled, setEnabled } from '../game/records';

export const DIFFS = [
  { key: 'easy', name: '簡單' },
  { key: 'medium', name: '中等' },
  { key: 'hard', name: '困難' },
  { key: 'expert', name: '專家' },
] as const;
export type DiffKey = (typeof DIFFS)[number]['key'];
export const LEVELS = 50;
/** 題數不足 50 的難度（key：遊戲-難度），由 main.ts 依題庫登記 */
export const LEVEL_CAP: Record<string, number> = {};
export const PLAYABLE: Record<string, string> = { sudoku: '數獨', nonogram: '數織', slitherlink: '數迴', hashi: '數橋', starbattle: '星戰', kakuro: '數和', sokoban: '推冰塊', iceslide: '冰面滑行', slide: '滑動拼圖', tents: '帳篷', battleships: '海戰棋', futoshiki: '不等式', skyscrapers: '摩天樓', akari: '燈謎', klotski: '華容道', kenken: '聰明格', jigsaw: '圖片拼圖', nurikabe: '數黑', lits: 'LITS', shikaku: '數方', fillomino: '數塊', hitori: '刪數', binairo: '二進位', suguru: '數域', pentomino: '五格拼板', codebreak: '猜密碼' };
export const NONO_SIZE: Record<DiffKey, number> = { easy: 5, medium: 10, hard: 15, expert: 20 };
export const SLITHER_SIZE: Record<DiffKey, number> = { easy: 5, medium: 7, hard: 10, expert: 12 };
export const HASHI_SIZE: Record<DiffKey, number> = { easy: 7, medium: 10, hard: 15, expert: 20 };
export const STAR_SIZE: Record<DiffKey, number> = { easy: 6, medium: 8, hard: 10, expert: 14 };
export const KAKURO_SIZE: Record<DiffKey, number> = { easy: 6, medium: 8, hard: 10, expert: 12 };
export const SLIDE_SIZE: Record<DiffKey, number> = { easy: 3, medium: 4, hard: 5, expert: 6 };
export const JIGSAW_SIZE: Record<DiffKey, number> = { easy: 5, medium: 6, hard: 8, expert: 10 };
export const TENT_SIZE: Record<DiffKey, number> = { easy: 6, medium: 8, hard: 12, expert: 15 };
export const BATTLE_SIZE: Record<DiffKey, number> = { easy: 6, medium: 8, hard: 10, expert: 12 };
export const FUTO_SIZE: Record<DiffKey, number> = { easy: 4, medium: 5, hard: 7, expert: 9 };
export const KENKEN_SIZE: Record<DiffKey, number> = { easy: 4, medium: 5, hard: 7, expert: 9 };
export const SKY_SIZE: Record<DiffKey, number> = { easy: 4, medium: 5, hard: 6, expert: 7 };
export const AKARI_SIZE: Record<DiffKey, number> = { easy: 7, medium: 10, hard: 14, expert: 20 };
export const NURIKABE_SIZE: Record<DiffKey, number> = { easy: 5, medium: 7, hard: 10, expert: 12 };
export const LITS_SIZE: Record<DiffKey, number> = { easy: 6, medium: 8, hard: 10, expert: 14 };
export const SHIKAKU_SIZE: Record<DiffKey, number> = { easy: 6, medium: 8, hard: 10, expert: 14 };
export const FILLO_SIZE: Record<DiffKey, number> = { easy: 6, medium: 8, hard: 10, expert: 12 };
export const HITORI_SIZE: Record<DiffKey, number> = { easy: 5, medium: 6, hard: 8, expert: 9 };
export const BINAIRO_SIZE: Record<DiffKey, number> = { easy: 6, medium: 8, hard: 10, expert: 12 };
export const SUGURU_SIZE: Record<DiffKey, number> = { easy: 5, medium: 6, hard: 8, expert: 10 };
export const PENTO_COUNT: Record<DiffKey, number> = { easy: 4, medium: 6, hard: 8, expert: 10 };
export const STAR_COUNT: Record<DiffKey, number> = { easy: 1, medium: 1, hard: 2, expert: 3 };

export interface Nav {
  toLobby(): void;
  back(): void;
  toLevels(g: GameId, d?: DiffKey): void;
  toGame(g: GameId, d: DiffKey, n: number, resume?: boolean, replace?: boolean): void;
  toResume(g: GameId): void;
}

/** 手繪美術圖（public/art） */
const ART = `${import.meta.env.BASE_URL}art/`;

const back = (act: string) => `<button class="btn btn-sub back" data-act="${act}">← 返回</button>`;

function bind(root: HTMLElement, h: Record<string, (el: HTMLElement) => void>): void {
  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (el && h[el.dataset.act!]) h[el.dataset.act!](el);
  });
}

// 大廳順序：已開放的在前，其後依預計開發順序排列；全部一頁列出，大廳不捲動
export const GAMES = [
  { key: 'sudoku', name: '數獨', ready: true },
  { key: 'nonogram', name: '數織', ready: true },
  { key: 'slitherlink', name: '數迴', ready: true },
  { key: 'hashi', name: '數橋', ready: true },
  { key: 'starbattle', name: '星戰', ready: true },
  { key: 'sokoban', name: '推冰塊', ready: true },
  { key: 'iceslide', name: '冰面滑行', ready: true },
  { key: 'kakuro', name: '數和', ready: true },
  { key: 'slide', name: '滑動拼圖', ready: true },
  { key: 'tents', name: '帳篷', ready: true },
  { key: 'battleships', name: '海戰棋', ready: true },
  { key: 'futoshiki', name: '不等式', ready: true },
  { key: 'skyscrapers', name: '摩天樓', ready: true },
  { key: 'akari', name: '燈謎', ready: true },
  { key: 'klotski', name: '華容道', ready: true },
  { key: 'kenken', name: '聰明格', ready: true },
  { key: 'jigsaw', name: '圖片拼圖', ready: true },
  { key: 'nurikabe', name: '數黑', ready: true },
  { key: 'lits', name: 'LITS', ready: true },
  { key: 'shikaku', name: '數方', ready: true },
  { key: 'fillomino', name: '數塊', ready: true },
  { key: 'hitori', name: '刪數', ready: true },
  { key: 'binairo', name: '二進位', ready: true },
  { key: 'suguru', name: '數域', ready: true },
  { key: 'pentomino', name: '五格拼板', ready: true },
  { key: 'codebreak', name: '猜密碼', ready: true },
];

/** 還沒有手繪圖示的遊戲先用暫代的 SVG 圖示（public/art/icons/<遊戲>.svg）；手繪圖切好後從這裡拿掉 */
const SVG_ICONS = new Set(['shikaku', 'fillomino', 'hitori', 'binairo', 'suguru', 'pentomino', 'codebreak']);
/** 遊戲圖示路徑（相對 public/art） */
export const iconPath = (g: string): string => `icons/${g}.${SVG_ICONS.has(g) ? 'svg' : 'webp'}`;

/** 開始畫面：手繪益智屋（public/art/title.webp），招牌上疊標題、門前放「開始遊戲」 */
export function showTitle(root: HTMLElement, onStart: () => void): void {
  root.innerHTML = `<main class="title-screen">
    <div class="title-art loading">
      <img src="${ART}title.webp" alt="" draggable="false" fetchpriority="high">
      <h1 class="logo title-logo">${[...'企鵝益智屋'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</h1>
      <button class="btn title-start" data-act="start"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5Z"/></svg>開始遊戲</button>
    </div>
  </main>`;
  bind(root, { start: () => onStart() });
  root.querySelector<HTMLElement>('.title-start')!.focus({ preventScroll: true });
  // 圖載好才整張一起出現（不會先看到標題浮在空白上）；之後趁空檔把大廳要用的圖先載好
  const art = root.querySelector<HTMLElement>('.title-art')!;
  const img = art.querySelector('img')!;
  const shown = (): void => { art.classList.remove('loading'); warmUp(); };
  if (img.complete && img.naturalWidth) shown();
  else { img.addEventListener('load', shown, { once: true }); img.addEventListener('error', shown, { once: true }); }
}

/** 預先載入大廳與遊戲內的手繪圖，進大廳時圖示不會一格一格冒出來 */
let warmed = false;
export function warmUp(): void {
  if (warmed) return;
  warmed = true;
  const wide = matchMedia('(min-aspect-ratio: 4/5)').matches;
  const list = [wide ? 'lobby.webp' : 'lobby-mobile.webp', 'hero-0.webp', 'hero-1.webp', ...GAMES.map((g) => iconPath(g.key)), 'paper.webp'];
  for (const f of list) { const im = new Image(); im.src = ART + f; }
  // 第二批：成就、選關、遊戲內會用到的圖（趁玩家還在大廳時載好，打開時就不會一格一格出現）
  const later = [
    ...['bronze', 'silver', 'gold', 'blue', 'black'].map((m) => `medals/${m}.webp`),
    ...['steps', 'books', 'fire', 'cup', 'map', 'bolt', 'clock', 'magnifier', 'crown'].map((t) => `trophies/${t}.webp`),
    ...['sign', 'tile', 'tile-done'].map((u) => `ui/${u}.webp`),
    ...['hint', 'restart', 'undo', 'pencil', 'eraser', 'skip', 'help', 'fill', 'cross', 'dot', 'grass', 'line', 'star', 'tent', 'iceberg', 'wave'].map((t) => `tools/${t}.webp`),
    'win.webp',
  ];
  window.setTimeout(() => {
    for (const f of later) { const im = new Image(); im.src = ART + f; }
    preloadHeroArt();
  }, 600);
}

export function showLobby(root: HTMLElement, nav: Nav): void {
  root.innerHTML = `<main class="screen lobby">
    <h1 class="logo" aria-label="企鵝益智屋">${heroHtml(0)}${[...'企鵝益智屋'].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('')}${heroHtml(1)}</h1>
    <div class="menu">
      <div class="games">${GAMES.map((g) => `<button class="game-card" data-act="game" data-g="${g.key}"${g.ready ? '' : ' disabled'}><img class="ico" src="${ART}${iconPath(g.key)}" alt="" draggable="false"><b class="gname">${g.name}</b>${g.ready ? '' : `<small>即將推出</small>`}</button>`).join('')}</div>
    </div>
    <div class="lobby-tools">
      <label class="switch"><input type="checkbox" role="switch" data-act="toggle"${isEnabled() ? ' checked' : ''}><span class="track"><span class="knob"></span></span><span class="switch-text">紀錄<b class="${isEnabled() ? 'on' : 'off'}">${isEnabled() ? '開' : '關'}</b></span></label>
      <button class="btn btn-danger btn-small" data-act="clear">清除紀錄</button>
    </div>
    ${decorHtml(3)}
    <div class="modal" hidden>
      <div class="modal-card">
        <p class="modal-text"></p>
        <div class="modal-btns">
          <button class="btn btn-sub" data-act="cancel">取消</button>
          <button class="btn btn-danger" data-act="confirm">確定</button>
        </div>
      </div>
    </div>
  </main>`;
  const modal = root.querySelector<HTMLElement>('.modal')!;
  const text = root.querySelector<HTMLElement>('.modal-text')!;
  const box = root.querySelector<HTMLInputElement>('[data-act="toggle"]')!;
  let pending: (() => void) | null = null;
  const ask = (msg: string, ok: () => void): void => {
    text.textContent = msg;
    pending = ok;
    modal.hidden = false;
  };
  box.addEventListener('change', () => {
    if (box.checked) {
      setEnabled(true);
      showLobby(root, nav);
    } else {
      box.checked = true; // 確認前維持開啟
      ask('關閉紀錄會刪除已存的通關、最佳時間與未完成盤面，確定嗎？', () => {
        setEnabled(false);
        showLobby(root, nav);
      });
    }
  });
  bind(root, {
    game: (el) => { const g = el.dataset.g as GameId; if (g in PLAYABLE) nav.toLevels(g); },
    clear: () => ask('確定要清除所有紀錄嗎？通關、最佳時間與未完成盤面都會刪除，並關閉紀錄。', () => {
      clearAll();
      showLobby(root, nav);
    }),
    cancel: () => { modal.hidden = true; pending = null; },
    confirm: () => { const f = pending; pending = null; modal.hidden = true; f?.(); },
  });
}

function resumeBtn(g: GameId): string {
  const saved = getSavedRef(g);
  const dname = saved ? DIFFS.find((x) => x.key === saved.d)?.name : undefined;
  return saved && dname ? `<button class="btn resume" data-act="resume">繼續遊戲<small>${dname}・第 ${saved.n} 關</small></button>` : '';
}

let curDiff: DiffKey = 'easy';

export function showLevels(root: HTMLElement, nav: Nav, game: GameId, d: DiffKey = curDiff): void {
  curDiff = d;
  root.innerHTML = `<main class="screen levels-screen">
    <div class="topbar">${back('back')}<h2 class="lv-sign"><img src="${ART}${iconPath(game)}" alt="" draggable="false"><span>${PLAYABLE[game]}</span></h2></div>
    ${resumeBtn(game)}
    <div class="lv-panel">
    <div class="tabs" role="tablist">
      ${DIFFS.map((x) => `<button class="btn btn-sub tab d-${x.key}" role="tab" data-act="tab" data-d="${x.key}">${x.name}</button>`).join('')}
    </div>
    <div class="levels" aria-label="選擇關卡"></div>
    </div>
    ${decorHtml(1)}
  </main>`;
  const grid = root.querySelector<HTMLElement>('.levels')!;
  const draw = (): void => {
    root.querySelectorAll<HTMLElement>('.tab').forEach((t) => {
      const on = t.dataset.d === curDiff;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
    });
    let h = '';
    for (let i = 1; i <= (LEVEL_CAP[`${game}-${curDiff}`] ?? LEVELS); i++) {
      const best = getBest(game, curDiff, i);
      h += `<button class="lv d-${curDiff}${best !== undefined ? ' cleared' : ''}" data-act="lv" data-n="${i}" aria-label="第 ${i} 關${best !== undefined ? `，已過關 ${fmtTime(best)}` : ''}"><b>${i}</b>${best !== undefined ? `<small>${fmtTime(best)}</small>` : ''}</button>`;
    }
    grid.innerHTML = h;
    // 圖片拼圖：先預載第一個還沒過的關卡圖片，進關卡時就不會空白等待
    if (game === 'jigsaw') {
      const cap = LEVEL_CAP[`${game}-${curDiff}`] ?? LEVELS;
      let first = 1;
      while (first < cap && getBest(game, curDiff, first) !== undefined) first++;
      preloadJigsawPic(curDiff, first);
    }
  };
  draw();
  // 圖片拼圖：滑鼠移到或手指按下關卡按鈕時就開始抓圖
  if (game === 'jigsaw') {
    const warmLv = (e: Event): void => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.lv');
      if (b) preloadJigsawPic(curDiff, Number(b.dataset.n));
    };
    grid.addEventListener('pointerover', warmLv);
    grid.addEventListener('pointerdown', warmLv);
  }
  bind(root, {
    back: () => nav.back(),
    resume: () => nav.toResume(game),
    tab: (el) => { curDiff = el.dataset.d as DiffKey; draw(); },
    lv: (el) => nav.toGame(game, curDiff, Number(el.dataset.n)),
  });
}
