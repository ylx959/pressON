# React Bits / 21st.dev 效果調研（2026-11-28）

> 由 web-fetch agent 整理，依頁面實際內容；標「依賴未確認」者需看原始碼（React Bits: https://github.com/DavidHDev/react-bits）。React Bits 頁面未標授權；21st 的 shadcn 元件為 MIT，其他作者需逐一確認；21st 安裝需 API key。

## 重要限制
- 兩站都沒有「週時間格（weekly time grid）」排程元件 → 週排程器、拖曳、當前時間線需自建。
- 沒有專屬看板元件 → 四象限建議 CSS grid + Card 自建，拖曳可評估 dnd-kit。

## (1) 週排程器 / 行事曆
- shadcn Calendar — https://21st.dev/@shadcn/components/calendar — 基礎月曆，MIT。fit（Overview 小月曆）
- shadcn Calendar with event slots — https://21st.dev/@shadcn/components/calendar-with-event-slots — use sparingly
- Event Calendar — https://21st.dev/@ruixen.ui/components/event-calendar ；https://21st.dev/@clevision/components/shadcn-studio-event-calendar-01.md — use sparingly
- Warm Tooltip — https://reactbits.dev/micro/warm-tooltip — 首個 tooltip 延遲、相鄰立即開；事件 hover 摘要。fit

## (2) 資料表 / 任務列表
- Animated List — https://reactbits.dev/components/animated-list — use sparingly（僅首次載入）
- Spring Check — https://reactbits.dev/micro/spring-check — 勾選+刪除線動畫，完成任務。fit
- Scrub Field — https://reactbits.dev/micro/scrub-field — 拖曳調數值。fit
- Swipe Row — https://reactbits.dev/micro/swipe-row — 偏行動。use sparingly
- Editable Data Table — https://21st.dev/@starc007/components/table-editable — use sparingly
- Data Grid Table — https://21st.dev/@sean0205/components/data-grid-table/row-selection-table.md（另有 table-loading-skeleton、expandable-row-table）— fit
- Origin UI Table（TanStack，可調欄寬/排序）— https://21st.dev/@originui/components/table/resizable-and-sortable-columns-made-with-tan-stack-table.md — fit
- Table sortable — https://21st.dev/@jolbol1/components/table-2/table-sortable.md — fit

## (3) 四象限 / 看板
- Magic Bento — https://reactbits.dev/components/magic-bento — 參考格子佈局，效果偏強。use sparingly
- Stack / Card Swap / Flip Card — avoid（遊戲化）
- Task Progress Card — https://21st.dev/@emiralbayrak038/components/task-progress-card — 未評估

## (4) Overview「現在該做什麼」
- Count Up — https://reactbits.dev/text-animations/count-up — fit
- Counter — https://reactbits.dev/components/counter — use sparingly
- Status Mark — https://reactbits.dev/micro/status-mark — 空圈→進度弧→勾。fit
- Spotlight Card — https://reactbits.dev/components/spotlight-card ；https://21st.dev/@jahed/components/spotlight-card — use sparingly

## (5) 側邊欄 / 導覽
- shadcn Sidebar — https://21st.dev/@shadcn/components/sidebar.md — MIT；lucide-react、@radix-ui/react-slot、cva。fit（基底）
- Rail Panel Sidebar — https://21st.dev/@dhxwhy/components/rail-panel-sidebar.md — 窄欄+釘選展開+hover 預覽。fit
- Dashboard Shell — https://21st.dev/@isaiahbjork/components/app-dashboard-shell.md — fit
- Line Sidebar — https://reactbits.dev/components/line-sidebar — use sparingly
- Pill Nav / Gooey Nav — avoid（膠囊形狀違反微圓角規則）

## (6) 微互動
- Glide Select — https://reactbits.dev/micro/glide-select — fit
- Rubber Segment — https://reactbits.dev/micro/rubber-segment — use sparingly
- Squish Switch — https://reactbits.dev/micro/squish-switch — use sparingly
- Swipe Toast — https://reactbits.dev/micro/swipe-toast — use sparingly
- Fuse Button（可撤銷倒數）— https://reactbits.dev/micro/fuse-button — use sparingly
- shadcn Sonner — https://21st.dev/@shadcn/components/sonner — fit
- Undo Pill — https://21st.dev/@arihantcodes_1f7b8c4d/components/undo-pill.md — fit（形狀改圓角矩形）
- shadcn Empty — https://21st.dev/@shadcn/components/empty — fit
- Skeleton — https://21st.dev/@mynaui/components/skeleton/with-card.md ；表格骨架 https://21st.dev/@uiable/components/uiable-skeleton-table.md — fit
- shadcn Spinner — https://21st.dev/@shadcn/components/spinner/empty-spinner.md — fit
- Segmented Control — https://21st.dev/@ddoemonn/components/segmented-control.md ；Sliding Tabs — https://21st.dev/@ruixen.ui/components/sliding-tabs.md — fit（改圓角矩形）
- Bell Toggle / Hold Button / Sling Button / Shredder — avoid

## (7) 文字 / 背景（行銷頁或極少量）
- Shiny Text、Blur Text、Scroll Reveal、Split Text、Gradual Blur、Noise、Fade Content、Dither Veil — use sparingly
- 行銷頁限定（WebGL/3D/shader）：Morph Slider、Warp Text、Dome Gallery、Model Viewer、Lanyard、Fluid Glass、Splash Cursor、Metallic Paint；21st Shaders / Gradients 分類
