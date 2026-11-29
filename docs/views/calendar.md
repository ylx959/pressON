# Calendar

> 路由：`/calendar`（週視圖）。舊文件稱「排程（Schedule）」，路由是 `/app/schedule`，已改名。
> 程式：`src/views/calendar.tsx`、`src/components/calendar/*`、`src/server/domain/schedule.ts`。
> 依據：spec §5.4、§10.7；gate-0 R-29、R-31。狀態記號同 [README](./README.md)。

## 目的

把有估時的 Task 排進一週的時間裡，並和固定時段的 CalendarEvent 放在一起看。系統不會自動移動或取消區塊；衝突與超出估時一律請使用者確認。

## 版面

- TopBar：`New event`（secondary）、`Plan a task`（primary）。
- PageHeader：週範圍標題（例如 "Nov 23 – 29, 2026"）＋ `‹`、`This week`（本週時停用）、`›`。
- 主體：`WeekGrid`（時間軸＋7 欄，依 `week_starts_on` 決定起始日；週末欄用 `surface-sunken`）＋右側 `UnscheduledPanel`。

## 功能

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| 週切換 | 以 offset 計算 `weekRange`；只存在 local state | ◐ 規格要求寫入 URL `?week=YYYY-MM-DD` |
| 現在時間線 | 今天欄顯示黑線，每 60 秒更新（`useNow(60_000)`） | ✅ |
| 初始捲動 | 進入時捲到 07:00 | ◐ 規格：本週捲到「現在 − 1 小時」，其他週捲到 08:00 |
| 全天列 | 全天事件顯示在欄頭下方 | ✅ |
| 事件卡 | sky 斜紋，`title` 屬性顯示標題與時間 | ✅ |
| 區塊卡 | 象限色底＋象限格；點擊開啟 BlockDialog 編輯 | ✅ |
| 重疊 | 重疊的卡片並排顯示 | ✅ |
| 點空白格 | 以該小時建立區塊（`Plan {date} {h}:00`） | ◐ 規格是 15 分鐘單位 |
| BlockDialog | 選 Task（只列未完成、有估時）、日期、起訖時間；編輯時可移動或取消區塊 | ✅ |
| 衝突與超出估時 | `planBlock` 回傳 `needsConfirmation` → 確認畫面列出衝突，可「仍要排入」或回去修改 | ✅ |
| `BLOCK_IN_PAST` | 不能建立已經結束的區塊 | ✅ |
| EventDialog | 建立事件：標題、全天、起訖、`is_busy`、地點、說明；既有事件可以檢視與刪除 | ◐ 既有事件不能編輯 |
| UnscheduledPanel | 列出未完成、還有未排定分鐘的 Task；顯示 "x left of y"；`Plan` 開 BlockDialog 並預選；缺估時的顯示 `Add estimate` | ✅ |
| 完成後取消未來區塊 | Task 完成或取消後，Toast 提供 "Cancel them"（不會自動取消） | ◐ 規格：Overview 右欄卡片＋Calendar 頂部提示列，兩處同步消失 |
| 卡片 hover 摘要 | 規格：類型、標題、起訖、預估／已排／未排、重疊對象 | ◐ 目前只有原生 `title` |

## 狀態

| 狀態 | 規格 | 狀態記號 |
| --- | --- | --- |
| 載入 | 格線立即渲染，卡片位置顯示骨架 | ◐ 目前是整頁 Spinner |
| 本週沒有安排 | 格線上浮一張提示卡 "Nothing planned this week." | ☐ |
| 載入失敗 | 格線保留＋錯誤卡＋`Reload` | ◐ 目前整頁換成空狀態 |
| 儲存時版本衝突 | 對話框頂部提示列＋`Load latest` | ☐ |

## 待辦

- [ ] **MVP** 週別寫入 URL `?week=`；支援 `?plan=<taskId>`，讓 Now 卡可以直接帶 Task 過來。
- [ ] **MVP** EventDialog 支援編輯既有事件（service 需要新增 `updateEvent`，並寫 audit）。
- [ ] **MVP** 刪除的事件進入 Trash，可以還原（需要 `restoreEvent`）。
- [ ] **MVP** 空白格改為 15 分鐘單位；初始捲動改到「現在 − 1 小時」。
- [ ] **MVP** 鍵盤操作：格線用方向鍵移動（上下 15 分鐘、左右換日），`Enter` 建立；卡片依時間順序走訪；`aria-label` 要讀出完整日期時間（spec §18 a11y）。
- [ ] **MVP** 卡片 hover 摘要（Tooltip），取代原生 `title`。
- [ ] **MVP** 「本週沒有安排」的提示卡；載入骨架；錯誤時保留格線。
- [ ] **MVP** 取消未來區塊建議改為 Calendar 頂部提示列，和 Overview 右欄同步。
- [ ] **MVP** BlockDialog 摘要列 "After this: 120 min planned · 120 min estimate"，超出時用 warning 色。
- [ ] **MVP** 版本衝突提示列＋`Load latest`。
- [ ] **後續** Estimate overrun 偵測與「更新估時」詢問（spec §5.1.1）。
- [ ] **後續** 拖曳建立、移動、調整長度，以及從 UnscheduledPanel 拖入（需要重新評估 `@dnd-kit`）。
- [ ] **後續** 日視圖、3 日視圖、空檔計算、小月曆。
- [ ] **後續** 自動重排引擎（spec §5.3，Phase 1 之後）。
