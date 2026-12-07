// 電腦版舞台：底部走道（企鵝走來走去）；背景浮水印＝左藍右黑兩隻牛仔警長，每次換動作
import { PENGUINS, PenguinId, SHERIFF_POSES, poseSvg, randomPoseFor, sheriffColor, sheriffSvg } from '../art/penguins';
import { SCENES, SCENE_IDS, SKY_ITEMS, SceneId } from '../art/scenes';
import { pickDifferent, pickPenguins, randomScale } from './decor';

const W = 105;
const WALKERS = 6;
interface Walker {
  id: PenguinId;
  el: HTMLElement;
  inner: HTMLElement;
  x: number;
  dir: 1 | -1;
  speed: number;
  acting: boolean;
  until: number;
}

let stage: HTMLElement | null = null;
let marks: HTMLElement[] = [];
let sky: HTMLElement | null = null;
let walkers: Walker[] = [];
let lastLeft: SceneId | null = null;
const wide = window.matchMedia('(min-width: 900px)');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

const rand = (a: number, b: number): number => a + Math.random() * (b - a);
const shuffle = <T>(a: T[]): T[] => [...a].sort(() => Math.random() - 0.5);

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
    sky = document.createElement('div');
    sky.className = 'bg-deco';
    sky.setAttribute('aria-hidden', 'true');
    document.body.prepend(sky);
    requestAnimationFrame(tick);
  }
  // 背景淡色小裝飾（太陽、月亮、雲、星星、雪花）：散在浮水印之間，位置略為隨機
  const slots = [[22, 8], [44, 5], [68, 10], [30, 36], [60, 30], [20, 62], [50, 55], [72, 60]];
  sky!.innerHTML = shuffle(slots).slice(0, 6).map(([x, y], i) =>
    `<div style="left:${x + rand(-4, 4)}%;top:${y + rand(-3, 3)}%;width:${Math.round(rand(70, 110))}px">${SKY_ITEMS[(i + Math.floor(Math.random() * SKY_ITEMS.length)) % SKY_ITEMS.length]}</div>`).join('');
  // 浮水印：藍色在左、黑色在右，動作每次隨機（兩隻不同）
  const poses = shuffle(SHERIFF_POSES);
  marks[0].innerHTML = sheriffSvg(sheriffColor(0), poses[0]);
  marks[1].innerHTML = sheriffSvg(sheriffColor(9), poses[1]);

  lastLeft = pickDifferent(SCENE_IDS, lastLeft);
  const right = pickDifferent(SCENE_IDS.filter((s) => s !== lastLeft), null);
  const walk = pickPenguins(WALKERS);

  const scales = walk.map(() => randomScale());
  stage.innerHTML = `<div class="stage-scene left">${SCENES[lastLeft].svg}</div>
    <div class="stage-scene right">${SCENES[right].svg}</div>
    <div class="stage-ground"></div>
    ${walk.map((id, i) => `<div class="walker" style="--s:${scales[i]}" title="${PENGUINS[id].name}"><div class="walker-in">${PENGUINS[id].svg}</div></div>`).join('')}`;
  const max = Math.max(0, stage.clientWidth - W);
  const els = Array.from(stage.querySelectorAll<HTMLElement>('.walker'));
  walkers = els.map((el, i) => {
    const w: Walker = {
      id: walk[i],
      el,
      inner: el.firstElementChild as HTMLElement,
      x: rand(0, max),
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: rand(28, 48),
      acting: false,
      until: performance.now() + rand(3000, 7000),
    };
    place(w);
    return w;
  });
}

function setActing(w: Walker, on: boolean, now: number): void {
  w.acting = on;
  w.el.classList.toggle('walking', !on);
  w.el.classList.toggle('hop', on);
  w.inner.innerHTML = poseSvg(w.id, on ? randomPoseFor(w.id) : 'stand');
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
    if (!w.el.classList.contains('walking') && !w.acting) w.el.classList.add('walking');
    if (t >= w.until) setActing(w, !w.acting, t);
    if (!w.acting) {
      w.x += w.dir * w.speed * dt;
      if (w.x <= 0) { w.x = 0; w.dir = 1; }
      else if (w.x >= max) { w.x = max; w.dir = -1; }
    }
    place(w);
  }
}
