// 海戰棋（企鵝版：冰山群）畫面（SVG）：找出所有冰山。冰山是直線，彼此不能相鄰（含斜角），行列旁的數字是冰山格數
import { isModalOpen } from './help';
import { NonoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';

export const BS_HINTS = 3;

export interface BattleOptions {
  puzzle: string; // "解答(n*n 個 0/1)|提示(n*n 個 . S W)"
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

/** 圓角矩形路徑：四個角各自決定要不要圓 */
function roundRect(x0: number, y0: number, x1: number, y1: number, tl: boolean, tr: boolean, br: boolean, bl: boolean): string {
  const R = 13, r = 2;
  const a = tl ? R : r, b = tr ? R : r, c = br ? R : r, d = bl ? R : r;
  return `M${x0 + a} ${y0}H${x1 - b}Q${x1} ${y0} ${x1} ${y0 + b}V${y1 - c}Q${x1} ${y1} ${x1 - c} ${y1}H${x0 + d}Q${x0} ${y1} ${x0} ${y1 - d}V${y0 + a}Q${x0} ${y0} ${x0 + a} ${y0}Z`;
}

export function mountBattleships(root: HTMLElement, opts: BattleOptions): () => void {
  const [solStr, hintStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const sol = Array.from(solStr, (ch) => ch === '1');
  const hintS = Array.from(hintStr, (ch) => ch === 'S');
  const hintW = Array.from(hintStr, (ch) => ch === 'W');
  const rowT = Array.from({ length: n }, (_, r) => sol.slice(r * n, r * n + n).filter(Boolean).length);
  const colT = Array.from({ length: n }, (_, c) => sol.filter((v, i) => v && i % n === c).length);

  /** 連通塊（四方向） */
  const comps = (isShip: (i: number) => boolean): number[][] => {
    const seen = new Uint8Array(N);
    const out: number[][] = [];
    for (let i = 0; i < N; i++) {
      if (seen[i] || !isShip(i)) continue;
      const stack = [i], comp: number[] = [];
      seen[i] = 1;
      while (stack.length) {
        const x = stack.pop()!;
        comp.push(x);
        const r = Math.floor(x / n), c = x % n;
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
          const j = rr * n + cc;
          if (!seen[j] && isShip(j)) { seen[j] = 1; stack.push(j); }
        }
      }
      out.push(comp);
    }
    return out;
  };
  const fleet = new Map<number, number>(); // 長度 → 艘數
  for (const comp of comps((i) => sol[i])) fleet.set(comp.length, (fleet.get(comp.length) ?? 0) + 1);
  const lens = [...fleet.keys()].sort((a, b) => b - a);
  const maxLen = lens[0];

  const cells: number[] = new Array(N).fill(0); // 0 空 1 冰山 2 水
  const locked = new Set<number>();
  for (let i = 0; i < N; i++) {
    if (hintS[i]) { cells[i] = 1; locked.add(i); }
    if (hintW[i]) { cells[i] = 2; locked.add(i); }
  }
  const given = new Set(locked); // 題目附的提示（重新開始時保留）
  let hints = BS_HINTS;
  let secs = 0;
  let selected = -1;
  let mode: 1 | 2 = 1;
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.cells.length === N) {
    rs.cells.forEach((v, i) => { if (!given.has(i)) cells[i] = v; });
    hints = Math.max(0, Math.min(BS_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono starbattle battleships">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="bs-fleet-box"><b class="bs-fleet-t">要找的冰山</b><div class="bs-fleet" aria-label="要找的冰山"></div></div>
      <div class="tools">
        <button class="btn btn-sub tb on" data-act="mode-ship" aria-pressed="true"><i>🧊</i><span>放冰山</span></button>
        <button class="btn btn-sub tb" data-act="mode-water" aria-pressed="false"><i>〜</i><span>標水</span></button>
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
          <h3>過關了！</h3>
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
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': '海戰棋盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number) => M + L + c * U;
  const grid = svgEl('g', { class: 'sb-lines' });
  for (let i = 0; i <= n; i++) {
    grid.append(svgEl('line', { x1: X(i), y1: X(0), x2: X(i), y2: X(n) }));
    grid.append(svgEl('line', { x1: X(0), y1: X(i), x2: X(n), y2: X(i) }));
  }
  svg.append(grid);
  svg.append(svgEl('rect', { x: X(0), y: X(0), width: n * U, height: n * U, class: 'sb-frame' }));
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  const marks: SVGGElement[] = [];
  const shapes: SVGPathElement[] = [];
  for (let i = 0; i < N; i++) {
    const cx = X(i % n) + U / 2, cy = X(Math.floor(i / n)) + U / 2;
    const g = svgEl('g', { class: 'sb-mark bs-mark' });
    const shape = svgEl('path', { class: 'bs-ship' });
    g.append(shape);
    g.append(svgEl('path', { d: `M${cx - 11} ${cy}q5.5-6 11 0t11 0`, class: 'bs-wave' }));
    marks.push(g);
    shapes.push(shape);
    svg.append(g);
  }
  svg.append(sel);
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
  const shipBtn = root.querySelector<HTMLElement>('[data-act="mode-ship"]')!;
  const waterBtn = root.querySelector<HTMLElement>('[data-act="mode-water"]')!;
  const fleetEl = root.querySelector<HTMLElement>('.bs-fleet')!;

  const touched = (): boolean => cells.some((v, i) => v !== 0 && !given.has(i) && !auto.has(i));

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('battleships', { d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints });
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

  /** 畫冰山：相連的方向接成一條，沒接的那端是圓頭。題目附的冰山格，形狀照解答畫（提示會露出它是頭、身或單格） */
  function shapeOf(i: number): string {
    const r = Math.floor(i / n), c = i % n;
    const ship = (rr: number, cc: number): boolean => {
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) return false;
      const j = rr * n + cc;
      return hintS[i] ? sol[j] : cells[j] === 1;
    };
    const up = ship(r - 1, c), dn = ship(r + 1, c), lf = ship(r, c - 1), rt = ship(r, c + 1);
    const p = 3;
    const x0 = X(c) + (lf ? 0 : p), x1 = X(c) + U - (rt ? 0 : p);
    const y0 = X(r) + (up ? 0 : p), y1 = X(r) + U - (dn ? 0 : p);
    return roundRect(x0, y0, x1, y1, !up && !lf, !up && !rt, !dn && !rt, !dn && !lf);
  }

  /** 違規的冰山格：斜角相鄰、不是直線、太長，或所在的行、列冰山太多 */
  function badShips(): { bad: Set<number>; rowOver: boolean[]; colOver: boolean[]; rowC: number[]; colC: number[]; counts: Map<number, number> } {
    const bad = new Set<number>();
    const rowC = new Array(n).fill(0), colC = new Array(n).fill(0);
    for (let i = 0; i < N; i++) {
      if (cells[i] !== 1) continue;
      const r = Math.floor(i / n), c = i % n;
      rowC[r]++; colC[c]++;
      for (const j of [i + n - 1, i + n + 1]) {
        if (j >= N || cells[j] !== 1) continue;
        if (Math.abs((j % n) - c) === 1) { bad.add(i); bad.add(j); }
      }
    }
    const counts = new Map<number, number>();
    for (const comp of comps((i) => cells[i] === 1)) {
      const rows = new Set(comp.map((i) => Math.floor(i / n))), cols = new Set(comp.map((i) => i % n));
      const straight = rows.size === 1 || cols.size === 1;
      const tooMany = comp.length > maxLen;
      if (!straight || tooMany) for (const i of comp) bad.add(i);
      else counts.set(comp.length, (counts.get(comp.length) ?? 0) + 1);
    }
    for (const [len, cnt] of counts) {
      if (cnt > (fleet.get(len) ?? 0)) for (const comp of comps((i) => cells[i] === 1)) if (comp.length === len) for (const i of comp) bad.add(i);
    }
    const rowOver = rowC.map((v, r) => v > rowT[r]);
    const colOver = colC.map((v, c) => v > colT[c]);
    for (let i = 0; i < N; i++) if (cells[i] === 1 && (rowOver[Math.floor(i / n)] || colOver[i % n])) bad.add(i);
    return { bad, rowOver, colOver, rowC, colC, counts };
  }

  function render(): void {
    const { bad, rowOver, colOver, rowC, colC, counts } = badShips();
    for (let i = 0; i < N; i++) {
      const g = marks[i];
      g.classList.toggle('is-ship', cells[i] === 1);
      g.classList.toggle('is-water', cells[i] === 2);
      g.classList.toggle('locked', locked.has(i));
      g.classList.toggle('given', given.has(i));
      g.classList.toggle('bad', bad.has(i));
      if (cells[i] === 1) shapes[i].setAttribute('d', shapeOf(i));
    }
    for (let i = 0; i < n; i++) {
      rowLbl[i].classList.toggle('bad', rowOver[i]);
      rowLbl[i].classList.toggle('ok', !rowOver[i] && rowC[i] === rowT[i]);
      colLbl[i].classList.toggle('bad', colOver[i]);
      colLbl[i].classList.toggle('ok', !colOver[i] && colC[i] === colT[i]);
    }
    fleetEl.innerHTML = lens.map((len) => {
      const have = counts.get(len) ?? 0, want = fleet.get(len)!;
      return `<span class="bs-f${have === want ? ' ok' : have > want ? ' bad' : ''}"><b>${'<i></i>'.repeat(len)}</b><em>${have}/${want}</em></span>`;
    }).join('');
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    shipBtn.classList.toggle('on', mode === 1);
    waterBtn.classList.toggle('on', mode === 2);
    shipBtn.setAttribute('aria-pressed', String(mode === 1));
    waterBtn.setAttribute('aria-pressed', String(mode === 2));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    if (won && !finished) {
      finished = true;
      recordClear('battleships', opts.diff, opts.level, secs);
      clearSaved('battleships');
    } else persist();
  }

  // ===== 點擊與拖曳：第一格決定要放上還是擦掉，拖曳經過的格子都套用同一個動作（只有水可拖曳） =====
  let drag: { val: number } | null = null;
  const cellAt = (clientX: number, clientY: number): number => {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * size - M - L;
    const y = ((clientY - box.top) / box.height) * size - M - L;
    const c = Math.floor(x / U), r = Math.floor(y / U);
    return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c;
  };
  // 自動標水：冰山的斜角四格一定是水；冰山格數已滿的行列，其餘空格是水。自動標記記在 auto，冰山變動時重算
  const auto = new Set<number>();
  function applyAuto(): void {
    for (const i of auto) if (cells[i] === 2 && !locked.has(i)) cells[i] = 0;
    auto.clear();
    const rowC = new Array(n).fill(0), colC = new Array(n).fill(0);
    const mark = (j: number): void => {
      if (cells[j] === 0) { cells[j] = 2; auto.add(j); }
    };
    for (let i = 0; i < N; i++) {
      if (cells[i] !== 1) continue;
      const r = Math.floor(i / n), c = i % n;
      rowC[r]++; colC[c]++;
      for (const dr of [-1, 1]) for (const dc of [-1, 1]) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && cc >= 0 && rr < n && cc < n) mark(rr * n + cc);
      }
    }
    for (let i = 0; i < N; i++) {
      if (rowC[Math.floor(i / n)] >= rowT[Math.floor(i / n)] || colC[i % n] >= colT[i % n]) mark(i);
    }
  }
  const paint = (i: number, val: number): void => {
    if (locked.has(i)) return;
    const old = cells[i];
    cells[i] = val;
    auto.delete(i);
    if (old === 1 || val === 1) applyAuto();
  };

  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 2)) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    e.preventDefault();
    selected = i;
    if (locked.has(i)) { msgEl.textContent = '這格是題目給的提示，不能改'; render(); return; }
    const m = e.pointerType === 'mouse' && e.button === 2 ? 2 : mode; // 電腦右鍵＝標水
    const val = cells[i] === m ? 0 : m;
    drag = { val };
    paint(i, val);
    msgEl.textContent = '';
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || drag.val === 1) return; // 冰山不拖曳連放，避免誤放
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || locked.has(i) || cells[i] === drag.val || cells[i] === 1) return;
    paint(i, drag.val);
    selected = i;
    render();
  });
  const endDrag = (): void => { drag = null; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  function doHint(): void {
    if (selected < 0) { msgEl.textContent = '請先點選一格，再按提示'; return; }
    if (locked.has(selected)) { msgEl.textContent = '這格已經是提示'; return; }
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    const want = sol[selected] ? 1 : 2;
    hints--;
    cells[selected] = want;
    auto.delete(selected);
    locked.add(selected);
    applyAuto();
    msgEl.textContent = want === 1 ? '這格是冰山，已填入並鎖定' : '這格是水，已標記並鎖定';
  }

  function doRestart(): void {
    cells.fill(0);
    auto.clear();
    locked.clear();
    for (const i of given) { cells[i] = hintS[i] ? 1 : 2; locked.add(i); }
    hints = BS_HINTS;
    secs = 0;
    selected = -1;
    finished = false;
    msgEl.textContent = '';
    clearSaved('battleships');
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'mode-ship') mode = 1;
    else if (act === 'mode-water') mode = 2;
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

  applyAuto();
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
