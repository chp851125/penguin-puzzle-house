// 電腦版舞台：主角藍、黑兩隻牛仔警長（手繪動作圖 public/art/hero/），站在內容兩側的空位；
// 畫面兩側有空位才出現，站不下時改由大廳標題旁的小主角出場（見 heroHtml）
import { Pose, sheriffColor, sheriffSvg } from '../art/penguins';
import { onClear } from '../game/records';

let stage: HTMLElement | null = null;
const wide = window.matchMedia('(min-width: 900px)');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

const HERO_COLORS = [0, 9];
const ART = `${import.meta.env.BASE_URL}art/`;
// 台詞依動作分組（public/art/hero/<i>-<動作>.webp）：藍企鵝自信又有點淘氣，黑企鵝溫和體貼
const HERO_SAY: Record<string, string[]>[] = [
  {
    wave: ['嗨嗨！本警長在這裡！', '跟緊一點，別跟丟囉～', '喲！你來啦！', '看這邊、看這邊！', '今天要破幾關？先說好喔'],
    think: ['唔…這題有點意思', '想不到的時候，換個角度看看', '等等，讓我再想三秒', '如果這格是它…那格就是…', '我不是卡住，是在醞釀'],
    idea: ['嘿嘿，我又想到妙招了！', '叮！靈感來了！', '我知道了！…應該啦', '這招我只教你一個人', '腦袋裡的燈泡超亮！'],
    cheer: ['今天的我，狀態超好！', '熱身而已啦，來點難的！', '衝啊——！', '耶！感覺要連勝了！', '給自己拍拍手！'],
    wow: ['哇！差點被這題騙了！', '咦？！原來是這樣！', '剛剛那是什麼神操作！', '我的帽子都嚇歪了！', '這格居然藏在這裡！'],
    sleep: ['好啦好啦，偶爾休息一下也行', '呼嚕…我沒有睡…', '再睡五分鐘就起來破案…', '夢裡我也是第一名…Zzz', '警長也是要充電的'],
    look: ['線索都逃不過我的放大鏡！', '讓我看看…答案就在這裡！', '嗯哼，有可疑的格子', '我盯——', '每個角落都要搜一搜'],
    read: ['我在研究破案手冊', '這本書的結局我猜到了', '看書的我是不是很帥？', '第一百招：先看角落', '噓，正讀到精彩的地方'],
    write: ['我在寫破關秘笈，不能偷看喔', '記下來：我又贏了一次', '筆記模式很好用喔', '今天的案件報告…寫好了！', '畫個帥帥的簽名'],
    star: ['星星都是我的！', '這顆是本週最佳警長獎！', '閃亮亮的，跟我一樣', '全破的話，星星分你一顆', '收集徽章是我的興趣'],
    cry: ['嗚…我的小魚乾掉了', '才、才沒有哭，是雪跑進眼睛', '差一格就解開了啦～', '帽子被風吹走的夢好可怕', '安慰我一下嘛'],
    angry: ['別戳啦，帽子會歪掉！', '輸給這題？才不要！', '哼！是哪個數字重複了！', '我認真起來很可怕的喔', '這題給我等著！'],
    love: ['數獨、數織、數迴，我全都愛！', '最喜歡解開的那一瞬間！', '這個盤面好美啊', '熱可可加棉花糖，讚！', '好啦，我也滿喜歡你的'],
    wink: ['這題？我閉著眼睛都會！', '我的帽子可是幸運帽喔！', '偷偷告訴你，我很厲害', '包在我身上～', '剛剛帥到你了吧？'],
    dizzy: ['轉太多圈…頭好暈…', '數字在跳舞耶…', '一、二、三…我數到哪了？', '格子怎麼變兩倍了？', '腦袋打結啦～'],
    salute: ['本警長出馬，沒有解不開的謎！', '嘿！你剛剛那步很有我的風格！', '報告！一切正常！', '收到！馬上辦案！', '向認真解謎的你敬禮！'],
    whistle: ['提示？我才用不到呢～', '專家關卡？小意思～', '冷靜冷靜，警長從不慌張', '嗶嗶～巡邏中', '我什麼都沒做喔～'],
    dance: ['要不要比比看誰比較快？', '再一關就好，再一關！', '左扭扭、右扭扭！', '這是我的勝利之舞！', '音樂呢？快放音樂！'],
  },
  {
    wave: ['慢慢來，不用急喔', '要不要喝杯熱可可？', '今天也謝謝你來玩', '嗨，你回來啦', '我在這裡陪你喔'],
    think: ['嗯…這裡好像有線索', '先排除不可能的看看', '讓我陪你一起想', '藍企鵝會怎麼解呢…', '答案應該就在附近'],
    idea: ['叮！我好像懂了', '我把提示藏在燈泡裡了', '試試看從邊邊開始？', '啊，可以先做筆記', '想到一個溫柔的解法'],
    cheer: ['我們一起加油吧～', '你看，又前進一點了！', '你一定做得到的！', '好耶，氣勢來了！', '藍企鵝，我們一起喊加油！'],
    wow: ['哇，你好厲害！', '咦，原來可以這樣解！', '嚇我一跳～', '這一步我都沒想到呢', '藍企鵝剛剛翻了一個跟斗！'],
    sleep: ['呼…有點睏了', '午安…我瞇一下下', '夢到好大一條魚…', '你也要早點休息喔', 'Zzz…加油…Zzz…'],
    look: ['先從最確定的地方開始吧', '我幫你看看有沒有漏掉的', '仔細看，會發現小驚喜', '這一格好像在跟我招手', '放大鏡借你用'],
    read: ['卡住的話，休息一下也沒關係', '我最喜歡安靜地解謎了', '這本書好好看', '書上說，深呼吸會變聰明', '唸一段故事給你聽？'],
    write: ['我幫你把想法記下來', '寫下來就不會忘記了', '今天的日記：很開心', '我在畫藍企鵝的帽子', '做個筆記，慢慢推理'],
    star: ['過關的星星，送給你', '你剛剛那步走得很好呢', '你就像這顆星星一樣亮', '許個願吧', '我幫你留了最亮的一顆'],
    cry: ['嗚…剛剛差一點點', '故事的結局太感人了…', '沒事，我只是打了個大哈欠', '熱可可涼掉了…', '抱一下就好了'],
    angry: ['要記得喝水，不然我生氣喔', '哼，這題欺負人', '不可以熬夜太久！', '誰把拼圖藏起來了？', '我鼓起臉頰給你看'],
    love: ['能陪你一起玩，真開心', '錯了也沒關係，再試一次就好', '這一題的形狀好漂亮', '最喜歡大家一起解謎', '給你滿滿的鼓勵'],
    wink: ['藍企鵝今天也好有精神呢', '這是我們的小祕密喔', '交給你，我很放心', '偷偷幫你打氣', '你笑起來一定很好看'],
    dizzy: ['想太久頭會暈暈的喔', '轉圈圈…停不下來了', '眼睛花花的，看一下遠方吧', '咦，有兩個藍企鵝？', '我們都休息一下好不好'],
    salute: ['不管多難，一步一步來', '黑企鵝警長，值勤中', '向努力的你敬禮', '益智屋今天也很平安', '收到，我會好好守著'],
    whistle: ['藍企鵝跑好快，我慢慢跟上', '啦啦啦～心情真好', '這首歌送給你', '散步一下，靈感就來了', '嗶～休息時間到囉'],
    dance: ['累了就伸伸懶腰吧', '一起動一動！', '藍企鵝教我的舞步', '轉一圈給你看', '開心就是要跳舞呀'],
  },
];
const POSES = Object.keys(HERO_SAY[0]);
/** 抽籤袋：整袋抽完才重新洗牌，且不跟上一個重複 */
const bags = new Map<string, string[]>();
let lastDraw = '';
function draw(key: string, items: string[]): string {
  let bag = bags.get(key);
  if (!bag?.length) bags.set(key, (bag = [...items]));
  let k = Math.floor(Math.random() * bag.length);
  if (bag[k] === lastDraw) k = (k + 1) % bag.length;
  return (lastDraw = bag.splice(k, 1)[0]);
}
const nextPose = (i: number): string => draw(`pose${i}`, POSES);
/** 主角目前的動作 */
const curPose = [nextPose(0), nextPose(1)];
const poseSrc = (i: number): string => `${ART}hero/${i}-${curPose[i]}.webp`;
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
  for (const i of [0, 1]) for (const pose of POSES) void preload(`${ART}hero/${i}-${pose}.webp`);
}
// 各動作圖是照原圖同一比例裁切的：依原始高度縮放，換動作時企鵝大小才一致
const FULL_HEIGHT = 320;
document.addEventListener('load', (e) => {
  const im = e.target;
  if (im instanceof HTMLImageElement && im.closest('[data-hero]')) im.style.height = `${(im.naturalHeight / FULL_HEIGHT) * 100}%`;
}, true);
/** 主角的 SVG（i：0 藍、1 黑；成就徽章、暫停選單用） */
export const heroSvg = (i: number, pose: Pose): string => sheriffSvg(sheriffColor(HERO_COLORS[i]), pose, { blush: true });
/** 主角的手繪圖 */
const heroImg = (i: number): string => `<img src="${poseSrc(i)}" alt="" draggable="false">`;
/** 大廳標題旁的兩位主角（畫面兩側站不下大主角時顯示） */
export const heroHtml = (i: number): string =>
  `<i class="logo-hero logo-hero-${i}" role="img" aria-label="${i ? '黑色' : '藍色'}警長企鵝" data-hero="${i}">${heroImg(i)}</i>`;
