import './style.css';
import easy from './data/easy.json';
import medium from './data/medium.json';
import hard from './data/hard.json';
import expert from './data/expert.json';
import { getSaved } from './game/records';
import { mountGame } from './ui/game';
import { DIFFS, DiffKey, LEVELS, Nav, showDifficulty, showHelp, showLevels, showLobby } from './ui/screens';

const DATA: Record<DiffKey, { p: string; s: string }[]> = { easy, medium, hard, expert };

const app = document.querySelector<HTMLDivElement>('#app')!;
let dispose: (() => void) | null = null;

// 每次換畫面先清掉上一個畫面（含遊戲的鍵盤監聽），並換成新的容器移除舊的點擊監聽
function fresh(): HTMLElement {
  if (dispose) { dispose(); dispose = null; }
  const el = document.createElement('div');
  app.replaceChildren(el);
  window.scrollTo(0, 0);
  return el;
}

const nav: Nav = {
  toLobby: () => showLobby(fresh(), nav),
  toHelp: () => showHelp(fresh(), nav),
  toDiff: () => showDifficulty(fresh(), nav),
  toLevels: (d) => showLevels(fresh(), nav, d),
  toResume: () => {
    const s = getSaved();
    if (s && s.d in DATA && s.n >= 1 && s.n <= LEVELS) nav.toGame(s.d as DiffKey, s.n, true);
    else nav.toLobby();
  },
  toGame: (d, n, resume = false) => {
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
