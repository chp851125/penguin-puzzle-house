// 企鵝與場景輪替：種類與顏色都隨機，不連續重複；只放在空白處
import { COLORS, FRIEND_KINDS, HERO_COLORS, PENGUINS, PUZZLE_KINDS, SUPPORT_KINDS, PenguinId, canSide, poseSvg, randomPoseFor } from '../art/penguins';
import { SCENES, SCENE_IDS, SceneId } from '../art/scenes';

let lastScene: SceneId | null = null;
let lastIds: string[] = [];

export function pickDifferent<T>(list: T[], last: T | null): T {
  const pool = list.length > 1 ? list.filter((x) => x !== last) : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function nextScene(): SceneId {
  lastScene = pickDifferent(SCENE_IDS, lastScene);
  return lastScene;
}

let lastHero: number | null = null;

/** 一次挑 n 隻（n ≤ 10）：第 1 隻是戴牛仔帽的警長（藍或黑，主角）；其餘造型、顏色都不同（藍、黑也會出現其他配件版本） */
export function pickPenguins(n: number): PenguinId[] {
  const hero = pickDifferent(HERO_COLORS, lastHero);
  lastHero = hero;
  const colors = COLORS.map((_, i) => i).filter((i) => i !== hero).sort(() => Math.random() - 0.5);
  // 益智主題的配件排在前面，比較常出現
  const puzzleFirst = <T extends string>(a: T[]): T[] => {
    const r = [...a].sort(() => Math.random() - 0.5);
    return [...r.filter((k) => (PUZZLE_KINDS as string[]).includes(k)), ...r.filter((k) => !(PUZZLE_KINDS as string[]).includes(k))];
  };
  const kinds = puzzleFirst(SUPPORT_KINDS);
  const friends = puzzleFirst(FRIEND_KINDS);
  const out: PenguinId[] = [`sheriff:${hero}`];
  for (let i = 1; i < n; i++) {
    // 多數是「警長款」（同警長臉型，無牛仔帽與徽章，改戴其他配件）；每 3 隻夾 1 隻一般款
    const kind = i % 3 !== 0
      ? `friend-${friends[i % friends.length]}`
      : i % 2 === 0 ? 'plain' : kinds[((i - 1) >> 1) % kinds.length];
    let color = colors[(i - 1) % colors.length];
    if (lastIds.includes(`${kind}:${color}`)) color = colors[i % colors.length];
    out.push(`${kind}:${color}`);
  }
  lastIds = out;
  return out;
}

/** 換一隻新的：與 exclude 內的造型都不同；color 指定時沿用該顏色（保持畫面上顏色不重複） */
export function pickOne(exclude: PenguinId[], color?: number): PenguinId {
  const used = new Set(exclude.map((id) => id.split(':')[0]));
  for (let t = 0; t < 40; t++) {
    const c = color ?? Math.floor(Math.random() * COLORS.length);
    const r = Math.random();
    const kind = r < 0.2 && HERO_COLORS.includes(c) ? 'sheriff'
      : r < 0.7 ? `friend-${FRIEND_KINDS[Math.floor(Math.random() * FRIEND_KINDS.length)]}`
      : ['plain', ...SUPPORT_KINDS][Math.floor(Math.random() * (SUPPORT_KINDS.length + 1))];
    const id = `${kind}:${c}`;
    if (!used.has(kind) && PENGUINS[id]) return id;
  }
  return `plain:${color ?? 0}`;
}

/** 大小不一：0.7～1.25 倍 */
export const randomScale = (): number => Math.round((0.7 + Math.random() * 0.55) * 100) / 100;

/** 靜態裝飾用的動作：多數是動作表情，偶爾側面站姿 */
const decorPose = (id: PenguinId) => (canSide(id) && Math.random() < 0.2 ? 'side' : randomPoseFor(id));

/** 一隻企鵝的 HTML；隨機動作表情、隨機大小 */
export function pengHtml(id: PenguinId, cls = 'deco-peng', scale = randomScale()): string {
  return `<span class="${cls}" style="--s:${scale}" role="img" aria-label="${PENGUINS[id].name}">${poseSvg(id, decorPose(id))}</span>`;
}

/** 手機／窄螢幕：內容下方的靜態裝飾 */
export function decorHtml(count: 1 | 2 | 3 = 1): string {
  const scene = SCENES[nextScene()];
  const peng = pickPenguins(count).map((id) => pengHtml(id)).join('');
  return `<div class="decor"><div class="deco-scene">${scene.svg}</div><div class="deco-pengs">${peng}</div></div>`;
}

// 停在同一頁時也會慢慢換企鵝（只換看得到的裝飾；分頁隱藏或要求減少動態時不換）
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
setInterval(() => {
  if (document.hidden || calm.matches) return;
  document.querySelectorAll<HTMLElement>('.deco-pengs').forEach((box) => {
    if (!box.offsetParent) return;
    box.innerHTML = pickPenguins(box.childElementCount || 1).map((id) => pengHtml(id)).join('');
  });
}, 9000);
