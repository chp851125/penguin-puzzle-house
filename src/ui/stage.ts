// 電腦版舞台：底部走道（企鵝走來走去：走路時側面、表演時正面；會慢慢換人）
// 主角：藍、黑兩隻牛仔警長站在益智屋裡（走道後排、窗前），畫面兩側有空位才出現；大廳標題旁也有（見 heroHtml）
// 走道行為：走／跑（留腳印）、表演、睡覺（zzz）、肚子滑行、東張西望、迎面相遇互相打招呼、冒表情泡泡、踢球；前後不同深度、有影子
// 轉身：先轉成正面（小跳一下）再轉到另一側，不做平面翻轉
import { PENGUINS, PenguinId, Pose, canSide, poseSvg, randomPoseFor, sheriffColor, sheriffSvg } from '../art/penguins';
import { HOUSE_ITEMS, SCENES, SCENE_IDS, SceneId } from '../art/scenes';
import { pickDifferent, pickOne, pickPenguins, randomScale } from './decor';

const W = 76;
const WALKERS = 10;
// 表演動作對應的動畫（沒列到的用 hop）
const ANIM: Partial<Record<Pose, string>> = {
  jump: 'jump', cheer: 'hop', dance: 'dance', angry: 'shake', sad: 'droop', cry: 'droop',
  sleep: 'droop', dizzy: 'wobble', wow: 'pop', love: 'sway', wink: 'sway', wave: 'sway',
};
const ANIMS = ['hop', 'jump', 'jump-hi', 'jump-lo', 'dance', 'shake', 'droop', 'wobble', 'pop', 'sway', 'look'];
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
type Mode = 'walk' | 'act' | 'sleep' | 'slide' | 'look' | 'greet';
interface Walker {
  id: PenguinId;
  el: HTMLElement;
  inner: HTMLElement;
  bubble: HTMLElement;
  x: number;
  lane: number;
  dir: 1 | -1;
  speed: number;
  run: boolean;
  acting: boolean;     // 停在原地（表演、睡覺、張望、打招呼）
  mode: Mode;
  until: number;
  step: number;        // 累積移動距離（留腳印用）
  foot: boolean;
  greetAt: number;     // 下次可以打招呼的時間
  sayUntil: number;
  side: boolean;       // 目前畫的是側面
  shown: 1 | -1;       // 畫面上朝向（轉身時與 dir 不同）
  turnUntil: number;   // 轉身中（正面）到這個時間
  lookAt: number;      // 張望：下次換方向的時間
  lookFrame: number;
}
interface Ball { el: HTMLElement; x: number; vx: number; rot: number }

let stage: HTMLElement | null = null;
let house: HTMLElement | null = null;
let walkers: Walker[] = [];
let ball: Ball | null = null;
let fx: HTMLElement | null = null;
let lastLeft: SceneId | null = null;
const wide = window.matchMedia('(min-width: 900px)');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

const rand = (a: number, b: number): number => a + Math.random() * (b - a);
const shuffle = <T>(a: T[]): T[] => [...a].sort(() => Math.random() - 0.5);

/** 走路的樣子：能側面就多半側面（朝行進方向），否則正面站姿 */
const walkPose = (id: PenguinId): Pose => (canSide(id) && Math.random() < 0.8 ? 'side' : 'stand');

function place(w: Walker): void {
  w.el.style.transform = `translateX(${w.x}px)`;
  w.inner.style.transform = `scaleX(${w.shown})`;
}

/** 換畫面上的樣子；側面時朝 dir，正面時直接跟著 dir（不需要轉身） */
function show(w: Walker, pose: Pose): void {
  w.side = pose === 'side' && canSide(w.id);
  w.turnUntil = 0;
  w.el.classList.remove('turning');
  w.shown = w.dir;
  w.inner.innerHTML = poseSvg(w.id, pose);
}

/** 側面行進中改變方向：先轉正面、小跳一下，再轉到新方向 */
function updateTurn(w: Walker, t: number): boolean {
  if (!w.side || w.shown === w.dir) return false;
  if (!w.turnUntil) {
    w.turnUntil = t + 260;
    w.inner.innerHTML = poseSvg(w.id, 'stand');
    w.el.classList.add('turning');
    return true;
  }
  if (t < w.turnUntil) return true;
  w.turnUntil = 0;
  w.shown = w.dir;
  w.el.classList.remove('turning');
  w.inner.innerHTML = poseSvg(w.id, 'side');
  return false;
}

