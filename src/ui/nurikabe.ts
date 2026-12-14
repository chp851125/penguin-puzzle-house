// 數黑遊戲畫面（SVG）：塗黑格圍出島；每座島剛好一個數字＝格數，黑格全部相連且沒有 2×2 黑塊
import { isModalOpen } from './help';
import { NonoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { winCardHtml } from './win';
import { boardState, createUndo, UNDO_BTN } from './undo';

export const NURIKABE_HINTS = 3;

export interface NurikabeOptions {
  puzzle: string; // "盤面|解答"，格式見 scripts/gen-nurikabe.ts
  n: number;
  diff: string;
  level: number;
  resume?: NonoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

const U = 40;
const M = 8;
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

export function mountNurikabe(root: HTMLElement, opts: NurikabeOptions): () => void {
  const [grid, solStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const clue = Array.from(grid, (ch) => (ch === '.' ? 0 : parseInt(ch, 36)));
  const sol = Array.from(solStr, (ch) => ch === '1');
  const near = Array.from({ length: N }, (_, i) =>
    [i >= n ? i - n : -1, i < N - n ? i + n : -1, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].filter((j) => j >= 0));
  const cells: number[] = new Array(N).fill(0); // 0 空 1 黑 2 打點（是島）
  const locked = new Set<number>();
  let hints = NURIKABE_HINTS;
  let secs = 0;
  let selected = -1;
  let mode: 1 | 2 = 1;
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.cells.length === N) {
    rs.cells.forEach((v, i) => { cells[i] = clue[i] ? 0 : v; });
    hints = Math.max(0, Math.min(NURIKABE_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono starbattle nurikabe">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="tools">
        <button class="btn btn-sub tb on" data-act="mode-sea" aria-pressed="true"><i>⬛</i><span>塗黑</span></button>
        <button class="btn btn-sub tb" data-act="mode-dot" aria-pressed="false"><i>•</i><span>打點</span></button>
        ${UNDO_BTN}
        <button class="btn btn-sub tb" data-act="hint"><i>❓</i><span>提示</span><b class="cnt">${hints}</b></button>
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
        ${winCardHtml(opts.title, !!opts.onNext)}
      </div>
      ${decorHtml(1)}
    </main>`;

  // ===== 建立 SVG 盤面 =====
  const size = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': '數黑盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number) => M + c * U;
  const rects: SVGRectElement[] = [];
  const dots: SVGCircleElement[] = [];
  const clueEls = new Map<number, SVGTextElement>();
  for (let i = 0; i < N; i++) {
    const x = X(i % n), y = X(Math.floor(i / n));
    const rect = svgEl('rect', { x, y, width: U, height: U, class: 'nk-cell' });
    const dot = svgEl('circle', { cx: x + U / 2, cy: y + U / 2, r: 4.5, class: 'nk-dot' });
    rects.push(rect);
    dots.push(dot);
    svg.append(rect, dot);
    if (clue[i]) {
      const el = svgEl('text', { x: x + U / 2, y: y + U / 2 + 1, class: 'nk-clue' });
      el.textContent = String(clue[i]);
      svg.append(el);
      clueEls.set(i, el);
    }
  }
  svg.append(svgEl('rect', { x: X(0), y: X(0), width: n * U, height: n * U, class: 'sb-frame' }));
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;
  const seaBtn = root.querySelector<HTMLElement>('[data-act="mode-sea"]')!;
  const dotBtn = root.querySelector<HTMLElement>('[data-act="mode-dot"]')!;

  const touched = (): boolean => cells.some((v) => v !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('nurikabe', { d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints });
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const isWon = (): boolean => sol.every((s, i) => (cells[i] === 1) === s);

  /** 依 ok 把相鄰的格子分群 */
  function groups(ok: (i: number) => boolean): number[][] {
    const seen = new Set<number>();
    const out: number[][] = [];
    for (let i = 0; i < N; i++) {
      if (seen.has(i) || !ok(i)) continue;
      const q = [i];
      seen.add(i);
      for (let k = 0; k < q.length; k++) {
        for (const j of near[q[k]]) if (!seen.has(j) && ok(j)) { seen.add(j); q.push(j); }
      }
      out.push(q);
    }
    return out;
  }

  const history = createUndo(boardState([cells], locked));

  function render(): void {
    history.track();
    const bad = new Set<number>(); // 2×2 黑塊
    for (let i = 0; i < N; i++) {
      if (i % n === n - 1 || i >= N - n) continue;
      const block = [i, i + 1, i + n, i + n + 1];
      if (block.every((j) => cells[j] === 1)) block.forEach((j) => bad.add(j));
    }
    const state = new Map<number, 'ok' | 'bad'>();
    // 沒塗黑的區域剛好一個數字且格數相符＝完成；區域太小＝錯
    for (const g of groups((i) => cells[i] !== 1)) {
      const nums = g.filter((i) => clue[i]);
      for (const i of nums) {
        if (g.length < clue[i]) state.set(i, 'bad');
        else if (nums.length === 1 && g.length === clue[i]) state.set(i, 'ok');
      }
    }
    // 已確定是島的格子（數字與打點）：兩個數字相連、或超過格數＝錯
    for (const g of groups((i) => clue[i] > 0 || cells[i] === 2)) {
      const nums = g.filter((i) => clue[i]);
      for (const i of nums) if (nums.length > 1 || g.length > clue[i]) state.set(i, 'bad');
    }
    for (let i = 0; i < N; i++) {
      rects[i].classList.toggle('sea', cells[i] === 1);
      rects[i].classList.toggle('bad', bad.has(i));
      rects[i].classList.toggle('locked', locked.has(i));
      dots[i].classList.toggle('on', cells[i] === 2);
      dots[i].classList.toggle('locked', locked.has(i));
    }
    for (const [i, el] of clueEls) {
      el.classList.toggle('ok', state.get(i) === 'ok');
      el.classList.toggle('bad', state.get(i) === 'bad');
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    seaBtn.classList.toggle('on', mode === 1);
    dotBtn.classList.toggle('on', mode === 2);
    seaBtn.setAttribute('aria-pressed', String(mode === 1));
    dotBtn.setAttribute('aria-pressed', String(mode === 2));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    if (won && !finished) {
      finished = true;
      recordClear('nurikabe', opts.diff, opts.level, secs);
      clearSaved('nurikabe');
    } else persist();
  }

  // ===== 點擊與拖曳：第一格決定要放上還是擦掉；拖曳放上時只填空格，擦掉時只擦同一種記號 =====
  let drag: { from: number; val: number } | null = null;
  const cellAt = (clientX: number, clientY: number): number => {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * size - M;
    const y = ((clientY - box.top) / box.height) * size - M;
    const c = Math.floor(x / U), r = Math.floor(y / U);
    return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c;
  };
  const paint = (i: number, val: number): void => {
    if (!clue[i] && !locked.has(i)) cells[i] = val;
  };

  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 2)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || clue[i]) return;
    e.preventDefault();
    selected = i;
    const m = e.pointerType === 'mouse' && e.button === 2 ? 2 : mode; // 電腦右鍵＝打點
    const val = cells[i] === m ? 0 : m;
    drag = { from: val ? 0 : cells[i], val };
    paint(i, val);
    msgEl.textContent = '';
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || clue[i] || cells[i] !== drag.from || drag.from === drag.val) return;
    paint(i, drag.val);
    selected = i;
    render();
  });
  const endDrag = (): void => { drag = null; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  function doHint(): void {
    if (selected < 0) { msgEl.textContent = '請先點選一格，再按提示'; return; }
    if (locked.has(selected)) { msgEl.textContent = '這格已經是提示填入的'; return; }
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    const want = sol[selected] ? 1 : 2;
    hints--;
    cells[selected] = want;
    locked.add(selected);
    msgEl.textContent = want === 1 ? '這格是黑格，已塗黑並鎖定' : '這格是島，已打點並鎖定';
  }

  function doRestart(): void {
    cells.fill(0);
    locked.clear();
    hints = NURIKABE_HINTS;
    secs = 0;
    selected = -1;
    finished = false;
    msgEl.textContent = '';
    clearSaved('nurikabe');
    history.clear();
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'mode-sea') mode = 1;
    else if (act === 'mode-dot') mode = 2;
    else if (act === 'hint') doHint();
    else if (act === 'undo') { if (!won) { history.undo(); msgEl.textContent = ''; } }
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

  guard.unfinished = () => !won;
  guard.dirty = () => !won && (secs > 0 || touched());

  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || won) return;
    if (!modal.hidden) { if (e.key === 'Escape') modal.hidden = true; return; }
    const key = e.key;
    const move = (dr: number, dc: number): void => {
      if (selected < 0) selected = 0;
      else {
        const r = Math.min(n - 1, Math.max(0, Math.floor(selected / n) + dr));
        const c = Math.min(n - 1, Math.max(0, (selected % n) + dc));
        selected = r * n + c;
      }
    };
    if (key === 'ArrowUp') move(-1, 0);
    else if (key === 'ArrowDown') move(1, 0);
    else if (key === 'ArrowLeft') move(0, -1);
    else if (key === 'ArrowRight') move(0, 1);
    else if ((key === ' ' || key === 'Enter' || key === 'x' || key === 'X' || key === 'Backspace' || key === 'Delete') && selected >= 0) {
      const v = key === 'x' || key === 'X' ? 2 : key === 'Backspace' || key === 'Delete' ? 0 : 1;
      paint(selected, cells[selected] === v ? 0 : v);
    } else return;
    e.preventDefault();
    render();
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
    history.dispose();
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
}
