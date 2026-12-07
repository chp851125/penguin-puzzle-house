import './style.css';
import easy from './data/easy.json';
import medium from './data/medium.json';
import hard from './data/hard.json';
import expert from './data/expert.json';
import { getSaved } from './game/records';
import { mountGame } from './ui/game';
import { DIFFS, DiffKey, LEVELS, Nav, showLevels, showLobby } from './ui/screens';
import { GameKey, showHelp } from './ui/help';
import { refreshStage } from './ui/stage';

const DATA: Record<DiffKey, { p: string; s: string }[]> = { easy, medium, hard, expert };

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

// 每次換畫面先清掉上一個畫面（含遊戲的鍵盤監聽），並換成新的容器移除舊的點擊監聽
function fresh(): HTMLElement {
  if (dispose) { dispose(); dispose = null; }
  const el = document.createElement('div');
  app.replaceChildren(el);
  window.scrollTo(0, 0);
  refreshStage();
  return el;
}

const nav: Nav = {
  toLobby: () => { helpGame = null; showLobby(fresh(), nav); },
  toLevels: (d) => { helpGame = 'sudoku'; showLevels(fresh(), nav, d); },
  toResume: () => {
    const s = getSaved();
    if (s && s.d in DATA && s.n >= 1 && s.n <= LEVELS) nav.toGame(s.d as DiffKey, s.n, true);
    else nav.toLobby();
  },
  toGame: (d, n, resume = false) => {
    helpGame = 'sudoku';
    const name = DIFFS.find((x) => x.key === d)!.name;
    dispose = mountGame(fresh(), {
      puzzle: DATA[d][n - 1].p,
      solution: DATA[d][n - 1].s,
      diff: d,
      level: n,
      resume: resume ? getSaved() : null,
      title: `${name}・第 ${n} 關`,
      onBack: () => nav.toLevels(d),
      onNext: n < LEVELS ? () => nav.toGame(d, n + 1) : null,
    });
  },
};

nav.toLobby();