// ===== 主角：藍、黑警長 =====
const HERO_COLORS = [0, 9];
const HERO_POSES: Pose[] = ['wave', 'think', 'idea', 'cube', 'book', 'puzzle', 'pencil', 'magnifier', 'cheer', 'star', 'proud', 'giggle', 'salute', 'whistle', 'dance', 'love', 'wink'];
const HERO_SAY = ['歡迎來到益智屋！', '今天想玩什麼？', '一起動動腦！', '這題難不倒我！', '嗯…讓我想想', '叮！有靈感了！', '來挑戰一關吧！', '加油加油！', '我最愛數獨了♪', '拼圖好好玩！'];
const heroPoses: Pose[] = [HERO_POSES[0], HERO_POSES[1]];
/** 主角的 SVG（i：0 藍、1 黑） */
export const heroSvg = (i: number, pose: Pose): string => sheriffSvg(sheriffColor(HERO_COLORS[i]), pose, { blush: true });
/** 大廳標題旁的兩位主角（畫面兩側站不下大主角時顯示） */
export const heroHtml = (i: number): string =>
  `<i class="logo-hero logo-hero-${i}" role="img" aria-label="${i ? '黑色' : '藍色'}警長企鵝" data-hero="${i}">${heroSvg(i, heroPoses[i])}</i>`;
let heroEls: HTMLElement[] = [];

function heroPose(i: number, pose?: Pose): void {
  heroPoses[i] = pose ?? pickDifferent(HERO_POSES, heroPoses[i]);
  document.querySelectorAll<HTMLElement>(`[data-hero="${i}"]`).forEach((el) => {
    const box = el.classList.contains('hero') ? el.querySelector<HTMLElement>('.hero-in')! : el;
    box.innerHTML = heroSvg(i, heroPoses[i]);
    box.classList.remove('fresh');
    void box.offsetWidth;
    box.classList.add('fresh');
  });
}

function heroSay(i: number, text: string): void {
  const b = heroEls[i]?.querySelector<HTMLElement>('.bubble');
  if (!b || !heroEls[i].offsetParent) return;
  b.textContent = text;
  b.classList.add('show');
  window.setTimeout(() => b.classList.remove('show'), 2400);
}

// 點主角：換個動作、說句話
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-hero]');
  if (!el) return;
  const i = Number(el.dataset.hero);
  heroPose(i);
  heroSay(i, pick(HERO_SAY));
});

/** 主角只站在內容兩側的空位（不擋盤面與按鈕）；空間不夠就收起來，改由大廳標題旁的小主角出場 */
function layoutHeroes(): void {
  if (!stage || !heroEls.length) return;
  const main = document.querySelector<HTMLElement>('#app main');
  let lo = Infinity, hi = -Infinity, bottom = 0;
  main?.querySelectorAll<HTMLElement>(':scope > *').forEach((c) => {
    if (c.classList.contains('modal') || c.classList.contains('decor') || !c.offsetParent) return;
    const r = c.getBoundingClientRect();
    if (r.width === 0) return;
    lo = Math.min(lo, r.left);
    hi = Math.max(hi, r.right);
    bottom = Math.max(bottom, r.bottom);
  });
  if (lo === Infinity) { lo = innerWidth / 2; hi = innerWidth / 2; }
  const gap = Math.min(lo, innerWidth - hi);
  let w = Math.min(190, gap - 28);
  let under = false;
  // 兩側站不下：內容下方到地板之間夠高，就站在畫面左右兩端（窗戶放不下就不畫窗戶）
  if (w < 104) {
    w = Math.min(170, (innerHeight - 30 - bottom - 12) / 1.125);
    under = true;
  }
  const ok = wide.matches && w >= 104;
  const win = !under || innerHeight - 30 - w * 1.55 > bottom + 8;
  document.body.classList.toggle('has-heroes', ok);
  heroEls.forEach((el, i) => {
    el.hidden = !ok;
    if (!ok) return;
    el.style.setProperty('--hw', `${Math.round(w)}px`);
    el.classList.toggle('no-win', !win);
    const x = under ? (i === 0 ? innerWidth * 0.03 : innerWidth * 0.97 - w) : i === 0 ? (lo - w) / 2 : hi + (innerWidth - hi - w) / 2;
    el.style.left = `${Math.round(x)}px`;
  });
}
window.addEventListener('resize', () => layoutHeroes());

