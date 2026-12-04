# zhaowu-hall 昭梧天庭文曲殿・即時看板
- `site/`：靜態頁＋`_worker.js`（Cloudflare Pages 進階模式：`/status.json` 即時計算並快取 5 分鐘，失敗退回排程檔）。輸出目錄 `site`，無建置指令。頁面每 60 秒讀一次，失敗時沿用上一筆。
- `scripts/build-status.mjs` + `.github/workflows/status.yml`：每 15 分鐘產生 status.json，強制推到 `data` 分支（不觸發 Pages 建置）。
- `overrides.json`：固定狀態（手動維護）。Codex／Antigravity／白澤仙君會依主倉庫 PR 自動覆蓋。
- 只讀取公開的 stoneweiwei-dot/zhaowu 與 zhao-wu.com/release.json，不寫入主倉庫。
- 圖檔（`sprites/*.png`、`hall-bg.jpg`）是二進位檔，直接上傳到 Cloudflare Pages，原檔留在盒子 `/workspace/zhaowu-hall/site/`，不放在此倉庫。
