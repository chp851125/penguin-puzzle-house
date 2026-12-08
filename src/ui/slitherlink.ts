// 數迴遊戲畫面（SVG）：點或拖曳格子之間的邊畫線／打叉，把所有點連成一條不分岔的封閉迴路
import { isModalOpen } from './help';
import { NonoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';

export const SLITHER_HINTS = 3;

export interface SlitherOptions {
  puzzle: string; // "提示字串|答案邊字串"
  diff: string;
  level: number;
  resume?: NonoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

const U = 40; // 一格的 viewBox 邊長
const M = 16; // 外圍留白
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

export function mountSlitherlink(root: HTMLElement, opts: SlitherOptions): () => void {
  const [clueStr, solStr] = opts.puzzle.split('|');
  const n = Math.round(Math.sqrt(clueStr.length));
  const W = n + 1;
  const E = 2 * n * W;
  const sol = Array.from(solStr, Number);
  const clues = Array.from(clueStr, (ch) => (ch === '.' ? -1 : Number(ch)));
  const H = (r: number, c: number) => r * n + c;
  const V = (r: number, c: number) => W * n + r * W + c;
  const cellEdges = (r: number, c: number): number[] => [H(r, c), H(r + 1, c), V(r, c), V(r, c + 1)];
  const vertEdges = (r: number, c: number): number[] => {
    const l: number[] = [];
    if (r > 0) l.push(V(r - 1, c));
    if (r < n) l.push(V(r, c));
    if (c > 0) l.push(H(r, c - 1));
    if (c < n) l.push(H(r, c));
    return l;
  };
  const endpoints = (e: number): [number, number, number, number] => {
    if (e < W * n) { const r = Math.floor(e / n), c = e % n; return [c, r, c + 1, r]; }
    const k = e - W * n, r = Math.floor(k / W), c = k % W;
    return [c, r, c, r + 1];
  };

  const cells: number[] = new Array(E).fill(0); // 0 空 1 線 2 叉
  const locked = new Set<number>();
  let hints = SLITHER_HINTS;
  let secs = 0;
  let selected = -1;
  let mode: 1 | 2 = 1;
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    rs.cells.forEach((v, i) => { cells[i] = v; });
    hints = Math.max(0, Math.min(SLITHER_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono slither">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="tools">
        <button class="btn btn-sub tb on" data-act="mode-line" aria-pressed="true"><i>╱</i><span>畫線</span></button>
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
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg', role: 'img', 'aria-label': '數迴盤面' });
  const P = (v: number) => M + v * U;
  svg.append(svgEl('rect', { x: M - 6, y: M - 6, width: n * U + 12, height: n * U + 12, rx: 12, class: 'sl-bg' }));
  const sel = svgEl('line', { class: 'sl-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  const edgeEls: SVGLineElement[] = [];
  const crossEls: SVGGElement[] = [];
  for (let e = 0; e < E; e++) {
    const [x1, y1, x2, y2] = endpoints(e);
    const ln = svgEl('line', { x1: P(x1), y1: P(y1), x2: P(x2), y2: P(y2), class: 'sl-e' });
    edgeEls.push(ln);
    svg.append(ln);
  }
  const clueEls: (SVGTextElement | null)[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = clues[r * n + c];
    if (v < 0) { clueEls.push(null); continue; }
    const t = svgEl('text', { x: P(c + 0.5), y: P(r + 0.5) + 1, class: 'sl-clue' });
    t.textContent = String(v);
    clueEls.push(t);
    svg.append(t);
  }
  for (let e = 0; e < E; e++) {
    const [x1, y1, x2, y2] = endpoints(e);
    const cx = P((x1 + x2) / 2), cy = P((y1 + y2) / 2), d = 5;
    const g = svgEl('g', { class: 'sl-x' });
    g.append(svgEl('path', { d: `M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}` }));
    g.style.display = 'none';
    crossEls.push(g);
    svg.append(g);
  }
  const dotEls: SVGCircleElement[] = [];
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) {
    const d = svgEl('circle', { cx: P(c), cy: P(r), r: 3.4, class: 'sl-dot' });
    dotEls.push(d);
    svg.append(d);
  }
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;
  const lineBtn = root.querySelector<HTMLElement>('[data-act="mode-line"]')!;
  const crossBtn = root.querySelector<HTMLElement>('[data-act="mode-cross"]')!;

  const touched = (): boolean => cells.some((v) => v !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('slitherlink', { d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints });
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

  function render(): void {
    for (let e = 0; e < E; e++) {
      const el = edgeEls[e];
      el.classList.toggle('on', cells[e] === 1);
      el.classList.toggle('locked', locked.has(e));
      crossEls[e].style.display = cells[e] === 2 ? '' : 'none';
      crossEls[e].classList.toggle('locked', locked.has(e));
    }
    let ci = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const t = clueEls[ci++];
      if (!t) continue;
      const have = cellEdges(r, c).reduce((a, e) => a + (cells[e] === 1 ? 1 : 0), 0);
      const want = clues[r * n + c];
      t.classList.toggle('ok', have === want);
      t.classList.toggle('bad', have > want);
    }
    for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) {
      const deg = vertEdges(r, c).reduce((a, e) => a + (cells[e] === 1 ? 1 : 0), 0);
      dotEls[r * W + c].classList.toggle('bad', deg > 2);
      dotEls[r * W + c].classList.toggle('used', deg > 0);
    }
    if (selected >= 0) {
      const [x1, y1, x2, y2] = endpoints(selected);
      sel.setAttribute('x1', String(P(x1))); sel.setAttribute('y1', String(P(y1)));
      sel.setAttribute('x2', String(P(x2))); sel.setAttribute('y2', String(P(y2)));
      sel.style.display = '';
    } else sel.style.display = 'none';
    lineBtn.classList.toggle('on', mode === 1);
    crossBtn.classList.toggle('on', mode === 2);
    lineBtn.setAttribute('aria-pressed', String(mode === 1));
    crossBtn.setAttribute('aria-pressed', String(mode === 2));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    if (won && !finished) {
      finished = true;
      recordClear('slitherlink', opts.diff, opts.level, secs);
      clearSaved('slitherlink');
    } else persist();
  }

  // ===== 點擊與拖曳：找出最靠近指標的邊；拖曳時把第一個邊決定的狀態套到經過的邊 =====
  let drag: { val: number } | null = null;

  const edgeAt = (clientX: number, clientY: number): { e: number; d: number } | null => {
    const box = svg.getBoundingClientRect();
    const gx = ((clientX - box.left) / box.width * size - M) / U;
    const gy = ((clientY - box.top) / box.height * size - M) / U;
    if (gx < -0.6 || gy < -0.6 || gx > n + 0.6 || gy > n + 0.6) return null;
    const clampI = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
    const hr = clampI(Math.round(gy), n), hc = clampI(Math.floor(gx), n - 1);
    const vc = clampI(Math.round(gx), n), vr = clampI(Math.floor(gy), n - 1);
    const dh = Math.abs(gy - hr) + (gx < 0 ? -gx : gx > n ? gx - n : 0);
    const dv = Math.abs(gx - vc) + (gy < 0 ? -gy : gy > n ? gy - n : 0);
    return dh <= dv ? { e: H(hr, hc), d: dh } : { e: V(vr, vc), d: dv };
  };
  const paint = (e: number, val: number): void => {
    if (locked.has(e)) return;
    cells[e] = val;
  };

  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 2)) return;
    const hit = edgeAt(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    selected = hit.e;
    const m = e.pointerType === 'mouse' && e.button === 2 ? 2 : mode; // 電腦右鍵＝打叉
    const val = cells[hit.e] === m ? 0 : m;
    drag = { val };
    paint(hit.e, val);
    msgEl.textContent = '';
    render();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const hit = edgeAt(e.clientX, e.clientY);
    if (!hit || hit.d > 0.28 || cells[hit.e] === drag.val) return;
    paint(hit.e, drag.val);
    selected = hit.e;
    render();
  });
  const endDrag = (): void => { drag = null; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  function doHint(): void {
    if (selected < 0) { msgEl.textContent = '請先點選一條邊，再按提示'; return; }
    const want = sol[selected] === 1 ? 1 : 2;
    if (cells[selected] === want) { msgEl.textContent = '這條邊已經正確（不扣次數）'; return; }
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    hints--;
    cells[selected] = want;
    locked.add(selected);
    msgEl.textContent = want === 1 ? '這條邊要畫線，已填入並鎖定' : '這條邊不能畫線，已打叉並鎖定';
  }

  function doRestart(): void {
    cells.fill(0);
    locked.clear();
    hints = SLITHER_HINTS;
    secs = 0;
    selected = -1;
    finished = false;
    msgEl.textContent = '';
    clearSaved('slitherlink');
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'mode-line') mode = 1;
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
    if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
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