export function refreshStage(): void {
  if (!stage) {
    stage = document.createElement('div');
    stage.className = 'stage';
    document.body.prepend(stage);
    house = document.createElement('div');
    house.className = 'house-mark';
    house.setAttribute('aria-hidden', 'true');
    document.body.prepend(house);
    requestAnimationFrame(tick);
    setInterval(rotate, 8000);
  }
  // 主角：藍色在左、黑色在右，動作每次隨機（兩隻不同）
  const poses = shuffle(HERO_POSES);
  heroPoses[0] = poses[0];
  heroPoses[1] = poses[1];

  // 益智屋：整個畫面是一棟大房子（屋頂＋牆），牆上掛著益智小物；企鵝住在裡面（在它們上層）
  // 益智小物只放在上方一排（左右兩邊是主角與窗戶，不疊到）
  const slots = [[3, 12], [15, 14], [27, 11], [39, 14], [51, 11], [63, 14], [75, 11], [87, 14],
    [37, 56], [48, 60], [58, 55], [41, 70], [53, 72]];
  const picks = shuffle(HOUSE_ITEMS);
  house!.innerHTML = `<div class="roof"><i class="chimney"></i></div>${slots.map(([x, y], i) =>
    `<div style="left:${x + rand(-2, 2)}%;top:${y + rand(-3, 3)}%;width:${Math.round(rand(52, 68))}px;transform:rotate(${Math.round(rand(-10, 10))}deg);animation-delay:-${rand(0, 7).toFixed(1)}s">${picks[i % picks.length]}</div>`).join('')}`;

  lastLeft = pickDifferent(SCENE_IDS, lastLeft);
  const right = pickDifferent(SCENE_IDS.filter((s) => s !== lastLeft), null);
  // 大廳由主角站在兩側；其他畫面主角也會在走道上散步（兩隻都在）
  const walk = pickPenguins(WALKERS);
  const other = walk[0] === 'sheriff:0' ? 'sheriff:9' : 'sheriff:0';
  walk[walk.length - 1] = other;

  const scales = walk.map(() => randomScale());
  // 前後深度：每隻在不同的「車道」上（越下面越前面）
  const lanes = walk.map((_, i) => 3 + ((i * 7) % 10) * 2.4).map(Math.round);
  stage.innerHTML = `<div class="stage-scene left">${SCENES[lastLeft].svg}</div>
    <div class="stage-scene right">${SCENES[right].svg}</div>
    <div class="stage-ground"></div>
    ${[0, 1].map((i) => `<div class="hero hero-${i}" data-hero="${i}" hidden title="${i ? '黑色' : '藍色'}警長企鵝"><div class="hero-win"></div><div class="hero-shadow"></div><div class="hero-in">${heroSvg(i, heroPoses[i])}</div><div class="bubble"></div></div>`).join('')}
    <div class="stage-icons">${groundIcons()}</div>
    <div class="stage-fx"></div>
    <div class="ball">${BALL_SVG}</div>
    ${walk.map((id, i) => `<div class="walker" style="--s:${scales[i]};bottom:${lanes[i]}px;z-index:${40 - lanes[i]}" title="${PENGUINS[id].name}"><div class="walker-shadow"></div><div class="walker-in"></div><div class="bubble"></div></div>`).join('')}`;
  fx = stage.querySelector('.stage-fx');
  ball = { el: stage.querySelector<HTMLElement>('.ball')!, x: rand(200, Math.max(220, stage.clientWidth - 200)), vx: 0, rot: 0 };
  const max = Math.max(0, stage.clientWidth - W);
  const els = Array.from(stage.querySelectorAll<HTMLElement>('.walker'));
  walkers = els.map((el, i) => {
    const w: Walker = {
      id: walk[i],
      el,
      inner: el.querySelector<HTMLElement>('.walker-in')!,
      bubble: el.querySelector<HTMLElement>('.bubble')!,
      x: rand(0, max),
      lane: lanes[i],
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: rand(14, 60),
      run: false,
      acting: false,
      mode: 'walk',
      until: performance.now() + rand(3000, 7000),
      step: 0,
      foot: false,
      greetAt: performance.now() + rand(3000, 8000),
      sayUntil: 0,
      side: false,
      shown: 1,
      turnUntil: 0,
      lookAt: 0,
      lookFrame: 0,
    };
    show(w, walkPose(w.id));
    place(w);
    return w;
  });
  heroEls = Array.from(stage.querySelectorAll<HTMLElement>('.hero'));
  requestAnimationFrame(() => layoutHeroes());
  window.setTimeout(layoutHeroes, 400);
}

