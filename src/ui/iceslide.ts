// 冰面滑行遊戲畫面（SVG）：企鵝選方向一滑到底，撞到冰塊或邊界才停；滑到冰洞（終點）就過關
import { isModalOpen } from './help';
import { SokoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { parseLevel, slide, solve } from '../game/iceslide';
import { Pose } from '../art/penguins';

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
/** 冰面滑行的主角：黑企鵝（手繪圖） */
const HERO = 1;
const ART = `${import.meta.env.BASE_URL}art/`;
const pgArt = (who: number, pose: Pose): string =>
  pose === 'cheer' ? `${ART}hero/${who}-cheer.webp` : pose === 'wow' ? `${ART}hero/${who}-wow.webp` : `${ART}hero-${who}.webp`;
for (const p of ['stand', 'cheer', 'wow'] as Pose[]) new Image().src = pgArt(HERO, p);
/** 棋盤上的企鵝：手繪主角縮小放進一格；flip＝朝左；rot＝身體前傾或趴著滑 */
const pgSvg = (who: number, pose: Pose, flip: boolean, rot = 0): string =>
  `<ellipse cx="24" cy="44" rx="15" ry="3.5" class="sk-shadow"/><g transform="${flip ? 'translate(48 0) scale(-1 1) ' : ''}${rot ? `translate(0 ${rot > 45 ? 10 : 0}) rotate(${rot} 24 30)` : ''}"><image href="${pgArt(who, pose)}" x="3" y="-10" width="42" height="56" preserveAspectRatio="xMidYMax meet"/></g>`;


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
    <main class="game nono sokoban iceslide ice">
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
  const W = w * U + M * 2;
  const H = h * U + M * 2;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sl-svg sk-svg', role: 'img', 'aria-label': '冰面滑行盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: W - 4, height: H - 4, rx: 12, class: 'sl-bg' }));
  const px = (i: number) => M + (i % w) * U;
  const py = (i: number) => M + Math.floor(i / w) * U;
  // 結冰的湖面：一整片漸層冰＋反光斜線＋幾道冰裂紋
  const defs = svgEl('defs');
  defs.innerHTML = `<linearGradient id="ice-lake" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9f8ff"/><stop offset=".55" stop-color="#bfe6f7"/><stop offset="1" stop-color="#9ad3ee"/></linearGradient>`;
  svg.append(defs);
  svg.append(svgEl('rect', { x: M, y: M, width: w * U, height: h * U, rx: 6, class: 'ice-lake' }));
  let seed = w * 131 + h * 17 + L.goal;
  const rnd = (): number => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < w + h; k++) {
    const x = M + rnd() * w * U, y = M + rnd() * h * U, len = 14 + rnd() * 34;
    svg.append(svgEl('path', { d: `M${x} ${y}l${len} ${-len}`, class: 'ice-shine' }));
  }
  for (let k = 0; k < Math.round((w * h) / 30); k++) {
    const x = M + rnd() * w * U, y = M + rnd() * h * U;
    svg.append(svgEl('path', { d: `M${x} ${y}l${8 + rnd() * 10} ${4 + rnd() * 6}l${4 + rnd() * 8} ${-8 - rnd() * 6}M${x + 10} ${y + 6}l${-2 - rnd() * 6} ${8 + rnd() * 6}`, class: 'ice-crack' }));
  }
  {
    // 終點：冰釣洞＋跳出來的小魚
    const x = px(L.goal), y = py(L.goal);
    svg.append(svgEl('ellipse', { cx: x + U / 2, cy: y + U / 2 + 4, rx: 18, ry: 13, class: 'ice-hole' }));
    svg.append(svgEl('path', { d: `M${x + 13} ${y + 29}q11-6 22 0`, class: 'ice-ripple' }));
    const fish = svgEl('path', { d: `M${x + 17} ${y + 14}q8-10 16 0q-8 10-16 0ZM${x + 33} ${y + 14}l6-5v10Z`, class: 'ice-fish' });
    svg.append(fish);
  }
  const lines = svgEl('g', { class: 'sb-lines ice-lines' });
  for (let k = 1; k < w; k++) lines.append(svgEl('line', { x1: M + k * U, y1: M, x2: M + k * U, y2: M + h * U }));
  for (let k = 1; k < h; k++) lines.append(svgEl('line', { x1: M, y1: M + k * U, x2: M + w * U, y2: M + k * U }));
  svg.append(lines);
  for (let i = 0; i < N; i++) {
    if (!L.rock[i]) continue;
    const x = px(i), y = py(i);
    // 障礙：頂著雪的圓石頭（形狀稍有變化）
    const v = (i * 7) % 5;
    svg.append(svgEl('path', { d: `M${x + 4} ${y + 40}q-3-${16 + v} ${8 + v}-${26 + v}q10-${10 - v} ${22 - v} -2q10 ${6 + v} ${8} ${28 + v}q-${18} ${6} -${38 - v} 0Z`, class: 'ice-rock' }));
    svg.append(svgEl('path', { d: `M${x + 10} ${y + 17 - v / 2}q8-${10 - v / 2} 18-6q6 1 9 6q-7 4-12 1q-6 4-11 1q-3 1-4-2Z`, class: 'sk-snow' }));
    svg.append(svgEl('path', { d: `M${x + 15} ${y + 30}q4 3 9 1`, class: 'ice-rock-line' }));
  }

  // 企鵝（正面）
  const pg = svgEl('g', { class: 'sk-pg' });
  pg.innerHTML = pgSvg(HERO, 'stand', false);
  const trailEl = svgEl('path', { class: 'ice-trail', d: '' });
  svg.append(trailEl);
  svg.append(pg);
  let slideTimer = 0;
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
    const dur = Math.min(0.5, 0.08 + dist * 0.045);
    pg.style.transitionDuration = `${dur}s`;
    if (dist > 0) busyUntil = performance.now() + dur * 1000;
    // 滑行中：趴下用肚子滑（左右滑是側面趴著），身後留一道冰痕；停下來再站起來
    window.clearTimeout(slideTimer);
    const done = player === L.goal;
    if (dist > 0) {
      const last = moves[moves.length - 1];
      const flip = last === 3, horiz = last === 1 || last === 3;
      pg.innerHTML = horiz ? pgSvg(HERO, 'side', flip, 80) : pgSvg(HERO, last === 2 ? 'wow' : 'stand', false);
      trailEl.setAttribute('d', `M${px(lastPos) + U / 2} ${py(lastPos) + U / 2 + 10}L${px(player) + U / 2} ${py(player) + U / 2 + 10}`);
      trailEl.classList.remove('fade');
      void trailEl.getBoundingClientRect();
      trailEl.classList.add('fade');
      slideTimer = window.setTimeout(() => { pg.innerHTML = pgSvg(HERO, done ? 'cheer' : horiz ? 'side' : 'stand', flip && !done); }, dur * 1000);
    } else if (!moves.length) pg.innerHTML = pgSvg(HERO, 'stand', false);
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

  // 快速連按時排隊：上一段滑行跑完才滑下一段，避免斜線補間看起來穿牆
  const queue: number[] = [];
  let busyUntil = 0, drainTimer = 0;
  function move(d: number): void {
    if (won) return;
    const wait = busyUntil - performance.now();
    if (wait > 0) {
      if (queue.length < 3) queue.push(d);
      window.clearTimeout(drainTimer);
      drainTimer = window.setTimeout(drain, wait);
      return;
    }
    msgEl.textContent = '';
    if (!trySlide(d)) { msgEl.textContent = '那個方向已經撞牆了，換個方向吧'; queue.length = 0; }
    render();
    if (queue.length) { window.clearTimeout(drainTimer); drainTimer = window.setTimeout(drain, Math.max(0, busyUntil - performance.now())); }
  }
  function drain(): void { const d = queue.shift(); if (d !== undefined) move(d); }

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
    if (act === 'undo') { queue.length = 0; if (!won) { undo(); msgEl.textContent = ''; } }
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
    window.clearTimeout(drainTimer);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', persist);
  };
}
