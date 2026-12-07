// 紀錄統一管理：記憶體永遠運作，只有開關開啟（key 存在）時才寫入 localStorage
const KEY = 'penguin-puzzle-house';
const VERSION = 1;

export interface Saved {
  d: string; // 難度 key
  n: number; // 關卡編號
  vals: number[]; // 81 格數字
  notes: number[]; // 81 格筆記遮罩
  locked: number[]; // 提示鎖定的格子
  secs: number;
  hints: number; // 剩餘提示
}

interface Data {
  v: number;
  clears: Record<string, number>; // "難度-關卡" → 最佳秒數
  saved: Saved | null;
}

const empty = (): Data => ({ v: VERSION, clears: {}, saved: null });

function read(): { exists: boolean; data: Data } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return { exists: false, data: empty() };
    const o = JSON.parse(raw);
    if (!o || o.v !== VERSION || typeof o.clears !== 'object' || o.clears === null) return { exists: true, data: empty() };
    return { exists: true, data: { v: VERSION, clears: o.clears, saved: validSaved(o.saved) } };
  } catch {
    return { exists: false, data: empty() };
  }
}

function validSaved(s: unknown): Saved | null {
  const x = s as Saved | null;
  if (!x || typeof x.d !== 'string' || typeof x.n !== 'number') return null;
  if (!Array.isArray(x.vals) || x.vals.length !== 81 || !Array.isArray(x.notes) || x.notes.length !== 81) return null;
  if (!Array.isArray(x.locked) || typeof x.secs !== 'number' || typeof x.hints !== 'number') return null;
  return x;
}

const init = read();
let enabled = init.exists;
let data: Data = init.data;

function persist(): void {
  if (!enabled) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* 寫入失敗就只留在記憶體 */
  }
}

function removeStored(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export const isEnabled = (): boolean => enabled;

/** 開啟：寫入目前記憶體資料；關閉：刪除已存資料（記憶體一併清空，重新開啟不會復原） */
export function setEnabled(on: boolean): void {
  enabled = on;
  if (on) persist();
  else {
    data = empty();
    removeStored();
  }
}

/** 清除通關、最佳時間、未完成盤面（含記憶體），並關閉紀錄 */
export function clearAll(): void {
  data = empty();
  enabled = false;
  removeStored();
}

const k = (d: string, n: number) => `${d}-${n}`;

export function getBest(d: string, n: number): number | undefined {
  const t = data.clears[k(d, n)];
  return typeof t === 'number' ? t : undefined;
}

export function recordClear(d: string, n: number, secs: number): void {
  const old = getBest(d, n);
  if (old === undefined || secs < old) data.clears[k(d, n)] = secs;
  persist();
}

export const getSaved = (): Saved | null => data.saved;

export function saveProgress(s: Saved): void {
  data.saved = s;
  persist();
}

export function clearSaved(): void {
  if (!data.saved) return;
  data.saved = null;
  persist();
}

export function fmtTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
