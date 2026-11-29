# Press On 規格審查（2026-11-28）

> 審查對象：`docs/spec/press-on-product-spec.md`（v1 規格基線，最後整理日期 2026-11-28）
> 審查者：planner
> 本文件不修改原 spec；每條以「現況 → 問題 → 建議修改 → 是否需 CEO 決策」呈現。條目編號 `R-xx` 供計畫與架構文件引用。

## 0. 摘要：最優先處理的十項

| # | 條目 | 為何優先 | CEO 決策 |
| --- | --- | --- | --- |
| 1 | R-02 Guest 版與 Phase 1 定義衝突 | 這次要做的 Guest MVP 違反 §4、§15、§20 多條既定規則，需要正式例外條款 | 是 |
| 2 | R-03 領域邏輯放在哪個語言／執行環境 | Guest 版領域邏輯必然寫在 TypeScript；§15 規定在 FastAPI。決定後才知道 TS 程式碼是「參考實作」還是「正式實作」 | 是 |
| 3 | R-10 逾期的不重要 Task 會超越重要且緊急 Task | Priority v1 公式的實際行為可能違背要事理論 | 是 |
| 4 | R-04 `not_started` 不能直接 `completed` | 影響最常見的操作（勾選完成）與週期時間統計 | 是 |
| 5 | R-32 導覽中沒有 Task 清單的位置 | Guest MVP 需要一個管理全部 Task 的地方 | 是 |
| 6 | R-15 blocker 被取消後永久阻擋 | 依賴規則有死結 | 是 |
| 7 | R-21／R-22 全天截止日與全天事件的時區語意 | 存 UTC instant 會在換時區時位移一天；之後改資料模型成本高 | 是（R-21） |
| 8 | R-11／R-12 分數四捨五入與 tie-break 未定義到可跨語言重現 | §6.2 要求確定性，但目前規格寫不出兩套一致的實作 | 否 |
| 9 | R-27 `estimate_overrun` 觸發條件 | 未排滿估時也會被記成「估時不足」，污染 Analytics | 是 |
| 10 | R-18 推薦結果何時保存 | §6.2「演算法版本需隨推薦結果保存」沒說保存時機 | 是 |

---

## A. 文件結構與階段範圍

### R-01 章節編號、交叉引用與重複內容
- **現況**：導覽在 §9，Workshop 即時協作同時出現在 §8 與 §13.3（Presence 欄位、timeout 規則兩處都寫）。文件裡沒有名為「尚待技術定義」的章節；外部討論引用「第 7 節 Sidebar」「第 8 節尚待技術定義」，和目前版本對不上。
- **問題**：章節號會隨增刪漂移，plan／ADR 引用的節號很快就會失效；重複的 Presence 規則以後只改一處就會互相矛盾。
- **建議修改**：
  1. 把 §8 併入 §13（Workshop），§13.3 為唯一來源。
  2. 新增附錄「尚待技術定義」，集中列出本審查標為「需技術定義」的項目（狀態機細節、分數數值規則、時間語意），完成後移入正文。
  3. 各節加穩定錨點 ID（例如 `{#task-status}`），外部文件引用錨點而非節號。
- **CEO 決策**：否。

### R-02 Guest（免登入）版與 Phase 1 定義衝突
- **現況**：§20 Phase 1 是 Core Personal Scheduler，包含 Auth；§4「權限必須在伺服器端驗證」；§15.4「所有核心 mutation 經由 FastAPI」「Next.js 不得建立另一套 domain service」；§15.7「測試與開發都使用 MySQL」。
- **問題**：免登入、資料存瀏覽器的 Guest MVP 會逐條違反這些規則。沒有正式例外條款的話，後續 review 會一直卡在「這不符合 spec」。
- **建議修改**：在 §20 前新增「Phase 0：Guest Local Preview」，明確寫出：
  - **豁免**：伺服器端授權（單一裝置、單一 Account，沒有資料跨信任邊界）、FastAPI、MySQL、Auth、Outbox。
  - **仍須遵守**：UTC 儲存、軟刪除 30 天、Audit Log 事件寫入、樂觀鎖 `version`、不可變 ID、`algorithm_version`、TaskStatusHistory／QuadrantHistory／EstimateRevision 不可變。這樣日後遷移時歷史資料仍可用於 Analytics。
  - **限制**：Phase 0 不支援 Team、Project 實體、Workshop 協作、Messages、Analytics 畫面。
  - **退出條件**：Phase 1 上線時，Guest 資料可匯出並匯入正式 Account（見 R-42）。
