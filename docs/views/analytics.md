# Analytics

> 路由：`/analytics`。
> 程式：`src/views/analytics.tsx`、`src/components/analytics/Metric.tsx`、`src/server/algorithms/analytics.ts`（`summarize`、`MIN_FINISHED = 5`）。
> 依據：spec §7、§12。狀態記號同 [README](./README.md)。

## 目的

用使用者自己的歷史紀錄，回答「我的工作進行得怎麼樣」。資料只有本人看得到（spec §3.6）；PageHeader 的 meta 寫 "Only you can see this."。

spec §20.0 原本把 Analytics 列為 Phase 0 的佔位頁；實作已經提供最小版本，計算全部來自 Task 欄位與 Audit Log。

## 功能

| 功能 | 規則 | 狀態記號 |
| --- | --- | --- |
| 期間 | 分段控制 `7 days｜30 days｜90 days`（預設 30） | ✅ |
| 資料不足提示 | 期間內完成或取消的 Task 少於 5 筆時，比率顯示 `—` 並提示 "Rates need at least 5 finished tasks…" | ✅ |
| Completed | 完成數，附註取消數 | ✅ |
| Completion rate | 完成 ÷（完成＋取消） | ✅ |
| Median cycle time | 從開始到完成的中位數，包含暫停（小於 48 小時用 h，否則用 d） | ✅ |
| Escalations | 「重要但不緊急」後來改成「重要且緊急」的次數（來自 `task.quadrant_changed` audit） | ✅ |
| Quadrant mix | 完成的 Task 在四個象限的分布 | ✅ |
| Value calibration | 已評分 Task 的實際價值與預期價值平均差距 | ✅ |
| 載入、錯誤 | Spinner；"Couldn't load analytics." | ◐ 同 Overview：骨架與 Reload |

## 待辦

- [ ] **MVP** 期間寫入 URL（`?window=30`），讓頁面可以分享與重新整理。
- [ ] **MVP** 回寫 spec §20.0：Analytics 已經不是佔位頁，記錄目前提供的指標與計算口徑。
- [ ] **後續** 執行可靠度、排程估算可靠度、排程穩定性（spec §7.4、§7.5、§7.7）：需要 EstimateRevision 與區塊改期歷史。
- [ ] **後續** 時間序列與折線圖（spec §7.9，MetricBucket）。
- [ ] **後續** 規則式結論文字（spec §7.10、§12 的門檻）。
- [ ] **後續** Team 環境下的私人歸因與隔離（spec §7.2、§3.6）。
