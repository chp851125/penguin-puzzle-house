# penguin-puzzle-house（遊戲名稱：企鵝益智屋）
企鵝主題益智遊戲合輯（數獨、數織、數迴、拼圖…），同一個入口選遊戲。目前已有：數獨（遊戲名稱：數獨屋）。
Vite + TypeScript（strict），DOM/CSS，不用框架與遊戲引擎。介面一律繁體中文（台灣）。
- GitHub repo：chp851125/penguin-puzzle-house（原名 sudoku，已改名）；本機資料夾仍叫 sudoku，不影響
- 部署：GitHub Pages（Actions workflow，push main 自動部署），網址 https://chp851125.github.io/penguin-puzzle-house/ ，vite `base` 為 `/penguin-puzzle-house/`
- 部署若失敗且錯誤是 No artifacts named "github-pages"，多半是暫時性問題，`gh run rerun <id>` 重跑即可

## Git 流程
- main 是線上版本，不直接在 main 上 commit
- 每個任務：更新 main → 開分支（feat/ fix/ chore/）→ commit → `npm run build` 通過 → push → `gh pr create`（要有 title 與 description）→ `gh pr merge --merge --delete-branch` → 切回 main 並 pull
- build 失敗不可 merge

## 省 token 守則
- 只讀本次任務需要的檔案，不掃描 node_modules、dist、題庫 JSON
- 只做本次任務，不順手重構、不加未要求的功能或套件
- 回報用條列，5 行以內

## 專案規則
- 難度：簡單、中等、困難、專家，各 50 關，全部開放
- 題目事先產生為 JSON，每題唯一解，難度依解題技巧分級
- 九宮格、橫列、直行的重複數字都要明顯標示
- 筆記模式；每關提示 3 次，填入所選格正解；有「重新開始本關」
- 計時僅顯示，分頁隱藏時暫停
- 支援電腦與手機
- 不使用 cookie
- localStorage：預設關閉，關閉時不得寫入任何資料。單一 key `penguin-puzzle-house`（key 存在 = 開啟）
- 紀錄開關由開改關：確認後刪除已存資料
- 「清除紀錄」是獨立按鈕，隨時可按：確認後清掉通關、最佳時間、未完成盤面（含記憶體中的），並關閉紀錄開關
- 畫風：手繪可愛 Q 版（Step 2 完成後以 docs/style-guide.md 為準）
- 版面簡潔優先：企鵝與裝飾只放空白處，不遮擋盤面與按鈕；電腦版上方（坐雲上、靜止）與下方（走動）都有，造型×10 種顏色隨機
- RWD：大廳在常見手機與桌面視窗都不可出現捲軸（改版後要用 javascript 量 scrollHeight 與 innerHeight 驗證）；選關頁手機版也不應捲動
- 至少 6 種造型、10 種顏色的企鵝、4 款淡色場景裝飾，每次進入畫面輪替（不連續重複）

## 畫面流程
- 遊戲大廳：標題「企鵝益智屋」＋遊戲按鈕（數獨；數織、數迴、滑動拼圖、圖片拼圖即將推出）、開關「紀錄」、按鈕「清除紀錄」
- 玩法介紹：右上角固定圓形「?」按鈕（position: fixed，不佔版面），彈出視窗；大廳按下顯示全部遊戲（分頁）＋紀錄說明，進入遊戲後只顯示該遊戲。內容集中在 src/ui/help.ts，新增遊戲要在這裡補
- 選遊戲 → 難度 → 關卡 → 遊戲；每層都能返回上一層
- 全站共用單一 localStorage key；未來新增的遊戲（含滑動拼圖、圖片拼圖兩種拼圖）紀錄都放同一個 key

## 進度（完成後打勾）
- [x] 1 專案初始化與部署
- [x] 2 畫風規範與企鵝角色
- [x] 3 題庫產生器與 200 題
- [x] 4 盤面、筆記、重複標示
- [x] 5 大廳、玩法介紹、難度與選關
- [x] 6 計時、提示、紀錄開關與清除
- [x] 7 手機版面與收尾

## 下一步（使用者說「繼續」時，從第一個未勾選的開始；開工前先問使用者要先做哪個遊戲）
- [ ] 8 新遊戲：滑動拼圖（數字或圖片切片，可滑動排列，企鵝圖案；難度與關卡依遊戲設計）
- [ ] 9 新遊戲：圖片拼圖（拖曳拼片，企鵝主題圖片）
- [ ] 10 新遊戲：數織
- [ ] 11 新遊戲：數迴
- 每個新遊戲的做法：大廳灰色按鈕啟用 → 難度 → 關卡 → 遊戲；help.ts 補玩法；紀錄放同一個 localStorage key（各遊戲自己的欄位，預設關閉，「清除紀錄」要涵蓋全部遊戲）；沿用企鵝畫風（docs/style-guide.md）
- 目前 records.ts 只存數獨（clears 以 "難度-關卡" 為 key、單一 saved）；加第二個遊戲前要先改成依遊戲分開存放，並讓舊資料相容
- 既有已知：桌面版視窗高度約 650px 以下時，遊戲頁會多出約 25px 捲動（極端矮視窗，未處理）
