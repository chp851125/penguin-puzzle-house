// 燈謎遊戲畫面（SVG）：在白格放燈照亮全部白格；燈沿直線照到牆為止，燈不能互照；牆上數字＝上下左右的燈數
import { isModalOpen } from './help';
import { NonoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { winCardHtml } from './win';
import { boardState, createUndo, UNDO_BTN } from './undo';

export const AKARI_HINTS = 3;

export interface AkariOptions {
  puzzle: string; // "盤面|解答"，格式見 scripts/gen-akari.ts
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

export function mountAkari(root: HTMLElement, opts: AkariOptions): () => void {
  const [grid, bulbStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const wall = Array.from(grid, (ch) => ch !== '.');
  const sol = Array.from(bulbStr, (ch) => ch === '1');
  const near: number[][] = []; // 上下左右的白格
  const sees: number[][] = []; // 直線照得到的其他白格
  for (let i = 0; i < N; i++) {
    near.push([]);
    sees.push([]);
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      let r = Math.floor(i / n) + dr, c = (i % n) + dc;
      let first = true;
      while (r >= 0 && c >= 0 && r < n && c < n && !wall[r * n + c]) {
        if (first) near[i].push(r * n + c);
        first = false;
        if (!wall[i]) sees[i].push(r * n + c);
        r += dr; c += dc;
      }
    }
  }
  const cells: number[] = new Array(N).fill(0); // 0 空 1 燈 2 打點（沒有燈）
  const locked = new Set<number>();
  let hints = AKARI_HINTS;
  let secs = 0;
  let selected = -1;
  let mode: 1 | 2 = 1;
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.cells.length === N) {
    rs.cells.forEach((v, i) => { cells[i] = wall[i] ? 0 : v; });
    hints = Math.max(0, Math.min(AKARI_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono starbattle akari">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="tools">
        <button class="btn btn-sub tb on" data-act="mode-bulb" aria-pressed="true"><i>💡</i><span>放燈</span></button>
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
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': '燈謎盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number) => M + c * U;
  const rects: SVGRectElement[] = [];
  const clueEls: { at: number; want: number; el: SVGTextElement }[] = [];
  for (let i = 0; i < N; i++) {
    const x = X(i % n), y = X(Math.floor(i / n));
    const rect = svgEl('rect', { x, y, width: U, height: U, class: wall[i] ? 'ak-wall' : 'ak-cell' });
    rects.push(rect);
    svg.append(rect);
    if (wall[i] && grid[i] !== '#') {
      const el = svgEl('text', { x: x + U / 2, y: y + U / 2 + 1, class: 'ak-clue' });
      el.textContent = grid[i];
      svg.append(el);
      clueEls.push({ at: i, want: Number(grid[i]), el });
    }
  }
  svg.append(svgEl('rect', { x: X(0), y: X(0), width: n * U, height: n * U, class: 'sb-frame' }));
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  const marks: SVGGElement[] = [];
  for (let i = 0; i < N; i++) {
    const cx = X(i % n) + U / 2, cy = X(Math.floor(i / n)) + U / 2;
    const g = svgEl('g', { class: 'sb-mark ak-mark' });
    g.append(svgEl('path', { d: `M${cx - 6} ${cy + 6}C${cx - 17} ${cy - 3} ${cx - 12} ${cy - 16} ${cx} ${cy - 16}S${cx + 17} ${cy - 3} ${cx + 6} ${cy + 6}Z`, class: 'ak-bulb' }));
    g.append(svgEl('rect', { x: cx - 6, y: cy + 6, width: 12, height: 9, rx: 3, class: 'ak-base' }));
    g.append(svgEl('circle', { cx, cy, r: 4, class: 'ak-dot' }));
    marks.push(g);
    svg.append(g);
  }
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;
  const bulbBtn = root.querySelector<HTMLElement>('[data-act="mode-bulb"]')!;
  const dotBtn = root.querySelector<HTMLElement>('[data-act="mode-dot"]')!;

  const touched = (): boolean => cells.some((v) => v !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('akari', { d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints });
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

  const history = createUndo(boardState([cells], locked));

  function render(): void {
    history.track();
    const lit = new Set<number>();
    const bad = new Set<number>(); // 互相照到、或讓數字牆超過的燈
    for (let i = 0; i < N; i++) {
      if (cells[i] !== 1) continue;
      lit.add(i);
      for (const j of sees[i]) {
        lit.add(j);
        if (cells[j] === 1) bad.add(i);
      }
    }
    for (const c of clueEls) {
      const bulbs = near[c.at].filter((i) => cells[i] === 1);
      const over = bulbs.length > c.want;
      if (over) bulbs.forEach((i) => bad.add(i));
      c.el.classList.toggle('bad', over);
      c.el.classList.toggle('ok', bulbs.length === c.want);
    }
    for (let i = 0; i < N; i++) {
      if (wall[i]) continue;
      rects[i].classList.toggle('lit', lit.has(i));
      const g = marks[i];
      g.classList.toggle('is-bulb', cells[i] === 1);
      g.classList.toggle('is-dot', cells[i] === 2);
      g.classList.toggle('locked', locked.has(i));
      g.classList.toggle('bad', bad.has(i));
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    bulbBtn.classList.toggle('on', mode === 1);
    dotBtn.classList.toggle('on', mode === 2);
    bulbBtn.setAttribute('aria-pressed', String(mode === 1));
    dotBtn.setAttribute('aria-pressed', String(mode === 2));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    if (won && !finished) {
      finished = true;
      recordClear('akari', opts.diff, opts.level, secs);
      clearSaved('akari');
    } else persist();
  }

  // ===== 點擊與拖曳：第一格決定要放上還是擦掉，拖曳經過的格子都套用同一個動作（只有打點可拖曳） =====
  let drag: { val: number } | null = null;
  const cellAt = (clientX: number, clientY: number): number => {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * size - M;
    const y = ((clientY - box.top) / box.height) * size - M;
    const c = Math.floor(x / U), r = Math.floor(y / U);
    return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c;
  };
  const paint = (i: number, val: number): void => {
    if (!wall[i] && !locked.has(i)) cells[i] = val;
  };

  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 2)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || wall[i]) return;
    e.preventDefault();
    selected = i;
    const m = e.pointerType === 'mouse' && e.button === 2 ? 2 : mode; // 電腦右鍵＝打點
    const val = cells[i] === m ? 0 : m;
    drag = { val };
    paint(i, val);
    msgEl.textContent = '';
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || drag.val === 1) return; // 燈不拖曳連放，避免誤放
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || wall[i] || cells[i] === drag.val || cells[i] === 1) return;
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
    msgEl.textContent = want === 1 ? '這格要放燈，已放上並鎖定' : '這格沒有燈，已打點並鎖定';
  }

  function doRestart(): void {
    cells.fill(0);
    locked.clear();
    hints = AKARI_HINTS;
    secs = 0;
    selected = -1;
    finished = false;
    msgEl.textContent = '';
    clearSaved('akari');
    history.clear();
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'mode-bulb') mode = 1;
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
