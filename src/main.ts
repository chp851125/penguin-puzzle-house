import './style.css';
import easy from './data/easy.json';
import medium from './data/medium.json';
import hard from './data/hard.json';
import expert from './data/expert.json';
import nEasy from './data/nonogram-easy.json';
import nMedium from './data/nonogram-medium.json';
import nHard from './data/nonogram-hard.json';
import nExpert from './data/nonogram-expert.json';
import sEasy from './data/slitherlink-easy.json';
import sMedium from './data/slitherlink-medium.json';
import sHard from './data/slitherlink-hard.json';
import sExpert from './data/slitherlink-expert.json';
import hEasy from './data/hashi-easy.json';
import hMedium from './data/hashi-medium.json';
import hHard from './data/hashi-hard.json';
import hExpert from './data/hashi-expert.json';
import sbEasy from './data/starbattle-easy.json';
import sbMedium from './data/starbattle-medium.json';
import sbHard from './data/starbattle-hard.json';
import sbExpert from './data/starbattle-expert.json';
import kEasy from './data/kakuro-easy.json';
import kMedium from './data/kakuro-medium.json';
import kHard from './data/kakuro-hard.json';
import kExpert from './data/kakuro-expert.json';
import oEasy from './data/sokoban-easy.json';
import oMedium from './data/sokoban-medium.json';
import oHard from './data/sokoban-hard.json';
import oExpert from './data/sokoban-expert.json';
import iEasy from './data/iceslide-easy.json';
import iMedium from './data/iceslide-medium.json';
import iHard from './data/iceslide-hard.json';
import iExpert from './data/iceslide-expert.json';
import slEasy from './data/slide-easy.json';
import slMedium from './data/slide-medium.json';
import slHard from './data/slide-hard.json';
import slExpert from './data/slide-expert.json';
import tnEasy from './data/tents-easy.json';
import tnMedium from './data/tents-medium.json';
import tnHard from './data/tents-hard.json';
import tnExpert from './data/tents-expert.json';
import bsEasy from './data/battleships-easy.json';
import bsMedium from './data/battleships-medium.json';
import bsHard from './data/battleships-hard.json';
import bsExpert from './data/battleships-expert.json';
import fuEasy from './data/futoshiki-easy.json';
import fuMedium from './data/futoshiki-medium.json';
import fuHard from './data/futoshiki-hard.json';
import fuExpert from './data/futoshiki-expert.json';
import knEasy from './data/kenken-easy.json';
import knMedium from './data/kenken-medium.json';
import knHard from './data/kenken-hard.json';
import knExpert from './data/kenken-expert.json';
import skEasy from './data/skyscrapers-easy.json';
import skMedium from './data/skyscrapers-medium.json';
import skHard from './data/skyscrapers-hard.json';
import skExpert from './data/skyscrapers-expert.json';
import akEasy from './data/akari-easy.json';
import akMedium from './data/akari-medium.json';
import akHard from './data/akari-hard.json';
import akExpert from './data/akari-expert.json';
import nkEasy from './data/nurikabe-easy.json';
import nkMedium from './data/nurikabe-medium.json';
import nkHard from './data/nurikabe-hard.json';
import nkExpert from './data/nurikabe-expert.json';
import ltEasy from './data/lits-easy.json';
import ltMedium from './data/lits-medium.json';
import ltHard from './data/lits-hard.json';
import ltExpert from './data/lits-expert.json';
import klEasy from './data/klotski-easy.json';
import klMedium from './data/klotski-medium.json';
import klHard from './data/klotski-hard.json';
import klExpert from './data/klotski-expert.json';
import jgEasy from './data/jigsaw-easy.json';
import jgMedium from './data/jigsaw-medium.json';
import jgHard from './data/jigsaw-hard.json';
import jgExpert from './data/jigsaw-expert.json';
import { mountJigsaw } from './ui/jigsaw';
import { CommonOptions } from './ui/shell';
import { mountShikaku } from './ui/shikaku';
import { mountFillomino } from './ui/fillomino';
import { mountHitori } from './ui/hitori';
import { mountBinairo } from './ui/binairo';
import { mountSuguru } from './ui/suguru';
import { mountPentomino } from './ui/pentomino';
import { mountCodebreak } from './ui/codebreak';
import { CODE_SPEC } from './game/codebreak';
import { getShikakuSaved, getFillominoSaved, getHitoriSaved, getBinairoSaved, getSuguruSaved, getPentominoSaved, getCodeSaved } from './game/records';
import { mountAkari } from './ui/akari';
import { mountNurikabe } from './ui/nurikabe';
import { mountLits } from './ui/lits';
import { mountKlotski } from './ui/klotski';
import { mountFutoshiki } from './ui/futoshiki';
import { mountKenken } from './ui/kenken';
import { mountSkyscrapers } from './ui/skyscrapers';
import { mountBattleships } from './ui/battleships';
import { mountTents } from './ui/tents';
import { mountSlide } from './ui/slide';
import { mountIceSlide } from './ui/iceslide';
import { GameId, getJigsawSaved, getIceSaved, getSlideSaved, getSokoSaved, getHashiSaved, getKakuroSaved, getStarSaved, getTentSaved, getBattleSaved, getFutoSaved, getSkySaved, getAkariSaved, getNurikabeSaved, getLitsSaved, getKlotskiSaved, getKenSaved, getNonoSaved, getSaved, getSavedRef, getSlitherSaved } from './game/records';
import { mountHashi } from './ui/hashi';
import { mountKakuro } from './ui/kakuro';
import { mountSokoban } from './ui/sokoban';
import { mountStarBattle } from './ui/starbattle';
import { mountNonogram } from './ui/nonogram';
import { mountSlitherlink } from './ui/slitherlink';
import { mountGame } from './ui/game';
import { PLAYABLE, DIFFS, DiffKey, JIGSAW_SIZE, HASHI_SIZE, KAKURO_SIZE, LEVELS, LEVEL_CAP, NONO_SIZE, SLIDE_SIZE, Nav, SLITHER_SIZE, STAR_COUNT, TENT_SIZE, BATTLE_SIZE, FUTO_SIZE, KENKEN_SIZE, SKY_SIZE, AKARI_SIZE, NURIKABE_SIZE, LITS_SIZE, STAR_SIZE, SHIKAKU_SIZE, FILLO_SIZE, HITORI_SIZE, BINAIRO_SIZE, SUGURU_SIZE, PENTO_COUNT, showLevels, showLobby, showTitle } from './ui/screens';
import { GameKey, showHelp } from './ui/help';
import { refreshStage } from './ui/stage';
import { askConfirm, guard } from './ui/confirm';
import { installPointerScroll } from './ui/pointer';
import { installKeys } from './ui/keys';
import { closePause, isPauseOpen, openPause } from './ui/pause';
import { enhanceGame } from './ui/dock';
import { achSummary, installAchievements, showAchievements } from './ui/achievements';
import { installSound } from './ui/sound';

