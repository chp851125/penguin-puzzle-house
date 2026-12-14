// 復原（回到上一步，不限次數）：比對盤面快照，有變動就記一步；滑鼠／手指按住期間的變動併成一步
import { isModalOpen } from './help';

export interface BoardState {
  get: () => string;
  set: (s: string) => void;
}

/** 常見的盤面狀態：幾個固定長度的陣列＋提示鎖定的格子 */
export function boardState(arrays: number[][], locked: Set<number>): BoardState {
  return {
    get: () => JSON.stringify([arrays, [...locked]]),
    set: (s) => {
      const [a, l] = JSON.parse(s) as [number[][], number[]];
      arrays.forEach((arr, k) => a[k].forEach((v, i) => { arr[i] = v; }));
      locked.clear();
      l.forEach((i) => locked.add(i));
    },
  };
}

export const UNDO_BTN = '<button class="btn btn-sub tb" data-act="undo"><i>↶</i><span>復原</span></button>';

export function createUndo({ get, set }: BoardState) {
  const past: string[] = [];
  let cur = get();
  let held = false;
  const commit = (): void => {
    const now = get();
    if (now !== cur) { past.push(cur); cur = now; }
  };
  const down = (): void => { if (!held) commit(); held = true; };
  const up = (): void => { held = false; commit(); };
  // Z／Ctrl+Z 等同按下復原鈕
  const onKey = (e: KeyboardEvent): void => {
    if ((e.key !== 'z' && e.key !== 'Z') || e.altKey || isModalOpen()) return;
    e.preventDefault();
    document.querySelector<HTMLElement>('.game [data-act="undo"]')?.click();
  };
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  document.addEventListener('keydown', onKey);
  return {
    /** 每次重畫盤面時呼叫 */
    track: (): void => { if (!held) commit(); },
    undo: (): void => {
      commit();
      const prev = past.pop();
      if (prev === undefined) return;
      set(prev);
      cur = get();
    },
    /** 盤面有非玩家造成的變動（例如版面切換重擺），不記步 */
    sync: (): void => { cur = get(); },
    /** 重新開始：清空紀錄 */
    clear: (): void => { past.length = 0; cur = get(); },
    dispose: (): void => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.removeEventListener('keydown', onKey);
    },
  };
}
