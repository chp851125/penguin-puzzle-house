// 猜密碼遊戲畫面：看線索的回饋推出密碼；● 顏色和位置都對、○ 顏色對但位置不對
import { SokoSaved } from '../game/records';
import { CODE_SPEC, feedback } from '../game/codebreak';
import { CommonOptions, mountFrame, resumeNums, tb } from './shell';

export const CODE_HINTS = 3;
export const PEG_COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac', '#a47148'];
const PEG_NAMES = ['紅', '橘', '黃', '綠', '藍', '紫', '粉', '咖啡'];

export function mountCodebreak(root: HTMLElement, opts: CommonOptions & { resume?: SokoSaved | null }): () => void {
  const [codeStr, clueStr] = opts.puzzle.split('|');
  const { len, colors } = CODE_SPEC[opts.diff] ?? { len: codeStr.length, colors: 8 };
  const code = Array.from(codeStr, Number);
  const clues = clueStr.split(',').map((s) => Array.from(s, Number));
  const SPACE = colors ** len;
  const guesses: number[][] = [];
  const revealed = new Set<number>(); // 提示公開的位置
  const cur: number[] = new Array(len).fill(-1);
  let slot = 0;
  let solved = false;
  let start = { hints: CODE_HINTS, secs: 0 };
  const enc = (g: number[]): number => g.reduce((a, v, k) => a + v * colors ** k, 0);
  const dec = (x: number): number[] => Array.from({ length: len }, (_, k) => Math.floor(x / colors ** k) % colors);
  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    for (const m of rs.moves) {
      if (m < SPACE) guesses.push(dec(m));
      else if (m - SPACE < len) revealed.add(m - SPACE);
    }
    start = resumeNums(rs, CODE_HINTS);
  }
  for (const k of revealed) cur[k] = code[k];
  solved = guesses.some((g) => g.join('') === codeStr);

  const frame = mountFrame(root, {
    id: 'codebreak', cls: 'codebreak', opts,
    pad: `<div class="cb-pad" style="--pc:${colors > 6 ? 4 : 3}">${Array.from({ length: colors }, (_, c) => `<button class="btn btn-sub cb-color" data-c="${c}" aria-label="${PEG_NAMES[c]}" style="--peg:${PEG_COLORS[c]}"><span>${c + 1}</span></button>`).join('')}</div>`,
    tools: tb('submit', '✔', '送出') + tb('erase', '⌫', '清除'),
    hints: start.hints, secs: start.secs,
    isWon: () => solved,
    touched: () => guesses.length > 0 || cur.some((v, k) => v >= 0 && !revealed.has(k)),
    snapshot: (secs, hints) => ({ d: opts.diff, n: opts.level, moves: [...guesses.map(enc), ...[...revealed].map((k) => SPACE + k)], secs, hints }),
    restart: () => { guesses.length = 0; revealed.clear(); cur.fill(-1); slot = 0; solved = false; },
    act: (act, el) => {
      if (el.dataset.c) put(Number(el.dataset.c));
      else if (el.dataset.slot) { slot = Number(el.dataset.slot); frame.msg(''); }
      else if (act === 'submit') submit();
      else if (act === 'erase') { if (!revealed.has(slot)) cur[slot] = -1; }
      else if (act === 'hint') doHint();
    },
    key: (e) => {
      const k = e.key;
      if (/^[1-9]$/.test(k) && Number(k) <= colors) put(Number(k) - 1);
      else if (k === 'ArrowLeft') slot = Math.max(0, slot - 1);
      else if (k === 'ArrowRight') slot = Math.min(len - 1, slot + 1);
      else if (k === 'Backspace' || k === 'Delete') {
        if (cur[slot] < 0 || revealed.has(slot)) slot = Math.max(0, slot - 1);
        if (!revealed.has(slot)) cur[slot] = -1;
      } else if (k === 'Enter') submit();
      else return false;
      return true;
    },
    state: {
      get: () => JSON.stringify([guesses, [...revealed], cur, solved]),
      set: (v) => {
        const [g, r, c, done] = JSON.parse(v) as [number[][], number[], number[], boolean];
        guesses.splice(0, guesses.length, ...g);
        revealed.clear();
        r.forEach((k) => revealed.add(k));
        cur.splice(0, cur.length, ...c);
        solved = done;
      },
    },
    render,
  });

  frame.box.innerHTML = `<div class="cb-board">
    <div class="cb-list"></div>
    <div class="cb-cur"><span class="cb-tag">猜</span><div class="cb-pegs"></div></div>
  </div>`;
  const list = frame.box.querySelector<HTMLElement>('.cb-list')!;
  const curEl = frame.box.querySelector<HTMLElement>('.cb-pegs')!;

  const peg = (v: number, extra = ''): string =>
    v < 0 ? `<span class="cb-peg empty${extra}"></span>` : `<span class="cb-peg${extra}" style="--peg:${PEG_COLORS[v]}">${v + 1}</span>`;
  const fbHtml = (g: number[]): string => {
    const [a, b] = feedback(code, g);
    const dots = Array.from({ length: len }, (_, k) => `<i class="${k < a ? 'x' : k < a + b ? 'o' : ''}"></i>`).join('');
    return `<span class="cb-fb" style="--cols:${Math.ceil(len / 2)}" aria-label="${a} 個位置顏色都對，${b} 個顏色對但位置不對">${dots}</span><span class="cb-fbt">${a}●${b}○</span>`;
  };
  const row = (g: number[], tag: string, cls: string): string =>
    `<div class="cb-row ${cls}"><span class="cb-tag">${tag}</span><div class="cb-pegs">${g.map((v) => peg(v)).join('')}</div>${fbHtml(g)}</div>`;

  function render(): void {
    list.innerHTML = clues.map((g, k) => row(g, `線索${k + 1}`, 'clue')).join('') +
      guesses.map((g, k) => row(g, `第${k + 1}次`, 'mine')).join('');
    curEl.innerHTML = cur.map((v, k) => `<button class="cb-slot${k === slot ? ' sel' : ''}${revealed.has(k) ? ' locked' : ''}" data-slot="${k}" aria-label="第 ${k + 1} 位">${peg(v)}</button>`).join('');
    list.scrollTop = list.scrollHeight;
    frame.update();
  }

  /** 選到提示公開的位置時，往後跳到第一個可以填的位置 */
  const skipRevealed = (): void => {
    for (let d = 0; d < len && revealed.has(slot); d++) slot = (slot + 1) % len;
  };
  function put(c: number): void {
    skipRevealed();
    if (revealed.has(slot)) { frame.msg('全部位置都公開了'); return; }
    frame.msg('');
    cur[slot] = c;
    // 自動跳到下一個還沒填的位置
    for (let d = 1; d <= len; d++) {
      const k = (slot + d) % len;
      if (cur[k] < 0) { slot = k; return; }
    }
  }
  function submit(): void {
    if (cur.some((v) => v < 0)) { frame.msg(`請先把 ${len} 個位置都填上顏色`); return; }
    guesses.push(cur.slice());
    if (cur.join('') === codeStr) { solved = true; return; }
    const [a, b] = feedback(code, cur);
    frame.msg(`${a} 個位置顏色都對、${b} 個顏色對但位置不對`);
  }
  function doHint(): void {
    const k = !revealed.has(slot) ? slot : [...Array(len).keys()].find((x) => !revealed.has(x));
    if (k === undefined) { frame.msg('全部位置都公開了'); return; }
    if (!frame.useHint()) return;
    revealed.add(k);
    cur[k] = code[k];
    skipRevealed();
    frame.msg(`第 ${k + 1} 位是「${PEG_NAMES[code[k]]}」，已填入並鎖定`);
  }

  render();
  return () => frame.dispose();
}
