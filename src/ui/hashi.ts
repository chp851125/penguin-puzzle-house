// 數橋遊戲畫面（SVG）：從一座島拖曳到旁邊的島架橋（單橋、雙橋、拆掉），
// 讓每座島的橋數等於島上的數字、橋不交叉，且所有島連成一片
import { isModalOpen } from './help';
import { NonoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { layout } from '../game/hashi';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { winCardHtml } from './win';
import { boardState, createUndo, UNDO_BTN } from './undo';

export const HASHI_HINTS = 3;

export interface HashiOptions {
  puzzle: string; // "盤面字串|答案字串"
  n: number;
  diff: string;
  level: number;
  resume?: NonoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

const U = 40; // 一格的 viewBox 邊長
const M = 14; // 外圍留白
const R = 14; // 島半徑
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

export function mountHashi(root: HTMLElement, opts: HashiOptions): () => void {
  const [cellStr, solStr] = opts.puzzle.split('|');
  const n = opts.n;
  const L = layout(n, cellStr);
  const E = L.edges.length;
  const sol = Array.from(solStr, Number);
  const cells: number[] = new Array(E).fill(0); // 每條候選邊的橋數 0/1/2
  const locked = new Set<number>();
  let hints = HASHI_HINTS;
  let secs = 0;
  let selected = -1; // 選取的島
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.cells.length === E) {
    rs.cells.forEach((v, i) => { cells[i] = v; });
    hints = Math.max(0, Math.min(HASHI_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono hashi">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="tools">
        ${UNDO_BTN}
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
        ${winCardHtml(opts.title, !!opts.onNext)}
      </div>
      ${decorHtml(1)}
    </main>`;

  // ===== 建立 SVG 盤面 =====
  const size = n * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg hs-svg', role: 'img', 'aria-label': '數橋盤面' });
  const P = (v: number) => M + (v + 0.5) * U;
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 14, class: 'sl-bg' }));
  const pre = svgEl('line', { class: 'hs-pre' });
  pre.style.display = 'none';
  const bridgeEls: SVGLineElement[][] = [];
  for (let e = 0; e < E; e++) {
    const ed = L.edges[e];
    const [x1, y1, x2, y2] = [P(ed.c1), P(ed.r1), P(ed.c2), P(ed.r2)];
    svg.append(svgEl('line', { x1, y1, x2, y2, class: 'hs-guide' }));
    const off = 4.5;
    const dx = ed.horiz ? 0 : off, dy = ed.horiz ? off : 0;
    const l1 = svgEl('line', { x1: x1 - dx, y1: y1 - dy, x2: x2 - dx, y2: y2 - dy, class: 'hs-b' });
    const l2 = svgEl('line', { x1: x1 + dx, y1: y1 + dy, x2: x2 + dx, y2: y2 + dy, class: 'hs-b' });
    const m = svgEl('line', { x1, y1, x2, y2, class: 'hs-b' });
    for (const l of [l1, l2, m]) { l.style.display = 'none'; svg.append(l); }
    bridgeEls.push([m, l1, l2]);
  }
  svg.append(pre);
  const isl: SVGGElement[] = [];
  L.pos.forEach(([r, c], i) => {
    const g = svgEl('g', { class: 'hs-isl' });
    g.append(svgEl('circle', { cx: P(c), cy: P(r), r: R }));
    const t = svgEl('text', { x: P(c), y: P(r) + 1, class: 'hs-num' });
    t.textContent = String(L.nums[i]);
    g.append(t);
    isl.push(g);
    svg.append(g);
  });
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;

  const touched = (): boolean => cells.some((v) => v !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('hashi', { d: opts.diff, n: opts.level, cells: cells.slice(), secs, hints });
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const isWon = (): boolean => sol.every((s, i) => cells[i] === s);

  const history = createUndo(boardState([cells], locked));

  function render(): void {
    history.track();
    for (let e = 0; e < E; e++) {
      const v = cells[e];
      const [m, l1, l2] = bridgeEls[e];
      m.style.display = v === 1 ? '' : 'none';
      l1.style.display = l2.style.display = v === 2 ? '' : 'none';
      for (const l of [m, l1, l2]) l.classList.toggle('locked', locked.has(e));
    }
    for (let i = 0; i < isl.length; i++) {
      const have = L.inc[i].reduce((a, e) => a + cells[e], 0);
      isl[i].classList.toggle('ok', have === L.nums[i]);
      isl[i].classList.toggle('bad', have > L.nums[i]);
      isl[i].classList.toggle('sel', i === selected);
    }
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    if (won && !finished) {
      finished = true;
      recordClear('hashi', opts.diff, opts.level, secs);
      clearSaved('hashi');
    } else persist();
  }

  // ===== 操作：從島拖曳到旁邊的島（或直接點橋的位置），在 無橋 → 單橋 → 雙橋 → 無橋 間切換 =====
  const toUnits = (clientX: number, clientY: number): { x: number; y: number } => {
    const box = svg.getBoundingClientRect();
    return { x: (clientX - box.left) / box.width * size, y: (clientY - box.top) / box.height * size };
  };
  const islandAt = (x: number, y: number): number => {
    let best = -1, bd = U * 0.55;
    L.pos.forEach(([r, c], i) => {
      const d = Math.hypot(P(c) - x, P(r) - y);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };
  const edgeAt = (x: number, y: number): number => {
    let best = -1, bd = U * 0.3;
    for (let e = 0; e < E; e++) {
      const ed = L.edges[e];
      const x1 = P(ed.c1), y1 = P(ed.r1), x2 = P(ed.c2), y2 = P(ed.r2);
      const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
      const d = Math.hypot(x - (x1 + (x2 - x1) * t), y - (y1 + (y2 - y1) * t));
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  };
  function cycle(e: number): void {
    if (locked.has(e)) { msgEl.textContent = '這座橋是提示填入的，不能更動'; return; }
    const next = (cells[e] + 1) % 3;
    if (next > 0 && L.cross[e].some((f) => cells[f] > 0)) { msgEl.textContent = '橋不能交叉，這裡被別的橋擋住了'; return; }
    cells[e] = next;
    msgEl.textContent = '';
  }

  let drag = -1;
  svg.addEventListener('pointerdown', (ev) => {
    if (won || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    const { x, y } = toUnits(ev.clientX, ev.clientY);
    const i = islandAt(x, y);
    if (i >= 0) {
      ev.preventDefault();
      drag = i;
      selected = i;
      msgEl.textContent = '';
      render();
      return;
    }
    const e = edgeAt(x, y);
    if (e >= 0) { ev.preventDefault(); cycle(e); render(); }
  });
  svg.addEventListener('pointermove', (ev) => {
    if (drag < 0) return;
    const { x, y } = toUnits(ev.clientX, ev.clientY);
    const [r, c] = L.pos[drag];
    const dx = x - P(c), dy = y - P(r);
    if (Math.hypot(dx, dy) < U * 0.4) { pre.style.display = 'none'; return; }
    const h = Math.abs(dx) >= Math.abs(dy);
    pre.setAttribute('x1', String(P(c))); pre.setAttribute('y1', String(P(r)));
    pre.setAttribute('x2', String(h ? x : P(c))); pre.setAttribute('y2', String(h ? P(r) : y));
    pre.style.display = '';
  });
  const endDrag = (ev: PointerEvent): void => {
    if (drag < 0) return;
    const i = drag;
    drag = -1;
    pre.style.display = 'none';
    if (ev.type === 'pointercancel') return;
    const { x, y } = toUnits(ev.clientX, ev.clientY);
    const [r, c] = L.pos[i];
    const dx = x - P(c), dy = y - P(r);
    if (Math.hypot(dx, dy) < U * 0.6) return; // 只是點選
    const h = Math.abs(dx) >= Math.abs(dy);
    const sign = (h ? dx : dy) > 0 ? 1 : -1;
    const e = L.inc[i].find((k) => {
      const ed = L.edges[k];
      if (ed.horiz !== h) return false;
      const other = ed.a === i ? ed.b : ed.a;
      const [orr, oc] = L.pos[other];
      return (h ? oc - c : orr - r) * sign > 0;
    });
    if (e === undefined) { msgEl.textContent = '這個方向沒有可以連的島'; render(); return; }
    cycle(e);
    render();
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  function doHint(): void {
    if (selected < 0) { msgEl.textContent = '請先點選一座島，再按提示'; return; }
    const e = L.inc[selected].find((k) => cells[k] !== sol[k]);
    if (e === undefined) { msgEl.textContent = '這座島的橋都已經正確（不扣次數）'; return; }
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    hints--;
    cells[e] = sol[e];
    locked.add(e);
    for (const f of L.cross[e]) if (cells[f] > 0) { cells[f] = 0; locked.delete(f); } // 與正解交叉的橋一定是錯的
    msgEl.textContent = '已填入並鎖定這座島的一條正確橋';
  }

  function doRestart(): void {
    cells.fill(0);
    locked.clear();
    hints = HASHI_HINTS;
    secs = 0;
    selected = -1;
    finished = false;
    msgEl.textContent = '';
    clearSaved('hashi');
    history.clear();
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'hint') doHint();
    else if (act === 'undo') { if (!won) { history.undo(); msgEl.textContent = ''; } }
    else if (act === 'restart') modal.hidden = false;
    else if (act === 'back' || act === 'levels') return opts.onBack();
    else if (act === 'next') return opts.onNext?.();
    else if (act === 'skip') {
      void askConfirm(`這一關還沒過關，確定要直接進下一關嗎？${isEnabled() ? '本關進度會先保存。' : '紀錄是關閉的，進度不會保存。'}`, '下一關', '繼續玩', true)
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
    history.dispose();
    window.removeEventListener('pointerup', endDrag);
    window.removeEventListener('pointercancel', endDrag);
  };
}