const DATA: Record<DiffKey, { p: string; s: string }[]> = { easy, medium, hard, expert };

const NONO: Record<DiffKey, string[]> = { easy: nEasy, medium: nMedium, hard: nHard, expert: nExpert };

const SLITHER: Record<DiffKey, string[]> = { easy: sEasy, medium: sMedium, hard: sHard, expert: sExpert };

const HASHI: Record<DiffKey, string[]> = { easy: hEasy, medium: hMedium, hard: hHard, expert: hExpert };

const STAR: Record<DiffKey, string[]> = { easy: sbEasy, medium: sbMedium, hard: sbHard, expert: sbExpert };

const KAKURO: Record<DiffKey, string[]> = { easy: kEasy, medium: kMedium, hard: kHard, expert: kExpert };

const ICESLIDE: Record<DiffKey, string[]> = { easy: iEasy, medium: iMedium, hard: iHard, expert: iExpert };

const SLIDE: Record<DiffKey, string[]> = { easy: slEasy, medium: slMedium, hard: slHard, expert: slExpert };

const JIGSAW: Record<DiffKey, string[]> = { easy: jgEasy, medium: jgMedium, hard: jgHard, expert: jgExpert };

const BATTLE: Record<DiffKey, string[]> = { easy: bsEasy, medium: bsMedium, hard: bsHard, expert: bsExpert };

