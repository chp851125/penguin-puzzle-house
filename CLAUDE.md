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
- 聲音：音樂與音效全用 Web Audio 即時合成（不放音檔）；src/audio/engine.ts（播放、音效）、src/audio/tracks.ts（6 首不同風格曲目）、src/ui/sound.ts（右上角喇叭按鈕與設定視窗）。預設開、音量 70%、隨機輪播（每 150 秒換一首）；設定存在同一個 localStorage key 的 audio 欄位，紀錄關閉時不寫入
- localStorage：預設關閉，關閉時不得寫入任何資料。單一 key `penguin-puzzle-house`（key 存在 = 開啟）
- 紀錄開關由開改關：確認後刪除已存資料
- 「清除紀錄」是獨立按鈕，隨時可按：確認後清掉通關、最佳時間、未完成盤面（含記憶體中的），並關閉紀錄開關
- 畫風：手繪可愛 Q 版（Step 2 完成後以 docs/style-guide.md 為準）
- 手繪美術圖（Gemini 產生，提示詞在 docs/art-prompts.md）：原圖在 art-src/，用 scripts/cut-art.py 切成 public/art/（開始畫面 title、大廳背景 lobby／lobby-mobile、26 個遊戲圖示 icons/（icons-a、icons-b、lits、icons-c）、主角 hero-0/1、主角動作表情 hero/<0藍|1黑>-<動作>、工具列木牌 tools/、獎牌框 medals/、成就圖示 trophies/、介面元件 ui/、過關圖 win、紙紋 paper、圖片拼圖 jigsaw/0～199：art-src/jigsaw-1～50 每張 2×2，第 n 張的 4 格分給 4 個難度的第 n 關，每關一張不重複）；新增遊戲要補一張圖示（木框卡片、白底、無文字）；開始畫面圖載好才整張出現，並預先載入大廳圖
- 關卡不可送分：簡單也要懂規則才解得開（題庫丟掉最簡單的、少給額外提示）；帳篷／海戰棋／星戰一開始不先標記；玩家放下後才自動標出周圍與已放滿的列、行、色塊（淡色，src/game/automark.ts，即時計算、不存檔）
- 版面簡潔優先：企鵝與裝飾只放空白處，不遮擋盤面與按鈕；電腦版已移除底部走道（風格不合手繪背景），只留兩側主角
- RWD：大廳在常見手機與桌面視窗都不可出現捲軸（改版後要用 javascript 量 scrollHeight 與 innerHeight 驗證）；選關頁手機版也不應捲動
- 10 種顏色、約 25 種配件造型的企鵝（含學士帽、燈泡、偵探、工程帽等益智款；約一半有腮紅）、約 23 種動作表情（含思考、靈光一閃、玩魔術方塊、看書、拼拼圖、寫字），會眨眼、走路踏步、轉身先轉正面；能側面的造型走路時用側面；4 款淡色場景裝飾。每次進入畫面輪替（不連續重複），停在同一頁也會定時換（手機版裝飾每 9 秒換）
- 主角：藍企鵝與黑企鵝（警長造型，顏色 0 與 9）一定要出現在大廳。用手繪動作圖 public/art/hero/（依原始高度縮放，大小一致），電腦版站在內容兩側（空間不夠時站在內容下方），每 2.5～5 秒隨機換動作（直接切換、不淡入淡出、不回到固定預設姿勢），常附一句符合動作的話（遊戲中話較少）；點一下會跳一下、換動作並說話（藍企鵝自信淘氣、黑企鵝溫和體貼、稱對方「藍企鵝」且不說他壞話；泡泡直接消失不淡出；滑鼠移上去不顯示提示文字）；過關時一起慶祝；手機版在標題旁（src/ui/stage.ts）

