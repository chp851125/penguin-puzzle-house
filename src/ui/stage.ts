// 電腦版舞台：上方天空（靜止企鵝坐在雲上）＋底部走道（企鵝走來走去），都不碰到內容
import { PENGUINS, PenguinId, poseSvg, randomPoseFor, sheriffSvg } from '../art/penguins';
import { SCENES, SCENE_IDS, SKY_ITEMS, SceneId } from '../art/scenes';
import { pengHtml, pickDifferent, pickPenguins, randomScale } from './decor';

const W = 105;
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
  if (!stage || !sky) {
    sky = document.createElement('div');
    sky.className = 'sky';
    sky.setAttribute('aria-hidden', 'true');
    stage = document.createElement('div');
    stage.className = 'stage';
    stage.setAttribute('aria-hidden', 'true');
    document.body.prepend(stage);
    document.body.prepend(sky);
    // 浮水印：主角（藍色警長）在背景揮手說 hello
    const wm = document.createElement('div');
    wm.className = 'watermark';
    wm.setAttribute('aria-hidden', 'true');
    wm.innerHTML = sheriffSvg('#2f7fd0', 'wave');
    document.body.prepend(wm);
    requestAnimationFrame(tick);
  }
  lastLeft = pickDifferent(SCENE_IDS, lastLeft);
  const right = pickDifferent(SCENE_IDS.filter((s) => s !== lastLeft), null);
  const ids = pickPenguins(6);
  const walk = [ids[0], ids[1]];
  const perch = ids.slice(2);

  // 上方：4 隻坐在雲上的企鵝（靜止）＋天空小裝飾
  const items = shuffle(SKY_ITEMS);
  const slots = [6, 20, 34, 50, 66, 80, 93];
  let pi = 0;
  const sk = slots
    .map((x, i) =>
      i % 2 === 0 && pi < perch.length
        ? `<div class="perch" style="left:${x}%">${pengHtml(perch[pi++], 'perch-peng')}<i class="perch-cloud"></i></div>`
        : `<div class="sky-item" style="left:${x}%">${items[i % items.length]}</div>`,
    )
    .join('');
  sky.innerHTML = sk;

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