const KLOTSKI: Record<DiffKey, string[]> = { easy: klEasy, medium: klMedium, hard: klHard, expert: klExpert };
const KENKEN: Record<DiffKey, string[]> = { easy: knEasy, medium: knMedium, hard: knHard, expert: knExpert };
const FUTO: Record<DiffKey, string[]> = { easy: fuEasy, medium: fuMedium, hard: fuHard, expert: fuExpert };

const SKY: Record<DiffKey, string[]> = { easy: skEasy, medium: skMedium, hard: skHard, expert: skExpert };

const AKARI: Record<DiffKey, string[]> = { easy: akEasy, medium: akMedium, hard: akHard, expert: akExpert };
const NURIKABE: Record<DiffKey, string[]> = { easy: nkEasy, medium: nkMedium, hard: nkHard, expert: nkExpert };
const LITS: Record<DiffKey, string[]> = { easy: ltEasy, medium: ltMedium, hard: ltHard, expert: ltExpert };

const TENTS: Record<DiffKey, string[]> = { easy: tnEasy, medium: tnMedium, hard: tnHard, expert: tnExpert };

const SOKOBAN: Record<DiffKey, string[]> = { easy: oEasy, medium: oMedium, hard: oHard, expert: oExpert };

for (const d of DIFFS) if (KAKURO[d.key].length < LEVELS) LEVEL_CAP[`kakuro-${d.key}`] = KAKURO[d.key].length;
for (const d of DIFFS) if (ICESLIDE[d.key].length < LEVELS) LEVEL_CAP[`iceslide-${d.key}`] = ICESLIDE[d.key].length;
for (const d of DIFFS) if (SOKOBAN[d.key].length < LEVELS) LEVEL_CAP[`sokoban-${d.key}`] = SOKOBAN[d.key].length;
for (const d of DIFFS) if (STAR[d.key].length < LEVELS) LEVEL_CAP[`starbattle-${d.key}`] = STAR[d.key].length;

// ===== 第二批新遊戲：共用外框（src/ui/shell.ts），題庫用 glob 一次載入 =====
const BANKS = import.meta.glob<string[]>('./data/{shikaku,fillomino,hitori,binairo,suguru,pentomino,codebreak}-*.json', { eager: true, import: 'default' });
const bank = (g: string): Record<DiffKey, string[]> =>
  ({ easy: BANKS[`./data/${g}-easy.json`], medium: BANKS[`./data/${g}-medium.json`], hard: BANKS[`./data/${g}-hard.json`], expert: BANKS[`./data/${g}-expert.json`] });
interface Extra {
  data: Record<DiffKey, string[]>;
  hasSaved: (d: DiffKey) => boolean;
  run: (root: HTMLElement, o: CommonOptions, resume: boolean) => () => void;
  label: (d: DiffKey) => string;
}
function extra<R>(g: string, size: Record<DiffKey, number> | null, label: (d: DiffKey) => string, saved: (n: number) => R | null,
  mount: (root: HTMLElement, o: CommonOptions & { resume?: R | null }) => () => void): Extra {
  const sz = (d: DiffKey): number => (size ? size[d] : 0);
  return {
    data: bank(g),
    hasSaved: (d) => saved(sz(d)) !== null,
    run: (root, o, resume) => mount(root, { ...o, n: sz(o.diff as DiffKey), resume: resume ? saved(sz(o.diff as DiffKey)) : null }),
    label,
  };
}
const sq = (size: Record<DiffKey, number>) => (d: DiffKey): string => `${size[d]}×${size[d]}`;
const EXTRA: Partial<Record<GameId, Extra>> = {
  shikaku: extra('shikaku', SHIKAKU_SIZE, sq(SHIKAKU_SIZE), () => getShikakuSaved(), mountShikaku),
  fillomino: extra('fillomino', FILLO_SIZE, sq(FILLO_SIZE), getFillominoSaved, mountFillomino),
  hitori: extra('hitori', HITORI_SIZE, sq(HITORI_SIZE), getHitoriSaved, mountHitori),
  binairo: extra('binairo', BINAIRO_SIZE, sq(BINAIRO_SIZE), getBinairoSaved, mountBinairo),
  suguru: extra('suguru', SUGURU_SIZE, sq(SUGURU_SIZE), getSuguruSaved, mountSuguru),
  pentomino: extra('pentomino', null, (d) => `${PENTO_COUNT[d]} 塊`, () => getPentominoSaved(), mountPentomino),
  codebreak: extra('codebreak', null, (d) => `${CODE_SPEC[d].len} 位 ${CODE_SPEC[d].colors} 色`, () => getCodeSaved(), mountCodebreak),
};
for (const [g, ex] of Object.entries(EXTRA)) for (const d of DIFFS) if (ex.data[d.key].length < LEVELS) LEVEL_CAP[`${g}-${d.key}`] = ex.data[d.key].length;

