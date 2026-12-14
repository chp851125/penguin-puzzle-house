// 圖片拼圖遊戲畫面：拼片一開始散在框外，拖曳拼接；接對的會黏成一塊，放進框裡正確位置就固定
import { isModalOpen } from './help';
import { SokoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { JigsawState, PIC, Pt, jigsawPicUrl, members, neighbors, pieceShapes, preloadJigsawPic, settle } from '../game/jigsaw';
import { winCardHtml } from './win';
import { createUndo, UNDO_BTN } from './undo';

export const JIGSAW_HINTS = 3;

export interface JigsawOptions {
  puzzle: string; // 「圖片種子|拼片散放順序」
  diff: string;
  level: number;
  resume?: SokoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

interface Rect { x: number; y: number; w: number; h: number }
// 整個遊戲區（含框與框外放拼片的地方）：電腦版框在中間、手機版框在上面
const WIDE = { w: 1500, h: 700, fx: 450, fy: 50, trays: [{ x: 0, y: 0, w: 435, h: 700 }, { x: 1065, y: 0, w: 435, h: 700 }] };
const TALL = { w: 660, h: 1300, fx: 30, fy: 20, trays: [{ x: 0, y: 640, w: 660, h: 660 }] };

export function mountJigsaw(root: HTMLElement, opts: JigsawOptions): () => void {
  const [seed, mix] = opts.puzzle.split('|');
  const order = (mix.match(/../g) ?? []).map((c) => parseInt(c, 36)); // 散放順序（每片 2 位 36 進位）
  const N = order.length;
  const n = Math.round(Math.sqrt(N));
  const S = PIC / n;
  const shapes = pieceShapes(n, Number(seed));
  const pic = jigsawPicUrl(opts.diff, opts.level);
  const st: JigsawState = { n, off: [], group: [], locked: [] };
  let hints = JIGSAW_HINTS;
  let secs = 0;
  let won = false;
  let finished = false;
  let touched = false;
  let last = -1; // 最後拿過的拼片（提示優先放它）
  const wide = window.matchMedia('(min-width: 900px)');
  let L = wide.matches ? WIDE : TALL;

  root.innerHTML = `
    <main class="game nono sokoban jigsaw">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box">
        <svg class="jg-defs" width="0" height="0" aria-hidden="true"><defs><g id="jg-pic"><image href="${pic}" width="${PIC}" height="${PIC}"/></g>${shapes
          .map((p, i) => `<clipPath id="jg-clip${i}"><path d="${p.outline}" transform="${grow(i)}"/></clipPath>`).join('')}</defs></svg>
        <svg class="jg-board loading${n > 10 ? ' fine' : ''}" role="group" aria-label="拼圖盤面">
          <rect class="jg-frame" width="${PIC}" height="${PIC}" rx="6"/>
          <text class="jg-wait" x="${PIC / 2}" y="${PIC / 2}" text-anchor="middle" dominant-baseline="middle">圖片載入中…</text>
          <g class="jg-pieces">${shapes.map((p, i) => `<g class="jg-piece" data-i="${i}"><g clip-path="url(#jg-clip${i})"><use href="#jg-pic"/></g><path class="jg-hit" d="${p.outline}"/>${p.sides
            .map((d) => `<path class="jg-edge" d="${d}"/>`).join('')}</g>`).join('')}</g>
        </svg>
      </div></div>
      <div class="side">
      <div class="sk-ctrl">
        <button class="btn btn-sub jg-ref" data-act="peek" aria-label="放大看原圖"><svg viewBox="0 0 600 600" aria-hidden="true"><use href="#jg-pic"/></svg><small>🔍 放大</small></button>
        <div class="sk-steps">已拼好<b></b></div>
      </div>
      <div class="tools">
        ${UNDO_BTN}
        <button class="btn btn-sub tb" data-act="hint"><i>💡</i><span>提示</span><b class="cnt">${hints}</b></button>
        <button class="btn btn-danger tb" data-act="restart"><i>↺</i><span>重來</span></button>
        ${opts.onNext ? '<button class="btn btn-sub tb" data-act="skip"><i>⏭</i><span>下一關</span></button>' : ''}
      </div>
      </div>
      <div class="modal jg-peek" hidden role="dialog" aria-modal="true" aria-label="原圖">
        <div class="modal-card jg-peek-card">
          <svg viewBox="0 0 600 600"><use href="#jg-pic"/></svg>
          <div class="modal-btns"><button class="btn btn-primary" data-act="unpeek">關閉，繼續拼</button></div>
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

  /** 裁切範圍稍微放大一點，相鄰拼片之間才不會露出細縫 */
  function grow(i: number): string {
    const cx = ((i % n) + 0.5) * S, cy = (Math.floor(i / n) + 0.5) * S;
    return `translate(${cx} ${cy}) scale(1.008) translate(${-cx} ${-cy})`;
  }

  const boardEl = root.querySelector<SVGSVGElement>('.jg-board')!;
  // 圖載好才顯示拼片（不會先看到空白拼片），載入中框裡顯示提示；之後順便預載下一關的圖
  const picImg = preloadJigsawPic(opts.diff, opts.level);
  const shown = (): void => {
    boardEl.classList.remove('loading');
    if (opts.level < 50) preloadJigsawPic(opts.diff, opts.level + 1);
  };
  if (picImg.complete) shown();
  else {
    picImg.addEventListener('load', shown, { once: true });
    picImg.addEventListener('error', shown, { once: true });
  }
  const layer = root.querySelector<SVGGElement>('.jg-pieces')!;
  const frame = root.querySelector<SVGRectElement>('.jg-frame')!;
  const pieces = [...root.querySelectorAll<SVGGElement>('.jg-piece')];
  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal):not(.jg-peek)')!;
  const peekEl = root.querySelector<HTMLElement>('.jg-peek')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const countEl = root.querySelector<HTMLElement>('.sk-steps b')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;

  const home = (i: number): Pt => [((i % n) + 0.5) * S, (Math.floor(i / n) + 0.5) * S];

  /** 把整塊往內推，讓它不超出遊戲區 */
  function clamp(g: number): void {
    const list = members(st, g);
    const xs = list.map((i) => home(i)[0] + st.off[i][0] + L.fx);
    const ys = list.map((i) => home(i)[1] + st.off[i][1] + L.fy);
    const pad = S * 0.6;
    const fit = (lo: number, hi: number, max: number): number =>
      hi - lo > max - 2 * pad ? max / 2 - (lo + hi) / 2 : lo < pad ? pad - lo : hi > max - pad ? max - pad - hi : 0;
    const dx = fit(Math.min(...xs), Math.max(...xs), L.w);
    const dy = fit(Math.min(...ys), Math.max(...ys), L.h);
    for (const i of list) st.off[i] = [st.off[i][0] + dx, st.off[i][1] + dy];
  }

  /** 把還沒固定的拼片（塊）攤在框外 */
  function scatter(): void {
    const groups = [...new Set(order.filter((i) => !st.locked[i]).map((i) => st.group[i]))];
    const slots: Pt[] = [];
    const each = Math.ceil(groups.length / L.trays.length);
    for (const t of L.trays as Rect[]) {
      const cols = Math.max(1, Math.round(Math.sqrt((each * t.w) / t.h)));
      const rows = Math.max(1, Math.ceil(each / cols));
      for (let k = 0; k < cols * rows; k++) {
        slots.push([t.x + ((k % cols) + 0.5) * (t.w / cols), t.y + (Math.floor(k / cols) + 0.5) * (t.h / rows)]);
      }
    }
    groups.forEach((g, k) => {
      const list = members(st, g);
      const cx = list.reduce((a, i) => a + home(i)[0], 0) / list.length;
      const cy = list.reduce((a, i) => a + home(i)[1], 0) / list.length;
      const [x, y] = slots[k % slots.length];
      // 固定的小偏移，看起來像隨手放的
      const jx = (((g * 37) % 11) - 5) * 3, jy = (((g * 53) % 11) - 5) * 3;
      for (const i of list) st.off[i] = [x - L.fx - cx + jx, y - L.fy - cy + jy];
      clamp(g);
    });
  }

  function reset(): void {
    st.group = order.map((_, i) => i);
    st.locked = order.map(() => false);
    st.off = order.map(() => [0, 0]);
  }

  // 存檔：每片一個數字＝1000 ＋ 所屬的塊（已固定在框裡的記 999）
  function persist(): void {
    if (finished || won || !touched) return;
    const moves = st.group.map((g, i) => 1000 + (st.locked[i] ? 999 : g));
    saveProgress('jigsaw', { d: opts.diff, n: opts.level, moves, secs, hints });
  }

  reset();
  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.moves.length === N && rs.moves.every((v) => v >= 1000)) {
    rs.moves.forEach((v, i) => {
      if (v - 1000 === 999) st.locked[i] = true;
      else if (v - 1000 < N) st.group[i] = v - 1000;
    });
    hints = Math.max(0, Math.min(JIGSAW_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
    touched = true;
  }
  scatter();

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  function place(i: number): void {
    pieces[i].setAttribute('transform', `translate(${L.fx + st.off[i][0]} ${L.fy + st.off[i][1]})`);
  }

  /** 疊放順序：固定的在最下面，剛動過的那塊在最上面 */
  function raise(g: number): void {
    for (const i of members(st, g)) layer.append(pieces[i]);
  }

  const history = createUndo({
    get: () => JSON.stringify([L.w, st.off, st.group, st.locked]),
    set: (s) => {
      const [w, off, group, locked] = JSON.parse(s) as [number, Pt[], number[], boolean[]];
      st.off = off;
      st.group = group;
      st.locked = locked;
      if (w !== L.w) scatter(); // 版面換過了：框外的拼片重新擺
      for (const i of order) if (!st.locked[i]) raise(st.group[i]);
    },
  });

  function render(): void {
    history.track();
    boardEl.setAttribute('viewBox', `0 0 ${L.w} ${L.h}`);
    frame.setAttribute('x', String(L.fx));
    frame.setAttribute('y', String(L.fy));
    for (let i = N - 1; i >= 0; i--) if (st.locked[i]) layer.prepend(pieces[i]);
    pieces.forEach((el, i) => {
      place(i);
      el.classList.toggle('ok', st.locked[i]);
      // 已經接起來的那一側不畫邊線
      const near = neighbors(i, n);
      el.querySelectorAll('.jg-edge').forEach((e, k) => {
        const q = near[k];
        e.classList.toggle('joined', q >= 0 && st.group[q] === st.group[i]);
      });
    });
    const done = st.locked.filter(Boolean).length;
    countEl.textContent = `${done}/${N}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    won = done === N;
    boardEl.classList.toggle('done', won);
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    if (won && !finished) {
      finished = true;
      recordClear('jigsaw', opts.diff, opts.level, secs);
      clearSaved('jigsaw');
    } else persist();
  }

  /** 看原圖：只在跳出視窗裡看，關掉才能繼續拼 */
  function setPeek(on: boolean): void {
    peekEl.hidden = !on;
  }

  /** 提示：把一塊直接放進正確位置（優先剛拿過的，其次接得上框內拼片的） */
  function doHint(): void {
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    const loose = order.filter((i) => !st.locked[i]);
    if (!loose.length) return;
    const p = last >= 0 && !st.locked[last] ? last
      : loose.find((i) => neighbors(i, n).some((q) => q >= 0 && st.locked[q])) ?? Math.min(...loose);
    hints--;
    touched = true;
    for (const i of members(st, st.group[p])) st.off[i] = [0, 0];
    settle(st, p);
    msgEl.textContent = '提示：幫你把一塊放到正確位置了';
  }

  function doRestart(): void {
    reset();
    scatter();
    hints = JIGSAW_HINTS;
    secs = 0;
    last = -1;
    touched = false;
    finished = false;
    msgEl.textContent = '';
    clearSaved('jigsaw');
    history.clear();
  }

  root.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t === peekEl) return setPeek(false);
    const b = t.closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'peek') return setPeek(true);
    if (act === 'unpeek') return setPeek(false);
    if (act === 'hint') { if (!won) doHint(); }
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

  // ===== 拖曳拼片 =====
  let drag: { p: number; id: number; at: Pt; from: Pt[]; list: number[] } | null = null;
  const toWorld = (e: PointerEvent): Pt => {
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(boardEl.getScreenCTM()!.inverse());
    return [q.x, q.y];
  };
  boardEl.addEventListener('pointerdown', (e) => {
    const el = (e.target as Element).closest<SVGGElement>('.jg-piece');
    if (!el || won || drag || (e.pointerType === 'mouse' && e.button > 0)) return;
    const p = Number(el.dataset.i);
    if (st.locked[p]) return;
    const list = members(st, st.group[p]);
    drag = { p, id: e.pointerId, at: toWorld(e), from: list.map((i) => st.off[i]), list };
    last = p;
    msgEl.textContent = '';
    raise(st.group[p]);
    for (const i of list) pieces[i].classList.add('drag');
    boardEl.setPointerCapture(e.pointerId);
  });
  boardEl.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const [x, y] = toWorld(e);
    const dx = x - drag.at[0], dy = y - drag.at[1];
    drag.list.forEach((i, k) => {
      st.off[i] = [drag!.from[k][0] + dx, drag!.from[k][1] + dy];
      place(i);
    });
  });
  const drop = (e: PointerEvent): void => {
    if (!drag || e.pointerId !== drag.id) return;
    const { p, list } = drag;
    drag = null;
    for (const i of list) pieces[i].classList.remove('drag');
    touched = true;
    clamp(st.group[p]);
    if (settle(st, p) && !st.locked[p]) raise(st.group[p]);
    render();
  };
  boardEl.addEventListener('pointerup', drop);
  boardEl.addEventListener('pointercancel', drop);

  // 視窗在直式與橫式版面之間切換時，重新擺放框外的拼片
  const onLayout = (): void => {
    L = wide.matches ? WIDE : TALL;
    scatter();
    history.sync();
    render();
  };
  wide.addEventListener('change', onLayout);

  guard.unfinished = () => !won;
  guard.dirty = () => !won && (secs > 0 || touched);

  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    modal.hidden = true;
    setPeek(false);
  };
  document.addEventListener('keydown', onKey);

  render();
  return () => {
    persist();
    guard.unfinished = () => false;
    guard.dirty = () => false;
    window.clearInterval(timer);
    wide.removeEventListener('change', onLayout);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', persist);
    history.dispose();
  };
}
