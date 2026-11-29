# 頁面規格與待辦（Guest MVP）

> 取代舊的 `docs/design/pages.md`（已刪除，內容可從 git 歷史查到）。每個頁面一份文件，對應 `src/views/<page>.tsx`。
> 每份文件描述該頁面**應該有的樣子**，在每項功能旁標註目前狀態，最後附上待辦清單。改了程式就順手更新狀態與待辦。
> 優先順序：spec ＞ gate-0 ＞ 本資料夾 ＞ `docs/design/design-system.md`（外觀與 token）。

## 狀態記號

- ✅ 已完成
- ◐ 部分完成，或和規格不同（後面會寫差在哪）
- ☐ 未做
- 待辦標記：**MVP**＝Guest MVP 範圍內該補的；**MVP（M2）**＝排程相關的 MVP 項目；**後續**＝需要登入、後端或 Team 的階段；**決策**＝開工前需要使用者先決定。

## 頁面

| 頁面 | 路由 | 文件 | 現況 |
| --- | --- | --- | --- |
| Overview | `/overview?view=next\|quadrant\|all` | [overview.md](./overview.md) | 三種 view 都能用；右欄 M2 區塊未做 |
| Projects | `/projects`、`/projects/[id]` | [projects.md](./projects.md) | 建立、編輯、封存、刪除、進度都能用 |
| Calendar | `/calendar` | [calendar.md](./calendar.md) | 週視圖、區塊、事件可用；事件不能編輯，沒有鍵盤操作 |
| Workshop | `/workshop`、`/workshop/[id]` | [workshop.md](./workshop.md) | Board 清單完成（清單／格狀、篩選、改名、複製、移到 Project、刪除）；畫布仍是 scaffold |
| Analytics | `/analytics` | [analytics.md](./analytics.md) | 最小版指標可用 |
| Settings | `/settings` | [settings.md](./settings.md) | 可用；Trash 只列 Task |

`/` 用 307 導向 `/overview`（`next.config.ts`），保留給未來的行銷頁。Sidebar 順序：Overview、Projects、Calendar、Workshop、Analytics，Settings 固定在底部（`src/components/global/nav.ts`）。Messages 不在 Guest MVP 的導覽裡。

## 共用部分

### App shell（`AppShell`、`Sidebar`、`TopBar`、`PageHeader`）

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| 全幅版面 | Sidebar 從頂到底、主區填滿視窗；沒有外框卡片（design-system.md §12.1） | ✅ |
| Sidebar | 預設 232px，可拖曳右緣調整為 200–360px（雙擊重設、鍵盤 ←／→）；`PanelLeft` 按鈕收成 68px icon 窄欄並可再展開；狀態存在 localStorage，沒有偏好時小於 1180px 預設收合；選中項為白底 6px 加 hairline；底部是 Account 卡（圓角方形頭像、名稱、"Saved on this device only"、⌄），點開是帳號切換選單 | ✅ |
| TopBar | 高 56、底部 hairline；breadcrumb `Guest › 頁名`；右側放頁面主要動作 | ✅ |
| PageHeader | `text-display` 標題、meta 列、右側控制項 | ✅ |
| 最小寬度 | 1024px，更窄時出現橫向捲動 | ✅ |
| Toast | sonner，底部置中，黑底 8px | ✅ |
| 無法使用 IndexedDB | `STORAGE_UNAVAILABLE` 說明頁（例如無痕模式） | ☐ |
| 404 | "Page not found." ＋ `Back to overview` | ☐ 目前用 Next.js 預設頁 |

### TaskEditor（`src/components/global/TaskEditor.tsx`）

右側 Sheet（`Dialog side="right"`），由 `useTaskEditor().openNew()`／`openEdit()` 開啟，在任何頁面按 `N` 都會開啟新增。

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| 欄位 | Title（必填）、Quadrant（必選、不預選）、Due（無／日期，全天或指定時間）、Estimate（分鐘）、Expected value、Project、Notes | ✅ |
| 可開始時間 | `available_from`，收在「More time settings」裡 | ☐ 型別與排序都支援，表單沒有欄位 |
| 狀態按鈕 | 編輯時依 `allowedActions` 顯示，按下立即生效，不必按 Save（gate-0 §10.2） | ✅ |
| 刪除 | `Delete` → 軟刪除＋Toast Undo | ✅ |
| 價值評分 | 完成有預期價值的 Task 後，開啟評分對話框 | ✅（位置見 overview.md） |
| 未儲存就關閉 | 先確認 "Discard unsaved changes?" | ☐ |
| 版本衝突 | 保留使用者的輸入；頂部提示列＋`Load latest`（要先確認才捨棄輸入） | ☐ 目前只顯示錯誤訊息 |
| 排程摘要（M2） | 編輯時唯讀顯示「已排／預估／未排」與區塊清單 | ☐ |
| 估時預設選項 | 15／30／60／90／120 的 chip ＋自訂 | ☐ 目前只有數字欄 |

### TaskRow（`src/components/global/TaskRow.tsx`）

Overview › All tasks 與 Project 詳情共用的清單列，詳見各頁文件。

### 全域規則

- 載入：300ms 內完成就不顯示載入狀態；超過才顯示骨架，形狀照實際版面。**目前全部頁面都直接顯示 Spinner。**
- 錯誤：在區塊內顯示，說明哪裡失敗、下一步怎麼做，並提供 `Reload`。
- 刪除按鈕：一律用 `DeleteButton`（`src/components/global/DeleteButton.tsx`）。平常只顯示垃圾桶 icon，按一下展開成紅色 `Delete`，再按一下才刪除；失去焦點或按 `Esc` 會收回。不再另外跳確認對話框。例外是 Settings 的「Clear local data」，它是永久清除，維持兩步驟對話框（gate-0 §10.1）。
- 軟刪除：一律「立即執行＋Undo Toast」，之後可以從 Settings › Trash 還原，30 天後自動清除。
- 確認：只用在系統提出的變更、衝突與不可逆操作；使用者在表單裡自己做的選擇不再確認（包括改象限）。
- 文案：英文。空狀態、錯誤、Toast 用完整句子加句號；按鈕、標籤、標題不加句號。

## 跨頁待辦

- [ ] **MVP** 歷史紀錄補齊：spec §20.0 要求 QuadrantHistory 與 EstimateRevision 是不可變紀錄。目前只有 `statusChanges`；象限變更只寫在 `task.quadrant_changed` audit，估時修改只出現在 `task.updated` audit 的 `after`（沒有修改前的值）。
- [ ] **MVP** 匯出檔加入 `statusChanges` 與 `snapshots`（見 settings.md）。
- [ ] **MVP** `STORAGE_UNAVAILABLE` 說明頁與自訂 404。
- [ ] **MVP** 全部頁面的載入改為延遲 300ms 的骨架；錯誤加 `Reload`。
- [ ] **MVP** TaskEditor：`available_from` 欄位、未儲存確認、版本衝突提示列、估時 chip、M2 排程摘要。
- [ ] **MVP** E2E 與無障礙：補上推薦、排程、清除資料、版本衝突的 Playwright 情境（目前只有 `e2e/smoke.spec.ts`）。
- [ ] **後續** 帳號切換：記住這台裝置登入過的帳號，從 Sidebar 的 Account 選單快速切換；`Add account` 改成真的登入流程（目前只跳 Toast，清單只有 Guest）。
- [ ] **後續** 命令面板 `⌘K`、快捷鍵說明、`?task=` deep link。
- [ ] **後續** 手機與平板版、暗色模式、正式 Logo、行銷頁（`/`）。
- [ ] **後續** Messages 頁（spec §14）。