/** 停在同一頁也會變化：主角換動作（偶爾說句話） */
function rotate(): void {
  if (document.hidden || reduce.matches || !stage) return;
  const i = Math.floor(Math.random() * 2);
  heroPose(i);
  if (Math.random() < 0.35) heroSay(i, pick(HERO_SAY));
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

const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
const EMOTES = ['♪', '♥', '!', '?', '…', '★', '♫', '~'];
const HELLO = ['嗨！', '你好～', '哈囉！', '♥', '早安！'];
const BALL_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#4a3a2e" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="12" r="10" fill="#fffdf7"/>
  <path d="M12 2a10 10 0 0 1 9.4 6.6L12 12Z" fill="#ff9aa8"/><path d="M21.4 15.4A10 10 0 0 1 12 22L12 12Z" fill="#8ccff0"/><path d="M5 19.1A10 10 0 0 1 2.6 8.6L12 12Z" fill="#ffd45c"/></g></svg>`;

/** 冒泡泡（ms 毫秒後消失；cls＝zzz 時是睡覺的 z） */
function say(w: Walker, text: string, now: number, ms = 1600, cls = ''): void {
  w.bubble.className = `bubble show ${cls}`;
  w.bubble.textContent = text;
  w.sayUntil = now + ms;
}

function clearAnim(w: Walker): void {
  w.el.classList.remove('walking', 'running', 'sliding', ...ANIMS);
}

/** 停在原地做點什麼：表演動作、睡覺、東張西望 */
function setActing(w: Walker, on: boolean, now: number): void {
  w.acting = on;
  clearAnim(w);
  if (on) {
    const r = Math.random();
    if (r < 0.12) {
      w.mode = 'sleep';
      w.el.classList.add('droop');
      show(w, 'sleep');
      say(w, 'z z z', now, 6000, 'zzz');
      w.until = now + rand(4500, 6500);
      return;
    }
    if (r < 0.24) {
      w.mode = 'look';
      show(w, 'stand');
      w.lookAt = now + 500;
      w.lookFrame = 0;
      if (!canSide(w.id)) w.el.classList.add('look');
      if (Math.random() < 0.5) say(w, pick(['?', '…', '!']), now, 1200);
      w.until = now + rand(1600, 2600);
      return;
    }
    w.mode = 'act';
    const pose = randomPoseFor(w.id);
    w.el.classList.add(pose === 'jump' ? JUMPS[Math.floor(Math.random() * JUMPS.length)] : ANIM[pose] ?? 'hop');
    show(w, pose);
    if (pose === 'sleep') say(w, 'z z z', now, 3600, 'zzz');
    w.until = now + rand(2200, 3600);
  } else {
    if (Math.random() < 0.4) swapWalker(w);
    // 有的走路、有的跑步、有的趴下來用肚子滑
    const r = Math.random();
    if (r < 0.15 && canSide(w.id)) {
      w.mode = 'slide';
      w.run = false;
      w.speed = rand(150, 220);
      w.el.classList.add('sliding');
      show(w, 'side');
      say(w, pick(['咻～', '呀呼！', '滑～']), now, 1000);
      w.until = now + rand(1100, 1800);
      return;
    }
    w.mode = 'walk';
    w.run = r < 0.4;
    w.speed = w.run ? rand(70, 150) : rand(12, 60);
    w.el.classList.add(w.run ? 'running' : 'walking');
    show(w, walkPose(w.id));
    w.until = now + rand(4000, 9000);
  }
}

/** 兩隻迎面相遇：停下來面對面打招呼，之後各自轉身走開 */
function greet(a: Walker, b: Walker, now: number): void {
  for (const w of [a, b]) {
    clearAnim(w);
    w.acting = true;
    w.mode = 'greet';
    w.dir = (w === a ? Math.sign(b.x - a.x) || 1 : Math.sign(a.x - b.x) || -1) as 1 | -1;
    w.el.classList.add('sway');
    show(w, pick(['wave', 'wave', 'love', 'cheer', 'shy', 'giggle'] as Pose[]));
    w.until = now + 2600;
    w.greetAt = now + rand(14000, 22000);
  }
  say(a, pick(HELLO), now, 2000);
  window.setTimeout(() => say(b, pick(HELLO), performance.now(), 1800), 600);
}

/** 腳印、滑行冰屑（一段時間後自動淡出移除） */
function mark(x: number, bottom: number, cls: string): void {
  if (!fx || fx.childElementCount > 80) return;
  const d = document.createElement('i');
  d.className = cls;
  d.style.left = `${x.toFixed(0)}px`;
  d.style.bottom = `${bottom.toFixed(0)}px`;
  d.addEventListener('animationend', () => d.remove());
  fx.append(d);
}

const scaleOf = (w: Walker): number => Number(w.el.style.getPropertyValue('--s')) || 1;

let last = 0;
function tick(t: number): void {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!stage || !wide.matches || reduce.matches) return;
  const max = Math.max(0, stage.clientWidth - W);
  for (const w of walkers) {
    if (t >= w.until) {
      if (w.mode === 'greet') { w.dir = (-w.dir) as 1 | -1; setActing(w, false, t); }
      else setActing(w, !w.acting, t);
    }
    // 東張西望：左看（側面）→ 正面 → 右看
    if (w.mode === 'look' && canSide(w.id) && t >= w.lookAt) {
      w.lookFrame = (w.lookFrame + 1) % 4;
      w.lookAt = t + rand(450, 800);
      const f = [0, -1, 0, 1][w.lookFrame];
      if (f) { w.dir = f as 1 | -1; show(w, 'side'); }
      else show(w, 'stand');
    }
    if (!w.acting && updateTurn(w, t)) { place(w); continue; }
    if (!w.acting) {
      const dx = w.dir * w.speed * dt;
      w.x += dx;
      if (w.x <= 0) { w.x = 0; w.dir = 1; }
      else if (w.x >= max) { w.x = max; w.dir = -1; }
      // 不要疊在一起：靠近別隻就轉向；兩隻都在走路且迎面而來，有時會停下來打招呼
      for (const o of walkers) {
        if (o === w) continue;
        const gap = o.x - w.x;
        if (Math.abs(gap) < 62 && Math.sign(gap) === w.dir) {
          if (w.mode === 'walk' && o.mode === 'walk' && !w.run && !o.run && o.dir === -w.dir
            && t > w.greetAt && t > o.greetAt && Math.random() < 0.6) greet(w, o, t);
          else {
            w.dir = (-w.dir) as 1 | -1;
            // 兩邊都有別隻（被夾住）：停下來東張西望，不要原地一直轉來轉去
            const boxed = walkers.some((p) => p !== w && p !== o && Math.abs(p.x - w.x) < 62 && Math.sign(p.x - w.x) === w.dir);
            if (boxed) { setActing(w, true, t); break; }
            w.x += w.dir * 2;
            if (w.mode === 'slide') w.until = t;
          }
          break;
        }
      }
      // 腳印／冰屑
      const s = scaleOf(w);
      w.step += Math.abs(dx);
      if (w.mode === 'slide' && w.step > 9) {
        w.step = 0;
        mark(w.x + 28 * s - w.dir * 30 * s, w.lane + 4, 'chip');
      } else if (w.mode === 'walk' && w.step > (w.run ? 22 : 14) * s) {
        w.step = 0;
        w.foot = !w.foot;
        mark(w.x + 28 * s + (w.foot ? 5 : -5) * s, w.lane + 1, 'print');
      }
      // 走著走著偶爾冒個表情泡泡
      if (w.mode === 'walk' && t > w.sayUntil + 5000 && Math.random() < dt * 0.04) say(w, pick(EMOTES), t, 1500);
    }
    if (w.sayUntil && t >= w.sayUntil) { w.bubble.classList.remove('show'); w.sayUntil = 0; }
    place(w);
  }
  // 小球：被走過去的企鵝踢一下就滾走，慢慢停下；碰到停住的企鵝會彈回來
  if (ball) {
    const bw = 24;
    for (const w of walkers) {
      const cx = w.x + 28 * scaleOf(w);
      const d = ball.x + bw / 2 - cx;
      if (Math.abs(d) > 20) continue;
      if (!w.acting && Math.sign(d) === w.dir && Math.abs(ball.vx) < 60) {
        ball.vx = w.dir * rand(170, 300) * (w.run ? 1.4 : 1);
        if (Math.random() < 0.4) say(w, pick(['嘿！', '踢～', '!']), t, 900);
      } else if (w.acting && Math.sign(ball.vx) === -Math.sign(d) && Math.abs(ball.vx) > 20) {
        ball.vx = -ball.vx * 0.6;
      }
    }
    ball.x += ball.vx * dt;
    ball.vx *= Math.exp(-1.1 * dt);
    if (Math.abs(ball.vx) < 4) ball.vx = 0;
    const bmax = stage.clientWidth - bw;
    if (ball.x < 0) { ball.x = 0; ball.vx = Math.abs(ball.vx) * 0.7; }
    else if (ball.x > bmax) { ball.x = bmax; ball.vx = -Math.abs(ball.vx) * 0.7; }
    ball.rot += (ball.vx * dt) / (bw / 2);
    ball.el.style.transform = `translateX(${ball.x.toFixed(1)}px) rotate(${ball.rot.toFixed(2)}rad)`;
  }
}
