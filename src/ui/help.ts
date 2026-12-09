// 玩法介紹：右上角「?」按鈕開啟。大廳顯示全部遊戲（分頁），遊戲內只顯示該遊戲
export type GameKey = 'sudoku' | 'nonogram' | 'slitherlink' | 'hashi' | 'starbattle' | 'kakuro' | 'sokoban' | 'iceslide' | 'slide';

const HELP: { key: GameKey | 'records' | 'soon'; name: string; html: string }[] = [
  {
    key: 'records',
    name: '紀錄',
    html: `<h3>紀錄開關</h3><p>預設關閉，不會儲存任何資料。開啟後，才會記下通關、最佳時間與未完成的盤面；關閉會刪除已存資料。</p>
      <h3>清除紀錄</h3><p>清掉所有遊戲的紀錄，並關閉紀錄開關。</p>`,
  },
  {
    key: 'sudoku',
    name: '數獨',
    html: `<h3>規則</h3><p>每個橫列、直行、3×3 九宮格都要填入 1～9，且不能重複。</p>
      <h3>重複標示</h3><p>同列、同行或同宮格出現相同數字時，這些格子會變成粉紅色提醒。</p>
      <h3>筆記模式</h3><p>開啟「筆記」後，點數字會在格子裡記下候選數字，再點一次取消。</p>
      <h3>提示</h3><p>每關有 3 次提示，選一格後按提示，會填入該格的正確答案。</p>
      <h3>鍵盤操作</h3><p>方向鍵移動、1～9 填數字、Backspace／Delete 清除、N 切換筆記。</p>`,
  },
  {
    key: 'nonogram',
    name: '數織',
    html: `<h3>規則</h3><p>上方與左側的數字，代表那一行（列）裡連續塗色格的長度，依序由上到下、由左到右；兩段之間至少隔一個空格。</p>
      <h3>怎麼玩</h3><p>選「填色」或「打叉」，點格子或按住拖曳（會鎖定同一列或同一行）。再點一次可擦掉。打叉只是標記「這格是空的」。</p>
      <h3>完成提示</h3><p>某一列（行）塗好符合數字時，該數字會變灰。全部塗對就過關。</p>
      <h3>提示</h3><p>每關有 3 次提示，點選一格後按提示，會填入該格的正確答案。</p>
      <h3>難度</h3><p>簡單 5×5、中等 10×10、困難 15×15、專家 20×20，每題都能靠推理解開，不用猜。</p>
      <h3>鍵盤操作</h3><p>方向鍵移動、空白鍵填色、X 打叉、Backspace 擦掉。</p>`,
  },
  {
    key: 'slitherlink',
    name: '數迴',
    html: `<h3>規則</h3><p>沿著點與點之間的線，畫出一條不分岔、不交叉的封閉迴路。格子裡的數字，代表這格四邊中有幾條邊要畫線；沒有數字的格子不限。</p>
      <h3>怎麼玩</h3><p>選「畫線」或「打叉」，點兩點之間的邊，或按住拖曳連續畫。再點一次可擦掉。打叉只是標記「這條邊不會有線」。</p>
      <h3>標示</h3><p>數字剛好湊滿時會變灰，畫太多會變紅；某個點接了三條以上的線，點會變紅。迴路畫對就過關。</p>
      <h3>提示</h3><p>每關有 3 次提示，點選一條邊後按提示，會填入這條邊的正確答案（畫線或打叉）。</p>
      <h3>難度</h3><p>簡單 5×5、中等 7×7、困難 10×10、專家 12×12，每題只有唯一解；簡單與中等不用猜，靠推理就能解開。</p>`,
  },
  {
    key: 'hashi',
    name: '數橋',
    html: `<h3>規則</h3><p>圓圈是島，數字是這座島要連出的橋數。橋只能橫向或直向連到相鄰的島，不能交叉、不能穿過別的島；兩座島之間最多 2 座橋；最後所有島要連成一片。</p>
      <h3>怎麼玩</h3><p>按住一座島，往旁邊的島拖曳再放開，就會架一座橋；再拖一次變雙橋，第三次拆掉。也可以直接點橋（虛線）的位置來切換。</p>
      <h3>標示</h3><p>島上橋數剛好湊滿會變綠；超過會變紅。全部連對就過關。</p>
      <h3>提示</h3><p>每關有 3 次提示，點選一座島後按提示，會填入並鎖定這座島的一條正確橋。</p>
      <h3>難度</h3><p>簡單 7×7、中等 10×10、困難 15×15、專家 20×20，每題只有唯一解；簡單與中等不用猜，靠推理就能解開。</p>`,
  },
  {
    key: 'starbattle',
    name: '星戰',
    html: `<h3>規則</h3><p>在盤面上放星星：每一橫列、每一直行、每一個色塊（粗線圍起來的區域），都要剛好放入規定的星數；任兩顆星不能相鄰，連斜角也不行。</p>
      <h3>怎麼玩</h3><p>選「放星」或「打叉」，點格子；再點一次可擦掉。打叉只是標記「這格不會有星」，打叉可以按住拖曳連續標記。電腦版按右鍵也是打叉。</p>
      <h3>標示</h3><p>星星相鄰，或某列、某行、某色塊的星太多時，那些星會變紅。全部放對就過關。</p>
      <h3>提示</h3><p>每關有 3 次提示，點選一格後按提示，會填入並鎖定這格的正確答案（放星或打叉）。</p>
      <h3>難度</h3><p>簡單 6×6、中等 8×8（每列每行每色塊 1 顆星），困難 10×10（2 顆星），專家 14×14（3 顆星）。每題只有唯一解；簡單與中等不用猜，靠推理就能解開。</p>
      <h3>鍵盤操作</h3><p>方向鍵移動、空白鍵放星、X 打叉、Backspace 擦掉。</p>`,
  },
  {
    key: 'kakuro',
    name: '數和',
    html: `<h3>規則</h3><p>在白格填入 1～9。黑格上的小數字是提示：右上的數字是它右邊那一段白格的總和，左下的數字是它下面那一段白格的總和。同一段裡的數字不可重複。</p>
      <h3>怎麼玩</h3><p>點選白格，再按下方數字填入；再按同一個數字可擦掉。開啟「筆記」可以在格子裡記下可能的數字。選到的格子所在的橫段與縱段會淡淡標色。</p>
      <h3>標示</h3><p>同一段數字重複、總和超過提示，或填滿了但總和不對，那些數字會變紅。某一段全部填對時，它的提示會變綠。</p>
      <h3>提示</h3><p>每關有 3 次提示，點選一格後按提示，會填入並鎖定這格的正確數字。</p>
      <h3>難度</h3><p>簡單 6×6、中等 8×8、困難 10×10、專家 12×12（尺寸含最上列與最左行的提示格）。每題只有唯一解，而且都不用猜，靠推理就能解開。</p>
      <h3>鍵盤操作</h3><p>方向鍵移動、數字鍵填入、Backspace 擦掉、N 切換筆記。</p>`,
  },
  {
    key: 'sokoban',
    name: '推冰塊',
    html: `<h3>規則</h3><p>你是企鵝，要把盤面上的冰塊推進藍色的冰洞。冰塊只能推、不能拉，一次只能推一塊，前面有牆或另一塊冰塊就推不動。所有冰塊都進洞就過關。</p>
      <h3>怎麼玩</h3><p>按下方箭頭按鈕、在盤面上往想去的方向滑動，或輕點企鵝旁邊的格子，企鵝就會走一步。冰塊被推到角落或牆邊可能就卡死，要小心！</p>
      <h3>復原與重來</h3><p>「復原」可以倒退一步，不限次數；「重來」會回到本關開頭。</p>
      <h3>提示</h3><p>每關有 3 次提示，會幫你走到下一次推冰塊（走法是最省步數的解）。如果局面已經卡死會告訴你，不會扣次數。</p>
      <h3>難度</h3><p>依最少步數分級：簡單 28～42 步、中等 48～60 步、困難 75～100 步、專家 105 步以上（專家 30 關）。每題都保證有解。</p>
      <h3>鍵盤操作</h3><p>方向鍵或 W／A／S／D 移動，Z 或 Backspace 復原。</p>`,
  },
  {
    key: 'iceslide',
    name: '冰面滑行',
    html: `<h3>規則</h3><p>你是企鵝，站在滑溜溜的冰面上。選一個方向，企鵝就會一直滑，直到撞到冰塊或盤面邊緣才停下來；中途不能轉彎、也不能停。目標是滑進藍色的冰洞，滑到冰洞就會停住並過關。</p>
      <h3>怎麼玩</h3><p>按下方箭頭按鈕、在盤面上往想去的方向拖曳，或輕點盤面（企鵝會往那個方向滑）。想一想要在哪裡停下來，再從那裡換個方向。</p>
      <h3>復原與重來</h3><p>「復原」可以倒退一次，不限次數；「重來」會回到本關開頭。</p>
      <h3>提示</h3><p>每關有 3 次提示，會替你滑出最短路線的下一步，也會告訴你還要滑幾次。</p>
      <h3>難度</h3><p>依最少滑動次數與盤面大小分級：簡單 8×8、中等 10×10、困難 12×12、專家 14×14，每題都保證有解。</p>
      <h3>鍵盤操作</h3><p>方向鍵或 W／A／S／D 滑動，Z 或 Backspace 復原。</p>`,
  },
  {
    key: 'slide',
    name: '滑動拼圖',
    html: `<h3>規則</h3><p>盤面上有帶數字的磚塊和一個空格。把磚塊滑來滑去，讓數字由左到右、由上到下排成 1、2、3…，最後空格留在右下角就過關。</p>
      <h3>怎麼玩</h3><p>點空格旁同一列或同一行的磚塊，它就會滑進空格；如果點的是比較遠的磚塊，中間的磚塊會一起滑過去。排對位置的數字會變綠色。</p>
      <h3>復原與重來</h3><p>「復原」可以倒退一步，不限次數；「重來」會回到本關開頭。</p>
      <h3>提示</h3><p>每關有 3 次提示，會替你走出下一步，並告訴你移動哪一塊。</p>
      <h3>難度</h3><p>依盤面大小分級：簡單 3×3、中等 4×4、困難 5×5、專家 6×6；同一難度內，關卡越後面打亂得越厲害。每題都保證有解。</p>
      <h3>鍵盤操作</h3><p>方向鍵或 W／A／S／D 讓磚塊往那個方向滑，Z 或 Backspace 復原。</p>`,
  },
  {
    key: 'soon',
    name: '即將推出',
    html: `<p>大廳灰色的遊戲正在準備中：帳篷、海戰棋、燈謎、數黑、LITS、摩天樓、不等式、華容道、圖片拼圖。</p>`,
  },
];

