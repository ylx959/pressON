# Overview

> 路由：`/overview`，`?view=next|quadrant|all`（預設 `next`）。`/` 暫時導向這裡。
> 程式：`src/views/overview.tsx`、`src/components/overview/*`。
> 狀態記號：✅ 已完成　◐ 部分完成或與規格不同　☐ 未做。待辦標 **MVP**（Guest MVP 範圍內）或 **後續**（之後的階段）。

## 目的

讓使用者 3 秒內知道「現在最值得做哪一件、為什麼」。推薦結果只依 priority-v1（spec §11），系統不會自動改象限。

## 版面

- TopBar：`Guest › Overview`，右側主按鈕 `New task`（快捷鍵 `N`）。
- PageHeader：標題 "What's most worth doing now"，右側分段控制 `Up next｜Quadrants｜All tasks`，切換時以 `router.replace` 改 `?view=`，不捲動頁面。
- 內容區自行捲動，左右內距 32px。

## 共通狀態

| 狀態 | 行為 | 狀態記號 |
| --- | --- | --- |
| 載入 | 置中 Spinner | ◐ 規格要求超過 300ms 才顯示，並使用照版面形狀的骨架 |
| 沒有任何 Task | 空狀態 "No tasks yet." ＋ `New task` | ✅ |
| 載入失敗 | 空狀態 "Couldn't load your tasks." ＋錯誤訊息 | ◐ 缺「Reload」按鈕 |
| 版本衝突 | Toast 顯示錯誤訊息（`errorMessage`） | ✅ |
| 跨分頁更新 | `useData` 收到 BroadcastChannel 通知後重新查詢 | ✅ |

## View 1：Up next（`?view=next`）

兩欄 grid（左 1.1fr、右 1fr）。

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| Now 卡 | 第一名 Task。象限色底、象限格、標題、截止與預估；顯示 "Calculated HH:MM" | ✅ |
| 為什麼排第一 | `Why this is first` 可展開，列出分數組成（象限、截止、逾期、延續）與總分；不重要象限另註 "deadline pressure ×0.4" | ✅ |
| Now 卡動作 | 依 `allowedActions`：`not_started` → Start／Complete；`in_progress` → Complete／Pause。從 Now 卡按 Start 或 Complete 時，會連同 ranking 傳給 `changeStatus` 存成 RecommendationSnapshot（R-18） | ✅ |
| 完成後復原 | Toast 附 Undo（`reopen`） | ✅ |
| 價值評分 | 完成的 Task 若有 `expected_value_score`，開啟評分對話框（TaskEditor 內的 review） | ◐ 規格是放在右欄「需要你確認」的卡片，一次一筆並依完成時間排隊 |
| 沒有可推薦的 Task | 空狀態 "Nothing is ready to do right now." | ✅ |
| Up next 清單 | 第 2 名起，預設 4 筆，`Show N more`／`Show less`；整列可點開編輯；顯示名次、象限格、標題、預估、分數 | ✅ |
| 清單列勾選完成 | 規格：列尾 checkbox 直接完成 | ☐ |
| Needs your attention | 只列可以補救的原因：`missing_estimate`（Add estimate → 開編輯）、`paused`（Resume）；就地展開 | ✅ |
| Add estimate 聚焦 | 開啟編輯時焦點直接落在 Estimate 欄位 | ☐ |
| 未完成的都做完了 | 專屬空狀態 "All open tasks are done." | ☐ 目前和「沒有可推薦」共用文案 |
| 推薦自動重算 | 每 60 秒重新計算，讓截止壓力隨時間更新 | ☐ 目前只在資料變更時重算 |

## View 2：Quadrants（`?view=quadrant`）

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| 2×2 grid | 重要／緊急軸；每格標題含象限格、名稱與數量 | ✅ |
| 內容 | 只顯示未完成的 Task（含暫停、缺估時），格內依推薦名次排序，沒有名次的排最後並顯示 `–` | ✅ |
| 卡片 | 點擊開啟編輯；沒有拖曳，也沒有「移到象限」 | ✅ |
| 被排除原因 | 無名次的卡片顯示排除原因短標籤（例如 "Needs estimate"） | ☐ |
| 空格 | "No tasks." | ✅ |

## View 3：All tasks（`?view=all`）

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| 篩選 | 狀態 chip（Any status＋五種狀態）與象限 chip，寫入 URL `?status=` `?q=` | ✅ |
| 「未完成」預設篩選 | 規格：預設只看未開始＋進行中＋暫停 | ☐ 目前預設顯示全部 |
| 清單 | `TaskRow`：象限格、標題、狀態、截止、預估、所屬 Project | ✅ |
| 列內動作選單 | 依 `allowedActions` 列出狀態動作，再加 Edit／Move to trash | ☐ 目前只能點開編輯 |
| 排序 | 未完成依推薦名次、再依截止；已完成與已取消依時間新到舊 | ☐ 目前依清單原始順序 |
| 篩選無結果 | "No tasks match these filters." ＋ `Clear filters` | ☐ |

## 待辦

- [ ] **MVP** Up next 清單列加勾選完成（不經 Now 卡，不寫 snapshot）。
- [ ] **MVP** 「Add estimate」開啟編輯時聚焦 Estimate 欄位。
- [ ] **MVP** 推薦每 60 秒重算（`useNow` ＋重新 `getRanking`）。
- [ ] **MVP** 區分「沒有可推薦」與「未完成的都做完了」兩種空狀態。
- [ ] **MVP** All tasks：預設篩選「未完成」、列內動作選單、依推薦名次排序、篩選無結果的空狀態。
- [ ] **MVP** Quadrants：無名次的卡片顯示排除原因。
- [ ] **MVP** 載入改為延遲 300ms 的骨架；錯誤狀態加 `Reload`。
- [ ] **MVP（M2）** 右欄「Now」列：依排程，現在落在哪個 planned 區塊或 busy 事件；和 Now 卡不同時提示（R-14、R-16）。
- [ ] **MVP（M2）** 右欄「Today」時間軸：當天事件與區塊，含現在時間線；點擊前往 Calendar 該週。
- [ ] **MVP（M2）** Now 卡加 `Plan` 按鈕：前往 Calendar 並預選這個 Task。
- [ ] **MVP（M2）** 取消未來區塊的建議改放在右欄「需要你確認」（目前是 10 秒 Toast，見 `features/tasks/suggestions.ts`）。
- [ ] **MVP** 價值評分改為右欄卡片、排隊顯示（目前是對話框）。
- [ ] **後續** 象限升級提示 `quadrant-prompt-v1`（spec §6.3）。
- [ ] **後續** 逾期的不重要 Task「建議重新評估」標示。
- [ ] **後續** Quadrants 的「移到象限」選單與拖曳（必須經過確認）。
