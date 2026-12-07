import './style.css';
import easy from './data/easy.json';
import { mountGame } from './ui/game';

const app = document.querySelector<HTMLDivElement>('#app');
if (app) {
  // 暫時直接載入簡單第 1 關（大廳與選關在 Step 5）
  mountGame(app, (easy as { p: string }[])[0].p, '簡單 第 1 關');
}