- **CEO 決策**：是。

### R-03 領域邏輯的實作語言與位置
- **現況**：§15 由 FastAPI（Python）擁有全部領域規則；Next.js 不保存核心業務規則。
- **問題**：Guest 版的推薦排序、狀態機、衝突檢查只能在瀏覽器跑（TypeScript）。如果之後照 §15 改用 Python，同一套規則會有兩份實作，§6.2 的「相同輸入得到相同結果」很難跨語言保證。例如 Python `round()` 用銀行家捨入，JS 不是。
- **建議修改**：在 Phase 1 後端開工前決定其中一條：
  - **選項 A（維持 FastAPI）**：TS 領域套件定位為「前端與 Guest 用的參考實作」，Python 為正式實作；兩邊共用 JSON conformance fixtures（輸入 + 期望輸出），CI 兩邊都要跑過。
  - **選項 B（後端改 TypeScript／Node）**：`packages/domain` 與 `packages/application` 直接在伺服器重用，只換 storage adapter（MySQL）。單一實作、不會漂移，但要推翻 §15 的 FastAPI／SQLAlchemy／Celery 選型。
  - planner 建議：Guest 版照兩種選項都相容的方式寫（純函式領域套件 + conformance fixtures），CEO 在 Phase 1 計畫前拍板。若沒有強烈的 Python 理由（例如 Analytics 需要 Python 資料生態），選項 B 的長期維護成本較低。
- **CEO 決策**：是（可以延到 Phase 1 計畫前，但 Guest 版必須先建立 fixtures）。

## B. Task 狀態機與 `started_at`／`completed_at`

### R-04 `not_started` 不能直接進入 `completed`
- **現況**：§5.2 規定 `not_started` 只能進 `in_progress` 或 `cancelled`。
- **問題**：短小的 Task 常常是做完才記錄。強迫「開始→完成」兩步會讓使用者在同一秒按兩下，產生 `completed_at - started_at ≈ 0` 的假週期時間，拉低中位數。
- **建議修改**：允許 `not_started → completed`。此時 `started_at` 保持 `null`，TaskStatusHistory 記錄 `direct_completion: true`。中位週期時間與暫停占比排除這類 Task，另外顯示「未記錄開始即完成：N 筆」。
- **CEO 決策**：是。Guest MVP 預設照 spec（不允許），只要改轉換表與一組測試就能切換。

### R-05 重新開啟（reopen）的欄位語意不完整
- **現況**：completed 重開後回 `in_progress`，清除 `completed_at`，Audit Log 保留先前完成事件。
- **問題**：沒說 `started_at`、暫停累計、`realized_value_score`／`value_reviewed_at` 怎麼處理；完成到重開之間的空檔算不算週期時間也沒定義。
- **建議修改**：
  - `started_at` 保留（§5.2 已要求「不可因暫停而重設」，重開比照辦理）。
  - 暫停累計不變；新增 `reopen_count`（重開次數）。
  - 完成到重開的空檔包含在 `started_at → 最終 completed_at` 的週期時間內（符合 §5.1「反映停滯」的精神），不計入暫停時間。
  - `realized_value_score` 保留但標記為過期，下次完成時重新詢問；舊值保存在價值評估歷史。
- **CEO 決策**：是（價值分數部分）；其餘否。

### R-06 取消後恢復的「無法判定」情況
- **現況**：已取消的 Task 恢復時回到取消前的狀態；無法判定時回 `not_started`。
- **問題**：既然有不可變的 TaskStatusHistory，取消前狀態一定判定得出來，「無法判定」只會造成實作分歧。另外如果直接恢復成 `in_progress`，Task 會立刻拿到 `continuity_bonus`，但使用者其實沒有在做。
- **建議修改**：Task 上存 `status_before_cancel`。恢復規則：
  - 取消前是 `not_started` → 恢復為 `not_started`。
  - 取消前是 `in_progress` 或 `paused` → 恢復為 `paused`，要使用者主動恢復（和 §11.1 對 paused 的處理一致）。取消期間累加到暫停總時間，暫停次數 +1。
  - 刪除「無法判定時」這句。
