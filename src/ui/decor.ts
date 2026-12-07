// 企鵝與場景輪替：不連續重複；同畫面最多 2 隻；只放在空白處（文字下層）
import { PENGUINS, PENGUIN_IDS, MAIN_PENGUINS, SUPPORT_PENGUINS, PenguinId } from '../art/penguins';
import { SCENES, SCENE_IDS, SceneId } from '../art/scenes';

let lastScene: SceneId | null = null;
let lastPenguin: PenguinId | null = null;

function pickDifferent<T>(list: T[], last: T | null): T {
  const pool = list.length > 1 ? list.filter((x) => x !== last) : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function nextScene(): SceneId {
  lastScene = pickDifferent(SCENE_IDS, lastScene);
  return lastScene;
}

export function nextPenguin(): PenguinId {
  lastPenguin = pickDifferent(PENGUIN_IDS, lastPenguin);
  return lastPenguin;
}

/** 裝飾區 HTML：場景在底層，企鵝在其上；count 為企鵝數（1 或 2） */
export function decorHtml(count: 1 | 2 = 1): string {
  const scene = SCENES[nextScene()];
  let ids: PenguinId[];
  if (count === 2) {
    lastPenguin = pickDifferent(MAIN_PENGUINS, lastPenguin);
    ids = [lastPenguin, pickDifferent(SUPPORT_PENGUINS, null)];
  } else {
    ids = [nextPenguin()];
  }
  const peng = ids.map((id) => `<span class="deco-peng" role="img" aria-label="${PENGUINS[id].name}">${PENGUINS[id].svg}</span>`).join('');
  return `<div class="decor" aria-hidden="false"><div class="deco-scene">${scene.svg}</div><div class="deco-pengs">${peng}</div></div>`;
}
