// 電腦版舞台：主角藍、黑兩隻牛仔警長（手繪圖 public/art/hero-0/1.webp），站在內容兩側的空位；
// 畫面兩側有空位才出現，站不下時改由大廳標題旁的小主角出場（見 heroHtml）
import { Pose, sheriffColor, sheriffSvg } from '../art/penguins';
import { onClear } from '../game/records';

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
    ['我的帽子可是幸運帽喔！', 'wink'],
    ['專家關卡？小意思～', 'whistle'],
    ['數獨、數織、數迴，我全都愛！', 'love'],
    ['今天的我，狀態超好！', 'cheer'],
    ['讓我看看…答案就在這裡！', 'look'],
    ['嘿！你剛剛那步很有我的風格！', 'salute'],
    ['再一關就好，再一關！', 'dance'],
    ['想不到的時候，換個角度看看', 'think'],
    ['我在寫破關秘笈，不能偷看喔', 'write'],
    ['唔…這題有點意思', 'think'],
    ['哇！差點被這題騙了！', 'wow'],
    ['冷靜冷靜，警長從不慌張', 'whistle'],
    ['轉太多圈…頭好暈…', 'dizzy'],
    ['輸給這題？才不要！', 'angry'],
    ['好啦好啦，偶爾休息一下也行', 'sleep'],
  ],
  [
    ['慢慢來，不用急喔', 'wave'],
    ['我們一起加油吧～', 'cheer'],
    ['嗯…這裡好像有線索', 'think'],
    ['卡住的話，休息一下也沒關係', 'read'],
    ['錯了也沒關係，再試一次就好', 'love'],
    ['你剛剛那步走得很好呢', 'star'],
    ['我幫你把想法記下來', 'write'],
    ['藍企鵝今天也好有精神呢', 'wink'],
    ['能陪你一起玩，真開心', 'love'],
    ['呼…有點睏了', 'sleep'],
    ['先從最確定的地方開始吧', 'look'],
    ['我最喜歡安靜地解謎了', 'read'],
    ['叮！我好像懂了', 'idea'],
    ['要不要喝杯熱可可？', 'wave'],
    ['不管多難，一步一步來', 'salute'],
    ['你看，又解開一格了！', 'cheer'],
    ['藍企鵝跑好快，我慢慢跟上', 'whistle'],
    ['這一題的形狀好漂亮', 'love'],
    ['哇，你好厲害！', 'wow'],
    ['今天也謝謝你來玩', 'wave'],
    ['我把提示藏在燈泡裡了', 'idea'],
    ['累了就伸伸懶腰吧', 'dance'],
    ['想太久頭會暈暈的喔', 'dizzy'],
    ['嗚…剛剛差一點點', 'cry'],
    ['過關的星星，送給你', 'star'],
  ],
];
/** 不說話時隨機換的動作（遊戲中也會換） */
const IDLE_POSES = ['think', 'read', 'write', 'look', 'idea', 'whistle', 'wave', 'salute', 'wink', 'dance', 'cheer', 'sleep'];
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
  for (const i of [0, 1]) for (const pose of new Set([...HERO_SAY[i].map((l) => l[1]), ...IDLE_POSES])) void preload(`${ART}hero/${i}-${pose}.webp`);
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
/** 換成某個動作（可附一句話），ms 後換回原本的樣子；泡泡直接消失，不做淡出 */
async function heroPose(i: number, pose: string, ms: number, text = ''): Promise<void> {
  const src = `${ART}hero/${i}-${pose}.webp`;
  await preload(src);
  window.clearTimeout(sayTimer[i]);
  document.querySelectorAll<HTMLImageElement>(`[data-hero="${i}"] img`).forEach((im) => { im.src = src; });
  const b = heroEls[i]?.querySelector<HTMLElement>('.bubble');
  if (b) {
    b.classList.remove('show');
    if (text && heroEls[i].offsetParent) { b.textContent = text; void b.offsetWidth; b.classList.add('show'); }
  }
  sayTimer[i] = window.setTimeout(() => {
    b?.classList.remove('show');
    document.querySelectorAll<HTMLImageElement>(`[data-hero="${i}"] img`).forEach((im) => { im.src = `${ART}hero-${i}.webp`; });
  }, ms);
}
/** 說一句話並換成對應動作 */
function heroSay(i: number): void {
  let k = Math.floor(Math.random() * HERO_SAY[i].length);
  if (k === lastLine[i]) k = (k + 1) % HERO_SAY[i].length;
  lastLine[i] = k;
  const [text, pose] = HERO_SAY[i][k];
  void heroPose(i, pose, 3400, text);
}

// 過關時兩隻一起慶祝
onClear(() => {}, () => {
  void heroPose(0, 'star', 4000, '過關！果然有我的風格！');
  void heroPose(1, 'cheer', 4000, '好棒，恭喜過關！');
});

// 點主角：跳一下、換動作說句話
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-hero]');
  if (!el) return;
  const i = Number(el.dataset.hero);
  heroHop(i);
  heroSay(i);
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
    setInterval(rotate, 5000);
    stage.innerHTML = [0, 1].map((i) => `<div class="hero hero-${i}" data-hero="${i}" hidden role="img" aria-label="${i ? '黑色' : '藍色'}警長企鵝"><div class="hero-shadow"></div><div class="hero-in">${heroImg(i)}</div><div class="bubble"></div></div>`).join('');
    heroEls = Array.from(stage.querySelectorAll<HTMLElement>('.hero'));
  }
  requestAnimationFrame(() => layoutHeroes());
  window.setTimeout(layoutHeroes, 400);
}

/** 停在同一頁也會變化：主角跳一下（偶爾說句話） */
function rotate(): void {
  if (document.hidden || reduce.matches || !stage) return;
  const i = Math.floor(Math.random() * 2);
  if (sayTimer[i] && heroEls[i]?.querySelector('.bubble.show')) return; // 正在說話就不打斷
  // 遊戲中安靜地換姿勢（不冒泡泡，免得分心）；其他畫面偶爾說句話
  if (document.querySelector('#app .game')) { void heroPose(i, IDLE_POSES[Math.floor(Math.random() * IDLE_POSES.length)], 4500); return; }
  heroHop(i);
  if (Math.random() < 0.4) heroSay(i);
  else if (Math.random() < 0.5) void heroPose(i, IDLE_POSES[Math.floor(Math.random() * IDLE_POSES.length)], 4000);
}
