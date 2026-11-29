# Projects

> 路由：`/projects`（清單）、`/projects/[id]`（詳情）。
> 程式：`src/views/project.tsx`（`Projects`、`ProjectDetail`）、`src/components/projects/*`、`src/server/domain/project.ts`。
> 依據：spec §20.0「Guest Project」、gate-0 §11.2。狀態記號同 [README](./README.md)。

## 目的

把相關 Task 收在一個 Project 裡，追蹤從開始到完成的進度。Guest 版只有個人 Project：`scope` 仍是 `individual`，Project 不影響推薦分數（spec §11.3）。

## 資料

`Project`：`name`、`description`、`status`（`draft｜active｜paused｜completed`）、`starts_on`、`target_ends_on`、`expected_value_score`、`archived_at`、`deleted_at`、`version`。

進度＝歸屬這個 Project、未刪除、未取消的 Task 中，已完成的比例（`projectProgress`）。只有建立者本人看得到。

## `/projects` 清單

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| 卡片 grid | `ProjectCard`：名稱、狀態、進度條、任務數；`auto-fill minmax(280px, 1fr)` | ✅ |
| 新增 | TopBar `New project` → `ProjectForm` 對話框 | ✅ |
| 顯示封存 | `Show archived` chip 切換是否包含已封存的 Project | ✅ |
| 空狀態 | "No active projects." ／ "No projects." ＋ `New project` | ✅ |
| 載入、錯誤 | Spinner；"Couldn't load projects." | ◐ 同 Overview：骨架與 Reload |

## `/projects/[id]` 詳情

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| 標頭 | 名稱；meta 列顯示狀態或 Archived、起訖日、預期價值 | ✅ |
| 動作 | Edit（ProjectForm）、Archive／Unarchive、Delete（alertdialog 確認；刪除後 Task 保留、只解除歸屬） | ✅ |
| 說明與進度 | 說明文字；進度條與 "x% · a of b tasks done"；沒有 Task 時改顯示說明文字，不顯示 0% | ✅ |
| Task 清單 | 分成 Open 與 Done and cancelled 兩段，用 `TaskRow`（不顯示 Project 名稱） | ✅ |
| 新增 Task | TopBar `New task` 開 TaskEditor 並預填 `project_id` | ✅ |
| 找不到 | "This project doesn't exist." ＋ `Back to projects` | ✅ |
| 封存後禁止加入 | 已封存的 Project 不能再加入新的 Task 或 Event（spec §20.0） | ◐ domain 有檢查；詳情頁的 `New task` 按鈕仍可點擊 |

## 待辦

- [ ] **MVP** 已封存的 Project 停用 `New task`，並說明原因。
- [ ] **MVP** Project 的軟刪除要能從 Settings › Trash 還原（目前 Trash 只列 Task）。
- [ ] **MVP** 決定 spec 與實作的落差：spec §20.0 寫「Project 的刪除延後」，但實作已經提供 Delete。保留就要回寫 spec；不保留就移除按鈕。
- [ ] **MVP** CalendarEvent 可以選擇歸屬 Project（型別已有 `project_id`，EventDialog 還沒有欄位）。
- [ ] **MVP** 清單排序規則（例如 active 優先，再依目標結束日）。
- [ ] **後續** Milestone、ProjectMember、Team Task、角色權限（spec §3、§10.2–10.4）。
- [ ] **後續** 對其他成員可見的 Project 進度只計入 `scope = team` 的 Task（R-36）。
