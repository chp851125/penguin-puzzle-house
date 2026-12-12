# 企鵝益智屋

企鵝主題的關卡型益智遊戲合輯，從同一個大廳選遊戲。共 26 款遊戲、5,200 關，支援電腦與手機。

**遊玩網址：** https://chp851125.github.io/penguin-puzzle-house/

## 遊戲

| 類型 | 遊戲 |
| --- | --- |
| 數字邏輯 | 數獨、數和、不等式、摩天樓、聰明格、數塊、數域、二進位、刪數 |
| 畫線與塗格 | 數織、數迴、數橋、燈謎、數黑、LITS、數方 |
| 擺放與推理 | 星戰、帳篷、海戰棋、猜密碼 |
| 移動與拼組 | 推冰塊、冰面滑行、滑動拼圖、華容道、圖片拼圖、五格拼板 |

每款都分簡單、中等、困難、專家四種難度，各 50 關，全部開放。各遊戲的玩法可按畫面右上角的「?」查看。

## 功能

- 每關 3 次提示，可隨時重新開始本關。
- 計時僅供參考，分頁隱藏時暫停。
- 成就與各遊戲的銅、銀、金徽章，依通關數計算。
- 音樂與音效用 Web Audio 即時合成，可在右上角調整或關閉。
- 不使用 cookie。「紀錄」開關預設關閉，不寫入任何資料；開啟後才用 localStorage 保存通關、最佳時間、未完成盤面與聲音設定。「清除紀錄」會刪除已存資料。

## 開發

需要 Node.js 22.18 以上（題庫腳本直接執行 `.ts`）。

```
npm install
npm run dev      # 開發伺服器
npm run build    # 型別檢查並建置到 dist/
npm run preview  # 預覽建置結果
```

技術：Vite + TypeScript（strict），純 DOM/CSS／SVG，不用框架與遊戲引擎。

### 目錄

| 路徑 | 內容 |
| --- | --- |
| `src/game/` | 各遊戲的邏輯與紀錄存取 |
| `src/ui/` | 畫面與介面元件 |
| `src/audio/` | 音效與曲目合成 |
| `src/data/` | 預先產生的題庫（JSON） |
| `scripts/` | 題庫產生器、驗證腳本、美術圖裁切 |
| `art-src/`、`public/art/` | 手繪美術原圖與切圖後的成品 |
| `docs/` | [畫風規範](docs/style-guide.md)、[美術提示詞](docs/art-prompts.md) |

### 題庫

題目事先產生，不在瀏覽器端出題。產生器使用固定亂數種子，例如：

```
node scripts/generate.ts     # 數獨
node scripts/gen-hashi.ts    # 數橋（其他遊戲為 gen-<名稱>.ts）
node scripts/verify.ts       # 驗證數獨題庫
```

### 美術圖

手繪圖由 Gemini 產生，原圖放在 `art-src/`，以 `python scripts/cut-art.py`（需要 Pillow 與 NumPy）切成 `public/art/`。

## 部署

push 到 `main` 後由 GitHub Actions 自動部署到 GitHub Pages。
