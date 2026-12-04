# 最後一隻蚊子

扮演凌晨出沒的蚊子，從臥室一路飛到電競書房。跟著金色標記叮咬，躲過巴掌，最後飛回窗戶。

| 關卡 | 目標 | 時限 |
|---|---:|---:|
| 午夜臥室 | 3 口 | 65 秒 |
| 深夜客廳 | 4 口 | 49 秒 |
| 電競書房 | 5 口 | 37 秒 |

## 試玩

GitHub Pages 使用 `main` 分支的 `/docs` 目錄。也可下載 [單檔 HTML](docs/index.html)，用可執行本機 HTML 的瀏覽器開啟。

- **手機**建議橫放。按住右下角的上下左右方向鍵移動，接近金色標記時點遊戲畫面叮咬。
- **電腦**用方向鍵或 WASD 移動，按空白鍵叮咬，Esc 暫停。
- 藍色區域有氣流，綠色虛線區能躲藏。紅圈出現後立即飛離。
- 各關有三點生命。失敗後可重試當前關。

## 原始碼

使用 Node.js 22 以上。可執行 `pnpm install --frozen-lockfile` 安裝鎖定相依套件，或執行 `npm install`。執行 `npm run dev` 預覽、`npm run build` 建置到 dist。建置後可使用 `node scripts/export-offline.mjs "最後一隻蚊子－手機觸控版.html"` 匯出單檔。

技術為 Phaser 3.90.0、Vite 6.4.1、JavaScript、HTML 和 CSS。三張場景用 ImageGen 生成，角色和特效為 Phaser Graphics，音效以 Web Audio 合成。授權見 PHASER-LICENSE.md，Skills 使用紀錄見 SKILLS_REGISTRY.md。

## 課程文件

- [遊戲企劃](docs/GDD.md)與[開發流程](WORKFLOW.md)
- [美術規範](docs/ART_BIBLE.md)、[概念設計](docs/CONCEPT_PROMPT.md)、[素材製作](docs/IMAGE_GENERATION.md)與[素材清單](config/asset-manifest.json)
- [特效設計](docs/VFX_DESIGN.md)和[遊戲數值](docs/GAME_BALANCE.md)
- [遊玩測試](PLAYTEST.md)與[進度](PROGRESS.json)

本版支援手機觸控和桌面鍵盤。
