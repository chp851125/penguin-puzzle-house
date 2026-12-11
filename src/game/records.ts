// 紀錄統一管理：記憶體永遠運作，只有開關開啟（key 存在）時才寫入 localStorage
// 各遊戲分開存放在同一個 key 底下：{ v: 2, games: { sudoku: {...}, nonogram: {...} } }
const KEY = 'penguin-puzzle-house';
const VERSION = 2;

export interface Saved {
  d: string; // 難度 key
  n: number; // 關卡編號
  vals: number[]; // 81 格數字
  notes: number[]; // 81 格筆記遮罩
  locked: number[]; // 提示鎖定的格子
  secs: number;
  hints: number; // 剩餘提示
}

export interface NonoSaved {
  d: string;
  n: number;
  cells: number[]; // 0 空、1 填色、2 打叉
  secs: number;
  hints: number;
}

/** 推冰塊：記下每一步的方向（0 上 1 右 2 下 3 左），讀檔時重新走一遍 */
export interface SokoSaved {
  d: string;
  n: number;
  moves: number[];
  secs: number;
  hints: number;
}

export type GameId = 'sudoku' | 'nonogram' | 'slitherlink' | 'hashi' | 'starbattle' | 'kakuro' | 'sokoban' | 'iceslide' | 'slide' | 'tents' | 'battleships' | 'futoshiki' | 'skyscrapers' | 'akari' | 'klotski' | 'kenken' | 'jigsaw' | 'nurikabe' | 'lits' | 'shikaku' | 'fillomino' | 'hitori' | 'binairo' | 'suguru' | 'pentomino' | 'codebreak';
export const GAME_IDS: GameId[] = ['sudoku', 'nonogram', 'slitherlink', 'hashi', 'starbattle', 'kakuro', 'sokoban', 'iceslide', 'slide', 'tents', 'battleships', 'futoshiki', 'skyscrapers', 'akari', 'klotski', 'kenken', 'jigsaw', 'nurikabe', 'lits', 'shikaku', 'fillomino', 'hitori', 'binairo', 'suguru', 'pentomino', 'codebreak'];

interface GameData {
  clears: Record<string, number>; // "難度-關卡" → 最佳秒數
  saved: unknown; // 各遊戲自己的未完成盤面，使用時由各遊戲驗證
}
interface Data {
  v: number;
  games: Record<GameId, GameData>;
}

const emptyGame = (): GameData => ({ clears: {}, saved: null });
const empty = (): Data => ({ v: VERSION, games: { sudoku: emptyGame(), nonogram: emptyGame(), slitherlink: emptyGame(), hashi: emptyGame(), starbattle: emptyGame(), kakuro: emptyGame(), sokoban: emptyGame(), iceslide: emptyGame(), slide: emptyGame(), tents: emptyGame(), battleships: emptyGame(), futoshiki: emptyGame(), skyscrapers: emptyGame(), akari: emptyGame(), klotski: emptyGame(), kenken: emptyGame(), jigsaw: emptyGame(), nurikabe: emptyGame(), lits: emptyGame(), shikaku: emptyGame(), fillomino: emptyGame(), hitori: emptyGame(), binairo: emptyGame(), suguru: emptyGame(), pentomino: emptyGame(), codebreak: emptyGame() } });

function validGame(o: unknown): GameData {
  const x = o as GameData | null;
  if (!x || typeof x.clears !== 'object' || x.clears === null) return emptyGame();
  return { clears: x.clears, saved: x.saved ?? null };
}

function read(): { exists: boolean; data: Data } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return { exists: false, data: empty() };
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return { exists: true, data: empty() };
    const d = empty();
    if (o.v === 1 && o.clears) {
      // 舊版（只有數獨）→ 搬進 sudoku
      d.games.sudoku = validGame({ clears: o.clears, saved: o.saved });
    } else if (o.v === VERSION && o.games) {
      for (const g of GAME_IDS) d.games[g] = validGame(o.games[g]);
    }
    return { exists: true, data: d };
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

/** 數織、數迴、數橋共用：cells 陣列（0/1/2），有給 len 時長度必須相符 */
function validCellsSaved(s: unknown, len?: number): NonoSaved | null {
  const x = s as NonoSaved | null;
  if (!x || typeof x.d !== 'string' || typeof x.n !== 'number') return null;
  if (!Array.isArray(x.cells) || (len !== undefined && x.cells.length !== len) || x.cells.some((v) => v !== 0 && v !== 1 && v !== 2)) return null;
  if (typeof x.secs !== 'number' || typeof x.hints !== 'number') return null;
  return x;
}

