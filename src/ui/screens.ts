// 大廳、玩法介紹、難度、選關
import { decorHtml } from './decor';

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
  toDiff(): void;
  toLevels(d: DiffKey): void;
  toGame(d: DiffKey, n: number): void;
}

const back = (act: string) => `<button class="btn btn-sub back" data-act="${act}">← 返回</button>`;

function bind(root: HTMLElement, h: Record<string, (el: HTMLElement) => void>): void {
  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (el && h[el.dataset.act!]) h[el.dataset.act!](el);
  });
}

export function showLobby(root: HTMLElement, nav: Nav): void {
  root.innerHTML = `<main class="screen lobby">
    <h1 class="logo">數獨屋</h1>
    <div class="menu">
      <button class="btn" data-act="start">開始遊戲</button>
      <button class="btn btn-sub" data-act="help">玩法介紹</button>
    </div>
    ${decorHtml(2)}
  </main>`;
  bind(root, { start: () => nav.toDiff(), help: () => nav.toHelp() });
}

export function showHelp(root: HTMLElement, nav: Nav): void {
  root.innerHTML = `<main class="screen">
    <div class="topbar">${back('back')}<h2>玩法介紹</h2></div>
    <div class="card help">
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
      <h3>紀錄開關</h3>
      <p>預設關閉，不會儲存任何資料。開啟後，才會記下通關與最佳時間；關閉會刪除已存資料。</p>
    </div>
    ${decorHtml(1)}
  </main>`;
  bind(root, { back: () => nav.toLobby() });
}

export function showDifficulty(root: HTMLElement, nav: Nav): void {
  root.innerHTML = `<main class="screen">
    <div class="topbar">${back('back')}<h2>選擇難度</h2></div>
    <div class="menu">
      ${DIFFS.map((d) => `<button class="btn" data-act="diff" data-d="${d.key}">${d.name}</button>`).join('')}
    </div>
    ${decorHtml(1)}
  </main>`;
  bind(root, { back: () => nav.toLobby(), diff: (el) => nav.toLevels(el.dataset.d as DiffKey) });
}

export function showLevels(root: HTMLElement, nav: Nav, d: DiffKey): void {
  const name = DIFFS.find((x) => x.key === d)!.name;
  let grid = '';
  for (let i = 1; i <= LEVELS; i++) grid += `<button class="btn btn-sub lv" data-act="lv" data-n="${i}">${i}</button>`;
  root.innerHTML = `<main class="screen">
    <div class="topbar">${back('back')}<h2>${name}・選擇關卡</h2></div>
    <div class="levels">${grid}</div>
    ${decorHtml(1)}
  </main>`;
  bind(root, { back: () => nav.toDiff(), lv: (el) => nav.toGame(d, Number(el.dataset.n)) });
}
