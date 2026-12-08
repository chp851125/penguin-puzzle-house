// 星戰遊戲畫面（SVG）：每一行、每一列、每個色塊都要放 k 顆星，星星之間不能相鄰（含斜角）
import { isModalOpen } from './help';
import { NonoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';

export const STAR_HINTS = 3;

export interface StarOptions {
  puzzle: string; // "色塊編號字串|星星字串"
  n: number;
  k: number; // 每行、每列、每色塊的星數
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
// 14 種淡色色塊（色塊最多 14 個）
const REGION_COLORS = ['#ffe3e3', '#ffefd0', '#fff7bf', '#e5f6c8', '#cdf1dc', '#cdeff2', '#d3e6fb', '#dcdcfb', '#ead9f7', '#f8d8ee', '#f3e0cc', '#e4eef2', '#fbe5a6', '#d6ead2'];

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

/** 五角星的頂點字串，中心 (cx,cy)、外半徑 R */
function starPoints(cx: number, cy: number, R: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? R : R * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function mountStarBattle(root: HTMLElement, opts: StarOptions): () => void {
  const [regStr, solStr] = opts.puzzle.split('|');
  const { n, k } = opts;
  const N = n * n;
  const reg = Array.from(regStr, (ch) => parseInt(ch, 36));
  const sol = Array.from(solStr, Number);
  const cells: number[] = new Array(N).fill(0); // 0 空 1 星 2 叉
  const locked = new Set<number>();
  let hints = STAR_HINTS;
  let secs = 0;
  let selected = -1;
  let mode: 1 | 2 = 1;
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.cells.length === N) {
    rs.cells.forEach((v, i) => { cells[i] = v; });
    hints = Math.max(0, Math.min(STAR_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono starbattle">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="tools">
        <button class="btn btn-sub tb on" data-act="mode-star" aria-pressed="true"><i>★</i><span>放星</span></button>
        <button class="btn btn-sub tb" data-act="mode-cross" aria-pressed="false"><i>✕</i><span>打叉</span></button>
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
  const size = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg sb-svg', role: 'img', 'aria-label': '星戰盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number) => M + c * U;
  const rects: SVGRectElement[] = [];
  const marks: SVGGElement[] = [];
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / n), c = i % n;
    rects.push(svgEl('rect', { x: X(c), y: X(r), width: U, height: U, fill: REGION_COLORS[reg[i] % REGION_COLORS.length], class: 'sb-cell' }));
    svg.append(rects[i]);
  }
  const grid = svgEl('g', { class: 'sb-lines' });
  const thick = svgEl('g', { class: 'sb-thick' });
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const i = r * n + c;
    if (c < n - 1) {
      const edge = svgEl('line', { x1: X(c + 1), y1: X(r), x2: X(c + 1), y2: X(r + 1) });
      (reg[i] !== reg[i + 1] ? thick : grid).append(edge);
    }
    if (r < n - 1) {
      const edge = svgEl('line', { x1: X(c), y1: X(r + 1), x2: X(c + 1), y2: X(r + 1) });
      (reg[i] !== reg[i + n] ? thick : grid).append(edge);
    }
  }
  svg.append(grid, thick);
  svg.append(svgEl('rect', { x: M, y: M, width: n * U, height: n * U, class: 'sb-frame' }));
  const sel = svgEl('rect', { width: U - 3, height: U - 3, rx: 4, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / n), c = i % n;
    const cx = X(c) + U / 2, cy = X(r) + U / 2;
    const g = svgEl('g', { class: 'sb-mark' });
    g.append(svgEl('polygon', { points: starPoints(cx, cy + 1, U * 0.38), class: 'sb-star' }));
    g.append(svgEl('path', { d: `M${cx - 8} ${cy - 8}L${cx + 8} ${cy + 8}M${cx + 8} ${cy - 8}L${cx - 8} ${cy + 8}`, class: 'sb-x' }));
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
  const starBtn = root.querySelector<HTMLElement>('[data-act="mode-star"]')!;
  const crossBtn = root.querySelector<HTMLElement>('[data-act="mode-cross"]')!;

  const touched = (): boolean => cells.some((v) => v !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('starbattle', { d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints });
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const isWon = (): boolean => sol.every((s, i) => (cells[i] === 1) === (s === 1));

  /** 違規的星：與別顆星相鄰，或所在的行、列、色塊星數超過 k */
  function badStars(): Set<number> {
    const bad = new Set<number>();
    const rowC = new Array(n).fill(0), colC = new Array(n).fill(0), regC = new Array(n).fill(0);
    for (let i = 0; i < N; i++) {
      if (cells[i] !== 1) continue;
      const r = Math.floor(i / n), c = i % n;
      rowC[r]++; colC[c]++; regC[reg[i]]++;
      for (const j of [i + 1, i + n, i + n - 1, i + n + 1]) {
        if (j >= N || cells[j] !== 1) continue;
        const jc = j % n;
        if (Math.abs(jc - c) <= 1) { bad.add(i); bad.add(j); }
      }
    }
    for (let i = 0; i < N; i++) {
      if (cells[i] === 1 && (rowC[Math.floor(i / n)] > k || colC[i % n] > k || regC[reg[i]] > k)) bad.add(i);
    }
    return bad;
  }

  function render(): void {
    const bad = badStars();
    for (let i = 0; i < N; i++) {
      const g = marks[i];
      g.classList.toggle('is-star', cells[i] === 1);
      g.classList.toggle('is-x', cells[i] === 2);
      g.classList.toggle('locked', locked.has(i));
      g.classList.toggle('bad', bad.has(i));
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n) + 1.5));
      sel.setAttribute('y', String(X(Math.floor(selected / n)) + 1.5));
      sel.style.display = '';
    } else sel.style.display = 'none';
    starBtn.classList.toggle('on', mode === 1);
    crossBtn.classList.toggle('on', mode === 2);
    starBtn.setAttribute('aria-pressed', String(mode === 1));
    crossBtn.setAttribute('aria-pressed', String(mode === 2));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    if (won && !finished) {
      finished = true;
      recordClear('starbattle', opts.diff, opts.level, secs);
      clearSaved('starbattle');
    } else persist();
  }

  // ===== 點擊與拖曳：第一格決定要放上還是擦掉，拖曳經過的格子都套用同一個動作 =====
  let drag: { val: number } | null = null;
  const cellAt = (clientX: number, clientY: number): number => {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * size - M;
    const y = ((clientY - box.top) / box.height) * size - M;
    const c = Math.floor(x / U), r = Math.floor(y / U);
    return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c;
  };
  // 自動打叉：星的八鄰格，以及星數已滿的行、列、色塊其餘空格。自動叉記在 auto，星變動時重算
  const auto = new Set<number>();
  function applyAuto(): void {
    for (const i of auto) if (cells[i] === 2 && !locked.has(i)) cells[i] = 0;
    auto.clear();
    const rowC = new Array(n).fill(0), colC = new Array(n).fill(0), regC = new Array(n).fill(0);
    const mark = (j: number): void => {
      if (cells[j] === 0) { cells[j] = 2; auto.add(j); }
    };
    for (let i = 0; i < N; i++) {
      if (cells[i] !== 1) continue;
      const r = Math.floor(i / n), c = i % n;
      rowC[r]++; colC[c]++; regC[reg[i]]++;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if ((dr || dc) && rr >= 0 && cc >= 0 && rr < n && cc < n) mark(rr * n + cc);
      }
    }
    for (let i = 0; i < N; i++) {
      if (rowC[Math.floor(i / n)] >= k || colC[i % n] >= k || regC[reg[i]] >= k) mark(i);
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
    const m = e.pointerType === 'mouse' && e.button === 2 ? 2 : mode; // 電腦右鍵＝打叉
    const val = cells[i] === m ? 0 : m;
    drag = { val };
    paint(i, val);
    msgEl.textContent = '';
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || drag.val === 1) return; // 星星不拖曳連放，避免誤放
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0 || cells[i] === drag.val || cells[i] === 1) return;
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
    const want = sol[selected] === 1 ? 1 : 2;
    hints--;
    cells[selected] = want;
    auto.delete(selected);
    locked.add(selected);
    applyAuto();
    msgEl.textContent = want === 1 ? '這格要放星，已填入並鎖定' : '這格不是星，已打叉並鎖定';
  }

  function doRestart(): void {
    cells.fill(0);
    auto.clear();
    locked.clear();
    hints = STAR_HINTS;
    secs = 0;
    selected = -1;
    finished = false;
    msgEl.textContent = '';
    clearSaved('starbattle');
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'mode-star') mode = 1;
    else if (act === 'mode-cross') mode = 2;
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