let heroEls: HTMLElement[] = [];

/** 主角跳一下 */
function heroHop(i: number): void {
  document.querySelectorAll<HTMLElement>(`[data-hero="${i}"]`).forEach((el) => {
    const box = el.classList.contains('hero') ? el.querySelector<HTMLElement>('.hero-in')! : el;
    box.classList.remove('jump');
    void box.offsetWidth;
    box.classList.add('jump');
  });
}

const sayTimer = [0, 0];
/** 直接換成某個動作（可附一句話）；動作會一直維持到下次切換，泡泡直接消失不淡出 */
async function heroPose(i: number, pose: string, text = '', ms = 3400): Promise<void> {
  curPose[i] = pose;
  const src = poseSrc(i);
  await preload(src);
  if (curPose[i] !== pose) return; // 載入期間又換了別的動作
  window.clearTimeout(sayTimer[i]);
  document.querySelectorAll<HTMLImageElement>(`[data-hero="${i}"] img`).forEach((im) => { im.src = src; });
  const b = heroEls[i]?.querySelector<HTMLElement>('.bubble');
  if (!b) return;
  b.classList.remove('show');
  if (!text || !heroEls[i].offsetParent) return;
  b.textContent = text;
  void b.offsetWidth;
  b.classList.add('show');
  sayTimer[i] = window.setTimeout(() => b.classList.remove('show'), ms);
}
/** 隨機換一個動作；talk 時說一句符合動作的話 */
function heroAct(i: number, talk: boolean): void {
  const pose = nextPose(i);
  void heroPose(i, pose, talk ? draw(`say${i}-${pose}`, HERO_SAY[i][pose]) : '');
}

