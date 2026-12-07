// 電腦版舞台：底部走道（企鵝走來走去：走路時側面、表演時正面；會慢慢換人）；背景浮水印＝左藍右黑兩隻牛仔警長，會定時換動作
import { PENGUINS, PenguinId, Pose, SHERIFF_POSES, canSide, poseSvg, randomPoseFor, sheriffColor, sheriffSvg } from '../art/penguins';
import { HOUSE_ITEMS, SCENES, SCENE_IDS, SceneId } from '../art/scenes';
import { pickDifferent, pickOne, pickPenguins, randomScale } from './decor';

const W = 76;
const WALKERS = 10;
// 表演動作對應的動畫（沒列到的用 hop）
const ANIM: Partial<Record<Pose, string>> = {
  jump: 'jump', cheer: 'hop', dance: 'dance', angry: 'shake', sad: 'droop', cry: 'droop',
  sleep: 'droop', dizzy: 'wobble', wow: 'pop', love: 'sway', wink: 'sway', wave: 'sway',
};
const ANIMS = ['hop', 'jump', 'jump-hi', 'jump-lo', 'dance', 'shake', 'droop', 'wobble', 'pop', 'sway'];
const JUMPS = ['jump', 'jump-hi', 'jump-lo'];
// 走道上的小圖示（淡色、小小的，不搶企鵝）
const GROUND_ICONS = [
  '<path d="M12 22v-8M12 14c-5 0-6-6-1-7c-1-5 7-5 6 0c5 0 5 7-1 7" fill="#ffc2c7"/><circle cx="12" cy="10" r="2" fill="#ffe9a8"/>',
  '<path d="M12 4v16M4 12h16M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none"/>',
  '<ellipse cx="12" cy="16" rx="9" ry="5" fill="#e6f4fb"/><ellipse cx="9" cy="14" rx="3" ry="1.6" fill="#fffdf7" stroke="none"/>',
  '<path d="M3 12q6-7 13 0q-7 7-13 0ZM16 12l5-4v8Z" fill="#cfeaf5"/><circle cx="8" cy="11" r="1" fill="#4a3a2e" stroke="none"/>',
  '<path d="M12 3l2.5 5.5l6 .7l-4.4 4.1l1.2 6l-5.3-3l-5.3 3l1.2-6L3.5 9.2l6-.7Z" fill="#ffe9a8"/>',
  '<path d="M4 20a8 8 0 0 1 16 0Z" fill="#ffc2c7"/><path d="M10 20v-4h4v4" fill="#fffdf7"/>',
  '<path d="M7 5c-3 0-3 4-1 5c-2 1-1 5 2 4M16 11c-3 0-3 4-1 5c-2 1-1 5 2 4" fill="#ffd9c2"/>',
  '<rect x="4" y="4" width="16" height="16" rx="3" fill="#cfeedd"/><circle cx="9" cy="9" r="1.6" fill="#4a3a2e" stroke="none"/><circle cx="15" cy="15" r="1.6" fill="#4a3a2e" stroke="none"/>',
];
const groundIcons = (): string => {
  const n = 16;
  return Array.from({ length: n }, (_, i) => {
    const left = ((i + Math.random() * 0.8) / n) * 100;
    const size = Math.round(rand(16, 24));
    return `<svg class="g-icon" style="left:${left.toFixed(1)}%;bottom:${Math.round(rand(2, 16))}px;width:${size}px" viewBox="0 0 24 24" aria-hidden="true"><g stroke="#4a3a2e" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${GROUND_ICONS[Math.floor(Math.random() * GROUND_ICONS.length)]}</g></svg>`;
  }).join('');
};
interface Walker {
  id: PenguinId;
  el: HTMLElement;
  inner: HTMLElement;
  x: number;
  dir: 1 | -1;
  speed: number;
  run: boolean;
  acting: boolean;
  until: number;
}

let stage: HTMLElement | null = null;
let marks: HTMLElement[] = [];
let markPoses: Pose[] = [];
const MARK_COLORS = [0, 9];
let house: HTMLElement | null = null;
let walkers: Walker[] = [];
let lastLeft: SceneId | null = null;
const wide = window.matchMedia('(min-width: 900px)');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

const rand = (a: number, b: number): number => a + Math.random() * (b - a);
const shuffle = <T>(a: T[]): T[] => [...a].sort(() => Math.random() - 0.5);

/** 走路的樣子：能側面就多半側面（朝行進方向），否則正面站姿 */
const walkPose = (id: PenguinId): Pose => (canSide(id) && Math.random() < 0.8 ? 'side' : 'stand');

function place(w: Walker): void {
  w.el.style.transform = `translateX(${w.x}px)`;
  w.inner.style.transform = `scaleX(${w.dir})`;
}

