// 電腦版舞台：主角藍、黑兩隻牛仔警長（手繪圖 public/art/hero-0/1.webp），站在內容兩側的空位；
// 畫面兩側有空位才出現，站不下時改由大廳標題旁的小主角出場（見 heroHtml）
import { Pose, sheriffColor, sheriffSvg } from '../art/penguins';

let stage: HTMLElement | null = null;
const wide = window.matchMedia('(min-width: 900px)');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

const HERO_COLORS = [0, 9];
const ART = `${import.meta.env.BASE_URL}art/`;
// 台詞與動作（public/art/hero/<i>-<動作>.webp）：藍企鵝自信又有點淘氣，黑企鵝溫和體貼
type Line = [string, string];
const HERO_SAY: Line[][] = [
  [
    ['本警長出馬，沒有解不開的謎！', 'salute'],
    ['這題？我閉著眼睛都會！', 'wink'],
    ['嘿嘿，我又想到妙招了！', 'idea'],
    ['要不要比比看誰比較快？', 'dance'],
    ['提示？我才用不到呢～', 'whistle'],
    ['熱身而已啦，來點難的！', 'cheer'],
    ['線索都逃不過我的放大鏡！', 'look'],
    ['星星都是我的！', 'star'],
    ['跟緊一點，別跟丟囉～', 'wave'],
    ['別戳啦，帽子會歪掉！', 'angry'],
  ],
  [
    ['慢慢來，不用急喔', 'wave'],
    ['我們一起加油吧～', 'cheer'],
    ['嗯…這裡好像有線索', 'think'],
    ['卡住的話，休息一下也沒關係', 'read'],
    ['錯了也沒關係，再試一次就好', 'love'],
    ['你剛剛那步走得很好呢', 'star'],
    ['我幫你把想法記下來', 'write'],
    ['藍藍又在吹牛了…呵呵', 'wink'],
    ['能陪你一起玩，真開心', 'love'],
    ['呼…有點睏了', 'sleep'],
  ],
];
/** 預先載入，換動作時不會空一塊 */
const loaded = new Set<string>();
function preload(src: string): Promise<void> {
  if (loaded.has(src)) return Promise.resolve();
  return new Promise((ok) => {
    const im = new Image();
    im.onload = im.onerror = () => { loaded.add(src); ok(); };
    im.src = src;
  });
}
export function preloadHeroArt(): void {
  for (const i of [0, 1]) for (const [, pose] of HERO_SAY[i]) void preload(`${ART}hero/${i}-${pose}.webp`);
}
/** 主角的 SVG（i：0 藍、1 黑；成就徽章、暫停選單用） */
export const heroSvg = (i: number, pose: Pose): string => sheriffSvg(sheriffColor(HERO_COLORS[i]), pose, { blush: true });
/** 主角的手繪圖 */
const heroImg = (i: number): string => `<img src="${ART}hero-${i}.webp" alt="" draggable="false">`;
/** 大廳標題旁的兩位主角（畫面兩側站不下大主角時顯示） */
export const heroHtml = (i: number): string =>
  `<i class="logo-hero logo-hero-${i}" role="img" aria-label="${i ? '黑色' : '藍色'}警長企鵝" data-hero="${i}">${heroImg(i)}</i>`;
let heroEls: HTMLElement[] = [];

/** 主角跳一下 */
function heroHop(i: number): void {
  document.querySelectorAll<HTMLElement>(`[data-hero="${i}"]`).forEach((el) => {
    const box = el.classList.contains('hero') ? el.querySelector<HTMLElement>('.hero-in')! : el;
    box.classList.remove('fresh');
    void box.offsetWidth;
    box.classList.add('fresh');
  });
}

const sayTimer = [0, 0];
const lastLine = [-1, -1];
/** 說一句話並換成對應動作；幾秒後換回原本的樣子（泡泡直接消失，不做淡出） */
async function heroSay(i: number, quiet = false): Promise<void> {
  let k = Math.floor(Math.random() * HERO_SAY[i].length);
  if (k === lastLine[i]) k = (k + 1) % HERO_SAY[i].length;
  lastLine[i] = k;
  const [text, pose] = HERO_SAY[i][k];
  const src = `${ART}hero/${i}-${pose}.webp`;
  await preload(src);
  window.clearTimeout(sayTimer[i]);
  document.querySelectorAll<HTMLImageElement>(`[data-hero="${i}"] img`).forEach((im) => { im.src = src; });
  const b = heroEls[i]?.querySelector<HTMLElement>('.bubble');
  if (b && !quiet && heroEls[i].offsetParent) { b.textContent = text; b.classList.add('show'); }
  sayTimer[i] = window.setTimeout(() => {
    b?.classList.remove('show');
    document.querySelectorAll<HTMLImageElement>(`[data-hero="${i}"] img`).forEach((im) => { im.src = `${ART}hero-${i}.webp`; });
  }, 3200);
}

// 點主角：跳一下、換動作說句話
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-hero]');
  if (!el) return;
  const i = Number(el.dataset.hero);
  heroHop(i);
  void heroSay(i);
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
  // 兩側站不下：內容下方到畫面底部之間夠高，就站在畫面左右兩端
  if (w < 104) {
    w = Math.min(170, (innerHeight - 12 - bottom - 12) / 1.33);
    under = true;
  }
  const ok = wide.matches && w >= 104;
  document.body.classList.toggle('has-heroes', ok);
  heroEls.forEach((el, i) => {
    el.hidden = !ok;
    if (!ok) return;
    el.style.setProperty('--hw', `${Math.round(w)}px`);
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
    setInterval(rotate, 8000);
    stage.innerHTML = [0, 1].map((i) => `<div class="hero hero-${i}" data-hero="${i}" hidden title="${i ? '黑色' : '藍色'}警長企鵝"><div class="hero-shadow"></div><div class="hero-in">${heroImg(i)}</div><div class="bubble"></div></div>`).join('');
    heroEls = Array.from(stage.querySelectorAll<HTMLElement>('.hero'));
  }
  requestAnimationFrame(() => layoutHeroes());
  window.setTimeout(layoutHeroes, 400);
}

/** 停在同一頁也會變化：主角跳一下（偶爾說句話） */
function rotate(): void {
  if (document.hidden || reduce.matches || !stage) return;
  const i = Math.floor(Math.random() * 2);
  heroHop(i);
  if (Math.random() < 0.45) void heroSay(i, Math.random() < 0.3);
}
