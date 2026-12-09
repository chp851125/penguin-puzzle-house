// 滑動拼圖遊戲畫面（SVG）：點空格旁同一列／行的磚塊，磚塊就滑向空格；把數字排成 1、2、3…，空格在右下角就過關
import { isModalOpen } from './help';
import { SokoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { DX, DY, isSolved, parseSlide, sizeOf, solveSlide, step } from '../game/slide';

export const SLIDE_HINTS = 3;

export interface SlideOptions {
  puzzle: string;
  diff: string;
  level: number;
  resume?: SokoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

const U = 64;
const M = 6;
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

export function mountSlide(root: HTMLElement, opts: SlideOptions): () => void {
  const board = parseSlide(opts.puzzle);
  const n = sizeOf(board);
  const N = n * n;
  const moves: number[] = []; // 空格每一步的方向（0 上 1 右 2 下 3 左）
  let hints = SLIDE_HINTS;
  let secs = 0;
  let won = false;
  let finished = false;

  root.innerHTML = `
    <main class="game nono sokoban slidepz">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="sk-ctrl">
        <div class="sk-steps">移動<b>0</b></div>
      </div>
      <div class="tools">
        <button class="btn btn-sub tb" data-act="undo"><i>↶</i><span>復原</span></button>
        <button class="btn btn-sub tb" data-act="hint"><i>💡</i><span>提示</span><b class="cnt">${hints}</b></button>
        <button class="btn btn-danger tb" data-act="restart"><i>↺</i><span>重來</span></button>
        ${opts.onNext ? '<button class="btn btn-sub tb" data-act="skip"><i>⏭</i><span>下一關</span></button>' : ''}
      </div>
      </div>
      <div class="modal" hidden>
        <div class="modal-card">
          <p>確定要重新開始本關嗎？目前的進度會清空。</p>
          <div class="modal-btns">
            <button class="btn btn-sub" data-act="cancel">取消</button>
            <button class="btn btn-danger" data-act="confirm">重新開始</button>
          </div>
        </div>
      </div>
      <div class="modal win-modal" hidden role="dialog" aria-modal="true">
        <div class="modal-card win-card">
          <h3>🎉 過關了！</h3>
          <p class="win-time"></p>
          <div class="modal-btns win-btns">
            <button class="btn btn-sub" data-act="levels">回選關</button>
            ${opts.onNext ? '<button class="btn" data-act="next">下一關</button>' : ''}
          </div>
        </div>
      </div>
      ${decorHtml(1)}
    </main>`;

  // ===== 建立 SVG 盤面 =====
  const S = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${S} ${S}`, class: 'sl-svg sk-svg', role: 'img', 'aria-label': '滑動拼圖盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: S - 4, height: S - 4, rx: 12, class: 'sl-bg' }));
  svg.append(svgEl('rect', { x: M, y: M, width: n * U, height: n * U, rx: 8, class: 'sd-floor' }));
  const px = (i: number) => M + (i % n) * U;
  const py = (i: number) => M + Math.floor(i / n) * U;
  const tiles: SVGGElement[] = [];
  for (let v = 1; v < N; v++) {
    const hr = Math.floor((v - 1) / n), hc = (v - 1) % n;
    const hue = 195 + (n > 1 ? (hc / (n - 1)) * 150 : 0);
    const lig = 82 - (n > 1 ? (hr / (n - 1)) * 12 : 0);
    const g = svgEl('g', { class: 'sd-tile' });
    g.append(svgEl('rect', { x: 2.5, y: 2.5, width: U - 5, height: U - 5, rx: 10, class: 'sd-body', style: `fill:hsl(${hue.toFixed(0)} 75% ${lig.toFixed(0)}%)` }));
    g.append(svgEl('path', { d: `M10 16q2-6 9-7`, class: 'sd-shine' }));
    const t = svgEl('text', { x: U / 2, y: U / 2 + 1, class: 'sd-num' });
    t.textContent = String(v);
    g.append(t);
    svg.append(g);
    tiles[v] = g;
  }
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const stepsEl = root.querySelector<HTMLElement>('.sk-steps b')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;

  const cur = board.slice();

  function go(d: number): boolean {
    if (!step(cur, n, d)) return false;
    moves.push(d);
    return true;
  }

  function undo(): void {
    const d = moves.pop();
    if (d === undefined) return;
    step(cur, n, (d + 2) % 4);
  }

  const touched = (): boolean => moves.length > 0;

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('slide', { d: opts.diff, n: opts.level, moves: moves.slice(), secs, hints });
  }

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    let ok = true;
    for (const d of rs.moves) if (!go(d)) { ok = false; break; }
    if (!ok) { while (moves.length) undo(); } // 存檔不合法就從頭開始
    else { hints = Math.max(0, Math.min(SLIDE_HINTS, rs.hints)); secs = Math.max(0, Math.floor(rs.secs)); }
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  function render(): void {
    for (let i = 0; i < N; i++) {
      const v = cur[i];
      if (!v) continue;
      tiles[v].style.transform = `translate(${px(i)}px, ${py(i)}px)`;
      tiles[v].classList.toggle('ok', v - 1 === i);
    }
    stepsEl.textContent = String(moves.length);
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    won = isSolved(cur);
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}・移動 ${moves.length} 步`;
    if (won && !finished) {
      finished = true;
      recordClear('slide', opts.diff, opts.level, secs);
      clearSaved('slide');
    } else persist();
  }

  /** 點到的磚塊與空格同一列／行：空格朝它一路移過去（等於把中間的磚塊一起推向空格） */
  function tapCell(c: number): void {
    if (won) return;
    msgEl.textContent = '';
    const b = cur.indexOf(0);
    const dx = (c % n) - (b % n), dy = Math.floor(c / n) - Math.floor(b / n);
    if ((dx !== 0 && dy !== 0) || (dx === 0 && dy === 0)) {
      if (dx !== 0 || dy !== 0) msgEl.textContent = '要點空格旁同一列或同一行的磚塊才能滑動';
      return;
    }
    const d = dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0;
    for (let k = Math.abs(dx || dy); k > 0; k--) go(d);
    render();
  }

  function doHint(): void {
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    const sol = solveSlide(cur, n);
    if (!sol || !sol.length) { msgEl.textContent = '已經排好了'; return; }
    const b = cur.indexOf(0);
    const x = (b % n) + DX[sol[0]], y = Math.floor(b / n) + DY[sol[0]];
    const tile = cur[y * n + x];
    hints--;
    go(sol[0]);
    msgEl.textContent = `提示：移動 ${tile} 號磚（可按「復原」回到之前）`;
  }

  function doRestart(): void {
    while (moves.length) undo();
    hints = SLIDE_HINTS;
    secs = 0;
    finished = false;
    msgEl.textContent = '';
    clearSaved('slide');
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'undo') { if (!won) { undo(); msgEl.textContent = ''; } }
    else if (act === 'hint') { if (!won) doHint(); }
    else if (act === 'restart') modal.hidden = false;
    else if (act === 'back' || act === 'levels') return opts.onBack();
    else if (act === 'next') return opts.onNext?.();
    else if (act === 'skip') {
      void askConfirm(`這一關還沒過關，確定要直接進下一關嗎？${isEnabled() ? '本關進度會先保存。' : '紀錄是關閉的，進度不會保存。'}`, '下一關', '繼續玩')
        .then((ok) => { if (ok) opts.onNext?.(); });
      return;
    }
    else if (act === 'cancel') modal.hidden = true;
    else if (act === 'confirm') { doRestart(); modal.hidden = true; }
    render();
  });

  svg.addEventListener('pointerup', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 0)) return;
    const box = svg.getBoundingClientRect();
    const cx = Math.floor((((e.clientX - box.left) / box.width) * S - M) / U);
    const cy = Math.floor((((e.clientY - box.top) / box.height) * S - M) / U);
    if (cx < 0 || cy < 0 || cx >= n || cy >= n) return;
    tapCell(cy * n + cx);
  });

  guard.unfinished = () => !won;
  guard.dirty = () => !won && (secs > 0 || touched());

  // 方向鍵＝磚塊要往哪個方向滑（空格往反方向移）
  const KEYS: Record<string, number> = { ArrowUp: 2, ArrowRight: 3, ArrowDown: 0, ArrowLeft: 1, w: 2, d: 3, s: 0, a: 1, W: 2, D: 3, S: 0, A: 1 };
  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || won) return;
    if (!modal.hidden) { if (e.key === 'Escape') modal.hidden = true; return; }
    if (e.key in KEYS) { msgEl.textContent = ''; go(KEYS[e.key]); render(); }
    else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') { undo(); msgEl.textContent = ''; render(); }
    else return;
    e.preventDefault();
  };
  document.addEventListener('keydown', onKey);

  render();
  return () => {
    persist();
    guard.unfinished = () => false;
    guard.dirty = () => false;
    window.clearInterval(timer);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', persist);
  };
}
