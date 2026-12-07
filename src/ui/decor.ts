// 企鵝與場景輪替：種類與顏色都隨機，不連續重複；只放在空白處
import { COLORS, PENGUINS, SHERIFF_POSES, SUPPORT_KINDS, PenguinId, poseSvg } from '../art/penguins';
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

const rnd = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** 一次挑 n 隻：第 1 隻是警長（主角），其餘為不同造型；顏色彼此不同，且避開上一次用過的 */
export function pickPenguins(n: number): PenguinId[] {
  const colors = COLORS.map((_, i) => i).sort(() => Math.random() - 0.5);
  const kinds = [...SUPPORT_KINDS].sort(() => Math.random() - 0.5);
  const out: PenguinId[] = [];
  for (let i = 0; i < n; i++) {
    const kind = i === 0 ? 'sheriff' : kinds[(i - 1) % kinds.length];
    let color = colors[i % colors.length];
    if (lastIds.includes(`${kind}:${color}`)) color = colors[(i + n) % colors.length];
    out.push(`${kind}:${color}`);
  }
  lastIds = out;
  return out;
}

export const randomPose = () => rnd(SHERIFF_POSES);

/** 一隻企鵝的 HTML；警長會擺隨機動作 */
export function pengHtml(id: PenguinId, cls = 'deco-peng'): string {
  return `<span class="${cls}" role="img" aria-label="${PENGUINS[id].name}">${poseSvg(id, randomPose())}</span>`;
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
  return [pengHtml(a, 'logo-peng'), pengHtml(b, 'logo-peng')];
}