const app = document.querySelector<HTMLDivElement>('#app')!;
let dispose: (() => void) | null = null;

// 右上角固定的玩法介紹按鈕：大廳顯示全部遊戲，進入遊戲後只顯示該遊戲
let helpGame: GameKey | null = null;
const helpBtn = document.createElement('button');
helpBtn.className = 'help-btn';
helpBtn.textContent = '?';
helpBtn.setAttribute('aria-label', '玩法介紹');
helpBtn.addEventListener('click', () => showHelp(helpGame));
document.body.append(helpBtn);

// 右上角固定的「成就」按鈕：每個畫面都能看
const achBtn = document.createElement('button');
achBtn.className = 'ach-fab';
achBtn.innerHTML = `<img src="${import.meta.env.BASE_URL}art/trophies/cup.webp" alt="" draggable="false">`;
achBtn.addEventListener('click', () => showAchievements());
document.body.append(achBtn);
const syncAch = (): void => {
  const t = `成就（已獲得 ${achSummary()}）`;
  achBtn.setAttribute('aria-label', t);
  achBtn.title = t;
};

// 遊戲中（電腦版）右上角「☰」：打開暫停選單（同 Esc）
const menuBtn = document.createElement('button');
menuBtn.className = 'menu-btn';
menuBtn.innerHTML = '<span></span><span></span><span></span>';
menuBtn.setAttribute('aria-label', '暫停選單（Esc）');
menuBtn.title = '暫停選單（Esc）';
menuBtn.hidden = true;
menuBtn.addEventListener('click', () => pause());
document.body.append(menuBtn);

// 每次換畫面先清掉上一個畫面（含遊戲的鍵盤監聽），並換成新的容器移除舊的點擊監聽
function fresh(): HTMLElement {
  if (dispose) { dispose(); dispose = null; }
  closePause();
  const el = document.createElement('div');
  app.replaceChildren(el);
  window.scrollTo(0, 0);
  refreshStage();
  return el;
}

// ===== 瀏覽器歷史：上一頁 = 回到上一個畫面（大廳 ← 選關 ← 遊戲）；大廳再上一頁會先確認是否離開網頁 =====
type St = { s: 'exit' } | { s: 'lobby' } | { s: 'levels'; g: GameId; d?: DiffKey } | { s: 'game'; g: GameId; d: DiffKey; n: number };
let current: St = { s: 'lobby' };
let exiting = false;
let skipGuard = false; // 從暫停選單離開：選單裡已說明過，不再跳離開確認

/** 該遊戲該難度的關卡數 */
const capOf = (g: GameId, d: DiffKey): number => LEVEL_CAP[`${g}-${d}`] ?? LEVELS;

