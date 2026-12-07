# 企鵝益智屋（目前內容：數獨）

企鵝主題的關卡型數獨。簡單、中等、困難、專家各 50 關，全部開放，支援電腦與手機。

**遊玩網址：** https://chp851125.github.io/penguin-puzzle-house/

## 玩法
- 每個橫列、直行、3×3 九宮格都要填入 1～9，不可重複；重複的格子會標成粉紅色。
- 「筆記」模式可在格子裡記候選數字；每關有 3 次「提示」，會填入所選格的正解。
- 可隨時「重新開始本關」。計時僅顯示，分頁隱藏時暫停。
- 鍵盤：方向鍵移動、1～9 填數字、Backspace／Delete 清除、N 切換筆記。
- 「紀錄」開關預設關閉，不使用 cookie；開啟後才會用 localStorage 記下通關、最佳時間與未完成盤面。

## 本機執行
```
npm install
npm run dev      # 開發
npm run build    # 型別檢查並建置
```

技術：Vite + TypeScript，純 DOM/CSS，部署於 GitHub Pages。
