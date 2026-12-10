// 華容道遊戲畫面（SVG）：拖曳方塊，把 2×2 的大企鵝移到下方出口就過關
import { isModalOpen } from './help';
import { SokoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { DX, DY, H, SHAPES, W, hintStep, isSolved, move } from '../game/klotski';

export const KLOTSKI_HINTS = 3;

export interface KlotskiOptions {
  puzzle: string;
  diff: string;
  level: number;
  resume?: SokoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

const U = 64;
const M = 8;
const EXIT = 22;
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

/** 小方塊上的睡臉 */
const face = (x: number, y: number): string =>
  `<path class="kl-line" d="M${x - 13} ${y - 3}q4 4 8 0M${x + 5} ${y - 3}q4 4 8 0"/><path class="kl-beak" d="M${x - 5} ${y + 5}h10l-5 6Z"/>`;

/** 大企鵝（2×2） */
const BIG_FACE = `<ellipse class="kl-belly" cx="64" cy="73" rx="43" ry="42"/>
  <circle class="kl-eye" cx="48" cy="58" r="6"/><circle class="kl-eye" cx="80" cy="58" r="6"/>
  <ellipse class="kl-blush" cx="34" cy="74" rx="8" ry="5"/><ellipse class="kl-blush" cx="94" cy="74" rx="8" ry="5"/>
  <path class="kl-beak" d="M53 70h22l-11 13Z"/>`;

export function mountKlotski(root: HTMLElement, opts: KlotskiOptions): () => void {
  const moves: number[] = []; // 每一步：方塊左上角格號 × 4 ＋ 方向（0 上 1 右 2 下 3 左）
  let hints = KLOTSKI_HINTS;
  let secs = 0;
  let won = false;
  let finished = false;

  root.innerHTML = `
    <main class="game nono sokoban klotski">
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
  const SW = W * U + M * 2;
  const SH = H * U + M * 2 + EXIT;
  const svg = svgEl('svg', { viewBox: `0 0 ${SW} ${SH}`, class: 'sl-svg sk-svg kl-svg', role: 'img', 'aria-label': '華容道盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: SW - 4, height: SH - 4, rx: 12, class: 'sl-bg' }));
  svg.append(svgEl('rect', { x: M, y: M, width: W * U, height: H * U, rx: 8, class: 'sd-floor' }));
  svg.append(svgEl('rect', { x: M + U, y: M + H * U, width: U * 2, height: EXIT, class: 'kl-exit' }));
  const exit = svgEl('text', { x: SW / 2, y: M + H * U + EXIT / 2 + 1, class: 'kl-exit-text' });
  exit.textContent = '▼ 出口';
  svg.append(exit);

  const pieces: { at: number; el: SVGGElement }[] = [];
  for (let at = 0; at < opts.puzzle.length; at++) {
    const type = opts.puzzle[at];
    if (!(type in SHAPES)) continue;
    const [w, h] = SHAPES[type];
    const g = svgEl('g', { class: `sd-tile kl-${type}` });
    g.append(svgEl('rect', { x: 2.5, y: 2.5, width: w * U - 5, height: h * U - 5, rx: 12, class: 'sd-body kl-body' }));
    g.append(svgEl('path', { d: 'M10 18q2-7 10-8', class: 'sd-shine' }));
    if (type === 'C') g.insertAdjacentHTML('beforeend', BIG_FACE);
    else g.insertAdjacentHTML('beforeend', face((w * U) / 2, (h * U) / 2));
    svg.append(g);
    pieces.push({ at, el: g });
  }
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const stepsEl = root.querySelector<HTMLElement>('.sk-steps b')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;

  let cur = opts.puzzle;
  let selected = -1; // 選取中方塊的左上角格號

  /** 把左上角在 at 的方塊往 d 移一格，能移回傳 true */
  function shift(at: number, d: number): boolean {
    const next = move(cur, at, d);
    if (next === null) return false;
    cur = next;
    const to = at + DY[d] * W + DX[d];
    pieces.find((p) => p.at === at)!.at = to;
    if (selected === at) selected = to;
    return true;
  }

  function go(code: number): boolean {
    if (!shift(Math.floor(code / 4), code % 4)) return false;
    moves.push(code);
    return true;
  }

  function undo(): void {
    const code = moves.pop();
    if (code === undefined) return;
    const d = code % 4;
    shift(Math.floor(code / 4) + DY[d] * W + DX[d], (d + 2) % 4);
  }

  const touched = (): boolean => moves.length > 0;

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('klotski', { d: opts.diff, n: opts.level, moves: moves.slice(), secs, hints });
  }

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    let ok = true;
    for (const d of rs.moves) if (!go(d)) { ok = false; break; }
    if (!ok) { while (moves.length) undo(); } // 存檔不合法就從頭開始
    else { hints = Math.max(0, Math.min(KLOTSKI_HINTS, rs.hints)); secs = Math.max(0, Math.floor(rs.secs)); }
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
    for (const p of pieces) {
      p.el.style.transform = `translate(${M + (p.at % W) * U}px, ${M + Math.floor(p.at / W) * U}px)`;
      p.el.classList.toggle('sel', p.at === selected);
    }
    stepsEl.textContent = String(moves.length);
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    won = isSolved(cur);
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}・移動 ${moves.length} 步`;
    if (won && !finished) {
      finished = true;
      recordClear('klotski', opts.diff, opts.level, secs);
      clearSaved('klotski');
    } else persist();
  }

  /** 格號 cell 上是哪一塊（回傳左上角格號；空格回傳 -1） */
  function pieceAt(cell: number): number {
    const x = cell % W, y = Math.floor(cell / W);
    const hit = pieces.find((p) => {
      const [w, h] = SHAPES[cur[p.at]];
      const dx = x - (p.at % W), dy = y - Math.floor(p.at / W);
      return dx >= 0 && dx < w && dy >= 0 && dy < h;
    });
    return hit ? hit.at : -1;
  }

  /** 點方塊：只有一個方向能走就直接走，否則選取它，再點要去的空格 */
  function tapCell(cell: number): void {
    msgEl.textContent = '';
    const at = pieceAt(cell);
    if (at >= 0) {
      const dirs = [0, 1, 2, 3].filter((d) => move(cur, at, d) !== null);
      selected = at;
      if (dirs.length === 1) go(at * 4 + dirs[0]);
      else if (!dirs.length) msgEl.textContent = '這一塊現在動不了';
      else msgEl.textContent = '再點要移過去的空格';
      return;
    }
    if (selected < 0) { msgEl.textContent = '請先點一個方塊'; return; }
    for (let d = 0; d < 4; d++) {
      const next = move(cur, selected, d);
      if (next !== null && covers(next, selected + DY[d] * W + DX[d], cell)) { go(selected * 4 + d); return; }
    }
    msgEl.textContent = '選取的方塊移不到那一格';
  }

  /** 盤面 b 中左上角在 at 的方塊是否蓋住 cell */
  function covers(b: string, at: number, cell: number): boolean {
    const [w, h] = SHAPES[b[at]];
    const dx = (cell % W) - (at % W), dy = Math.floor(cell / W) - Math.floor(at / W);
    return dx >= 0 && dx < w && dy >= 0 && dy < h;
  }

  function doHint(): void {
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    const s = hintStep(cur);
    if (!s) return;
    hints--;
    selected = s.at;
    go(s.at * 4 + s.d);
    msgEl.textContent = '提示：已幫你走一步（可按「復原」回到之前）';
  }

  function doRestart(): void {
    while (moves.length) undo();
    selected = -1;
    hints = KLOTSKI_HINTS;
    secs = 0;
    finished = false;
    msgEl.textContent = '';
    clearSaved('klotski');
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

  const cellAt = (e: PointerEvent): { x: number; y: number } => {
    const box = svg.getBoundingClientRect();
    return { x: (((e.clientX - box.left) / box.width) * SW - M) / U, y: (((e.clientY - box.top) / box.height) * SH - M) / U };
  };

  let down: { x: number; y: number } | null = null;
  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 0)) return;
    e.preventDefault();
    down = cellAt(e);
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointercancel', () => { down = null; });
  // 拖曳超過三分之一格＝往那個方向移（拖多遠走多遠，最多走到擋住為止）；否則算點一下
  svg.addEventListener('pointerup', (e) => {
    const from = down;
    down = null;
    if (!from || won) return;
    const x = Math.floor(from.x), y = Math.floor(from.y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const to = cellAt(e);
    const dx = to.x - from.x, dy = to.y - from.y;
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    const at = pieceAt(y * W + x);
    if (far < 0.33 || at < 0) tapCell(y * W + x);
    else {
      msgEl.textContent = '';
      selected = at;
      const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
      for (let k = Math.max(1, Math.round(far)); k > 0; k--) if (!go(selected * 4 + d)) break;
    }
    render();
  });

  guard.unfinished = () => !won;
  guard.dirty = () => !won && (secs > 0 || touched());

  // 方向鍵移動選取的方塊；空白鍵切換下一塊
  const KEYS: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || won) return;
    if (!modal.hidden) { if (e.key === 'Escape') modal.hidden = true; return; }
    if (e.key in KEYS) {
      msgEl.textContent = '';
      if (selected < 0) msgEl.textContent = '請先按空白鍵或點選一個方塊';
      else go(selected * 4 + KEYS[e.key]);
    } else if (e.key === ' ') {
      const order = pieces.map((p) => p.at).sort((a, b) => a - b);
      selected = order.find((a) => a > selected) ?? order[0];
    } else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') { undo(); msgEl.textContent = ''; }
    else return;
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
  };
}