## 畫面流程
- 開始畫面（screens.ts showTitle）：打開網站先顯示，招牌上疊標題、門前「開始遊戲」，不佔瀏覽器歷史
- 遊戲大廳：標題「企鵝益智屋」＋遊戲卡片（附圖示、大小一致；不翻頁、全部一頁列出共 26 張，電腦版每列 7 張、手機版每列 4 張，順序見 src/ui/screens.ts 的 GAMES：已開放的在前，其後依預計開發順序；未開放的灰色「即將推出」；新增遊戲時只要把該項 ready 改 true）；開關「紀錄」與按鈕「清除紀錄」固定在右上角（「?」旁），中間只放遊戲
- 玩法介紹：右上角固定圓形「?」按鈕（position: fixed，不佔版面），彈出視窗（固定大小）；大廳按下顯示紀錄說明（第一頁）＋全部遊戲（依大廳順序，上一個／下一個切換），進入遊戲後只顯示該遊戲。內容集中在 src/ui/help.ts，新增遊戲要在這裡補
- 操作：禁止右鍵選單與反白；滑鼠按住上下拖曳可捲動（src/ui/pointer.ts）；捲軸統一手繪風
- 遊戲中按 Esc 或右上 ☰ 開暫停選單（src/ui/pause.ts）：繼續／上一關／下一關／重新開始／回選關／回大廳
- 成就（src/ui/achievements.ts）：每個畫面右上角都有獎盃按鈕（「?」左邊），76 個成就（含各難度累計 10～800 關、四種難度都過關等中後期目標）＋各遊戲銅銀金徽章（銅 10 關、銀 50 關、金全破），全由通關數算出、不看時間、不另外存資料；除黑／藍企鵝徽章外都要一般玩家拿得到；最難的是「藍企鵝徽章」（全部關卡通關）
- 遊戲工具列：電腦版是右側卡片內的圖示磚（src/ui/dock.ts 補圖示與小企鵝），手機版不是卡片
- 導覽用瀏覽器歷史（main.ts）：上一頁＝回上一個畫面；大廳再上一頁、或未過關離開遊戲，都先跳確認視窗（src/ui/confirm.ts）；過關是置中視窗（src/ui/win.ts 共用，下一關／回選關／回大廳）；關卡中有「跳到下一關」
- 背景：整個畫面是益智屋（屋頂＋牆上益智小物），企鵝在其上層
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
- [x] 8 新遊戲：滑動拼圖（已完成：數字磚＋彩虹漸層色；難度＝尺寸 3×3／4×4／5×5／6×6，各 50 關；題庫 scripts/gen-slide.ts，3×3 依最少步數、其餘依曼哈頓距離由易到難；解法與提示在 src/game/slide.ts，分組 BFS，不一定最短）
- [x] 9 新遊戲：圖片拼圖（已完成：實體拼圖形狀（凹凸邊），拼片一開始全部在框外，拖曳拼接，接對的黏成一塊、放進框內正確位置即固定；難度＝片數 8×8／10×10／12×12／14×14，各 50 關；題庫 scripts/gen-jigsaw.ts，格式「圖片種子|散放順序（每片 2 字元 base36）」；形狀與吸附邏輯 src/game/jigsaw.ts；圖片用手繪圖 public/art/jigsaw/<難度序*50+關卡-1>.webp（200 張不重複），種子只決定拼片形狀；工具卡上有原圖小圖，點一下跳出視窗放大；畫面 src/ui/jigsaw.ts）
- [x] 10 新遊戲：數織（難度＝尺寸：簡單 5×5、中等 10×10、困難 15×15、專家 20×20，各 50 關；題庫由 scripts/gen-nonogram.ts 產生，只收逐行推理可解＝唯一解的題目）
- [x] 11 新遊戲：數迴（難度＝尺寸：簡單 5×5、中等 7×7、困難 10×10、專家 12×12，各 50 關；題庫由 scripts/gen-slitherlink.ts 產生，每題唯一解，簡單與中等不用猜；SVG 盤面，點或拖曳邊畫線/打叉）
- 每個新遊戲的做法：大廳灰色按鈕啟用 → 難度 → 關卡 → 遊戲；help.ts 補玩法；紀錄放同一個 localStorage key（各遊戲自己的欄位，預設關閉，「清除紀錄」要涵蓋全部遊戲）；沿用企鵝畫風（docs/style-guide.md）
- records.ts 已改為 v2：`games.{sudoku,nonogram,slitherlink,hashi,starbattle,kakuro,sokoban,iceslide,slide,tents,battleships,futoshiki,skyscrapers,akari,klotski,kenken,jigsaw,nurikabe,lits,shikaku,fillomino,hitori,binairo,suguru,pentomino,codebreak}` 各自 clears（"難度-關卡"）與 saved，舊 v1 資料自動搬進 sudoku；新增遊戲要在 GameId 與 empty() 補上