export function refreshStage(): void {
  if (!stage) {
    stage = document.createElement('div');
    stage.className = 'stage';
    stage.setAttribute('aria-hidden', 'true');
    document.body.prepend(stage);
    marks = ['left', 'right'].map((side) => {
      const wm = document.createElement('div');
      wm.className = `watermark ${side}`;
      wm.setAttribute('aria-hidden', 'true');
      document.body.prepend(wm);
      return wm;
    });
    house = document.createElement('div');
    house.className = 'house-mark';
    house.setAttribute('aria-hidden', 'true');
    document.body.prepend(house);
    requestAnimationFrame(tick);
    setInterval(rotate, 8000);
  }
  // 浮水印：藍色在左、黑色在右，動作每次隨機（兩隻不同）
  const poses = shuffle(SHERIFF_POSES);
  markPoses = [poses[0], poses[1]];
  marks.forEach((_, i) => drawMark(i));

  // 益智屋：整個畫面是一棟大房子（屋頂＋牆），牆上掛著益智小物；企鵝住在裡面（在它們上層）
  const slots = [[4, 20], [12, 42], [5, 62], [20, 14], [17, 70], [95, 20], [87, 42], [94, 62], [80, 14], [82, 70]];
  const picks = shuffle(HOUSE_ITEMS);
  house!.innerHTML = `<div class="roof"><i class="chimney"></i></div><div class="hwin" style="left:21%"></div><div class="hwin" style="right:21%"></div>${slots.map(([x, y], i) =>
    `<div style="left:${x + rand(-2, 2)}%;top:${y + rand(-3, 3)}%;width:${Math.round(rand(56, 84))}px;transform:rotate(${Math.round(rand(-10, 10))}deg)">${picks[i % picks.length]}</div>`).join('')}`;

  lastLeft = pickDifferent(SCENE_IDS, lastLeft);
  const right = pickDifferent(SCENE_IDS.filter((s) => s !== lastLeft), null);
  const walk = pickPenguins(WALKERS);

  const scales = walk.map(() => randomScale());
  stage.innerHTML = `<div class="stage-scene left">${SCENES[lastLeft].svg}</div>
    <div class="stage-scene right">${SCENES[right].svg}</div>
    <div class="stage-ground"></div>
    <div class="stage-icons">${groundIcons()}</div>
    ${walk.map((id, i) => `<div class="walker" style="--s:${scales[i]}" title="${PENGUINS[id].name}"><div class="walker-in"></div></div>`).join('')}`;
  const max = Math.max(0, stage.clientWidth - W);
  const els = Array.from(stage.querySelectorAll<HTMLElement>('.walker'));
  walkers = els.map((el, i) => {
    const w: Walker = {
      id: walk[i],
      el,
      inner: el.firstElementChild as HTMLElement,
      x: rand(0, max),
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: rand(14, 60),
      run: false,
      acting: false,
      until: performance.now() + rand(3000, 7000),
    };
    w.inner.innerHTML = poseSvg(w.id, walkPose(w.id));
    place(w);
    return w;
  });
}

function drawMark(i: number): void {
  marks[i].innerHTML = sheriffSvg(sheriffColor(MARK_COLORS[i]), markPoses[i], { blush: Math.random() < 0.5 });
}

/** 停在同一頁也會變化：浮水印換動作、走道上換一隻新企鵝 */
function rotate(): void {
  if (document.hidden || reduce.matches || !stage) return;
  const i = Math.floor(Math.random() * marks.length);
  const next = pickDifferent(SHERIFF_POSES, markPoses[i]);
  marks[i].classList.add('swap');
  setTimeout(() => {
    markPoses[i] = next;
    drawMark(i);
    marks[i].classList.remove('swap');
  }, 350);
}

/** 換成另一隻（保留原本顏色，讓畫面上顏色仍不重複） */
function swapWalker(w: Walker): void {
  const color = PENGUINS[w.id].color;
  w.id = pickOne(walkers.map((x) => x.id), color);
  w.el.title = PENGUINS[w.id].name;
  w.el.style.setProperty('--s', String(randomScale()));
  w.inner.classList.remove('fresh');
  void w.inner.offsetWidth;
  w.inner.classList.add('fresh');
}

function setActing(w: Walker, on: boolean, now: number): void {
  w.acting = on;
  w.el.classList.remove('walking', 'running', ...ANIMS);
  if (on) {
    const pose = randomPoseFor(w.id);
    w.el.classList.add(pose === 'jump' ? JUMPS[Math.floor(Math.random() * JUMPS.length)] : ANIM[pose] ?? 'hop');
    w.inner.innerHTML = poseSvg(w.id, pose);
  } else {
    if (Math.random() < 0.4) swapWalker(w);
    // 有的走路、有的跑步
    w.run = Math.random() < 0.35;
    w.speed = w.run ? rand(70, 150) : rand(12, 60);
    w.el.classList.add(w.run ? 'running' : 'walking');
    w.inner.innerHTML = poseSvg(w.id, walkPose(w.id));
  }
  w.until = now + (on ? rand(2200, 3600) : rand(4000, 9000));
}

let last = 0;
function tick(t: number): void {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!stage || !wide.matches || reduce.matches) return;
  const max = Math.max(0, stage.clientWidth - W);
  for (const w of walkers) {
    if (!w.acting && !w.el.classList.contains('walking') && !w.el.classList.contains('running')) w.el.classList.add(w.run ? 'running' : 'walking');
    if (t >= w.until) setActing(w, !w.acting, t);
    if (!w.acting) {
      w.x += w.dir * w.speed * dt;
      if (w.x <= 0) { w.x = 0; w.dir = 1; }
      else if (w.x >= max) { w.x = max; w.dir = -1; }
      // 不要疊在一起：靠近別隻（含正在表演、停住的）就轉向
      for (const o of walkers) {
        if (o === w) continue;
        const gap = o.x - w.x;
        if (Math.abs(gap) < 62 && Math.sign(gap) === w.dir) { w.dir = (-w.dir) as 1 | -1; w.x += w.dir * 2; break; }
      }
    }
    place(w);
  }
}
