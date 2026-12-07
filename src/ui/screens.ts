// 大廳、玩法介紹、難度、選關
import { decorHtml } from './decor';
import { clearAll, fmtTime, getBest, getSaved, isEnabled, setEnabled } from '../game/records';

export const DIFFS = [
  { key: 'easy', name: '簡單' },
  { key: 'medium', name: '中等' },
  { key: 'hard', name: '困難' },
  { key: 'expert', name: '專家' },
] as const;
export type DiffKey = (typeof DIFFS)[number]['key'];
export const LEVELS = 50;

export interface Nav {
  toLobby(): void;
  toHelp(): void;
  toLevels(d?: DiffKey): void;
  toGame(d: DiffKey, n: number, resume?: boolean): void;
  toResume(): void;
}

const back = (act: string) => `<button class="btn btn-sub back" data-act="${act}">← 返回</button>`;

function bind(root: HTMLElement, h: Record<string, (el: HTMLElement) => void>): void {
  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (el && h[el.dataset.act!]) h[el.dataset.act!](el);
  });
}

const GAMES = [
  { key: 'sudoku', name: '數獨', ready: true },
  { key: 'nonogram', name: '數織', ready: false },
  { key: 'slitherlink', name: '數迴', ready: false },
  { key: 'slide', name: '滑動拼圖', ready: false },
  { key: 'jigsaw', name: '圖片拼圖', ready: false },
];

export function showLobby(root: HTMLElement, nav: Nav): void {
  root.innerHTML = `<main class="screen lobby">
    <div class="lobby-top"><button class="btn btn-sub btn-small" data-act="help">玩法介紹</button></div>
    <h1 class="logo">企鵝益智屋</h1>
    <div class="menu">
      ${GAMES.map((g) => `<button class="btn${g.ready ? '' : ' btn-sub'}" data-act="game" data-g="${g.key}"${g.ready ? '' : ' disabled'}>${g.name}${g.ready ? '' : '<small>即將推出</small>'}</button>`).join('')}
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
    game: (el) => { if (el.dataset.g === 'sudoku') nav.toLevels(); },
    help: () => nav.toHelp(),
    clear: () => ask('確定要清除所有紀錄嗎？通關、最佳時間與未完成盤面都會刪除，並關閉紀錄。', () => {
      clearAll();
      showLobby(root, nav);
    }),
    cancel: () => { modal.hidden = true; pending = null; },
    confirm: () => { const f = pending; pending = null; modal.hidden = true; f?.(); },
  });
}

export function showHelp(root: HTMLElement, nav: Nav): void {
  root.innerHTML = `<main class="screen">
    <div class="topbar">${back('back')}<h2>玩法介紹</h2></div>
    <div class="card help">
      <h2>數獨</h2>
      <h3>規則</h3>
      <p>每個橫列、直行、3×3 九宮格都要填入 1～9，且不能重複。</p>
      <h3>重複標示</h3>
      <p>同列、同行或同宮格出現相同數字時，這些格子會變成粉紅色提醒。</p>
      <h3>筆記模式</h3>
      <p>開啟「筆記」後，點數字會在格子裡記下候選數字，再點一次取消。</p>
      <h3>提示</h3>
      <p>每關有 3 次提示，選一格後按提示，會填入該格的正確答案。</p>
      <h3>鍵盤操作</h3>
      <p>方向鍵移動、1～9 填數字、Backspace／Delete 清除、N 切換筆記。</p>
      <h2>其他遊戲</h2>
      <p>數織、數迴、滑動拼圖、圖片拼圖即將推出。</p>
      <h2>紀錄</h2>
      <h3>紀錄開關</h3>
      <p>預設關閉，不會儲存任何資料。開啟後，才會記下通關與最佳時間；關閉會刪除已存資料。</p>
    </div>
    ${decorHtml(1)}
  </main>`;
  bind(root, { back: () => nav.toLobby() });
}

function resumeBtn(): string {
  const saved = getSaved();
  const dname = saved ? DIFFS.find((x) => x.key === saved.d)?.name : undefined;
  return saved && dname ? `<button class="btn resume" data-act="resume">繼續遊戲<small>${dname}・第 ${saved.n} 關</small></button>` : '';
}

let curDiff: DiffKey = 'easy';

export function showLevels(root: HTMLElement, nav: Nav, d: DiffKey = curDiff): void {
  curDiff = d;
  root.innerHTML = `<main class="screen levels-screen">
    <div class="topbar">${back('back')}<h2>數獨・選擇關卡</h2></div>
    ${resumeBtn()}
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
      const best = getBest(curDiff, i);
      h += `<button class="btn btn-sub lv d-${curDiff}${best !== undefined ? ' cleared' : ''}" data-act="lv" data-n="${i}">${i}${best !== undefined ? `<small>✓ ${fmtTime(best)}</small>` : ''}</button>`;
    }
    grid.innerHTML = h;
  };
  draw();
  bind(root, {
    back: () => nav.toLobby(),
    resume: () => nav.toResume(),
    tab: (el) => { curDiff = el.dataset.d as DiffKey; draw(); },
    lv: (el) => nav.toGame(curDiff, Number(el.dataset.n)),
  });
}
