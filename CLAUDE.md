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
- 至少 6 種造型、10 種顏色的企鵝、4 款淡色場景裝飾，每次進入畫面輪替（不連續重複）

## 畫面流程
- 遊戲大廳：標題「企鵝益智屋」＋遊戲按鈕（數獨；數織、數迴、滑動拼圖、圖片拼圖即將推出）、右上角「玩法介紹」按鈕、開關「紀錄」、按鈕「清除紀錄」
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

## 後續規劃（尚未做）
- 新遊戲依序加入大廳：數織、數迴、滑動拼圖、圖片拼圖（兩種拼圖都要）；大廳已有灰色「即將推出」按鈕，做好後啟用並在玩法介紹補說明
- 每個新遊戲的紀錄都放同一個 localStorage key，各遊戲用自己的欄位，規則同上（預設關閉、清除紀錄涵蓋所有遊戲）
- 沿用同一套企鵝畫風與裝飾（docs/style-guide.md）