function pause(): void {
  if (current.s !== 'game' || isPauseOpen()) return;
  const { g, d, n } = current;
  const name = DIFFS.find((x) => x.key === d)!.name;
  openPause({
    title: `${PLAYABLE[g]}・${name}・第 ${n} 關`,
    unfinished: guard.unfinished(),
    restart: () => app.querySelector<HTMLElement>('[data-act="restart"]')?.click(),
    prev: n > 1 ? () => nav.toGame(g, d, n - 1, false, true) : null,
    next: n < capOf(g, d) ? () => nav.toGame(g, d, n + 1, false, true) : null,
    levels: () => { skipGuard = true; history.back(); },
    lobby: () => { skipGuard = true; history.go(-2); },
  });
}

// 過關視窗的「回大廳」（src/ui/win.ts，所有遊戲共用）
app.addEventListener('click', (e) => {
  if (current.s === 'game' && (e.target as HTMLElement).closest('[data-act="lobby"]')) history.go(-2);
});

// Esc：遊戲中沒有其他視窗時打開暫停選單（其他視窗開著時交給該視窗自己關）
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || current.s !== 'game' || isPauseOpen()) return;
  if (document.querySelector('.modal:not([hidden]):not(.dismissed)')) return;
  e.preventDefault();
  pause();
}, true);

function render(st: St, resume = false): void {
  renderScreen(st, resume);
  menuBtn.hidden = st.s !== 'game';
  syncAch();
  if (st.s === 'game') {
    enhanceGame(app);
    addPauseButton();
  }
}

// 標題列「← 選關」旁的暫停按鈕（所有遊戲共用；不冒泡到各遊戲的點擊處理）
function addPauseButton(): void {
  const b = document.createElement('button');
  b.className = 'btn btn-sub pause-btn';
  b.setAttribute('aria-label', '暫停');
  b.title = '暫停（Esc）';
  b.innerHTML = '<span></span><span></span>';
  b.addEventListener('click', (e) => { e.stopPropagation(); pause(); });
  app.querySelector('.game .topbar .back')?.after(b);
}