- **CEO 決策**：是（「in_progress 恢復成 paused」是產品行為）。

### R-07 暫停累計的精確定義
- **現況**：「進入及離開時累計暫停次數與暫停時間」。
- **問題**：沒說次數在哪個時點加、從 `paused` 直接 `completed`／`cancelled` 時暫停時間怎麼結算。
- **建議修改**：Task 新增三個欄位：`pause_count`（進入 `paused` 時 +1）、`paused_total_ms`（離開 `paused`，不論去哪個狀態，都把 `now - paused_since` 加進去）、`paused_since`（目前這次暫停的開始時間；不在暫停時為 `null`）。
- **CEO 決策**：否。

### R-08 轉換表要完整列舉
- **現況**：規則以文字描述。
- **問題**：沒說同狀態轉換（`in_progress → in_progress`）、`completed → cancelled`、封存／刪除中的 Task 能不能改狀態。
- **建議修改**：以矩陣定義（✓ 允許，— 禁止）：

  | from \ to | not_started | in_progress | paused | completed | cancelled |
  | --- | --- | --- | --- | --- | --- |
  | not_started | — | ✓ | — | —（見 R-04） | ✓ |
  | in_progress | — | — | ✓ | ✓ | ✓ |
  | paused | — | ✓ | — | ✓ | ✓ |
  | completed | — | ✓（reopen） | — | — | — |
  | cancelled | ✓（restore，見 R-06） | — | ✓（restore） | — | — |

  - 同狀態轉換回傳 `INVALID_TRANSITION`，不寫 history。
  - `archived_at` 或 `deleted_at` 有值時禁止任何狀態轉換（`TASK_NOT_MUTABLE`）。
  - `completed → cancelled` 禁止，要先 reopen。
- **CEO 決策**：否。

### R-09 `archived` 同時被當成狀態與生命週期欄位
- **現況**：§4 說 Project／Task／Board／Schedule 支援 `active`／`archived`；Task status enum 沒有 archived，但有 `archived_at`；Project status enum 有 `archived`，同時也有 `archived_at`。
- **問題**：Project 封存後原本的狀態（paused／completed）會遺失，解除封存不知道要回到哪個狀態；Task 和 Project 的作法也不一致。
- **建議修改**：所有實體一律用 `archived_at` 表示封存，它和業務狀態互相獨立。Project status 拿掉 `archived`，§4 的「active／archived」改稱「生命週期」。
- **CEO 決策**：是（Project 狀態 enum 的變更）。

## C. 推薦排序（Eligibility + Priority Score v1）

### R-10 逾期的不重要 Task 會超越重要 Task
- **現況**：`priority = quadrant_base + deadline_pressure(≤40) + overdue_pressure(≤30) + continuity(5)`，壓力分數和象限無關。
- **問題**：實際算出來：
  - 「不重要且不緊急」逾期 4 天：10 + 40 + 12 = **62**，高於沒有期限的「重要且緊急」**60**。
  - 「不重要但緊急」剛逾期：25 + 40 = **65**，同樣超過 60。
  - 「不重要但緊急」逾期 10 天以上：25 + 70 = **95**，超過「重要且緊急」並在 2 天內到期的 60 + 20.41 = 80.41。
  §6.2 只要求「期限逼近時，重要但不緊急可以超越重要且緊急」，沒有要求不重要的 Task 因逾期而登頂。對逾期的 Q4，比較合理的處理是提示「取消或重新安排」，而不是推薦優先做。
- **建議修改**（擇一，並建立 `priority-v2`）：
  - **選項 A（重要性係數）**：重要 Task 的壓力乘 1.0、不重要 Task 乘 0.5。這樣 Q4 最高 45、Q3 最高 60，不會超過沒有期限的 Q1；Q2 跨越 Q1 的行為不變。
  - **選項 B（維持 v1）**：接受現行行為，在 Overview 把「逾期的不重要 Task」額外標示「建議重新評估」。
  - planner 建議選項 A。Guest MVP 先照 spec 實作 `priority-v1`，因為 spec 是基線，而且改公式本來就必須開新版本。fixtures 會包含上面這幾個案例，方便 CEO 判斷。
- **CEO 決策**：是。