/** 數和：沿用數獨的存檔格式，但格數由盤面大小決定 */
function validKakuroSaved(s: unknown, len: number): Saved | null {
  const x = s as Saved | null;
  if (!x || typeof x.d !== 'string' || typeof x.n !== 'number') return null;
  if (!Array.isArray(x.vals) || x.vals.length !== len || !Array.isArray(x.notes) || x.notes.length !== len) return null;
  if (!Array.isArray(x.locked) || typeof x.secs !== 'number' || typeof x.hints !== 'number') return null;
  return x;
}

function validSokoSaved(s: unknown, maxMove = 3): SokoSaved | null {
  const x = s as SokoSaved | null;
  if (!x || typeof x.d !== 'string' || typeof x.n !== 'number') return null;
  if (!Array.isArray(x.moves) || x.moves.some((v) => !Number.isInteger(v) || v < 0 || v > maxMove)) return null;
  if (typeof x.secs !== 'number' || typeof x.hints !== 'number') return null;
  return x;
}

/** 聲音設定：和紀錄放同一個 key，一樣只有紀錄開啟時才寫入；清除紀錄不會改目前的聲音設定 */
export interface AudioPrefs {
  music: boolean;
  sfx: boolean;
  volume: number; // 音樂音量 0～100
  track: number; // -1＝隨機輪播
}
const audio: AudioPrefs = { music: true, sfx: true, volume: 70, track: -1 };
try {
  const a = (JSON.parse(localStorage.getItem(KEY) ?? 'null') as { audio?: Partial<AudioPrefs> } | null)?.audio;
  if (a) {
    if (typeof a.music === 'boolean') audio.music = a.music;
    if (typeof a.sfx === 'boolean') audio.sfx = a.sfx;
    if (typeof a.volume === 'number' && a.volume >= 0 && a.volume <= 100) audio.volume = a.volume;
    if (Number.isInteger(a.track) && a.track! >= -1) audio.track = a.track!;
  }
} catch {
  /* 讀不到就用預設值 */
}

const init = read();
let enabled = init.exists;
let data: Data = init.data;

function persist(): void {
  if (!enabled) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...data, audio }));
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

export const getAudioPrefs = (): Readonly<AudioPrefs> => audio;
export function setAudioPrefs(p: Partial<AudioPrefs>): void {
  Object.assign(audio, p);
  persist();
}

/** 開啟：寫入目前記憶體資料；關閉：刪除已存資料（記憶體一併清空，重新開啟不會復原） */
export function setEnabled(on: boolean): void {
  enabled = on;
  if (on) persist();
  else {
    data = empty();
    removeStored();
  }
}

/** 清除所有遊戲的通關、最佳時間、未完成盤面（含記憶體），並關閉紀錄 */
export function clearAll(): void {
  data = empty();
  enabled = false;
  removeStored();
}

const k = (d: string, n: number) => `${d}-${n}`;

export function getBest(g: GameId, d: string, n: number): number | undefined {
  const t = data.games[g].clears[k(d, n)];
  return typeof t === 'number' ? t : undefined;
}

const clearHooks: { before: () => void; after: () => void }[] = [];
/** 過關記錄前後各通知一次（成就用：比對前後差異） */
export const onClear = (before: () => void, after: () => void): void => { clearHooks.push({ before, after }); };

export function recordClear(g: GameId, d: string, n: number, secs: number): void {
  for (const h of clearHooks) h.before();
  const old = getBest(g, d, n);
  if (old === undefined || secs < old) data.games[g].clears[k(d, n)] = secs;
  persist();
  for (const h of clearHooks) h.after();
}

/** 某遊戲全部的通關紀錄（"難度-關卡" → 最佳秒數），唯讀使用 */
export const getClears = (g: GameId): Readonly<Record<string, number>> => data.games[g].clears;

export const getSaved = (): Saved | null => validSaved(data.games.sudoku.saved);
export const getNonoSaved = (size: number): NonoSaved | null => validCellsSaved(data.games.nonogram.saved, size * size);
/** 數迴：n×n 格共有 2n(n+1) 條邊 */
export const getSlitherSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.slitherlink.saved, 2 * n * (n + 1));

/** 數橋：cells 是每條候選邊的橋數（0/1/2），長度由該題決定，使用時再比對 */
export const getHashiSaved = (): NonoSaved | null => validCellsSaved(data.games.hashi.saved);