function renderScreen(st: St, resume = false): void {
  current = st;
  if (st.s === 'lobby' || st.s === 'exit') {
    helpGame = null;
    showLobby(fresh(), nav);
  } else if (st.s === 'levels') {
    helpGame = st.g;
    showLevels(fresh(), nav, st.g, st.d);
  } else {
    helpGame = st.g;
    const { g, d, n } = st;
    const name = DIFFS.find((x) => x.key === d)!.name;
    const ex = EXTRA[g];
    if (ex) {
      dispose = ex.run(fresh(), {
        puzzle: ex.data[d][n - 1],
        n: 0,
        diff: d,
        level: n,
        title: `${name}・第 ${n} 關（${ex.label(d)}）`,
        onBack: () => history.back(),
        onNext: n < ex.data[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      }, resume);
      return;
    }
    if (g === 'nonogram') {
      const size = NONO_SIZE[d];
      dispose = mountNonogram(fresh(), {
        solution: NONO[d][n - 1],
        diff: d,
        level: n,
        resume: resume ? getNonoSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < LEVELS ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'starbattle') {
      const size = STAR_SIZE[d];
      dispose = mountStarBattle(fresh(), {
        puzzle: STAR[d][n - 1],
        n: size,
        k: STAR_COUNT[d],
        diff: d,
        level: n,
        resume: resume ? getStarSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < STAR[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'battleships') {
      const size = BATTLE_SIZE[d];
      dispose = mountBattleships(fresh(), {
        puzzle: BATTLE[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getBattleSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < BATTLE[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'klotski') {
      dispose = mountKlotski(fresh(), {
        puzzle: KLOTSKI[d][n - 1],
        diff: d,
        level: n,
        resume: resume ? getKlotskiSaved() : null,
        title: `${name}・第 ${n} 關`,
        onBack: () => history.back(),
        onNext: n < KLOTSKI[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'futoshiki') {
      const size = FUTO_SIZE[d];
      dispose = mountFutoshiki(fresh(), {
        puzzle: FUTO[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getFutoSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < FUTO[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'kenken') {
      const size = KENKEN_SIZE[d];
      dispose = mountKenken(fresh(), {
        puzzle: KENKEN[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getKenSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < KENKEN[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'skyscrapers') {
      const size = SKY_SIZE[d];
      dispose = mountSkyscrapers(fresh(), {
        puzzle: SKY[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getSkySaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < SKY[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'akari') {
      const size = AKARI_SIZE[d];
      dispose = mountAkari(fresh(), {
        puzzle: AKARI[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getAkariSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < AKARI[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'nurikabe') {
      const size = NURIKABE_SIZE[d];
      dispose = mountNurikabe(fresh(), {
        puzzle: NURIKABE[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getNurikabeSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < NURIKABE[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'lits') {
      const size = LITS_SIZE[d];
      dispose = mountLits(fresh(), {
        puzzle: LITS[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getLitsSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < LITS[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'tents') {
      const size = TENT_SIZE[d];
      dispose = mountTents(fresh(), {
        puzzle: TENTS[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getTentSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < TENTS[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'jigsaw') {
      const size = JIGSAW_SIZE[d];
      dispose = mountJigsaw(fresh(), {
        puzzle: JIGSAW[d][n - 1],
        diff: d,
        level: n,
        resume: resume ? getJigsawSaved() : null,
        title: `${name}・第 ${n} 關（${size * size} 片）`,
        onBack: () => history.back(),
        onNext: n < LEVELS ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'slide') {
      const size = SLIDE_SIZE[d];
      dispose = mountSlide(fresh(), {
        puzzle: SLIDE[d][n - 1],
        diff: d,
        level: n,
        resume: resume ? getSlideSaved() : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < LEVELS ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'iceslide') {
      dispose = mountIceSlide(fresh(), {
        puzzle: ICESLIDE[d][n - 1],
        diff: d,
        level: n,
        resume: resume ? getIceSaved() : null,
        title: `${name}・第 ${n} 關`,
        onBack: () => history.back(),
        onNext: n < ICESLIDE[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'sokoban') {
      dispose = mountSokoban(fresh(), {
        puzzle: SOKOBAN[d][n - 1],
        diff: d,
        level: n,
        resume: resume ? getSokoSaved() : null,
        title: `${name}・第 ${n} 關`,
        onBack: () => history.back(),
        onNext: n < SOKOBAN[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'kakuro') {
      const size = KAKURO_SIZE[d];
      dispose = mountKakuro(fresh(), {
        puzzle: KAKURO[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getKakuroSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < KAKURO[d].length ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'hashi') {
      const size = HASHI_SIZE[d];
      dispose = mountHashi(fresh(), {
        puzzle: HASHI[d][n - 1],
        n: size,
        diff: d,
        level: n,
        resume: resume ? getHashiSaved() : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < LEVELS ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    if (g === 'slitherlink') {
      const size = SLITHER_SIZE[d];
      dispose = mountSlitherlink(fresh(), {
        puzzle: SLITHER[d][n - 1],
        diff: d,
        level: n,
        resume: resume ? getSlitherSaved(size) : null,
        title: `${name}・第 ${n} 關（${size}×${size}）`,
        onBack: () => history.back(),
        onNext: n < LEVELS ? () => nav.toGame(g, d, n + 1, false, true) : null,
      });
      return;
    }
    dispose = mountGame(fresh(), {
      puzzle: DATA[d][n - 1].p,
      solution: DATA[d][n - 1].s,
      diff: d,
      level: n,
      resume: resume ? getSaved() : null,
      title: `${name}・第 ${n} 關`,
      onBack: () => history.back(),
      onNext: n < LEVELS ? () => nav.toGame(g, d, n + 1, false, true) : null,
    });
  }
}

/** 前往新畫面（加一筆歷史）；replace 則取代目前這筆 */
function go(st: St, resume = false, replace = false): void {
  if (replace) history.replaceState(st, '');
  else history.pushState(st, '');
  render(st, resume);
}

const nav: Nav = {
  toLobby: () => go({ s: 'lobby' }, false, true),
  back: () => history.back(),
  toLevels: (g, d) => go({ s: 'levels', g, d }),
  toResume: (g) => {
    const s = getSavedRef(g);
    const dk = s?.d as DiffKey;
    const ok = !s ? null : EXTRA[g] ? (dk in DATA && EXTRA[g]!.hasSaved(dk)) || null : g === 'sudoku' ? getSaved() : g === 'nonogram' ? (dk in NONO_SIZE ? getNonoSaved(NONO_SIZE[dk]) : null) : g === 'hashi' ? getHashiSaved() : g === 'starbattle' ? (dk in STAR_SIZE ? getStarSaved(STAR_SIZE[dk]) : null) : g === 'kakuro' ? (dk in KAKURO_SIZE ? getKakuroSaved(KAKURO_SIZE[dk]) : null) : g === 'sokoban' ? getSokoSaved() : g === 'iceslide' ? getIceSaved() : g === 'slide' ? getSlideSaved() : g === 'jigsaw' ? getJigsawSaved() : g === 'klotski' ? getKlotskiSaved() : g === 'kenken' ? (dk in KENKEN_SIZE ? getKenSaved(KENKEN_SIZE[dk]) : null) : g === 'futoshiki' ? (dk in FUTO_SIZE ? getFutoSaved(FUTO_SIZE[dk]) : null) : g === 'skyscrapers' ? (dk in SKY_SIZE ? getSkySaved(SKY_SIZE[dk]) : null) : g === 'battleships' ? (dk in BATTLE_SIZE ? getBattleSaved(BATTLE_SIZE[dk]) : null) : g === 'akari' ? (dk in AKARI_SIZE ? getAkariSaved(AKARI_SIZE[dk]) : null) : g === 'nurikabe' ? (dk in NURIKABE_SIZE ? getNurikabeSaved(NURIKABE_SIZE[dk]) : null) : g === 'lits' ? (dk in LITS_SIZE ? getLitsSaved(LITS_SIZE[dk]) : null) : g === 'tents' ? (dk in TENT_SIZE ? getTentSaved(TENT_SIZE[dk]) : null) : dk in SLITHER_SIZE ? getSlitherSaved(SLITHER_SIZE[dk]) : null;
    if (s && ok && s.d in DATA && s.n >= 1 && s.n <= LEVELS) nav.toGame(g, s.d as DiffKey, s.n, true);
    else nav.toLobby();
  },
  toGame: (g, d, n, resume = false, replace = false) => go({ s: 'game', g, d, n }, resume, replace),
};

window.addEventListener('popstate', async (e) => {
  const st = e.state as St | null;
  if (exiting) { history.back(); return; }
  if (!st || st.s === 'exit') {
    // 已退到最底：先確認是否真的要離開網頁
    const ok = await askConfirm('要離開企鵝益智屋嗎？', '離開', '留下');
    if (ok) { exiting = true; guard.skip = true; history.back(); }
    else history.pushState({ s: 'lobby' } satisfies St, '');
    return;
  }
  helpBtn.hidden = false;
  const skip = skipGuard;
  skipGuard = false;
  if (current.s === 'game' && !skip && guard.unfinished()) {
    // 未過關要離開遊戲（← 選關、瀏覽器上一頁）：留在原畫面並打開暫停選單
    history.pushState(current, '');
    pause();
    return;
  }
  render(st, st.s === 'game');
});

// 關閉分頁／重新整理時，若遊戲進行中，請瀏覽器跳出確認（手機瀏覽器可能不支援）
window.addEventListener('beforeunload', (e) => {
  if (!guard.skip && guard.dirty()) { e.preventDefault(); e.returnValue = ''; }
});

installPointerScroll();
installKeys();
installAchievements();
installSound();

// 底部放一筆「離開確認」用的歷史，再放大廳；一打開先顯示開始畫面（不佔歷史，按「開始遊戲」進大廳）
history.replaceState({ s: 'exit' } satisfies St, '');
history.pushState({ s: 'lobby' } satisfies St, '');
helpBtn.hidden = true;
achBtn.hidden = true;
showTitle(fresh(), () => {
  helpBtn.hidden = false;
  achBtn.hidden = false;
  render({ s: 'lobby' });
});
