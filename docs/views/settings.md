# Settings

> 路由：`/settings`（Sidebar 底部；左下的 Account 區塊也會連到這裡）。
> 程式：`src/views/settings.tsx`、`src/components/settings/ClearDataDialog.tsx`。
> 依據：spec §20.0（清除本機資料、匯出）、gate-0 §10.1。狀態記號同 [README](./README.md)。

## 目的

管理 Guest 身分與本機資料：個人資料、時區、垃圾桶、匯出與清除。

## 版面

一欄一個區塊：左側 260px 放標題與說明，右側最寬 560px 放內容，區塊之間用 hairline 分隔。

## 功能

| 區塊 | 規則 | 狀態記號 |
| --- | --- | --- |
| Profile | 說明 "You're using Press On as a guest…"；Display name、Time zone（`Intl.supportedValuesOf('timeZone')`）、Week starts on（Monday／Sunday）；有變更才能按 `Save changes`；版本衝突時在欄位下方顯示錯誤 | ✅ |
| 時區變更提示 | 規格：變更後提示「已設定的全天截止日不會自動調整」 | ☐ |
| Trash | 列出軟刪除的 Task，顯示刪除時間與 `Restore`；30 天後由 `purgeExpired` 永久清除 | ◐ 只列 Task；缺 Event 與 Project，也沒有顯示剩餘天數 |
| Your data | `Export JSON` 下載 `press-on-export-YYYY-MM-DD.json`（`schema_version: 1`） | ✅ |
| Clear local data | `ClearDataDialog`：建議先匯出，確認後永久清除整個 IndexedDB，不寫 audit（spec §20.0 豁免） | ✅ |
| 常駐提示 | 規格：頁首提示「資料只存在這台裝置的瀏覽器，請定期匯出」 | ◐ 目前寫在 Profile 區塊的說明 |

## 待辦

- [ ] **MVP** Trash 加入 CalendarEvent 與 Project（需要 `restoreEvent`、`restoreProject`），每筆顯示類型與剩餘天數。
- [ ] **MVP** `purgeExpired` 也要清除超過 30 天的 CalendarEvent（目前只清 Task 與 Project）。
- [ ] **MVP** 變更時區後提示全天截止日不會自動調整。
- [ ] **MVP** 確認匯出內容：spec 要求的歷史（TaskStatusHistory、QuadrantHistory、EstimateRevision、RecommendationSnapshot）都要包含在匯出檔裡。目前 `exportData` 沒有輸出 `statusChanges` 與 `snapshots`。
- [ ] **後續** Phase 1：「匯入 Guest 資料到正式 Account」（`schema_version = 1`，保留原 ID 與時間戳）。
- [ ] **後續** 登入、Email、頭像、Account 刪除（spec §10.1、§17）。
