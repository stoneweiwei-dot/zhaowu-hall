# zhaowu-hall 昭梧天庭文曲殿・即時看板
- `site/index.html`：靜態頁（像素房間＋右側團隊與動態；日／晚／夜依雪梨時間自動切換）。每 60 秒讀 `/status.json`，失敗時沿用上一筆。
- `site/_worker.js`：Cloudflare Pages 進階模式。`/status.json` 即時計算（快取 5 分鐘）：昭梧主程式庫最近合併、開啟中的 PR（＝「需要你」）、main 檢查結果、zhao-wu.com/release.json。GitHub 限流時沿用上次的「需要你」。
- `scripts/build-status.mjs` + `.github/workflows/status.yml`：備援排程（每 15 分鐘），用同一個 compute() 產生 status.json 推到 `data` 分支。
- `overrides.json`：固定狀態與手動「需要你」事項（needs）。Codex／Antigravity／白澤仙君會依 PR 自動覆蓋。
- 圖檔（`site/assets/*.jpg|png`）是二進位檔，直接上傳 Cloudflare Pages，原檔在盒子 `/workspace/zhaowu-hall/site/`。
- 測試用網址參數：`?demo=1` 模擬多人工作、`?theme=day|evening|night` 指定時段。

## 版面（樓閣首屏）
- `site/index.html`：純靜態。首屏就是完整的 Meta 樓閣剖面 `assets/bg-pavilion.jpg`（七間房都入鏡；手機直式撐滿頂欄以下、可左右滑）；頂欄只留招牌與更新圓點，「需要你」是右上角紅色數字徽章，點角色或房間才出一小卡。
- 只畫正在工作的同事（米白／玉綠剪影，輕呼吸）；把 `char-<id>.png` 或 `cat-emperor.png` 放進 `site/assets/` 即自動換圖（id：baize codex antigravity workbuddy gemini deepseek grok kimi manus ima yuanbao metaai chatgpt arena venice）。
- 資料流程不變：Pages Worker 約 5 分鐘計算 `/status.json`，頁面每 60 秒讀取；`?demo=1` 假資料。主題跟雪梨時間走，亦可用 `?theme=day|evening|night`。

## 版面（Muse v2）
- 現行列出的首頁是 Muse 設計的靜態打包（`muse-src/`，Vite 建出 `site/index.html` + `site/assets/index-*.js|css`）。舊的樓閣首屏備份在 `site/old-v3.html`。
- 開場與每 60 秒讀取既有 `/status.json`（抓不到就留上一筆）；`?demo=1` 使用 Muse 原版假資料。