### R-11 四捨五入與跨語言確定性
- **現況**：結果四捨五入到小數點後兩位。
- **問題**：沒定義捨入方式（half-up、half-even）、排序要用捨入前還是捨入後的值、浮點誤差怎麼處理。JS `Math.round` 和 Python `round` 對 .5 的結果不同。
- **建議修改**：
  - 定義 `round2(x) = sign(x) × floor(|x| × 100 + 0.5 + 1e-9) / 100`（遠離零捨入，加 epsilon 吸收浮點誤差）。
  - **排序與 tie-break 一律用捨入後的值**；捨入後相同就進入 tie-break。
  - 演算法附 conformance fixtures（JSON），每個實作都必須通過。
- **CEO 決策**：否。

### R-12 tie-break 的 null 與 ID 排序
- **現況**：依 `due_at` 較早、`available_from` 較早、`created_at` 較早、Task ID 字典序排序。
- **問題**：`due_at`／`available_from` 為 null 時排在哪裡沒定義；「字典序」會因 locale-aware 比較而有差異；ID 格式也沒定義。
- **建議修改**：`due_at` 為 null 排最後；`available_from` 為 null 視為「一直可開始」，排最前；ID 用**位元組／code unit 順序**比較（不可用 `localeCompare`）；ID 採 UUIDv7（見 R-33）。
- **CEO 決策**：否。

### R-13 `remaining_hours` 與邊界
- **現況**：公式以小時計，沒定義精度。
- **問題**：整數小時還是小數小時？`due_at == calculated_at` 時算逾期嗎？
- **建議修改**：`remaining_hours = (due_at − calculated_at) / 3,600,000`，用毫秒差算出的小數。`remaining_hours ≥ 168` → 0；`0 ≤ remaining_hours < 168` → 用公式（等於 0 時壓力為 40，還不算逾期）；`< 0` → 逾期，`overdue_hours = −remaining_hours`。
- **CEO 決策**：否。

### R-14 「無法配合當前排程限制」只出現在 §6.2
- **現況**：§6.2 的 Eligibility 例子包含「無法配合當前排程限制」；§11.1 的六條規則沒有這條。
- **問題**：兩處不一致；而且「排程限制」要怎麼判斷沒有定義（例如距離下一個會議只剩 20 分鐘，能不能推薦 60 分鐘的 Task？）。
- **建議修改**：v1 從 Eligibility 移除這條，以 §11.1 為準。改成資訊性標示：如果 `calculated_at` 落在 busy CalendarEvent 內，Overview 顯示「你現在在〈事件〉中」，不影響排序。
- **CEO 決策**：是（小）。

### R-15 blocker 被取消或刪除後永久阻擋
- **現況**：finish-to-start，blocker「完成」後才可執行。
- **問題**：blocker 被取消或軟刪除後，依賴它的 Task 永遠無法進入 Eligibility，而且使用者看不出原因。
- **建議修改**：已取消或軟刪除的 blocker 不再阻擋，但依賴它的 Task 顯示提醒「前置 Task 已取消，請確認是否仍可執行」。
- **CEO 決策**：是。

### R-16 「現在」已有 ScheduledBlock 時，推薦與排程可能互相矛盾
- **現況**：推薦分數不看 ScheduledBlock。
- **問題**：使用者排了 14:00–15:00 做 A，Overview 卻推薦 B，兩個畫面給出不同答案。
- **建議修改**：v1 分數不變（維持 §11.3 的可解釋性），但 Overview 分兩區：「依排程，現在是〈A〉」與「推薦排序」，並列呈現；若兩者不同，提示使用者可以照計畫或改做推薦項目。
- **CEO 決策**：是。

### R-17 被排除的 Task 在 Overview 消失
- **現況**：paused、缺估時、未到可開始時間的 Task 不進入排序。
- **問題**：逾期又暫停的 Task 不會出現在「現在做什麼」，使用者可能完全忘了它。
- **建議修改**：Overview 新增「需要處理」區，列出被排除且使用者可以處理的 Task 與原因代碼（補估時、恢復暫停、前置未完成、尚未開始時間）。
- **CEO 決策**：否（屬 UI，但要寫進 spec 驗收）。

