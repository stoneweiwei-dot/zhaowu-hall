# zhaowu-hall 昭梧天庭文曲殿・即時看板
- `site/index.html`：靜態頁（像素房間＋右側團隊與動態；日／晚／夜依雪梨時間自動切換）。每 60 秒讀 `/status.json`，失敗時沿用上一筆。
- `site/_worker.js`：Cloudflare Pages 進階模式。`/status.json` 即時計算（快取 5 分鐘）：昭梧主程式庫最近合併、開啟中的 PR（＝「需要你」）、main 檢查結果、zhao-wu.com/release.json。GitHub 限流時沿用上次的「需要你」。
- `scripts/build-status.mjs` + `.github/workflows/status.yml`：備援排程（每 15 分鐘），用同一個 compute() 產生 status.json 推到 `data` 分支。
- `overrides.json`：固定狀態與手動「需要你」事項（needs）。Codex／Antigravity／白澤仙君會依 PR 自動覆蓋。
- 圖檔（`site/assets/*.jpg|png`）是二進位檔，直接上傳 Cloudflare Pages，原檔在盒子 `/workspace/zhaowu-hall/site/`。
- 測試用網址參數：`?demo=1` 模擬多人工作、`?theme=day|evening|night` 指定時段。

## 版面（Muse 樓閣空間）
- `site/index.html`：純靜態（無 React／Babel 執行時）。場景是 Meta 美術 `assets/bg-pavilion.jpg`，三層七間房（room-hall／workshop／study／observatory／review／harbor／rest）疊上可點選熱區；鏡頭用 CSS 緩動。
- 只畫「正在工作」的同事，其餘在左側「待命名單」。目前是名字徽章；之後把圖放進 `site/assets/` 即自動換上（檔名 `char-<id>.png`，id：baize codex antigravity workbuddy gemini deepseek grok kimi manus ima yuanbao metaai chatgpt arena venice；貓皇 `cat-emperor.png`）。
- 資料流程不變：Pages Worker 約 5 分鐘計算 `/status.json`，頁面每 60 秒讀取；`?demo=1` 假資料、`?theme=day|evening|night`。
