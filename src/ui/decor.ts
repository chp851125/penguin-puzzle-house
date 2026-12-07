// 企鵝與場景輪替：不連續重複；同畫面最多 2 隻；只放在空白處
import { PENGUINS, MAIN_PENGUINS, SUPPORT_PENGUINS, SHERIFF_POSES, PenguinId, poseSvg } from '../art/penguins';
import { SCENES, SCENE_IDS, SceneId } from '../art/scenes';

let lastScene: SceneId | null = null;
let lastMain: PenguinId | null = null;
let lastSupport: PenguinId | null = null;

export function pickDifferent<T>(list: T[], last: T | null): T {
  const pool = list.length > 1 ? list.filter((x) => x !== last) : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function nextScene(): SceneId {
  lastScene = pickDifferent(SCENE_IDS, lastScene);
  return lastScene;
}

/** 每次進入畫面：一隻主角警長＋一隻配角，與上一次不同 */
export function pickPair(): [PenguinId, PenguinId] {
  lastMain = pickDifferent(MAIN_PENGUINS, lastMain);
  lastSupport = pickDifferent(SUPPORT_PENGUINS, lastSupport);
  return [lastMain, lastSupport];
}

/** 手機／窄螢幕：內容下方的靜態裝飾；警長會隨機擺不同動作 */
export function decorHtml(count: 1 | 2 = 1): string {
  const scene = SCENES[nextScene()];
  const [main, support] = pickPair();
  const ids = count === 2 ? [main, support] : [main];
  const peng = ids
    .map((id) => {
      const pose = SHERIFF_POSES[Math.floor(Math.random() * SHERIFF_POSES.length)];
      return `<span class="deco-peng" role="img" aria-label="${PENGUINS[id].name}">${poseSvg(id, pose)}</span>`;
    })
    .join('');
  return `<div class="decor"><div class="deco-scene">${scene.svg}</div><div class="deco-pengs">${peng}</div></div>`;
}
