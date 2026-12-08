// 大廳、玩法介紹、難度、選關
import { GAME_COLORS, GAME_ICONS } from '../art/icons';
import { decorHtml } from './decor';
import { GameId, clearAll, fmtTime, getBest, getSavedRef, isEnabled, setEnabled } from '../game/records';

export const DIFFS = [
  { key: 'easy', name: '簡單' },
  { key: 'medium', name: '中等' },
  { key: 'hard', name: '困難' },
  { key: 'expert', name: '專家' },
] as const;
export type DiffKey = (typeof DIFFS)[number]['key'];
export const LEVELS = 50;
export const PLAYABLE: Record<string, string> = { sudoku: '數獨', nonogram: '數織', slitherlink: '數迴', hashi: '數橋' };
export const NONO_SIZE: Record<DiffKey, number> = { easy: 5, medium: 10, hard: 15, expert: 20 };
export const SLITHER_SIZE: Record<DiffKey, number> = { easy: 5, medium: 7, hard: 10, expert: 12 };
export const HASHI_SIZE: Record<DiffKey, number> = { easy: 7, medium: 10, hard: 15, expert: 20 };

export interface Nav {
  toLobby(): void;
  back(): void;
  toLevels(g: GameId, d?: DiffKey): void;
  toGame(g: GameId, d: DiffKey, n: number, resume?: boolean, replace?: boolean): void;
  toResume(g: GameId): void;
}

const back = (act: string) => `<button class="btn btn-sub back" data-act="${act}">← 返回</button>`;

function bind(root: HTMLElement, h: Record<string, (el: HTMLElement) => void>): void {
  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (el && h[el.dataset.act!]) h[el.dataset.act!](el);
  });
}

// 大廳順序：已開放的在前，其後依預計開發順序排列；每頁 6 張（3 列×2），大廳不捲動
export const GAMES = [
  { key: 'sudoku', name: '數獨', ready: true },
  { key: 'nonogram', name: '數織', ready: true },
  { key: 'slitherlink', name: '數迴', ready: true },
  { key: 'hashi', name: '數橋', ready: true },
  { key: 'starbattle', name: '星戰', ready: false },
  { key: 'sokoban', name: '推冰塊', ready: false },
  { key: 'iceslide', name: '冰面滑行', ready: false },
  { key: 'kakuro', name: '數和', ready: false },
  { key: 'tents', name: '帳篷', ready: false },
  { key: 'battleships', name: '海戰棋', ready: false },
  { key: 'akari', name: '燈謎', ready: false },
  { key: 'nurikabe', name: '數黑', ready: false },
  { key: 'lits', name: 'LITS', ready: false },
  { key: 'skyscrapers', name: '摩天樓', ready: false },
  { key: 'futoshiki', name: '不等式', ready: false },
  { key: 'klotski', name: '華容道', ready: false },
  { key: 'slide', name: '滑動拼圖', ready: false },
  { key: 'jigsaw', name: '圖片拼圖', ready: false },
];
const PER_PAGE = 6;
const PAGES = Math.ceil(GAMES.length / PER_PAGE);
let lobbyPage = 0;

export function showLobby(root: HTMLElement, nav: Nav): void {
  root.innerHTML = `<main class="screen lobby">
    <h1 class="logo" aria-label="企鵝益智屋">${[...'企鵝益智屋'].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c}</span>`).join('')}</h1>
    <div class="menu">
      <div class="games">${GAMES.slice(lobbyPage * PER_PAGE, (lobbyPage + 1) * PER_PAGE).map((g) => `<button class="game-card" style="--gc:${GAME_COLORS[g.key]}" data-act="game" data-g="${g.key}"${g.ready ? '' : ' disabled'}><span class="ico">${GAME_ICONS[g.key]}</span>${g.name}${g.ready ? '' : `<small>即將推出</small>`}</button>`).join('')}</div>
      <div class="pager"><button class="btn btn-sub nav-btn" data-act="page" data-d="-1" aria-label="上一頁"${lobbyPage === 0 ? ' disabled' : ''}>‹</button><span class="pager-dots" aria-live="polite">${Array.from({ length: PAGES }, (_, i) => `<i class="${i === lobbyPage ? 'on' : ''}"></i>`).join('')}<small>${lobbyPage + 1} / ${PAGES}</small></span><button class="btn btn-sub nav-btn" data-act="page" data-d="1" aria-label="下一頁"${lobbyPage === PAGES - 1 ? ' disabled' : ''}>›</button></div>
      <label class="switch"><input type="checkbox" role="switch" data-act="toggle"${isEnabled() ? ' checked' : ''}><span class="track"><span class="knob"></span></span><span class="switch-text">紀錄 <b>${isEnabled() ? '開' : '關'}</b></span></label>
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
    page: (el) => { lobbyPage = Math.max(0, Math.min(PAGES - 1, lobbyPage + Number(el.dataset.d))); showLobby(root, nav); },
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
    <div class="topbar">${back('back')}<h2>${PLAYABLE[game]}・選擇關卡</h2></div>
    ${resumeBtn(game)}
    <div class="tabs" role="tablist">
      ${DIFFS.map((x) => `<button class="btn btn-sub tab d-${x.key}" role="tab" data-act="tab" data-d="${x.key}">${x.name}</button>`).join('')}
    </div>
    <div class="levels"></div>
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
    for (let i = 1; i <= LEVELS; i++) {
      const best = getBest(game, curDiff, i);
      h += `<button class="btn btn-sub lv d-${curDiff}${best !== undefined ? ' cleared' : ''}" data-act="lv" data-n="${i}">${i}${best !== undefined ? `<small>✓ ${fmtTime(best)}</small>` : ''}</button>`;
    }
    grid.innerHTML = h;
  };
  draw();
  bind(root, {
    back: () => nav.back(),
    resume: () => nav.toResume(game),
    tab: (el) => { curDiff = el.dataset.d as DiffKey; draw(); },
    lv: (el) => nav.toGame(game, curDiff, Number(el.dataset.n)),
  });
}
