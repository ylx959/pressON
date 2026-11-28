# Savee（savee.com/features）風格擷取（2026-11-28）

> 直接下載頁面 HTML 與其 CSS（Next.js + Tailwind v4）取得的實際數值。使用者指定此站為風格參考。

## 色彩：純中性灰，不帶色偏
- 黑 `rgb(10,10,10)`、白 `rgb(253,253,253)`、深色頁底 `rgb(14,14,14)`
- 灰階（淺色主題）：50 `250` · 100 `245` · 200 `229` · 300 `212` · 400 `163` · 500 `115` · 600 `82` · 700 `64` · 800 `47` · 900 `30` · 950 `21`（皆為 R=G=B）
- 唯一品牌色：電光藍 `rgb(62,70,255)`（#3E46FF），副色 `rgb(107,94,255)`，用量極少
- 深色模式以灰階反轉實作（同一組語意 token 換值）
- 語意 token：card = gray-900、popover = gray-950、border/input = gray-800、ring = gray-400、muted-foreground = gray-400

## 字體
- 自家可變字體 saveeFont（100–900，另有 italic），fallback 為 Arial 加 metric override
- `font-feature-settings: "liga","calt","cv01","ss07"`、`font-optical-sizing:auto`、antialiased
- 標題緊字距（負 tracking 隨字級加大）：base 16px/-0.16px、2xl 21px/-0.63px、3xl 24px/-0.72px、4xl 30px/-1.2px、5xl 36px/-1.8px、8xl 72px/-3.6px、9xl 96px/-5.76px；行高緊（如 34/30、40/36、1.05）
- 文字常用 font-medium（500），次要文字用 gray-300/500
- 文案：句子式標題、句尾加句號（"Built for your taste."）

## 形狀與深度
- 媒體卡：rounded-2xl（16px），手機 rounded-xl（12px）；按鈕／標籤多為 rounded-full
  → **Press On 不照搬**：依使用者規則維持 6/8/12px 微圓角，不用膠囊按鈕
- 幾乎無陰影；以 `inset 0 0 0 1px` 細環線（如 white/10%）表現邊界
- 背景塊用 bg-muted 區分層次，而非陰影

## 版面與動態
- 大量留白；nav 高 100px；頁邊距 = nav 高 / 3；容器 max-w-6xl（72rem）；區塊 gap 12–16（48–64px）
- easing：ease-out `cubic-bezier(.25,.25,0,1)`、ease-in-out `cubic-bezier(.3,0,0,1)`；彈性 `cubic-bezier(.3,2,.5,1)` 少量用
- hover 多為文字顏色變化（hover:text-gray-100）、主按鈕 hover 降不透明度（bg-primary/80）
- 圖像為主的網格（20+ 張 avif），每段「標題 + 一段說明 + 圖組」

## 可套用到 Press On
- App 內：純中性灰階、單一克制強調色、緊字距標題、細環線取代陰影、ease-out 曲線、muted 底色分層、句子式空狀態文案
- 行銷頁（之後）：大字級負字距標題、圖像網格、一段一主題的節奏