let open: HTMLElement | null = null;
let nav: ((d: number) => void) | null = null;

/** 任何彈出視窗（玩法、確認、重來確認…）顯示中，計時都要暫停 */
export const isModalOpen = (): boolean => document.querySelector('.modal:not([hidden])') !== null;

export function closeHelp(): void {
  open?.remove();
  open = null;
  nav = null;
}

/** game 為 null 時顯示全部遊戲（大廳） */
export function showHelp(game: GameKey | null): void {
  closeHelp();
  const items = game ? HELP.filter((h) => h.key === game) : HELP;
  nav = null;
  let idx = 0;
  const el = document.createElement('div');
  el.className = 'modal help-modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '玩法介紹');
  const many = items.length > 1;
  const draw = (): void => {
    const it = items[idx];
    el.innerHTML = `<div class="modal-card help-card">
      <h2>${game ? `${it.name}玩法` : '玩法介紹'}</h2>
      ${many ? `<div class="help-nav"><button class="btn btn-sub nav-btn" data-nav="-1" aria-label="上一個">‹</button><div class="help-page" aria-live="polite">${it.name}<small>${idx + 1} / ${items.length}</small></div><button class="btn btn-sub nav-btn" data-nav="1" aria-label="下一個">›</button></div>` : ''}
      <div class="help-body">${it.html}</div>
      <div class="modal-btns"><button class="btn" data-close>關閉</button></div>
    </div>`;
  };
  const go = (d: number): void => {
    idx = (idx + d + items.length) % items.length;
    draw();
    el.querySelector<HTMLElement>(`[data-nav="${d}"]`)?.focus();
  };
  nav = many ? go : null;
  draw();
  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const step = t.closest<HTMLElement>('[data-nav]');
    if (step) { go(Number(step.dataset.nav)); return; }
    if (t === el || t.closest('[data-close]')) closeHelp();
  });
  document.body.append(el);
  open = el;
  el.querySelector<HTMLElement>('[data-close]')?.focus();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeHelp();
  else if (e.key === 'ArrowLeft') nav?.(-1);
  else if (e.key === 'ArrowRight') nav?.(1);
});