### R-18 推薦結果何時保存
- **現況**：「演算法版本需隨推薦結果保存」。
- **問題**：每次打開 Overview、每分鐘重新計算都存，資料量大而且沒有意義；完全不存又不符合 spec。
- **建議修改**：v1 只在使用者**依推薦採取行動**（從推薦卡片按「開始」）時存一筆 `RecommendationSnapshot`，內容為 `calculated_at`、`algorithm_version`、被採用的 Task、名次、分數組成、當時前 5 名。其他時候只在回應中帶 `algorithm_version`。
- **CEO 決策**：是。

### R-19 象限升級提示的觸發條件未定義
- **現況**：§6.3 只說「期限逼近時詢問使用者」。
- **問題**：沒有門檻、頻率與「略過」的處理。
- **建議修改**：`important_not_urgent` 或 `not_important_not_urgent` 且 `0 ≤ remaining_hours ≤ 48` 時，提示升級為同重要性的「緊急」象限。每筆 Task 每個 `due_at` 只提示一次；略過也記錄（作為 Analytics 訊號）。門檻放在 `quadrant-prompt-v1`。
- **CEO 決策**：是（門檻數值）。

### R-20 建立 Task 時象限是否必填
- **現況**：「建立 Task 時由使用者直接選擇」。
- **問題**：快速記下一件事時，被迫先想象限會增加摩擦；估時已經是「可空、進入推薦前必填」的作法，兩者規則不一致。
- **建議修改**：象限比照估時：可空；為空時排除，原因代碼 `missing_quadrant`；系統仍不代為指定。
- **CEO 決策**：是。Guest MVP 預設照 spec（必填）。

## D. 時間與時區

### R-21 只有日期的截止日
- **現況**：`due_at` 是時間點（UTC）。
- **問題**：多數截止日只有日期（「週五前」）。用 UTC instant 存「某天」時，必須決定是當地的哪一刻；換時區後語意會跑掉。
- **建議修改**：新增 `due_is_all_day: boolean`。全天截止日的 `due_at` = 建立時 Account 時區**該日隔天 00:00**（不含），比較條件為「`completed_at < due_at` 即準時」。換時區不回寫既有 Task，但 Settings 變更時區時提示這件事。
- **CEO 決策**：是（「全天截止」的產品語意）。

### R-22 全天 CalendarEvent 用 UTC instant 儲存
- **現況**：CalendarEvent 有 `starts_at`、`ends_at`、`all_day`。
- **問題**：「12/25 休假」存成台北時間的 UTC 範圍，出差到東京時會顯示成跨兩天。
- **建議修改**：全天事件另存 `start_date`／`end_date`（本地日期，end 不含）當作事實來源；`starts_at`／`ends_at` 用目前 Account 時區即時推導，供衝突計算使用。
- **CEO 決策**：否。

### R-23 缺少「週起始日」設定
- **現況**：Account 有 `timezone`、`locale`。
- **問題**：Schedule 週視圖和 §7.9 週粒度時間桶都需要週起始日；台灣日曆常見週日起始，ISO 是週一。
- **建議修改**：Account 新增 `week_starts_on`（`1`=週一 … `7`=週日），預設依 locale；週界線以 Account 時區計算。
- **CEO 決策**：是（預設值）。

### R-24 夏令時間的不存在／重複時間
- **現況**：沒有定義。
- **問題**：使用者在 DST 跳時區輸入 02:30，或在重複的 01:30 輸入。
- **建議修改**：採 RFC 5545／Temporal `compatible` 規則：不存在的時間往後推，重複的時間取較早那次；UI 顯示實際存下的時間。
- **CEO 決策**：否。

### R-25 Account 時區變更對歷史時間桶的影響
- **現況**：「月份與週界線以 Account 時區計算」。
- **問題**：時區變更後，已結束的時間桶要不要重算？
- **建議修改**：每個 `AnalyticsMetricBucket` 記錄計算時用的 `timezone`；已結束的 bucket 不因時區變更自動重算，未結束的 bucket 用新時區。
- **CEO 決策**：否。

## E. Schedule

### R-26 欄位清單和規則不一致
- **現況**：§16 要求 ScheduledBlock、CalendarEvent 更新時帶 `version`，但 §5.4、§10.7 的欄位清單沒有 `version`；§4 要求 Schedule 項目支援封存，CalendarEvent 卻沒有 `archived_at`；ScheduledBlock 沒有 `deleted_at`。
- **建議修改**：兩者都補上 `version`；CalendarEvent 補 `archived_at`；ScheduledBlock 用 `status=cancelled` 取代刪除，並在 spec 明說「ScheduledBlock 不做軟刪除」。
- **CEO 決策**：否。