/** 星戰：n×n 格，cells 為 0 空／1 星／2 叉 */
export const getStarSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.starbattle.saved, n * n);

/** 帳篷：n×n 格，cells 為 0 空／1 帳篷／2 草地 */
export const getTentSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.tents.saved, n * n);

/** 海戰棋：n×n 格，cells 為 0 空／1 冰山／2 水 */
export const getBattleSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.battleships.saved, n * n);

/** 數和：n×n 格（含提示列與行） */
export const getKakuroSaved = (n: number): Saved | null => validKakuroSaved(data.games.kakuro.saved, n * n);

/** 不等式：格式同數和 */
export const getFutoSaved = (n: number): Saved | null => validKakuroSaved(data.games.futoshiki.saved, n * n);

/** 聰明格：格式同數和 */
export const getKenSaved = (n: number): Saved | null => validKakuroSaved(data.games.kenken.saved, n * n);

/** 摩天樓：格式同數和 */
export const getSkySaved = (n: number): Saved | null => validKakuroSaved(data.games.skyscrapers.saved, n * n);

/** 燈謎：格式同帳篷 */
export const getAkariSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.akari.saved, n * n);

/** 數黑：n×n 格，cells 為 0 空／1 黑／2 打點 */
export const getNurikabeSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.nurikabe.saved, n * n);
/** LITS：n×n 格，cells 為 0 空／1 黑／2 打點 */
export const getLitsSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.lits.saved, n * n);

/** 數方：每個長方形存「左上格號 × 格數 ＋ 右下格號」，提示放的再加 格數²（14×14 最大約 7.7 萬） */
export const getShikakuSaved = (): SokoSaved | null => validSokoSaved(data.games.shikaku.saved, 80000);
/** 數塊：格式同數和 */
export const getFillominoSaved = (n: number): Saved | null => validKakuroSaved(data.games.fillomino.saved, n * n);
/** 刪數：n×n 格，cells 為 0 空／1 黑／2 圈 */
export const getHitoriSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.hitori.saved, n * n);
/** 二進位：n×n 格，cells 為 0 空／1 藍／2 黑 */
export const getBinairoSaved = (n: number): NonoSaved | null => validCellsSaved(data.games.binairo.saved, n * n);
/** 數域：格式同數和 */
export const getSuguruSaved = (n: number): Saved | null => validKakuroSaved(data.games.suguru.saved, n * n);
/** 五格拼板：每塊存 0（在下方）或 1 ＋ 方向 × 格數 ＋ 位置，提示放的再加 1000 */
export const getPentominoSaved = (): SokoSaved | null => validSokoSaved(data.games.pentomino.saved, 2000);
/** 猜密碼：每次猜測存成顏色數進位的數字；提示公開的位置存「全部組合數 ＋ 位置」 */
export const getCodeSaved = (): SokoSaved | null => validSokoSaved(data.games.codebreak.saved, 300000);

/** 推冰塊 */
export const getSokoSaved = (): SokoSaved | null => validSokoSaved(data.games.sokoban.saved);

/** 冰面滑行：存每次滑的方向，格式同推冰塊 */
export const getIceSaved = (): SokoSaved | null => validSokoSaved(data.games.iceslide.saved);

/** 滑動拼圖：存空格每一步的方向，格式同推冰塊 */
export const getSlideSaved = (): SokoSaved | null => validSokoSaved(data.games.slide.saved);

/** 圖片拼圖：每片存「1000 ＋ 所屬的塊（已固定在框裡的記 999）」 */
export const getJigsawSaved = (): SokoSaved | null => validSokoSaved(data.games.jigsaw.saved, 1999);

/** 華容道：每一步存「方塊格號 × 4 ＋ 方向」，4×5 盤面最大 79 */
export const getKlotskiSaved = (): SokoSaved | null => validSokoSaved(data.games.klotski.saved, 79);

/** 該遊戲未完成盤面的難度與關卡（只看基本欄位，細節由各遊戲驗證） */
export function getSavedRef(g: GameId): { d: string; n: number } | null {
  const x = data.games[g].saved as { d?: unknown; n?: unknown } | null;
  return x && typeof x.d === 'string' && typeof x.n === 'number' ? { d: x.d, n: x.n } : null;
}

export function saveProgress(g: GameId, s: Saved | NonoSaved | SokoSaved): void {
  data.games[g].saved = s;
  persist();
}

export function clearSaved(g: GameId): void {
  if (!data.games[g].saved) return;
  data.games[g].saved = null;
  persist();
}

export function fmtTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
