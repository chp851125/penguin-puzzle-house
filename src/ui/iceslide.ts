// 冰面滑行遊戲畫面（SVG）：企鵝選方向一滑到底，撞到冰塊或邊界才停；滑到冰洞（終點）就過關
import { isModalOpen } from './help';
import { SokoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { parseLevel, slide, solve } from '../game/iceslide';

export const ICE_HINTS = 3;

export interface IceOptions {
  puzzle: string;
  diff: string;
  level: number;
  resume?: SokoSaved | null;
  title: string;
  onBack: () => void;
  onNext: (() => void) | null;
}

const U = 48;
const M = 6;
const NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}

const ARROWS = ['↑', '→', '↓', '←'];

export function mountIceSlide(root: HTMLElement, opts: IceOptions): () => void {
  const L = parseLevel(opts.puzzle);
  const { w, h } = L;
  const N = w * h;
  let player = L.start;
  const moves: number[] = []; // 已滑的方向
  const trail: number[] = []; // 每次滑之前的位置，供復原
  let hints = ICE_HINTS;
  let secs = 0;
  let won = false;
  let finished = false;

  root.innerHTML = `
    <main class="game nono sokoban iceslide">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="sk-ctrl">
        <div class="sk-steps">滑動<b>0</b></div>
        <div class="sk-pad">${[0, 1, 2, 3].map((d) => `<button class="btn btn-sub sk-d sk-d${d}" data-d="${d}" aria-label="${['往上滑', '往右滑', '往下滑', '往左滑'][d]}">${ARROWS[d]}</button>`).join('')}</div>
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
  const W = w * U + M * 2;
  const H = h * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sl-svg sk-svg', role: 'img', 'aria-label': '冰面滑行盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: W - 4, height: H - 4, rx: 12, class: 'sl-bg' }));
  const px = (i: number) => M + (i % w) * U;
  const py = (i: number) => M + Math.floor(i / w) * U;
  for (let i = 0; i < N; i++) {
    const x = px(i), y = py(i);
    svg.append(svgEl('rect', { x, y, width: U, height: U, class: 'sk-floor' }));
    if (i === L.goal) {
      svg.append(svgEl('ellipse', { cx: x + U / 2, cy: y + U / 2 + 1, rx: 17, ry: 15, class: 'sk-hole' }));
      svg.append(svgEl('path', { d: `M${x + 14} ${y + 24}q6-5 12 0`, class: 'sk-hole-hl' }));
    }
  }
  const lines = svgEl('g', { class: 'sb-lines' });
  for (let k = 1; k < w; k++) lines.append(svgEl('line', { x1: M + k * U, y1: M, x2: M + k * U, y2: M + h * U }));
  for (let k = 1; k < h; k++) lines.append(svgEl('line', { x1: M, y1: M + k * U, x2: M + w * U, y2: M + k * U }));
  svg.append(lines);
  for (let i = 0; i < N; i++) {
    if (!L.rock[i]) continue;
    const x = px(i), y = py(i);
    svg.append(svgEl('rect', { x: x + 3, y: y + 3, width: U - 6, height: U - 6, rx: 10, class: 'sk-box-body ice-rock' }));
    svg.append(svgEl('path', { d: `M${x + 11} ${y + 17}l8-5M${x + 11} ${y + 26}l16-10`, class: 'sk-box-shine' }));
  }

  // 企鵝（正面）
  const pg = svgEl('g', { class: 'sk-pg' });
  pg.innerHTML = `<ellipse cx="24" cy="44" rx="15" ry="3" class="sk-shadow"/><ellipse cx="12" cy="30" rx="4" ry="9" transform="rotate(14 12 30)" class="sk-pg-body"/><ellipse cx="36" cy="30" rx="4" ry="9" transform="rotate(-14 36 30)" class="sk-pg-body"/><ellipse cx="17" cy="42" rx="5" ry="2.6" class="sk-pg-foot"/><ellipse cx="31" cy="42" rx="5" ry="2.6" class="sk-pg-foot"/><ellipse cx="24" cy="25" rx="13" ry="16" class="sk-pg-body"/><ellipse cx="24" cy="29" rx="8.5" ry="11" class="sk-pg-belly"/><circle cx="19.5" cy="17" r="3.4" class="sk-pg-eye"/><circle cx="28.5" cy="17" r="3.4" class="sk-pg-eye"/><circle cx="20" cy="17.4" r="1.5" class="sk-pg-pupil"/><circle cx="28" cy="17.4" r="1.5" class="sk-pg-pupil"/><path d="M21 21.5h6l-3 4Z" class="sk-pg-beak"/><ellipse cx="16" cy="22" rx="2.2" ry="1.4" class="sk-pg-blush"/><ellipse cx="32" cy="22" rx="2.2" ry="1.4" class="sk-pg-blush"/>`;
  svg.append(pg);
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const stepsEl = root.querySelector<HTMLElement>('.sk-steps b')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;

  /** 往 d 滑一次。有動才算，回傳 true */
  function trySlide(d: number): boolean {
    const n = slide(L, player, d);
    if (n === player) return false;
    trail.push(player);
    moves.push(d);
    player = n;
    return true;
  }

  function undo(): void {
    const p = trail.pop();
    if (p === undefined) return;
    moves.pop();
    player = p;
  }

  const touched = (): boolean => moves.length > 0;

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('iceslide', { d: opts.diff, n: opts.level, moves: moves.slice(), secs, hints });
  }

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    let ok = true;
    for (const d of rs.moves) if (!(d >= 0 && d <= 3) || !trySlide(d)) { ok = false; break; }
    if (!ok) { while (moves.length) undo(); } // 存檔不合法就從頭開始
    else { hints = Math.max(0, Math.min(ICE_HINTS, rs.hints)); secs = Math.max(0, Math.floor(rs.secs)); }
  }

  const timer = window.setInterval(() => {
    if (document.hidden || isModalOpen() || won) return;
    secs++;
    timerEl.textContent = fmtTime(secs);
  }, 1000);
  const onVis = (): void => { if (document.hidden) persist(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', persist);

  let lastPos = player;
  function render(): void {
    const dist = Math.abs(player % w - lastPos % w) + Math.abs(Math.floor(player / w) - Math.floor(lastPos / w));
    pg.style.transitionDuration = `${Math.min(0.5, 0.08 + dist * 0.045)}s`;
    lastPos = player;
    pg.style.transform = `translate(${px(player)}px, ${py(player)}px)`;
    stepsEl.textContent = String(moves.length);
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    won = player === L.goal;
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}・滑了 ${moves.length} 次`;
    if (won && !finished) {
      finished = true;
      recordClear('iceslide', opts.diff, opts.level, secs);
      clearSaved('iceslide');
    } else persist();
  }

  function move(d: number): void {
    if (won) return;
    msgEl.textContent = '';
    if (!trySlide(d)) msgEl.textContent = '那個方向已經撞牆了，換個方向吧';
    render();
  }

  function doHint(): void {
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    const sol = solve(L, player);
    if (!sol || !sol.length) { msgEl.textContent = '目前位置到不了終點，請按「復原」或「重來」'; return; }
    hints--;
    trySlide(sol[0]);
    msgEl.textContent = `提示：往${['上', '右', '下', '左'][sol[0]]}滑（還要滑 ${sol.length} 次，可按「復原」回到之前）`;
  }

  function doRestart(): void {
    while (moves.length) undo();
    hints = ICE_HINTS;
    secs = 0;
    finished = false;
    msgEl.textContent = '';
    clearSaved('iceslide');
  }

  root.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!b) return;
    const act = b.dataset.act;
    if (b.dataset.d !== undefined) return move(Number(b.dataset.d));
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

  // 盤面：往想滑的方向拖曳；輕點企鵝同一行／列的格子，就往那個方向滑
  let down: { x: number; y: number } | null = null;
  svg.addEventListener('pointerdown', (e) => {
    if (won || (e.pointerType === 'mouse' && e.button > 0)) return;
    down = { x: e.clientX, y: e.clientY };
    e.preventDefault();
  });
  svg.addEventListener('pointerup', (e) => {
    if (!down || won) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    const box = svg.getBoundingClientRect();
    const unit = box.width / W;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 0.5 * U * unit) {
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      return;
    }
    const cx = Math.floor((((e.clientX - box.left) / box.width) * W - M) / U);
    const cy = Math.floor((((e.clientY - box.top) / box.height) * H - M) / U);
    if (cx < 0 || cy < 0 || cx >= w || cy >= h) return;
    const px0 = player % w, py0 = Math.floor(player / w);
    const ax = cx - px0, ay = cy - py0;
    if (ax === 0 && ay === 0) return;
    if (Math.abs(ax) >= Math.abs(ay)) move(ax > 0 ? 1 : 3);
    else move(ay > 0 ? 2 : 0);
  });
  svg.addEventListener('pointercancel', () => { down = null; });

  guard.unfinished = () => !won;
  guard.dirty = () => !won && (secs > 0 || touched());

  const KEYS: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
  const onKey = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || won) return;
    if (!modal.hidden) { if (e.key === 'Escape') modal.hidden = true; return; }
    if (e.key in KEYS) move(KEYS[e.key]);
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