// 過關時兩隻一起慶祝
const WIN_SAY = [
  ['過關！果然有我的風格！', '漂亮！案件偵破！', '太神了吧！下一關！', '我就知道難不倒我們！'],
  ['好棒，恭喜過關！', '你做到了，好厲害！', '辛苦了，喝杯熱可可吧', '看吧，一步一步就解開了'],
];
onClear(() => {}, () => {
  void heroPose(0, 'star', draw('win0', WIN_SAY[0]), 4000);
  void heroPose(1, 'cheer', draw('win1', WIN_SAY[1]), 4000);
});

// 點主角：跳一下、換動作說句話
document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-hero]');
  if (!el) return;
  const i = Number(el.dataset.hero);
  heroHop(i);
  heroAct(i, true);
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
    scheduleRotate();
    stage.innerHTML = [0, 1].map((i) => `<div class="hero hero-${i}" data-hero="${i}" hidden role="img" aria-label="${i ? '黑色' : '藍色'}警長企鵝"><div class="hero-shadow"></div><div class="hero-in">${heroImg(i)}</div><div class="bubble"></div></div>`).join('');
    heroEls = Array.from(stage.querySelectorAll<HTMLElement>('.hero'));
  } else {
    for (const i of [0, 1]) void heroPose(i, nextPose(i)); // 每次換畫面都換動作
  }
  requestAnimationFrame(() => layoutHeroes());
  window.setTimeout(layoutHeroes, 400);
}

/** 停在同一頁也會變化：隔 2.5～5 秒隨機挑一隻換動作 */
function scheduleRotate(): void {
  window.setTimeout(() => { rotate(); scheduleRotate(); }, 2500 + Math.random() * 2500);
}
function rotate(): void {
  if (document.hidden || reduce.matches) return;
  let i = Math.floor(Math.random() * 2);
  const talking = (k: number) => !!heroEls[k]?.querySelector('.bubble.show');
  if (talking(i)) i = 1 - i; // 正在說話的不打斷
  if (talking(i)) return;
  // 遊戲中話少一點，免得分心
  heroAct(i, Math.random() < (document.querySelector('#app .game') ? 0.4 : 0.75));
}