## 候選新遊戲（使用者要求：關卡制、可分難度、有挑戰性；不要踩地雷；不要廣告手遊風，如交通堵塞、倒水排序、拔針、河內塔）
使用者說「做第 N 個」或指定遊戲名時，照「每個新遊戲的做法」進行，開工前先跟使用者確認難度設計（尺寸、關卡數，預設四難度各 50 關、題庫預先產生、每題唯一解）。完成後在上方補一條 `[x]` 並更新 records.ts 說明。
- [x] 12 數橋（Hashi，已完成；數橋產生器 scripts/gen-hashi.ts，候選邊定義在 src/game/hashi.ts，簡單／中等不用猜）：島上數字＝連出的橋數（可雙橋、不交叉、全部連通）。難度＝盤面與島數（7×7／10×10／15×15／20×20）；scripts/gen-hashi.ts；SVG 盤面，拖曳島到島畫橋
- [x] 13 星戰（Star Battle，已完成；題庫 scripts/gen-starbattle.ts、驗證 scripts/verify-starbattle.ts；LEVEL_CAP 機制可處理題數不足 50 的難度）：每行、列、色塊放 N 顆星，星不可相鄰（含斜角）。難度＝尺寸與每區星數（6×6 1星、8×8 1星、10×10 2星、14×14 3星）；色塊形狀決定推理深度
- [x] 14 數和（Kakuro，已完成；題庫 scripts/gen-kakuro.ts，格式「遮罩|解答」，提示由解答算出；全部不用猜，依推理回合數排序）：格子填 1–9，同一段不重複且加總等於提示。難度＝盤面尺寸 6×6／8×8／10×10／12×12（含提示列行），各 50 關
- [x] 15 帳篷（Tents，已完成；題庫 scripts/gen-tents.ts，格式「樹|帳篷」，行列數由解答算出；四難度全部不用猜，依推理回合數排序；畫面沿用星戰 SVG 骨架 src/ui/tents.ts）：每棵樹旁配一頂帳篷（上下左右），帳篷互不相鄰，行列給數量。難度＝尺寸（6×6／8×8／12×12／15×15）
- [x] 16 海戰棋（Battleships，已完成；企鵝版＝冰山群；題庫 scripts/gen-battleships.ts，格式「解答|提示(. S W)」，行列數與艦隊由解答算出，每題唯一解，難度＝尺寸 6×6／8×8／10×10／12×12 與提示多寡；畫面 src/ui/battleships.ts）：依行列數字與部分提示找出冰山（直線、互不相鄰含斜角）
- [x] 17 燈謎（Akari／Light Up，已完成；題庫 scripts/gen-akari.ts，格式「盤面|解答」，全部不用猜、唯一解，依推理回合數排序；畫面 src/ui/akari.ts）：放燈照亮所有白格，燈不互照，數字格限制旁邊燈數。難度＝尺寸 7×7／10×10／14×14／20×20
- [x] 18 數黑（Nurikabe，已完成；題庫 scripts/gen-nurikabe.ts，格式「盤面|解答」，尺寸 5×5／7×7／10×10／12×12 各 50 關，全部不用猜、唯一解，依推理分數排序；畫面 src/ui/nurikabe.ts）：塗黑格形成單一連通牆，島上數字＝島大小，無 2×2 黑塊
- [x] 19 LITS（已完成；題庫 scripts/gen-lits.ts（多執行緒），格式「區塊|解答」，尺寸 6×6／8×8／10×10／14×14 各 50 關，全部不用猜、唯一解，依推理分數排序；畫面 src/ui/lits.ts）：每個色塊放一個 L／I／T／S 四格形，黑格連通、無 2×2、同形不相鄰
- [x] 20a 不等式（Futoshiki，已完成；題庫 scripts/gen-futoshiki.ts，格式「解答|已給|橫向符號|縱向符號」，尺寸 4×4／5×5／7×7／9×9 各 50 關，全部不用猜；畫面 src/ui/futoshiki.ts）：每列每行不重複且相鄰大小符號成立
- [x] 20 摩天樓（Skyscrapers，已完成；題庫 scripts/gen-skyscrapers.ts，格式「解答|已給|外圍提示(上下左右)」，尺寸 4×4／5×5／6×6／7×7 各 50 關，全部不用猜；畫面 src/ui/skyscrapers.ts）：外圍數字＝從該側看得到幾棟樓
- [x] 20b KenKen（已完成，遊戲名稱：聰明格；題庫 scripts/gen-kenken.ts，格式「解答|區塊代號|區塊提示」，尺寸 4×4／5×5／7×7／9×9 各 50 關，全部不用猜；畫面 src/ui/kenken.ts）：每列每行不重複，粗框區塊四則運算等於目標
- [x] 21 推冰塊（已完成；題庫 scripts/gen-sokoban.ts 反向搜尋，求解器在 src/game/sokoban.ts，提示＝走到下一次推冰塊；畫面主題＝冰磚牆、木地板、粉紅虛線目標、有表情的冰塊、工程帽企鵝）：推冰塊到目標點，關卡由簡到難，用最少步數分級（簡單 30～45、中等 48～68、困難 70～92、專家 ≥93），每張地圖只出一關；需有復原與重來
- [x] 22 冰面滑行（已完成；題庫 scripts/gen-iceslide.ts，邏輯在 src/game/iceslide.ts，難度＝尺寸 8/10/12/14 與最少滑動次數（9～12、13～17、18～24、≥26），提示＝最短解下一步，不含魚收集；畫面主題＝冰湖、積雪岩石、冰釣洞終點、企鵝肚子滑行）：企鵝滑到撞牆或冰塊才停，找路到終點（可含魚收集）；用 BFS 算最少步數分級，每關唯一最短解不一定，但需可解
- [x] 23 華容道（Klotski，已完成；題庫 scripts/gen-klotski.ts，邏輯在 src/game/klotski.ts，格式＝20 字元盤面；傳統棋子組合，難度＝最少步數（一塊移一格算一步）20～40／41～70／71～100／≥101 各 50 關；提示＝最短解下一步；畫面 src/ui/klotski.ts）
- [x] 24 第二批 7 款（共用外框 src/ui/shell.ts：標題列、計時、提示、重來、過關、存檔；數字盤面共用 src/ui/numgrid.ts；題庫用 import.meta.glob 載入，登記在 main.ts 的 EXTRA）：數方 Shikaku（gen-shikaku.ts，6/8/10/14）、數塊 Fillomino（gen-fillomino.ts，6/8/10/12，有些塊不給數字；基本規則卡住才用一步試填排除，已給約 35～50%）、刪數 Hitori（gen-hitori.ts，5/6/8/9，過關依規則判斷）、二進位 Binairo（gen-binairo.ts，6/8/10/12）、數域 Suguru（gen-suguru.ts，5/6/8/10，區塊最多 5 格）、五格拼板（gen-pentomino.ts，形狀在 src/game/pentomino.ts，4/6/8/10 塊，留拼法最少的；點一下＝旋轉、右鍵＝翻面，左鍵按住拖曳時按右鍵＝旋轉）、猜密碼（gen-codebreak.ts，回饋在 src/game/codebreak.ts，4 位 5 色／4 位 6 色／5 位 7 色／6 位 8 色，線索就能推出唯一密碼）；全部唯一解、不用猜，各難度從較大的候選池留最難的 50 題
- 推薦先做順序：（13、14、15、21、22 已完成）依需求挑選
- 既有已知：桌面版視窗高度約 650px 以下時，遊戲頁會多出約 25px 捲動（極端矮視窗，未處理）
