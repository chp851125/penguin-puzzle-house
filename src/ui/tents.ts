// 帳篷遊戲畫面（SVG）：每棵樹旁（上下左右）放一頂帳篷，帳篷之間不能相鄰（含斜角），行列旁的數字是帳篷數
import { isModalOpen } from './help';
import { NonoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';

export const TENT_HINTS = 3;

export interface TentOptions {
  puzzle: string; // "樹(n*n 個 0/1)|帳篷(n*n 個 0/1)"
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
const L = 26; // 行列數字的空間
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

export function mountTents(root: HTMLElement, opts: TentOptions): () => void {
  const [treeStr, tentStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const tree = Array.from(treeStr, (ch) => ch === '1');
  const sol = Array.from(tentStr, (ch) => ch === '1');
  const rowT = Array.from({ length: n }, (_, r) => sol.slice(r * n, r * n + n).filter(Boolean).length);
  const colT = Array.from({ length: n }, (_, c) => sol.filter((v, i) => v && i % n === c).length);
  const nearTree = (i: number): boolean => {
    const r = Math.floor(i / n), c = i % n;
    return (r > 0 && tree[i - n]) || (r < n - 1 && tree[i + n]) || (c > 0 && tree[i - 1]) || (c < n - 1 && tree[i + 1]);
  };
  const cells: number[] = new Array(N).fill(0); // 0 空 1 帳篷 2 草地（沒有帳篷）
  const locked = new Set<number>();
  let hints = TENT_HINTS;
  let secs = 0;
  let selected = -1;
  let mode: 1 | 2 = 1;
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.cells.length === N) {
    rs.cells.forEach((v, i) => { cells[i] = tree[i] ? 0 : v; });
    hints = Math.max(0, Math.min(TENT_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono starbattle tents">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="tools">
        <button class="btn btn-sub tb on" data-act="mode-tent" aria-pressed="true"><i>⛺</i><span>放帳篷</span></button>
        <button class="btn btn-sub tb" data-act="mode-grass" aria-pressed="false"><i>•</i><span>標草地</span></button>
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
  const size = n * U + M * 2 + L;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': '帳篷盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number) => M + L + c * U;
  const grid = svgEl('g', { class: 'sb-lines' });
  for (let i = 0; i <= n; i++) {
    grid.append(svgEl('line', { x1: X(i), y1: X(0), x2: X(i), y2: X(n) }));
    grid.append(svgEl('line', { x1: X(0), y1: X(i), x2: X(n), y2: X(i) }));
  }
  svg.append(grid);
  svg.append(svgEl('rect', { x: X(0), y: X(0), width: n * U, height: n * U, class: 'sb-frame' }));
  // 樹
  for (let i = 0; i < N; i++) {
    if (!tree[i]) continue;
    const cx = X(i % n) + U / 2, cy = X(Math.floor(i / n)) + U / 2;
    const g = svgEl('g', { class: 'tn-tree' });
    g.append(svgEl('rect', { x: cx - 3, y: cy + 8, width: 6, height: 9, rx: 1.5, class: 'tn-trunk' }));
    g.append(svgEl('path', { d: `M${cx} ${cy - 17}L${cx + 12} ${cy - 2}H${cx - 12}Z`, class: 'tn-leaf' }));
    g.append(svgEl('path', { d: `M${cx} ${cy - 9}L${cx + 15} ${cy + 10}H${cx - 15}Z`, class: 'tn-leaf' }));
    svg.append(g);
  }
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  const marks: SVGGElement[] = [];
  for (let i = 0; i < N; i++) {
    const cx = X(i % n) + U / 2, cy = X(Math.floor(i / n)) + U / 2;
    const g = svgEl('g', { class: 'sb-mark tn-mark' });
    g.append(svgEl('path', { d: `M${cx - 14} ${cy + 12}L${cx} ${cy - 13}L${cx + 14} ${cy + 12}Z`, class: 'tn-tent' }));
    g.append(svgEl('path', { d: `M${cx} ${cy - 13}V${cy + 12}`, class: 'tn-door' }));
    g.append(svgEl('circle', { cx, cy, r: 3.5, class: 'tn-grass' }));
    marks.push(g);
    svg.append(g);
  }
  const rowLbl: SVGTextElement[] = [], colLbl: SVGTextElement[] = [];
  for (let i = 0; i < n; i++) {
    const a = svgEl('text', { x: M + L / 2 - 1, y: X(i) + U / 2, class: 'sl-clue tn-clue' });
    a.textContent = String(rowT[i]);
    const b = svgEl('text', { x: X(i) + U / 2, y: M + L / 2 - 1, class: 'sl-clue tn-clue' });
    b.textContent = String(colT[i]);
    rowLbl.push(a); colLbl.push(b);
    svg.append(a, b);
  }
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;
  const tentBtn = root.querySelector<HTMLElement>('[data-act="mode-tent"]')!;
  const grassBtn = root.querySelector<HTMLElement>('[data-act="mode-grass"]')!;

  const touched = (): boolean => cells.some((v) => v !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('tents', { d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints });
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

  /** 違規的帳篷：與別頂帳篷相鄰，旁邊沒有樹，或所在的行、列帳篷太多 */
  function badTents(): { bad: Set<number>; rowOver: boolean[]; colOver: boolean[]; rowC: number[]; colC: number[] } {
    const bad = new Set<number>();
    const rowC = new Array(n).fill(0), colC = new Array(n).fill(0);
    for (let i = 0; i < N; i++) {
      if (cells[i] !== 1) continue;
      const r = Math.floor(i / n), c = i % n;
      rowC[r]++; colC[c]++;
      if (!nearTree(i)) bad.add(i);
      for (const j of [i + 1, i + n, i + n - 1, i + n + 1]) {
        if (j >= N || cells[j] !== 1) continue;
        if (Math.abs((j % n) - c) <= 1) { bad.add(i); bad.add(j); }
      }
    }
    const rowOver = rowC.map((v, r) => v > rowT[r]);
    const colOver = colC.map((v, c) => v > colT[c]);
    for (let i = 0; i < N; i++) if (cells[i] === 1 && (rowOver[Math.floor(i / n)] || colOver[i % n])) bad.add(i);
    return { bad, rowOver, colOver, rowC, colC };
  }

  function render(): void {
    const { bad, rowOver, colOver, rowC, colC } = badTents();
    for (let i = 0; i < N; i++) {
      const g = marks[i];
      g.classList.toggle('is-tent', cells[i] === 1);
      g.classList.toggle('is-grass', cells[i] === 2);
      g.classList.toggle('locked', locked.has(i));
      g.classList.toggle('bad', bad.has(i));
    }
    for (let i = 0; i < n; i++) {
      rowLbl[i].classList.toggle('bad', rowOver[i]);
      rowLbl[i].classList.toggle('ok', !rowOver[i] && rowC[i] === rowT[i]);
      colLbl[i].classList.toggle('bad', colOver[i]);
      colLbl[i].classList.toggle('ok', !colOver[i] && colC[i] === colT[i]);
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    tentBtn.classList.toggle('on', mode === 1);
    grassBtn.classList.toggle('on', mode === 2);
    tentBtn.setAttribute('aria-pressed', String(mode === 1));
    grassBtn.setAttribute('aria-pressed', String(mode === 2));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    if (won && !finished) {
      finished = true;
      recordClear('tents', opts.diff, opts.level, secs);
      clearSaved('tents');
    } else persist();
  }

  // ===== 點擊與拖曳：第一格決定要放上還是擦掉，拖曳經過的格子都套用同一個動作（只有草地可拖曳） =====
  let drag: { val: number } | null = null;
  const cellAt = (clientX: number, clientY: number): number => {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * size - M - L;
    const y = ((clientY - box.top) / box.height) * size - M - L;
    const c = Math.floor(x / U), r = Math.floor(y / U);
    return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c;
  };
  // 自動標草地：帳篷的八鄰格、旁邊沒有樹的格子、帳篷數已滿的行列其餘空格。自動標記記在 auto，帳篷變動時重算
  const auto = new Set<number>();
  function applyAuto(): void {
    for (const i of auto) if (cells[i] === 2 && !locked.has(i)) cells[i] = 0;
    auto.clear();
    const rowC = new Array(n).fill(0), colC = new Array(n).fill(0);
    const mark = (j: number): void => {
      if (cells[j] === 0 && !tree[j]) { cells[j] = 2; auto.add(j); }
    };
    for (let i = 0; i < N; i++) {
      if (cells[i] !== 1) continue;
      const r = Math.floor(i / n), c = i % n;
      rowC[r]++; colC[c]++;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if ((dr || dc) && rr >= 0 && cc >= 0 && rr < n && cc < n) mark(rr * n + cc);
      }
    }
    for (let i = 0; i < N; i++) {
      if (!nearTree(i) || rowC[Math.floor(i / n)] >= rowT[Math.floor(i / n)] || colC[i % n] >= colT[i % n]) mark(i);
    }
  }
  const paint = (i: number, val: number): void => {
    if (tree[i] || locked.has(i)) return;
    const old = cells[i];
    cells[i] = val;
    auto.delete(i);
    if (old === 1 || val === 1) applyAuto();
  };

  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 2)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || tree[i]) return;
    e.preventDefault();
    selected = i;
    const m = e.pointerType === 'mouse' && e.button === 2 ? 2 : mode; // 電腦右鍵＝標草地
    const val = cells[i] === m ? 0 : m;
    drag = { val };
    paint(i, val);
    msgEl.textContent = '';
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || drag.val === 1) return; // 帳篷不拖曳連放，避免誤放
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || tree[i] || cells[i] === drag.val || cells[i] === 1) return;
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
    auto.delete(selected);
    locked.add(selected);
    applyAuto();
    msgEl.textContent = want === 1 ? '這格要放帳篷，已填入並鎖定' : '這格沒有帳篷，已標草地並鎖定';
  }

  function doRestart(): void {
    cells.fill(0);
    auto.clear();
    locked.clear();
    hints = TENT_HINTS;
    secs = 0;
    selected = -1;
    finished = false;
    msgEl.textContent = '';
    clearSaved('tents');
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'mode-tent') mode = 1;
    else if (act === 'mode-grass') mode = 2;
    else if (act === 'hint') doHint();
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
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
}
