# 素材製作

以 ImageGen 生成三張原創俯視像素場景。參考圖用於定義像素表現、配色和燈光。生成圖調整尺寸後轉成 JPEG，保存在 src/assets。Vite 將三張場景嵌入程式，單檔版包含所有場景。

蚊子、風扇和特效由 src/art.js 在遊戲中即時繪製。介面由 HTML 和 CSS 呈現，音效由 src/main.js 使用 Web Audio 合成。
