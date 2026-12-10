// 推冰塊遊戲畫面（SVG）：企鵝把冰塊推進冰洞，只能推、不能拉；全部冰塊都進洞就過關
import { isModalOpen } from './help';
import { SokoSaved, clearSaved, fmtTime, isEnabled, recordClear, saveProgress } from '../game/records';
import { decorHtml } from './decor';
import { askConfirm, guard } from './confirm';
import { parseLevel, solve, step } from '../game/sokoban';
import { Pose } from '../art/penguins';

export const SOKOBAN_HINTS = 3;

export interface SokobanOptions {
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
/** 推冰塊的主角：藍企鵝（手繪圖） */
const HERO = 0;
const ART = `${import.meta.env.BASE_URL}art/`;
const pgArt = (who: number, pose: Pose): string =>
  pose === 'cheer' ? `${ART}hero/${who}-cheer.webp` : pose === 'wow' ? `${ART}hero/${who}-wow.webp` : `${ART}hero-${who}.webp`;
for (const p of ['stand', 'cheer', 'wow'] as Pose[]) new Image().src = pgArt(HERO, p);
/** 棋盤上的企鵝：手繪主角縮小放進一格；flip＝朝左；rot＝身體前傾或趴著滑 */
const pgSvg = (who: number, pose: Pose, flip: boolean, rot = 0): string =>
  `<ellipse cx="24" cy="44" rx="15" ry="3.5" class="sk-shadow"/><g transform="${flip ? 'translate(48 0) scale(-1 1) ' : ''}${rot ? `translate(0 ${rot > 45 ? 10 : 0}) rotate(${rot} 24 30)` : ''}"><image href="${pgArt(who, pose)}" x="3" y="-10" width="42" height="56" preserveAspectRatio="xMidYMax meet"/></g>`;


export function mountSokoban(root: HTMLElement, opts: SokobanOptions): () => void {
  const L = parseLevel(opts.puzzle);
  const { w, h } = L;
  const N = w * h;
  const boxes = L.boxes.slice(); // 依編號存放位置
  let player = L.player;
  const moves: number[] = []; // 已走的方向（含推）
  const pushed: number[] = []; // 每步推動的冰塊編號，沒推為 -1
  let hints = SOKOBAN_HINTS;
  let secs = 0;
  let won = false;
  let finished = false;

  root.innerHTML = `
    <main class="game nono sokoban soko">
      <div class="topbar"><button class="btn btn-sub back" data-act="back">← 選關</button><h2 class="game-title">${opts.title}</h2><span class="timer" aria-label="計時">00:00</span><p class="hint-msg" aria-live="polite"></p></div>
      <div class="ng-wrap"><div class="sl-box"></div></div>
      <div class="side">
      <div class="sk-ctrl">
        <div class="sk-steps">步數<b>0</b></div>
        <div class="sk-pad">${[0, 1, 2, 3].map((d) => `<button class="btn btn-sub sk-d sk-d${d}" data-d="${d}" aria-label="${['上', '右', '下', '左'][d]}">${ARROWS[d]}</button>`).join('')}</div>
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
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sl-svg sk-svg', role: 'img', 'aria-label': '推冰塊盤面' });
  svg.append(svgEl('rect', { x: 2, y: 2, width: W - 4, height: H - 4, rx: 12, class: 'sl-bg' }));
  const px = (i: number) => M + (i % w) * U;
  const py = (i: number) => M + Math.floor(i / w) * U;
  const near = (i: number): boolean => {
    const x = i % w, y = Math.floor(i / w);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && !L.wall[yy * w + xx]) return true;
    }
    return false;
  };
  for (let i = 0; i < N; i++) {
    const x = px(i), y = py(i);
    if (L.wall[i]) {
      if (!near(i)) continue;
      // 冰磚牆：上半、下半錯開的磚縫＋頂上一層雪
      svg.append(svgEl('rect', { x: x + 1, y: y + 1, width: U - 2, height: U - 2, rx: 8, class: 'sk-wall' }));
      svg.append(svgEl('path', { d: `M${x + 2} ${y + 24}h${U - 4}M${x + 24} ${y + 4}v20M${x + 12} ${y + 24}v20M${x + 36} ${y + 24}v20`, class: 'sk-brick' }));
      svg.append(svgEl('path', { d: `M${x + 4} ${y + 11}q4-9 11-7q5-6 11 0q8-2 12 3q6 1 6 5q-6 4-12 1q-6 3-12 0q-6 3-12 0q-4 2-4-2Z`, class: 'sk-snow' }));
    } else {
      // 木頭地板（深淺交錯）；目標＝粉紅虛線框＋雪花
      svg.append(svgEl('rect', { x, y, width: U, height: U, class: `sk-floor${((i % w) + Math.floor(i / w)) % 2 ? ' alt' : ''}` }));
      svg.append(svgEl('path', { d: `M${x + 3} ${y + 16}h${U - 6}M${x + 3} ${y + 32}h${U - 6}`, class: 'sk-plank' }));
      if (L.target[i]) {
        svg.append(svgEl('rect', { x: x + 6, y: y + 6, width: U - 12, height: U - 12, rx: 9, class: 'sk-target' }));
        svg.append(svgEl('path', { d: `M${x + 24} ${y + 15}v18M${x + 16} ${y + 19.5}l16 9M${x + 16} ${y + 28.5}l16-9`, class: 'sk-flake' }));
      }
    }
  }
  const lines = svgEl('g', { class: 'sb-lines' });
  for (let k = 1; k < w; k++) lines.append(svgEl('line', { x1: M + k * U, y1: M, x2: M + k * U, y2: M + h * U }));
  for (let k = 1; k < h; k++) lines.append(svgEl('line', { x1: M, y1: M + k * U, x2: M + w * U, y2: M + k * U }));
  svg.append(lines);

  const boxEls = boxes.map(() => {
    const g = svgEl('g', { class: 'sk-box' });
    g.append(svgEl('rect', { x: 5, y: 5, width: U - 10, height: U - 10, rx: 9, class: 'sk-box-body' }));
    g.append(svgEl('path', { d: 'M11 14l7-4M11 21l11-7', class: 'sk-box-shine' }));
    // 冰塊的小臉：平常睜眼，進到目標上變笑眼
    const face = svgEl('g', { class: 'sk-face' });
    face.innerHTML = `<g class="sk-f-open"><circle cx="19" cy="27" r="2.4"/><circle cx="29" cy="27" r="2.4"/></g><path class="sk-f-happy" d="M16 28q3-4 6 0M26 28q3-4 6 0"/><path class="sk-f-mouth" d="M22 32q2 2 4 0"/><ellipse class="sk-f-blush" cx="15" cy="31" rx="2.6" ry="1.6"/><ellipse class="sk-f-blush" cx="33" cy="31" rx="2.6" ry="1.6"/>`;
    g.append(face);
    svg.append(g);
    return g;
  });

  // 企鵝（正面）
  const pg = svgEl('g', { class: 'sk-pg' });
  let face = -1; // 目前企鵝畫的樣子（避免每次重畫）
  svg.append(pg);
  root.querySelector('.sl-box')!.append(svg);

  const winEl = root.querySelector<HTMLElement>('.win-modal')!;
  const winTime = root.querySelector<HTMLElement>('.win-time')!;
  const modal = root.querySelector<HTMLElement>('.modal:not(.win-modal)')!;
  const timerEl = root.querySelector<HTMLElement>('.timer')!;
  const stepsEl = root.querySelector<HTMLElement>('.sk-steps b')!;
  const hintBtn = root.querySelector<HTMLButtonElement>('[data-act="hint"]')!;
  const msgEl = root.querySelector<HTMLElement>('.hint-msg')!;

  /** 嘗試往 d 走一步（推得動就推）。成功回傳 true */
  function tryMove(d: number): boolean {
    const n = step(L, player, d);
    if (n < 0 || L.wall[n]) return false;
    const bi = boxes.indexOf(n);
    if (bi >= 0) {
      const b2 = step(L, n, d);
      if (b2 < 0 || L.wall[b2] || boxes.includes(b2)) return false;
      boxes[bi] = b2;
    }
    player = n;
    moves.push(d);
    pushed.push(bi);
    return true;
  }

  function undo(): void {
    const d = moves.pop();
    const bi = pushed.pop();
    if (d === undefined || bi === undefined) return;
    if (bi >= 0) boxes[bi] = step(L, boxes[bi], (d + 2) % 4);
    player = step(L, player, (d + 2) % 4);
  }

  const isWon = (): boolean => boxes.every((b) => L.target[b]);

  const touched = (): boolean => moves.length > 0;

  function persist(): void {
    if (finished || won) return;
    if (!touched() && secs === 0) return;
    saveProgress('sokoban', { d: opts.diff, n: opts.level, moves: moves.slice(), secs, hints });
  }

  const rs = opts.resume;
  if (rs && rs.d === opts.diff && rs.n === opts.level) {
    let ok = true;
    for (const d of rs.moves) if (!(d >= 0 && d <= 3) || !tryMove(d)) { ok = false; break; }
    if (!ok) { while (moves.length) undo(); } // 存檔不合法就從頭開始
    else { hints = Math.max(0, Math.min(SOKOBAN_HINTS, rs.hints)); secs = Math.max(0, Math.floor(rs.secs)); }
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
    boxes.forEach((b, i) => {
      boxEls[i].style.transform = `translate(${px(b)}px, ${py(b)}px)`;
      boxEls[i].classList.toggle('on', L.target[b]);
    });
    pg.style.transform = `translate(${px(player)}px, ${py(player)}px)`;
    // 企鵝朝向：左右走用側面（推冰塊時身體前傾），上下走用正面；過關時歡呼
    const last = moves[moves.length - 1];
    const push = pushed.length > 0 && pushed[pushed.length - 1] >= 0;
    const want = isWon() ? 9 : last === 1 || last === 3 ? last * 2 + (push ? 1 : 0) : 0;
    if (want !== face) {
      face = want;
      pg.innerHTML = want === 9 ? pgSvg(HERO, 'cheer', false) : want ? pgSvg(HERO, 'side', last === 3, push ? 10 : 0) : pgSvg(HERO, 'stand', false);
    }
    stepsEl.textContent = String(moves.length);
    hintBtn.querySelector('.cnt')!.textContent = String(hints);
    timerEl.textContent = fmtTime(secs);
    won = isWon();
    winEl.hidden = !won;
    winTime.textContent = `用時 ${fmtTime(secs)}・${moves.length} 步`;
    if (won && !finished) {
      finished = true;
      recordClear('sokoban', opts.diff, opts.level, secs);
      clearSaved('sokoban');
    } else persist();
  }

  // 快速連按時排隊：上一步動畫跑完才走下一步，避免斜線補間看起來穿牆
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
    if (!tryMove(d)) { msgEl.textContent = '那裡過不去（有牆，或冰塊推不動）'; queue.length = 0; }
    else busyUntil = performance.now() + 120;
    render();
    if (queue.length) { window.clearTimeout(drainTimer); drainTimer = window.setTimeout(drain, 120); }
  }
  function drain(): void { const d = queue.shift(); if (d !== undefined) move(d); }

  function doHint(): void {
    if (hints <= 0) { msgEl.textContent = '提示次數用完了'; return; }
    const sol = solve(L, boxes, player);
    if (!sol) { msgEl.textContent = '從目前的局面已經無解（冰塊卡住了），請按「復原」或「重來」'; return; }
    hints--;
    // 走到下一次推冰塊為止
    for (const d of sol) {
      const before = pushed.length;
      tryMove(d);
      if (pushed.length > before && pushed[pushed.length - 1] >= 0) break;
    }
    msgEl.textContent = '已走到下一次推冰塊（可按「復原」回到之前）';
  }

  function doRestart(): void {
    while (moves.length) undo();
    hints = SOKOBAN_HINTS;
    secs = 0;
    finished = false;
    msgEl.textContent = '';
    clearSaved('sokoban');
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

  // 盤面：滑動方向走一步；輕點企鵝旁邊的格子也會走過去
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
    const t = cy * w + cx;
    for (let d = 0; d < 4; d++) if (step(L, player, d) === t) { move(d); return; }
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