### R-27 `estimate_overrun` 觸發條件
- **現況**：「已排定的預計工作區塊全部結束而 Task 仍未完成」就記一次。
- **問題**：
  1. 只排了估時的一半，排完當然做不完，這是「排程不足」而不是「估時不足」，卻會被記成 overrun。
  2. 觸發需要時鐘（區塊結束的那一刻），規格沒說由誰、在何時偵測。
  3. 之後再加區塊、再次全部結束時要不要再記一次？
- **建議修改**：條件改為「所有 `planned` 區塊的 `ends_at ≤ now`，Task 不是 completed／cancelled，**且已排定分鐘數 ≥ 目前估時**」。每組區塊只記一次，新增區塊後重新啟用。事件同時記錄 `scheduled_minutes` 與 `estimate_minutes`。偵測時機：伺服器版由背景工作負責；Guest 版在 App 開啟與每次重新計算推薦時懶式偵測。
- **CEO 決策**：是（第 1 點會改變指標的意義）。

### R-28 Task 取消或刪除時的 ScheduledBlock
- **現況**：只規定 Task 完成時對未來區塊提出取消建議。
- **建議修改**：Task 取消時同樣提出建議；Task 軟刪除時，其區塊在 Schedule 隱藏（不改狀態），還原 Task 時一起恢復顯示。完成當下正在進行中的區塊（`starts_at < completed_at < ends_at`）不在建議範圍內。
- **CEO 決策**：否。

### R-29 全天事件與 busy／free
- **現況**：「排程計算可用時間時必須避開 Calendar Event」。
- **問題**：「休假」要避開，「同事生日」不需要；全天事件是否算占用時間沒有定義。
- **建議修改**：CalendarEvent 新增 `is_busy`，預設 `true`；`is_busy=false` 的事件不觸發衝突。
- **CEO 決策**：是。

### R-30 自動重排引擎（§5.3）是否屬於 Phase 1
- **現況**：§5.3 描述完整的調整方案；§20 Phase 1 沒有明確列入。
- **問題**：重排引擎是獨立且複雜的子系統（方案產生、版本、接受／拒絕紀錄）。
- **建議修改**：明確移到 Phase 1 之後；Phase 1 只做衝突偵測與確認。
- **CEO 決策**：是。

### R-31 能不能建立過去時間的 ScheduledBlock
- **現況**：沒有規定。
- **問題**：事後補排會讓「排程充足率」「改期率」失真（使用者可能把它當工時紀錄）。
- **建議修改**：v1 禁止建立 `ends_at ≤ now` 的區塊（錯誤碼 `BLOCK_IN_PAST`）；既有區塊可以修改。
- **CEO 決策**：是。

### R-32 導覽中沒有「全部 Task」的位置
- **現況**：§9 Sidebar 有 Overview、Project、Schedule…，沒有 Tasks。
- **問題**：使用者要在哪裡瀏覽、篩選、編輯全部 Task（包含沒排程、已完成、已取消的）？
- **建議修改**：
  - **選項 A**：Overview 內分「現在」與「全部 Task」兩個分頁。
  - **選項 B**：新增 Tasks 一級導覽，放在 Schedule 之後。
  - planner 建議選項 A，Guest MVP 依此實作，不改變 §9 導覽。
- **CEO 決策**：是。

## F. 通用資料規則

### R-33 ID 格式
- **現況**：「不可變唯一 ID」。
- **建議修改**：採 UUIDv7。時間有序，tie-break 的字典序和建立順序一致；用戶端可以自行產生，方便 Guest 離線使用與 Idempotency-Key。
- **CEO 決策**：否。

### R-34 Audit Log、History 表與 Analytics 所需的事件
- **現況**：§4 列出要寫 Audit Log 的變更；§10.6 另有 TaskStatusHistory 等表；§7.7 的改期率、衝突建立率需要 ScheduledBlock 的時間修改紀錄與「建立時有衝突」的標記。
- **問題**：兩種歷史紀錄的關係沒有定義（重複寫？誰是事實來源？）；ScheduledBlock 的時間變更不在 Audit Log 清單中，算不出改期率。
- **建議修改**：
  - History 表是型別化的領域歷史，供 Analytics 使用；Audit Log 是通用稽核紀錄。兩者在**同一個 transaction** 寫入。
  - Audit 清單補上「ScheduledBlock 時間變更／取消」「CalendarEvent 刪除／還原」。
  - ScheduledBlock 新增 `created_with_conflict: boolean`。
