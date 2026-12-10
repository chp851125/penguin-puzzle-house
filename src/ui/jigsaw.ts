// 圖片拼圖遊戲畫面：拖曳一塊拼片到另一塊上就交換（也可先後點兩塊）；放對位置的拼片會固定
import { isModalOpen } from './help';
import { SokoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { pictureSvg } from '../art/picture';

export const JIGSAW_HINTS = 3;

export interface JigsawOptions {
  puzzle: string; // 「圖片種子|盤面」
  diff: string;
  level: number;
  resume?: SokoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

export function mountJigsaw(root: HTMLElement, opts: JigsawOptions): () => void {
  const [seed, layout] = opts.puzzle.split('|');
  const start = [...layout].map((c) => parseInt(c, 36));
  const N = start.length;
  const n = Math.round(Math.sqrt(N));
  const cur = start.slice(); // cur[位置] = 拼片編號
  const moves: number[] = []; // 每次交換存成 a*36+b
  let hints = JIGSAW_HINTS;
  let secs = 0;
  let won = false;
  let finished = false;
  let sel = -1;
  let cursor = -1; // 鍵盤游標

  root.innerHTML = `
    <main class="game nono sokoban jigsaw">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box">
        <svg class="jg-defs" width="0" height="0" aria-hidden="true"><g id="jg-pic">${pictureSvg(Number(seed))}</g></svg>
        <div class="jg-board" style="--n:${n}" role="group" aria-label="拼圖盤面"></div>
      </div></div>
      <div class="side">
      <div class="sk-ctrl">
        <button class="jg-ref" data-act="peek" aria-label="放大看原圖" aria-pressed="false"><svg viewBox="0 0 600 600"><use href="#jg-pic"/></svg><small>看原圖</small></button>
        <div class="sk-steps">交換<b>0</b></div>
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

  const boardEl = root.querySelector<HTMLElement>('.jg-board')!;
  const tiles = start.map((_, i) => {
    const b = document.createElement('div');
    b.className = 'jg-tile';
    b.dataset.i = String(i);
    b.innerHTML = '<svg preserveAspectRatio="none"><use href="#jg-pic"/></svg>';
    boardEl.append(b);
    return b;
  });
  // 看原圖：整張圖蓋在盤面上，再點一下收起
  const full = document.createElement('div');
  full.className = 'jg-full';
  full.hidden = true;
  full.innerHTML = '<svg viewBox="0 0 600 600"><use href="#jg-pic"/></svg>';
  boardEl.append(full);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const stepsEl = root.querySelector<HTMLElement>('.sk-steps b')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const peekBtn = root.querySelector<HTMLButtonElement>('[data-act="peek"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;

  const locked = (i: number): boolean => cur[i] === i;
  const exchange = (a: number, b: number): void => { [cur[a], cur[b]] = [cur[b], cur[a]]; };

  function swap(a: number, b: number): boolean {
    if (a === b || a < 0 || b < 0 || a >= N || b >= N || locked(a) || locked(b)) return false;
    exchange(a, b);
    moves.push(a * 36 + b);
    return true;
  }

  function undo(): void {
    const m = moves.pop();
    if (m !== undefined) exchange(Math.floor(m / 36), m % 36);
    sel = -1;
  }

  function persist(): void {
    if (finished || won) return;
    if (!moves.length && secs === 0) return;
    saveProgress('jigsaw', { d: opts.diff, n: opts.level, moves: moves.slice(), secs, hints });
  }

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    let ok = true;
    for (const m of rs.moves) if (!swap(Math.floor(m / 36), m % 36)) { ok = false; break; }
    if (!ok) { while (moves.length) undo(); } // 存檔不合法就從頭開始
    else { hints = Math.max(0, Math.min(JIGSAW_HINTS, rs.hints)); secs = Math.max(0, Math.floor(rs.secs)); }
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const SIDE = 600 / n;
  function render(): void {
    tiles.forEach((t, i) => {
      const p = cur[i];
      t.firstElementChild!.setAttribute('viewBox', `${(p % n) * SIDE} ${Math.floor(p / n) * SIDE} ${SIDE} ${SIDE}`);
      t.classList.toggle('ok', locked(i));
      t.classList.toggle('sel', i === sel);
      t.classList.toggle('cursor', i === cursor);
    });
    stepsEl.textContent = String(moves.length);
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    won = cur.every((p, i) => p === i);
    boardEl.classList.toggle('done', won);
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}・交換 ${moves.length} 次`;
    if (won && !finished) {
      finished = true;
      recordClear('jigsaw', opts.diff, opts.level, secs);
      clearSaved('jigsaw');
    } else persist();
  }

  /** 點選：第一下選起來，第二下交換 */
  function tap(i: number): void {
    if (won) return;
    msgEl.textContent = '';
    if (locked(i)) msgEl.textContent = '這塊已經拼對了';
    else if (sel < 0) sel = i;
    else {
      swap(sel, i);
      sel = -1;
    }
    render();
  }

  function setPeek(on: boolean): void {
    full.hidden = !on;
    peekBtn.setAttribute('aria-pressed', String(on));
  }

  function doHint(): void {
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    if (sel < 0) { msgEl.textContent = '先點一塊要放對的位置，再按提示'; return; }
    hints--;
    swap(sel, cur.indexOf(sel));
    sel = -1;
    msgEl.textContent = '提示：這一格放上正確的拼片了';
  }

  function doRestart(): void {
    while (moves.length) undo();
    sel = -1;
    hints = JIGSAW_HINTS;
    secs = 0;
    finished = false;
    msgEl.textContent = '';
    clearSaved('jigsaw');
  }

  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('.jg-full')) return setPeek(false);
    const b = t.closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'peek') return setPeek(!!full.hidden);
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

  // ===== 拖曳拼片 =====
  let drag: { i: number; id: number; x: number; y: number; moved: boolean } | null = null;
  const cellAt = (x: number, y: number): number => {
    const box = boardEl.getBoundingClientRect();
    const cx = Math.floor(((x - box.left) / box.width) * n);
    const cy = Math.floor(((y - box.top) / box.height) * n);
    return cx < 0 || cy < 0 || cx >= n || cy >= n ? -1 : cy * n + cx;
  };
  const drop = (): void => {
    if (!drag) return;
    tiles[drag.i].classList.remove('drag');
    tiles[drag.i].style.transform = '';
    drag = null;
  };
  boardEl.addEventListener('pointerdown', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('.jg-tile');
    if (!t || won || drag || (e.pointerType === 'mouse' && e.button > 0)) return;
    drag = { i: Number(t.dataset.i), id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    boardEl.setPointerCapture(e.pointerId);
  });
  boardEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || locked(drag.i)) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    drag.moved = true;
    tiles[drag.i].classList.add('drag');
    tiles[drag.i].style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
  });
  boardEl.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { i, moved } = drag;
    drop();
    const to = cellAt(e.clientX, e.clientY);
    if (!moved) { if (to === i) tap(i); return; }
    msgEl.textContent = '';
    if (to >= 0 && to !== i && !swap(i, to)) msgEl.textContent = '那塊已經拼對了，不能換';
    sel = -1;
    render();
  });
  boardEl.addEventListener('pointercancel', drop);

  guard.unfinished = () => !won;
  guard.dirty = () => !won && (secs > 0 || moves.length > 0);

  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || won || isModalOpen()) {
      if (e.key === 'Escape') modal.hidden = true;
      return;
    }
    const step: Record<string, number> = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 };
    if (e.key in step) {
      const next = cursor < 0 ? 0 : cursor + step[e.key];
      const sameRow = Math.abs(step[e.key]) > 1 || cursor < 0 || Math.floor(next / n) === Math.floor(cursor / n);
      if (next >= 0 && next < N && sameRow) cursor = next;
      render();
    } else if (e.key === ' ' && cursor >= 0) tap(cursor);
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
