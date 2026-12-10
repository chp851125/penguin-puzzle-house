// 電腦版舞台：主角藍、黑兩隻牛仔警長（手繪圖 public/art/hero-0/1.webp），站在內容兩側的空位；
// 畫面兩側有空位才出現，站不下時改由大廳標題旁的小主角出場（見 heroHtml）
import { Pose, sheriffColor, sheriffSvg } from '../art/penguins';

let stage: HTMLElement | null = null;
const wide = window.matchMedia('(min-width: 900px)');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

const HERO_COLORS = [0, 9];
const HERO_SAY = ['歡迎來到益智屋！', '今天想玩什麼？', '一起動動腦！', '這題難不倒我！', '嗯…讓我想想', '叮！有靈感了！', '來挑戰一關吧！', '加油加油！', '我最愛數獨了♪', '拼圖好好玩！'];
/** 主角的 SVG（i：0 藍、1 黑；成就徽章、暫停選單用） */
export const heroSvg = (i: number, pose: Pose): string => sheriffSvg(sheriffColor(HERO_COLORS[i]), pose, { blush: true });
/** 主角的手繪圖 */
const heroImg = (i: number): string => `<img src="${import.meta.env.BASE_URL}art/hero-${i}.webp" alt="" draggable="false">`;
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

function heroSay(i: number, text: string): void {
  const b = heroEls[i]?.querySelector<HTMLElement>('.bubble');
  if (!b || !heroEls[i].offsetParent) return;
  b.textContent = text;
  b.classList.add('show');
  window.setTimeout(() => b.classList.remove('show'), 2400);
}

// 點主角：跳一下、說句話
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-hero]');
  if (!el) return;
  const i = Number(el.dataset.hero);
  heroHop(i);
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
  if (Math.random() < 0.35) heroSay(i, pick(HERO_SAY));
}