- **CEO 決策**：否。

### R-35 軟刪除清除與連帶規則
- **現況**：「保留 30 天後才**可**永久清除」。
- **問題**：誰清除、自動還是手動？刪除 Task 時，ScheduledBlock、依賴、估時版本如何處理？
- **建議修改**：每天自動清除超過 30 天的資料；永久清除寫 Audit Log（只記 ID 與類型）。刪除 Task 不連動刪除子紀錄（區塊隱藏，見 R-28；history 保留到永久清除時一起清除）。
- **CEO 決策**：否。

### R-36 關聯 Project 的 Individual Task 是否計入 Project 進度
- **現況**：Individual 內容可以關聯 Project，但只有建立者可見；Project 進度在沒有 Milestone 時用 Project Task 完成比例。
- **問題**：如果計入，其他成員會從進度變化推知私人 Task 的存在。
- **建議修改**：Project 與 Milestone 進度只計入 `scope=team` 的 Task。
- **CEO 決策**：是。

### R-37 估時修改原因
- **現況**：TaskEstimateRevision 要記錄「修改原因」。
- **問題**：自由文字無法統計，必填也會增加摩擦。
- **建議修改**：`reason` 為 enum：`initial`、`overrun_followup`、`rescope`、`correction`、`other`，另有選填 `note`。首次估時自動填 `initial`。
- **CEO 決策**：否。

## G. Analytics 口徑

### R-38 Due Cohort 包含尚未到期的 Task
- **現況**：`due_at` 落在分析期間內即納入 Due Cohort。
- **問題**：分析「本月」時，月底才到期的 Task 還沒有結果，卻被算進分母，準時完成率會被低估。
- **建議修改**：評估時間 = `min(period_end, now)`；Due Cohort 只納入 `due_at ≤ 評估時間` 的 Task。
- **CEO 決策**：否。

### R-39 取消率的分母
- **現況**：「同期有結果的 Task 數」。
- **建議修改**：明確定義為「期間內 completed 或 cancelled 的 assignee Task 數」（依結果事件時間判定）。
- **CEO 決策**：否。

### R-40 重新開啟率的資料來源
- **現況**：Completed Cohort 中完成後曾重新開啟的 Task。
- **問題**：重開會清除 `completed_at`，所以「完成→重開後還沒再完成」的 Task 不在 Completed Cohort 裡，分子永遠抓不到。
- **建議修改**：改用 TaskStatusHistory 的完成事件：分母 = 期間內的完成事件數，分子 = 其中之後被重開的事件數。
- **CEO 決策**：否。

### R-41 「最後一個原定 ScheduledBlock」
- **現況**：排程充足率用「最後一個原定 ScheduledBlock 結束前完成」。
- **問題**：「原定」是指改期前的時間，還是目前的 planned 區塊？
- **建議修改**：定義為 Task 完成時仍是 `planned` 的區塊中，`ends_at` 最晚的那一個（用目前時間，不用改期前的時間）。
- **CEO 決策**：否。

## H. Guest 版相關的新增規則

### R-42 Guest 資料保存與日後遷移
- **現況**：spec 沒有 Guest 概念；§17 要求使用者可以匯出資料。
- **問題**：瀏覽器清除資料或換裝置，Guest 資料就會遺失；之後註冊時，Guest 資料要不要帶進正式 Account？
- **建議修改**：Guest 版提供 JSON 匯出（含 schema 版本）；Phase 1 提供「匯入 Guest 資料到 Account」。匯入時重新指派 `created_by`／`assignee`，保留原 ID 與時間戳，並寫入 Audit Log。Guest 版 UI 明確標示「資料只存在這台裝置的瀏覽器」。
- **CEO 決策**：是（是否承諾遷移、Guest 版是否也提供匯入）。

### R-43 介面語言
- **現況**：Account 有 `locale`，但 spec 沒說支援哪些語言。
- **建議修改**：v1 只支援 zh-TW；文案集中在字串表，元件內不寫死文字。日期格式依 locale。
- **CEO 決策**：是。
