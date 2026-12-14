// 不等式遊戲畫面（SVG）：n×n 格填 1～n，每列每行不重複，相鄰格之間的 < > 要成立
import { isModalOpen } from './help';
import { Saved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { winCardHtml } from './win';
import { boardState, createUndo, UNDO_BTN } from './undo';

export const FUTO_HINTS = 3;

export interface FutoshikiOptions {
  puzzle: string; // "解答|已給數字|橫向符號|縱向符號"，格式見 scripts/gen-futoshiki.ts
  n: number;
  diff: string;
  level: number;
  resume?: Saved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

const U = 40; // 格子邊長
const G = 18; // 格距（放不等號）
const M = 10;
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

interface Sign { a: number; b: number; el: SVGPathElement } // 格 a < 格 b

export function mountFutoshiki(root: HTMLElement, opts: FutoshikiOptions): () => void {
  const [solStr, givenStr, hStr, vStr] = opts.puzzle.split('|');
  const { n } = opts;
  const N = n * n;
  const sol = Array.from(solStr, Number);
  const given = Array.from(givenStr, Number);
  const nums = Array.from({ length: n }, (_, k) => k + 1);

  const vals: number[] = given.slice();
  const notes: number[] = new Array(N).fill(0);
  const locked = new Set<number>(); // 提示填入的格子
  let hints = FUTO_HINTS;
  let secs = 0;
  let selected = -1;
  let noteMode = false;
  let won = false;
  let finished = false;

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level && rs.vals.length === N) {
    for (let i = 0; i < N; i++) {
      if (given[i]) continue;
      vals[i] = rs.vals[i] || 0;
      notes[i] = rs.notes[i] || 0;
      if (rs.locked.includes(i) && vals[i] !== 0) locked.add(i);
    }
    hints = Math.max(0, Math.min(FUTO_HINTS, rs.hints));
    secs = Math.max(0, Math.floor(rs.secs));
  }

  root.innerHTML = `
    <main class="game nono starbattle kakuro futoshiki">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="kk-pad" style="--n:${n}">${nums.map((d) => `<button class="btn btn-sub pad-num" data-n="${d}">${d}</button>`).join('')}</div>
      <div class="tools">
        <button class="btn btn-sub tb" data-act="note" aria-pressed="false"><i>✎</i><span>筆記</span></button>
        <button class="btn btn-sub tb" data-act="erase"><i>⌫</i><span>清除</span></button>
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
  const size = n * U + (n - 1) * G + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, class: 'sl-svg fu-svg', role: 'img', 'aria-label': '不等式盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: size - 4, height: size - 4, rx: 12, class: 'sl-bg' }));
  const X = (c: number) => M + c * (U + G);
  const rects: SVGRectElement[] = [];
  const valEls: SVGTextElement[] = [];
  const noteEls: SVGTextElement[][] = [];
  for (let i = 0; i < N; i++) {
    const x = X(i % n), y = X(Math.floor(i / n));
    const rect = svgEl('rect', { x, y, width: U, height: U, rx: 8, class: given[i] ? 'fu-cell given' : 'fu-cell' });
    rects.push(rect);
    const v = svgEl('text', { x: x + U / 2, y: y + U / 2 + 1, class: 'kk-val' });
    valEls.push(v);
    svg.append(rect, v);
    noteEls.push(nums.map((d) => {
      const t = svgEl('text', { x: x + 8 + ((d - 1) % 3) * 12, y: y + 9 + Math.floor((d - 1) / 3) * 11.5, class: 'kk-note' });
      t.textContent = String(d);
      t.style.display = 'none';
      svg.append(t);
      return t;
    }));
  }

  // 不等號：尖端指向較小的那一格
  const signs: Sign[] = [];
  const addSign = (first: number, second: number, ch: string, vertical: boolean): void => {
    if (ch === '.') return;
    const cx = X(first % n) + (vertical ? U / 2 : U + G / 2);
    const cy = X(Math.floor(first / n)) + (vertical ? U + G / 2 : U / 2);
    const dir = ch === '<' ? -1 : 1; // 尖端朝向：-1 朝前一格
    const tip = dir * 5, tail = -dir * 5;
    const d = vertical
      ? `M${cx - 8} ${cy + tail}L${cx} ${cy + tip}L${cx + 8} ${cy + tail}`
      : `M${cx + tail} ${cy - 8}L${cx + tip} ${cy}L${cx + tail} ${cy + 8}`;
    const el = svgEl('path', { d, class: 'fu-sign' });
    svg.append(el);
    signs.push(ch === '<' ? { a: first, b: second, el } : { a: second, b: first, el });
  };
  for (let r = 0; r < n; r++) for (let c = 0; c + 1 < n; c++) addSign(r * n + c, r * n + c + 1, hStr[r * (n - 1) + c], false);
  for (let r = 0; r + 1 < n; r++) for (let c = 0; c < n; c++) addSign(r * n + c, (r + 1) * n + c, vStr[r * n + c], true);

  const sel = svgEl('rect', { width: U, height: U, rx: 8, class: 'sb-sel' });
  sel.style.display = 'none';
  svg.append(sel);
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const noteBtn = root.querySelector<HTMLElement>('[data-act="note"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;
  const padBtns = Array.from(root.querySelectorAll<HTMLElement>('.pad-num'));

  const touched = (): boolean => vals.some((v, i) => v !== given[i]) || notes.some((m) => m !== 0);

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('futoshiki', { d: opts.diff, n: opts.level, vals: vals.slice(), notes: notes.slice(), locked: [...locked], secs, hints });
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  const isWon = (): boolean => vals.every((v, i) => v === sol[i]);

  /** 違規的格子：同列或同行數字重複，或違反不等號 */
  function badCells(): Set<number> {
    const bad = new Set<number>();
    for (let i = 0; i < N; i++) {
      if (!vals[i]) continue;
      for (let j = i + 1; j < N; j++) {
        const sameLine = Math.floor(i / n) === Math.floor(j / n) || i % n === j % n;
        if (sameLine && vals[i] === vals[j]) { bad.add(i); bad.add(j); }
      }
    }
    for (const s of signs) {
      const broken = vals[s.a] !== 0 && vals[s.b] !== 0 && vals[s.a] >= vals[s.b];
      s.el.classList.toggle('bad', broken);
      if (broken) { bad.add(s.a); bad.add(s.b); }
    }
    return bad;
  }

  const history = createUndo(boardState([vals, notes], locked));

  function render(): void {
    history.track();
    const bad = badCells();
    for (let i = 0; i < N; i++) {
      const inLine = selected >= 0 && i !== selected && (Math.floor(i / n) === Math.floor(selected / n) || i % n === selected % n);
      rects[i].classList.toggle('hl', inLine);
      rects[i].classList.toggle('bad', bad.has(i));
      const v = valEls[i];
      v.textContent = vals[i] ? String(vals[i]) : '';
      v.classList.toggle('bad', bad.has(i));
      v.classList.toggle('locked', given[i] !== 0 || locked.has(i));
      noteEls[i].forEach((t, d) => { t.style.display = !vals[i] && (notes[i] & (1 << (d + 1))) ? '' : 'none'; });
    }
    if (selected >= 0) {
      sel.setAttribute('x', String(X(selected % n)));
      sel.setAttribute('y', String(X(Math.floor(selected / n))));
      sel.style.display = '';
    } else sel.style.display = 'none';
    noteBtn.classList.toggle('on', noteMode);
    noteBtn.setAttribute('aria-pressed', String(noteMode));
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}`;
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    padBtns.forEach((b) => b.classList.toggle('note', noteMode));
    if (won && !finished) {
      finished = true;
      recordClear('futoshiki', opts.diff, opts.level, secs);
      clearSaved('futoshiki');
    } else persist();
  }

  /** 點到格距時算給最近的格子，手機上比較好按 */
  const cellAt = (clientX: number, clientY: number): number => {
    const box = svg.getBoundingClientRect();
    const pick = (p: number) => Math.max(0, Math.min(n - 1, Math.floor((p - M + G / 2) / (U + G))));
    const c = pick(((clientX - box.left) / box.width) * size);
    const r = pick(((clientY - box.top) / box.height) * size);
    return r * n + c;
  };

  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 0)) return;
    e.preventDefault();
    selected = cellAt(e.clientX, e.clientY);
    msgEl.textContent = '';
    render();
  });

  const fixed = (i: number): boolean => given[i] !== 0 || locked.has(i);

  function input(d: number): void {
    if (selected < 0) { msgEl.textContent = '請先點選一個格子'; return; }
    if (fixed(selected)) { msgEl.textContent = '這格的數字是固定的'; return; }
    msgEl.textContent = '';
    if (noteMode) {
      if (vals[selected]) return;
      notes[selected] ^= 1 << d;
    } else {
      vals[selected] = vals[selected] === d ? 0 : d;
      notes[selected] = 0;
    }
  }

  function erase(): void {
    if (selected < 0 || fixed(selected)) return;
    vals[selected] = 0;
    notes[selected] = 0;
  }

  function doHint(): void {
    if (selected < 0) { msgEl.textContent = '請先點選一個格子，再按提示'; return; }
    if (fixed(selected)) { msgEl.textContent = '這格的數字是固定的'; return; }
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    hints--;
    vals[selected] = sol[selected];
    notes[selected] = 0;
    locked.add(selected);
    msgEl.textContent = '已填入這格的正確數字並鎖定';
  }

  function doRestart(): void {
    given.forEach((v, i) => { vals[i] = v; });
    notes.fill(0);
    locked.clear();
    hints = FUTO_HINTS;
    secs = 0;
    selected = -1;
    noteMode = false;
    finished = false;
    msgEl.textContent = '';
    clearSaved('futoshiki');
    history.clear();
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (b.dataset.n) input(Number(b.dataset.n));
    else if (act === 'note') noteMode = !noteMode;
    else if (act === 'erase') erase();
    else if (act === 'hint') doHint();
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
    if (e.ctrlKey || e.metaKey || e.altKey || won) return;
    if (!modal.hidden) { if (e.key === 'Escape') modal.hidden = true; return; }
    const key = e.key;
    const move = (dr: number, dc: number): void => {
      if (selected < 0) { selected = 0; return; }
      const r = Math.floor(selected / n) + dr, c = (selected % n) + dc;
      if (r >= 0 && c >= 0 && r < n && c < n) selected = r * n + c;
    };
    if (key === 'ArrowUp') move(-1, 0);
    else if (key === 'ArrowDown') move(1, 0);
    else if (key === 'ArrowLeft') move(0, -1);
    else if (key === 'ArrowRight') move(0, 1);
    else if (/^[1-9]$/.test(key) && Number(key) <= n) input(Number(key));
    else if (key === 'Backspace' || key === 'Delete' || key === '0') erase();
    else if (key === 'n' || key === 'N') noteMode = !noteMode;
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
    history.dispose();
  };
}
