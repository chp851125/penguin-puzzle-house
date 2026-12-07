// 企鵝與場景輪替：種類與顏色都隨機，不連續重複；只放在空白處
import { COLORS, HERO_COLORS, PENGUINS, SUPPORT_KINDS, PenguinId, poseSvg, randomPoseFor } from '../art/penguins';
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

/** 一次挑 n 隻：第 1 隻是戴牛仔帽的警長（藍或黑，主角）；其餘造型、顏色都不同（藍、黑也會出現其他配件版本） */
export function pickPenguins(n: number): PenguinId[] {
  const hero = pickDifferent(HERO_COLORS, lastHero);
  lastHero = hero;
  const colors = COLORS.map((_, i) => i).filter((i) => i !== hero).sort(() => Math.random() - 0.5);
  const kinds = [...SUPPORT_KINDS].sort(() => Math.random() - 0.5);
  const out: PenguinId[] = [`sheriff:${hero}`];
  for (let i = 1; i < n; i++) {
    // 配件以警長為基準；其他企鵝配件少一點（偶數位為素色）
    const kind = i % 2 === 0 ? 'plain' : kinds[((i - 1) >> 1) % kinds.length];
    let color = colors[(i - 1) % colors.length];
    if (lastIds.includes(`${kind}:${color}`)) color = colors[i % colors.length];
    out.push(`${kind}:${color}`);
  }
  lastIds = out;
  return out;
}

/** 大小不一：0.7～1.25 倍 */
export const randomScale = (): number => Math.round((0.7 + Math.random() * 0.55) * 100) / 100;

/** 一隻企鵝的 HTML；隨機動作表情、隨機大小 */
export function pengHtml(id: PenguinId, cls = 'deco-peng', scale = randomScale()): string {
  return `<span class="${cls}" style="--s:${scale}" role="img" aria-label="${PENGUINS[id].name}">${poseSvg(id, randomPoseFor(id))}</span>`;
}

/** 手機／窄螢幕：內容下方的靜態裝飾 */
export function decorHtml(count: 1 | 2 | 3 = 1): string {
  const scene = SCENES[nextScene()];
  const peng = pickPenguins(count).map((id) => pengHtml(id)).join('');
  return `<div class="decor"><div class="deco-scene">${scene.svg}</div><div class="deco-pengs">${peng}</div></div>`;
}

/** 大廳標題兩側的企鵝 */
export function logoPengs(): [string, string] {
  const [a, b] = pickPenguins(2);
  return [pengHtml(a, 'logo-peng', 1), pengHtml(b, 'logo-peng', 0.9)];
}
