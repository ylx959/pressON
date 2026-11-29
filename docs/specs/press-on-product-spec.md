# Press On 產品與技術規格 v1

> 狀態：v1 規格基線。最後整理日期：2026-11-29。本文件定義產品規則與技術邊界。Phase 0（Guest MVP，§20.0）已實作，各頁面的實作狀態與待辦見 `docs/views/`；現行程式架構見 `docs/architecture/architecture.md`。

現階段優先定義產品規則、資料模型、權限、外部整合與系統架構。UI、視覺風格與詳細頁面呈現延後討論。

## 1. 產品願景

Press On 是從日常排程延伸到完整專案及團隊協作的長期管理系統。它結合要事理論，協助使用者理解「現在最值得做什麼」，並長期分析完成度、執行效率與工作價值。

產品支援私人工作與團隊協作，長期範圍包含：

- **Overview**：統整目前最重要的事項、近期進度與需要注意的變化。
- **Project**：建立專案，管理從開始、推進到結束的進度。
- **Schedule**：以行事曆方式管理每日任務與事件。
- **Workshop**：類似 Miro 的私人或團隊協作 Board。
- **Messages**：根據專案內容產生並傳送訊息或 Email 給工作夥伴。
- **Analytics**：分析完成度、效率及任務／專案的長期價值。

第一階段的核心問題是：根據使用者設定的四象限與任務時程，協助使用者判斷現在最應優先處理的事情。

## 2. 平台與基礎設施

### 2.1 第一版平台

- 第一版採 Web App first，以瀏覽器為正式使用介面。
- 原生手機與桌面 App 不在第一版範圍。

### 2.2 本地優先與未來 Managed Services

- 現階段以本地開發環境為規格基線，不要求先選定正式部署供應商。
- 未來部署時可使用第三方 Managed Services 處理代管資料庫、檔案儲存、Email 投遞與即時協作。
- Press On 自行擁有並實作 Task、四象限、推薦排序、Project、Schedule、Workshop、Messages 與 Analytics 等核心領域邏輯。
- 外部服務需透過 Adapter／Service Interface 接入；核心領域模型不得直接依賴特定供應商資料結構。
- 供應商選型需評估安全性、資料匯出、區域可用性、費用、限制與鎖定風險。

## 3. Account、內容範圍與權限

### 3.1 統一內容空間

- 系統不切換多個 Workspace。
- 私人與團隊內容出現在同一套導覽與清單中，並可依 `Individual`／`Team` 篩選。
- `Individual`／`Team` 是內容範圍與權限分類，不是兩套應用程式空間。

### 3.2 Project 成員繼承

- Project 是 Team 內容的主要權限邊界。
- `Team` Task、Calendar Event、Workshop Board 及其他專案內容沿用所屬 Project 成員名單。
- 第一版不為每個子項目維護獨立協作者名單。
- 共同編輯時顯示成員建立 Account 時設定的名稱；名稱變更後顯示最新值，資料關聯仍使用不可變 Account ID。

### 3.3 Project 角色

| 角色 | 基本權限 |
| --- | --- |
| `Owner` | 管理專案設定、成員與角色，並可建立、查看及編輯專案內容。 |
| `Editor` | 建立、查看及編輯專案內容，但不可管理 Owner。 |
| `Viewer` | 查看專案內容並留言，但不可修改原始內容。 |

- 每個 Project 至少有一位 Owner；最後一位 Owner 離開前必須移交權限。
- 只有 Owner 可以封存或刪除 Project。

### 3.4 內容歸屬

- `Team` 內容必須隸屬 Project，並繼承其成員及角色。
- `Individual` 內容可獨立存在，也可關聯 Project；即使關聯 Project 仍只有建立者可見。
- `Individual` 改為 `Team` 前，系統必須顯示將取得存取權的成員範圍並要求確認。
- `Team` 改為 `Individual` 僅限 Owner 或建立者，且不可破壞其他團隊內容的必要參照。

### 3.5 Team Task 指派

- 每筆 Team Task 最多有一位主要 `assignee_account_id`，負責完成結果。
- Team Task 可有零至多位 `collaborators`，協助執行但不取代主要 assignee 的責任歸屬。
- assignee 與 collaborators 都必須是所屬 Project 的有效成員。
- 成員被移出 Project 前，系統需列出其尚未完成的指派 Task，要求 Owner 重新指派或取消指派。
- ScheduledBlock 屬於特定 Account 的個人 Schedule；其他成員不會因為是 collaborator 而自動取得相同排程區塊。

### 3.6 個人 Analytics 隱私

- 效率、估時準確度、暫停模式、象限轉換及個人工作習慣分析只對該 Account 本人可見。
- Project Owner、Editor、Viewer 及其他團隊成員不得查看另一位成員的個人 Analytics。
- Team Task 可共享狀態、期限、assignee、collaborators 與 Project 進度等協作必要資料，但不共享系統對成員能力、效率或 Project Management 表現的判斷。
- 第一版不建立跨 Account 的績效排名、個人比較或主管儀表板。
- Project 層級可以呈現任務完成比例、里程碑狀態與逾期項目等營運進度，但不得反推出或揭露個人成效指標。

## 4. 通用資料規則

- 主要資料使用不可變唯一 ID，至少記錄 `created_at`、`updated_at`、`created_by` 與目前狀態。
- 伺服器與資料庫以 UTC 儲存時間，依 Account 時區顯示；預設偵測瀏覽器時區，可在 Settings 修改。
- Project、Task、Board 與 Schedule 項目支援 `active`／`archived`；封存資料仍可查詢並納入歷史分析。
- 一般刪除採可復原軟刪除，保留 30 天後才可永久清除。
- 角色、成員、內容範圍、象限、狀態、刪除與還原變更均寫入 Audit Log。
- Audit Log 記錄事件類型、操作者 Account ID、目標類型與 ID、時間及關鍵前後值。
- 權限必須在伺服器端驗證；前端隱藏操作不能取代授權檢查。
- 成員被移出 Project 後立即失去 Team 內容存取權，歷史操作仍保留。
- 一般更新採版本檢查避免舊資料覆蓋新資料；Workshop 另行定義高頻同步模型。

## 5. Schedule 核心資料

Schedule 使用兩種資料：

| 類型 | 用途 | 四象限 | 完成狀態 | 完成率分析 | 占用時間 |
| --- | --- | --- | --- | --- | --- |
| `Task` | 需要執行並完成的工作 | 有 | 有 | 納入 | 排入後占用 |
| `CalendarEvent` | 會議、航班、休假等固定時段 | 無 | 無 | 不納入 | 占用 |

- Task 排入 Schedule 後仍是同一筆 Task，不建立重複資料。
- Calendar Event 不要求四象限，也不以完成／未完成衡量。
- 排程計算可用時間時，必須避開 Calendar Event。
- 兩者都遵循 `Individual`／`Team` 及 Project 權限規則。

### 5.1 Task 時間衡量

- 第一版不追蹤實際投入工時，不建立 Work Session 或計時器。
- Task 可在未填預估時間時建立及保存。
- Task 要進入推薦引擎或排入 Schedule 前，必須設定正整數 `estimated_duration_minutes`。
- `estimated_duration_minutes` 只表示排程所需的預估長度，不代表或累計實際投入工時。
- 大型 Task 可以拆成多個 `ScheduledBlock`；所有區塊仍指向同一筆 Task，不建立子任務或實際工時紀錄。
- `ScheduledBlock` 只表示計畫工作的時間範圍。其總長度可以等於或超過目前估時，但不得被稱為實際投入時間。
- Task 的實際歷時使用 `started_at` 到 `completed_at` 的經過時間計算。
- `started_at` 在 Task 首次進入進行中狀態時記錄；`completed_at` 在 Task 完成時記錄。
- Analytics 使用此經過時間分析任務從開始到完成所需的週期時間，不把它表述為使用者實際工作的總時數。
- Task 暫停期間仍計入開始到完成的週期時間，因為它反映工作在系統中停滯的時間。
- 系統另外記錄暫停次數與暫停總時間，供 Analytics 解釋週期時間，不將其誤認為實際工作時間。

### 5.1.1 估時版本與規劃可靠度

- 每次新增或修改估時都建立不可變的 `TaskEstimateRevision`，至少記錄 Task ID、估計分鐘數、估計者 Account ID、建立時間與修改原因。
- Task 保存目前有效估時，但不得覆寫或刪除先前版本。
- 當已排定的預計工作區塊全部結束而 Task 仍未完成，系統記錄一次 `estimate_overrun`。
- 發生 overrun 後，系統詢問使用者是否更新剩餘估時並重新排程；新估時建立新的 revision。
- Analytics 顯示估時不足率、平均追加估時比例、首次估時到最終估時的偏差，以及估時準確度隨時間的趨勢。
- Team Task 的估時分析需區分 `estimated_by` 與 Task 執行／負責成員，避免把估計者的規劃偏差錯誤歸因給執行者。
- 前述估時分析只寫入並顯示於相關 Account 本人的私人 Analytics，不提供給其他 Project 成員查看。
- 估時結果應表述為「估時準確度」或「規劃可靠度」，不得只用單一事件判定使用者能力；長期重複偏差可顯示為 Project Management 風險訊號。
- `started_at` 到 `completed_at` 的週期時間包含暫停與等待，因此不得直接當成實際工時與估時相除。

### 5.2 Task 狀態

Task 第一版使用以下狀態：

- `not_started`：尚未開始，不設定 `started_at`。
- `in_progress`：進行中；第一次進入此狀態時設定不可因暫停而重設的 `started_at`。
- `paused`：已開始但暫停；進入及離開時累計暫停次數與暫停時間。
- `completed`：完成；進入時設定 `completed_at`。
- `cancelled`：取消，不計入已完成數，但納入取消率分析。

狀態轉換規則：

- `not_started` 可進入 `in_progress` 或 `cancelled`。
- `in_progress` 可進入 `paused`、`completed` 或 `cancelled`。
- `paused` 可回到 `in_progress`，或進入 `completed`／`cancelled`。
- 已完成 Task 若重新開啟，回到 `in_progress`，清除原本 `completed_at`，但在 Audit Log 保留先前完成事件及時間。
- 已取消 Task 若恢復，回到取消前的狀態；無法判定時回到 `not_started`。

### 5.3 排程調整權限

- 任務延期、插入緊急事項或 Calendar Event 造成衝突時，排程引擎可以重新計算並提出完整調整方案。
- 系統不得在未取得使用者確認時移動、縮短或刪除既有 Schedule 安排。
- 調整方案需清楚列出會被移動的項目、原時間、新時間及調整原因。
- 使用者可以整批接受方案，也可以拒絕後自行修改；部分接受的互動方式延後至 UI 階段定義。
- 系統記錄建議版本、產生原因、接受／拒絕結果與套用時間，供日後評估推薦品質。

### 5.4 ScheduledBlock

使用者可在 Schedule 建立「今天幾點到幾點執行哪個 Task」的排程區塊。

`ScheduledBlock` 至少包含：

- `id`
- `task_id`
- `scheduled_for_account_id`
- `starts_at`
- `ends_at`
- `created_by`
- `created_at`
- `updated_at`
- `status`（`planned`／`cancelled`）

行為規則：

- 建立時選擇日期、開始時間、結束時間與一筆尚未完成的 Task。
- `ends_at` 必須晚於 `starts_at`，並使用 Account 時區輸入、UTC 儲存。
- 同一 Task 可建立多個 ScheduledBlock；區塊時間總和不代表實際投入工時。
- Schedule 顯示 Task 的目前估時、已排定分鐘數與尚未排定分鐘數。
- 排定時間少於估時時，Task 保留未排定時間；超過估時時允許保存，但需提示使用者確認。
- 與既有 Calendar Event 或 ScheduledBlock 重疊時，系統顯示衝突內容並要求確認，不可靜默覆蓋。
- 修改或取消 ScheduledBlock 不改變 Task 的 `started_at`、`completed_at` 或完成狀態。
- Task 完成後，未來尚未開始的 ScheduledBlock 自動提出取消建議，但仍需使用者確認後變更。

## 6. 四象限與推薦順位

### 6.1 四象限

建立 Task 時由使用者直接選擇：

- 重要且緊急
- 重要但不緊急
- 不重要但緊急
- 不重要且不緊急

系統不替使用者自動指定象限。

### 6.2 推薦排序

- 四象限不是不可跨越的固定排序。
- 系統同時考慮使用者指定的象限與截止日期。
- 當期限逼近時，「重要但不緊急」可超越截止日較遠的「重要且緊急」，成為目前最優先建議。
- 核心推薦排序不得使用 AI 或不可解釋的模型判斷。
- 排序必須由程式化演算法產生，具備確定性：相同輸入與相同計算時間基準必須得到相同結果。
- 每個推薦結果必須能列出使用的因素、各因素影響與最終排序原因。
- 演算法版本需隨推薦結果保存，使歷史 Analytics 能辨識當時使用的排序規則。

推薦採兩階段混合演算法：

1. **Eligibility Filter**：先排除目前不可執行的 Task，例如尚未到可開始時間、已完成、已取消、被未完成相依 Task 阻擋，或無法配合當前排程限制。
2. **Priority Score**：只對可執行 Task，依四象限基礎值、截止壓力、逾期程度與其他已確認因素計算分數。

混合模型必須確保期限逼近可以合理跨越象限基礎分數，同時不得推薦當下無法開始的 Task。Eligibility 與 Priority Score 使用同一個演算法版本識別碼。

### 6.3 象限變更與效率訊號

- 系統偵測期限逼近時不自行改變象限，而是詢問使用者。
- 使用者確認後才變更象限並留下 Audit Log。
- 「重要但不緊急」被改為「重要且緊急」的長期頻率，是規劃或執行效率可能不佳的 Analytics 訊號。

### 6.4 長期價值

- Task 與 Project 都採用兩階段價值評估。
- 建立時由使用者填寫 1–5 分的 `expected_value_score`，表示預期長期價值。
- 完成後由使用者填寫 1–5 分的 `realized_value_score`，表示回顧時認定的實現價值。
- Analytics 比較預期與實現價值，呈現高估、低估及長期校準趨勢。
- 系統不使用 AI 推測價值分數，也不因四象限自動產生價值分數。
- Individual 的價值評估只對本人可見；Team Task／Project 的價值分數是否共享及由誰填寫，留待後續確認。
- 量尺或填寫時機若要修改，必須建立新的 value-scoring version，不回寫歷史評估。

## 7. Analytics v1

### 7.1 設計原則

- 第一版不產生單一「效率總分」，避免高分掩蓋特定問題。
- Analytics 分為執行可靠度、排程估算可靠度、要事管理、排程穩定性與價值實現五組。
- 所有指標使用確定性公式，不使用 AI、隱藏模型或無法說明來源的能力判斷。
- 每個指標必須顯示公式、分母、樣本數、分析期間與相較前期的變化。
- 沒有足夠資料時顯示「資料不足」，不得產生負面能力結論。
- 指標描述使用中性語言，例如「規劃風險訊號」或「期限可靠度下降」，不直接評價人格或能力。
- 預設提供近 7 天、30 天、90 天及自訂日期範圍；趨勢比較使用等長的前一期間。

### 7.2 私人歸因規則

- **執行指標**：只計算目前 Account 擔任 assignee 的 Task。
- **估算指標**：只計算目前 Account 建立的 TaskEstimateRevision。
- **排程指標**：只計算 `scheduled_for_account_id` 為目前 Account 的 ScheduledBlock。
- **價值指標**：只計算目前 Account 有權查看，且由本人填寫價值評估的 Task／Project。
- Collaborator 身分本身不會把其他 assignee 的完成結果算入目前 Account。
- 個人 Analytics 的原始明細、結論與趨勢不得提供給其他 Project 成員或 Owner。

### 7.3 共通統計口徑

- `Due Cohort`：`due_at` 落在分析期間內，且未在截止前取消的 Task。
- `Completed Cohort`：`completed_at` 落在分析期間內的 Task。
- `Scheduled Cohort`：`starts_at` 落在分析期間內且未取消的 ScheduledBlock。
- 截止日指標排除沒有 `due_at` 的 Task，但需另外顯示「無期限 Task 數量」。
- 百分比在分母為 0 時回傳 `null` 並顯示「無資料」，不得顯示 0%。
- 中位數用於週期時間等容易受極端值影響的指標；平均值只在同時顯示樣本數時使用。
- 少於 10 筆合格 Task 時只顯示原始數值，不顯示好／壞趨勢結論；趨勢判斷要求目前及前一期間都至少 10 筆。

### 7.4 執行可靠度

| 指標 | 公式／定義 |
| --- | --- |
| 準時完成率 | Due Cohort 中 `completed_at <= due_at` 的 Task 數 ÷ Due Cohort Task 數。 |
| 逾期未完成率 | Due Cohort 中在截止時間後仍未完成的 Task 數 ÷ Due Cohort Task 數。 |
| 取消率 | 分析期間內取消的 assignee Task 數 ÷ 同期有結果的 Task 數。 |
| 重新開啟率 | Completed Cohort 中完成後曾重新開啟的 Task 數 ÷ Completed Cohort 數。 |
| 中位週期時間 | Completed Cohort 的 `completed_at - started_at` 中位數。包含暫停與等待。 |
| 暫停占比 | Completed Cohort 的暫停總時間 ÷ 週期時間；明確標示這不是實際工時占比。 |

### 7.5 排程估算可靠度

因第一版不追蹤實際投入工時，本組指標衡量「原排程是否足以完成」，不得稱為實際工時準確度。

| 指標 | 公式／定義 |
| --- | --- |
| Estimate Overrun Rate | 發生 `estimate_overrun` 的 Task 數 ÷ 有估時且至少有一個 ScheduledBlock 的 Task 數。 |
| 估時追加比例 | `(目前有效估時 - 首次估時) ÷ 首次估時`；顯示中位數。 |
| 首次估時穩定率 | 完成前從未增加估時的 Task 數 ÷ 有估時的 Completed Cohort 數。 |
| 平均估時修訂次數 | 本人估計的 TaskEstimateRevision 數 ÷ 本人估計的 Task 數。 |
| 排程充足率 | 在最後一個原定 ScheduledBlock 結束前完成的 Task 數 ÷ 有排程的 Completed Cohort 數。 |

Analytics 可以把長期高 Overrun Rate、高估時追加比例及低排程充足率標示為 Project Management 規劃風險，但不得把單一 Task 的偏差直接轉成能力評價。

### 7.6 要事管理

| 指標 | 公式／定義 |
| --- | --- |
| 緊急化率 | 分析期間內發生「重要但不緊急 → 重要且緊急」轉換的 Task 數 ÷ 同期曾處於「重要但不緊急」的 Task 數。 |
| 救火負載 | Scheduled Cohort 中「重要且緊急」Task 的排定分鐘數 ÷ 所有 Task 排定分鐘數。 |
| 第二象限保護率 | 「重要但不緊急」排定分鐘數 ÷ 所有重要 Task 排定分鐘數。 |
| 象限反覆變更率 | 發生兩次以上象限變更的 Task 數 ÷ 有象限變更的 Task 數。 |
| 重要任務逾期率 | Due Cohort 中重要 Task 的逾期數 ÷ Due Cohort 中重要 Task 數。 |

四象限分鐘數只代表「計畫配置」，不得描述為實際投入時間。

### 7.7 排程穩定性

| 指標 | 公式／定義 |
| --- | --- |
| 改期率 | 建立後曾修改 `starts_at` 或 `ends_at` 的 ScheduledBlock 數 ÷ Scheduled Cohort 數。 |
| 平均改期次數 | ScheduledBlock 的時間修改事件總數 ÷ 曾被修改的 ScheduledBlock 數。 |
| 衝突建立率 | 建立時觸發時間衝突提示的 ScheduledBlock 數 ÷ 新建 ScheduledBlock 數。 |
| 排程建議接受率 | 已接受的排程建議數 ÷ 已回應的排程建議數。 |
| 計畫取消率 | 取消的 ScheduledBlock 數 ÷ 同期建立的 ScheduledBlock 數。 |

### 7.8 價值實現

| 指標 | 公式／定義 |
| --- | --- |
| 價值實現差 | `realized_value_score - expected_value_score`；顯示分布與平均值。 |
| 價值校準率 | 實現與預期分數差距不超過 1 分的已評估項目數 ÷ 已完成價值回顧的項目數。 |
| 高價值準時完成率 | 預期價值 4–5 分且準時完成的 Task 數 ÷ Due Cohort 中預期價值 4–5 分的 Task 數。 |
| 高價值計畫配置 | 預期價值 4–5 分 Task 的排定分鐘數 ÷ 所有已評分 Task 的排定分鐘數。 |
| 未回顧率 | 已完成但尚未填寫實現價值的項目數 ÷ 已完成且有預期價值的項目數。 |

價值配置只描述排程計畫，不宣稱實際投入。個人價值分析遵守私人 Analytics 權限。

### 7.9 時間序列與圖表資料

- Analytics 支援日、週、月、季四種時間粒度；月份與週界線以 Account 時區計算，儲存時仍使用 UTC 邊界。
- 預設長期視圖顯示最近 12 個完整月份加上目前月份；使用者可切換最近 7 天、12 週、12 個月、8 季及自訂範圍。
- 折線圖用於顯示準時完成率、逾期未完成率、Estimate Overrun Rate、緊急化率、改期率、價值校準率及中位週期時間等趨勢。
- 每個折線資料點必須保留並可顯示期間、實際值、分子、分母、樣本數與演算法版本。
- 柱狀圖用於顯示完成／逾期／取消數量；堆疊柱狀圖用於顯示四象限的排定分鐘數分布。
- 價值實現差使用分布圖或分組柱狀圖呈現，不用單一平均值取代分布。
- 沒有合格樣本的時間桶使用 `null` 並顯示缺口，不補 0、不做插值，以免造成錯誤趨勢。
- 尚未結束的目前時間桶需標示為「進行中」，避免與完整月份直接比較而造成誤判。
- 圖表可切換顯示絕對數量與比例；比例圖必須同時提供樣本數。
- 使用者點選資料點時，可以展開只屬於本人的構成 Task／事件明細。

時間序列資料使用 `AnalyticsMetricBucket`，至少包含：

- `account_id`
- `metric_key`
- `granularity`
- `period_start`
- `period_end`
- `value`
- `numerator`
- `denominator`
- `sample_size`
- `algorithm_version`
- `computed_at`

原始 Task、ScheduledBlock、Audit Log 與價值評估事件是計算來源；Bucket 是可重建的衍生資料，不是唯一事實來源。未結束時間桶可以重新計算；已結束時間桶若因資料修正而重算，需更新 `computed_at` 並保留計算版本。

### 7.10 規則式結論

- 結論由版本化規則產生，不使用 AI。
- 每則結論必須附上觸發指標、目前數值、比較期間、樣本數與改善方向。
- 同一期間只保留少量最高影響的訊號，避免警告疲勞。
- 門檻值與優先順序另行版本化；調整規則不得回寫或改變歷史結果。
- 使用者可展開結論查看構成該指標的本人 Task，但不得查看他人的私人明細。

## 8. Workshop 即時協作

- Team Workshop Board 支援多人即時共同編輯。
- 每位在線成員在 Board 上顯示即時 Cursor，Cursor 旁顯示該成員的 Account 頭像。
- 頭像無圖片時以 Account 名稱縮寫作為 fallback；同名成員以穩定的成員色彩及次要識別資訊區分。
- Presence 資料至少包含 `account_id`、顯示名稱、頭像、Cursor 座標、目前選取物件及最後更新時間。
- Cursor 座標與 Presence 屬於暫態資料，不寫入主要業務資料庫，也不納入 Audit Log。
- 客戶端需節流 Cursor 更新；伺服器或即時協作服務負責廣播最新位置，避免每個滑鼠事件都產生持久寫入。
- 成員斷線、分頁進入休眠或超過 Presence timeout 後，系統自動移除其在線 Cursor；重新連線後重新建立 Presence。
- Board 內容變更與 Presence 使用分離的同步通道及資料模型，確保 Cursor 更新不影響 Board 內容可靠性。

## 9. 應用程式導覽

登入後 Sidebar 由上到下為：

1. Overview
2. Project
3. Schedule
4. Workshop
5. Messages
6. Analytics
7. 未來新增功能
8. Settings
9. Account 名稱與頭像

Overview 固定在主要功能區最上方；Settings 與 Account 固定在底部；未來新增的一級功能放在 Settings 以上。

**Phase 0 實作（2026-11-29）**：Schedule 在 UI 與路由上命名為 **Calendar**（`/calendar`）；Messages 尚未加入導覽。目前順序為 Overview、Projects、Calendar、Workshop、Analytics、Settings，Account 在最底部。

## 10. 核心領域資料模型

### 10.1 Account

`Account` 至少包含：`id`、`email`、`display_name`、`avatar_url`、`timezone`、`locale`、`created_at`、`updated_at`、`deleted_at`。

- `display_name` 是 Workshop Presence 與協作畫面的主要名稱。
- `timezone` 使用 IANA timezone identifier，例如 `Asia/Taipei`。
- Email 唯一性由身分服務保證；核心資料只以 Account ID 關聯。

### 10.2 Project

`Project` 至少包含：`id`、`name`、`description`、`status`、`starts_on`、`target_ends_on`、`completed_at`、`created_by`、`created_at`、`updated_at`、`archived_at`、`deleted_at`。Owner 身分只由 `ProjectMember.role` 表示，避免單一 owner 欄位與多位 Owner 發生矛盾。

Project 狀態：`draft`、`active`、`paused`、`completed`、`archived`。

- Project 完成時保留所有歷史 Task、Board、Calendar Event、Message 與 Analytics 來源事件。
- 已完成 Project 可以重新開啟為 `active`，並保留先前完成事件。
- Project 進度不允許人工直接填百分比，而由 Milestone 與 Task 狀態計算。

### 10.3 ProjectMember

`ProjectMember` 至少包含：`project_id`、`account_id`、`role`、`joined_at`、`invited_by`、`removed_at`。

- `(project_id, account_id)` 在有效成員中唯一。
- 成員邀請使用有到期時間的一次性 token；接受邀請前不取得內容權限。

### 10.4 Milestone

`Milestone` 至少包含：`id`、`project_id`、`name`、`description`、`target_date`、`status`、`sort_order`、`created_by`、`created_at`、`updated_at`。

狀態：`not_started`、`in_progress`、`completed`、`cancelled`。

- Team Task 可以選擇隸屬一個 Milestone。
- Milestone 進度為其未取消 Task 中已完成數量 ÷ Task 總數；沒有有效 Task 時顯示 0%，並標示尚未建立工作項目。
- Project 進度為未取消 Milestone 的平均完成比例；沒有 Milestone 時，改用 Project Task 完成比例。

### 10.5 Task

`Task` 至少包含：

- 識別：`id`、`title`、`description`
- 範圍：`scope`（`individual`／`team`）、`project_id`、`milestone_id`
- 人員：`created_by`、`assignee_account_id`
- 狀態：`status`、`quadrant`、`version`
- 日期：`available_from`、`due_at`、`started_at`、`completed_at`
- 排程：`estimated_duration_minutes`
- 價值：`expected_value_score`、`realized_value_score`、`value_reviewed_at`
- 生命週期：`created_at`、`updated_at`、`archived_at`、`deleted_at`

驗證規則：

- Team Task 必須有 `project_id`；Individual Task 的 `project_id` 可為空。
- Team Task 的 assignee 必須是有效 ProjectMember；Individual Task 的 assignee 固定為擁有者本人。
- `available_from` 可為空；有值時，早於該時間不進入 Eligibility。
- `due_at` 可為空；有值時必須晚於 `available_from`。
- `estimated_duration_minutes` 為正整數；進入推薦或 Schedule 前必填。
- 價值分數若有值，只能是 1–5 的整數。

### 10.6 TaskCollaborator、TaskDependency 與歷史

- `TaskCollaborator(task_id, account_id)`：Team Task 的協作者；有效成員組合唯一。
- `TaskDependency(task_id, blocker_task_id)`：第一版只支援 finish-to-start；blocker 完成後 Task 才可執行。
- 系統禁止 Task 自我依賴、重複依賴及任何循環依賴。
- `TaskStatusHistory`、`TaskQuadrantHistory` 與 `TaskEstimateRevision` 保存不可變的狀態、象限及估時變更。

### 10.7 CalendarEvent

`CalendarEvent` 至少包含：`id`、`title`、`description`、`scope`、`project_id`、`owner_account_id`、`starts_at`、`ends_at`、`all_day`、`location`、`created_by`、`created_at`、`updated_at`、`deleted_at`。

- `ends_at` 必須晚於 `starts_at`。
- 第一版支援單次事件；重複事件與外部日曆雙向同步延後。

## 11. 推薦演算法 v1

### 11.1 Eligibility Filter

Task 必須同時符合以下條件才可進入「現在做什麼」排序：

1. 未封存、未刪除。
2. 狀態是 `not_started` 或 `in_progress`；`paused` 必須由使用者主動恢復後才重新進入。
3. `available_from` 為空或不晚於計算時間。
4. 所有 blocker Task 已完成。
5. `estimated_duration_minutes` 已設定。
6. 使用者對 Task 有讀取及執行權限。

### 11.2 Priority Score v1

`priority_score = quadrant_base + deadline_pressure + overdue_pressure + continuity_bonus`

四象限基礎分：

| 象限 | 分數 |
| --- | ---: |
| 重要且緊急 | 60 |
| 重要但不緊急 | 45 |
| 不重要但緊急 | 25 |
| 不重要且不緊急 | 10 |

期限分數：

- 無 `due_at`：`deadline_pressure = 0`、`overdue_pressure = 0`。
- 未逾期且剩餘 168 小時以上：兩者皆為 0。
- 未逾期且剩餘不足 168 小時：`deadline_pressure = 40 × (1 - remaining_hours / 168)^2`。
- 已逾期：`deadline_pressure = 40`，`overdue_pressure = min(30, overdue_hours / 24 × 3)`。
- 已進行中的 Task：`continuity_bonus = 5`；其他狀態為 0。
- **重要性係數（2026-11-28 修訂，來源：`docs/decisions/2026-11-28-gate-0.md`、review R-10）**：`deadline_pressure` 與 `overdue_pressure` 乘以 `importance_factor`；重要象限為 `1.0`，不重要象限為 `0.4`。因此不重要 Task 逾期封頂時最高為 Q3 = 53、Q4 = 38，不會追平沒有期限的「重要且緊急」（60）；Q4 也不會超過沒有期限的「重要但不緊急」（45）。「重要但不緊急」跨越「重要且緊急」的行為不變。`priority-v1` 尚未發布，所以這次修訂直接併入 v1 定義；首次發布後 v1 即凍結，之後修改必須開新版本。

結果四捨五入至小數點後兩位。分數相同時依 `due_at` 較早、`available_from` 較早、`created_at` 較早、Task ID 字典序排序，確保結果穩定。

### 11.3 演算法限制與解釋

- v1 不把預期價值、Project 名稱、使用者身份或歷史個人表現加入排序分數。
- 系統必須回傳每個分數組成及 Eligibility 排除原因。
- `calculated_at` 固定為一次排序請求的共同時間基準，避免同一批 Task 因計算毫秒差異產生不一致。
- 權重與公式以 `algorithm_version = priority-v1` 保存；修改公式必須建立新版本。

## 12. Analytics 規則門檻 v1

只有符合第 7.3 節最低樣本數時才產生結論。初始規則如下：

- 準時完成率低於 70%：顯示期限可靠度風險。
- Estimate Overrun Rate 高於 30%：顯示估時不足風險。
- 緊急化率高於 25%：顯示第二象限工作經常延後成為緊急事項。
- 救火負載高於 50%：顯示排程主要被重要且緊急工作占用。
- 改期率高於 40%：顯示排程穩定性風險。
- 高價值計畫配置低於 30%：顯示高價值事項未獲足夠計畫時間。

同時觸發多項規則時，優先順序為：重要任務逾期、估時不足、緊急化、排程不穩、價值配置。每個期間最多顯示三項主要結論，其餘可在完整報告展開。門檻屬於 `analytics-rules-v1`，後續調整不改寫歷史結論。

價值回顧時間：Task／Project 完成時先要求快速評分；若略過，7 天後再提醒一次，30 天後顯示最後一次提醒。沒有實現價值分數時不推測、不自動填值。

## 13. Workshop v1

### 13.1 Board 工具範圍

第一版包含：選取、拖曳、縮放／平移、文字、便利貼、基本圖形、連接線、圖片、Frame、留言、複製貼上、Undo／Redo。

第一版不包含：投票、計時器、簡報模式、影片會議、AI 生成內容、第三方嵌入與公開匿名編輯。

### 13.2 Board 資料與同步

- `Board` metadata 儲存在主要 MySQL：`id`、`title`、`scope`、`project_id`、`created_by`、`created_at`、`updated_at`、`archived_at`、`deleted_at`、`sync_room_id`。
- 永久 Board 文件使用支援衝突合併的共同編輯文件模型；Presence 使用獨立暫態通道。
- 每次連線由伺服器依 ProjectMember role 簽發短效 room token：Owner／Editor 可寫，Viewer 唯讀並可留言。
- Board 文件定期建立 snapshot，並保存增量更新以支援斷線重連與復原。
- 圖片先上傳受權限保護的物件儲存，再由 Board 文件引用 asset ID，不保存任意公開 URL 作為唯一來源。
- Undo／Redo 以每位使用者的本地操作歷史為界，不撤銷其他成員操作。

### 13.3 Presence

- Presence 包含 Cursor、目前選取物件、Viewport、Account 名稱、頭像及成員色彩。
- Cursor 更新目標為每秒最多 20 次；客戶端插值使移動平滑。
- 斷線 Presence 最晚在 30 秒內消失；重連後重新驗證 Project 權限。

## 14. Messages v1

### 14.1 功能邊界

- Messages 是「專案脈絡式 Email 草稿與寄送」，不是即時聊天系統或完整 Email Inbox。
- 使用者選擇一個 Project 後，可選取要附入摘要的 Milestone、Task、期限與進度。
- 第一版不使用 AI 自動撰寫；系統以確定性模板產生摘要，使用者可自由修改。
- 寄送前必須人工確認收件者、主旨、內文與所含專案資料；系統不得自動寄出。

### 14.2 資料與寄送

`MessageDraft` 至少包含：`id`、`project_id`、`created_by`、`to`、`cc`、`bcc`、`subject`、`body`、`context_snapshot`、`status`、`created_at`、`updated_at`、`sent_at`。

- 狀態：`draft`、`sending`、`sent`、`failed`、`cancelled`。
- `context_snapshot` 保存產生草稿當下使用的 Project 資料，避免後續專案變更使已寄內容無法追溯。
- Email Provider 透過 Adapter 接入；寄送使用 idempotency key，避免重試造成重複寄信。
- 寄送成功保存 provider message ID；失敗保存可供使用者理解的錯誤類型，敏感供應商資訊只進伺服器 log。
- 收件地址不會因寄送而自動成為 ProjectMember。
- 只有 Project Owner／Editor 可以建立含 Team 專案資料的草稿；Viewer 只能查看已在 Project 中可見的寄送紀錄。

## 15. 建議技術架構

> **2026-11-28 變更（來源：使用者決定 2026-11-28；記錄於 `docs/decisions/2026-11-28-gate-0.md` §11）**：後端由 Python／FastAPI 改為 **TypeScript**，和前端放在同一個 pnpm monorepo（`apps/api`）。伺服器直接重用 `packages/domain` 與 `packages/application`，只新增資料庫 repository adapter；前端新增 `packages/adapter-http` 實作 `PressOnClient`。Phase 0（Guest MVP）不實作後端。下文標「Phase 1 計畫選定」的項目，由 Phase 1 implementation plan 依本節的約束選定具體套件。

### 15.1 架構型態

第一版採模組化單體（modular monolith），避免在產品規則未穩定前拆成微服務：

- Web：Next.js App Router + React + TypeScript，負責頁面、互動與前端狀態。
- API：TypeScript（Node.js LTS）應用程式 `apps/api`，作為唯一的業務 API、權限判斷與領域規則執行層；領域規則來自共用的 `packages/domain`（純函式）與 `packages/application`（用例），不得在 `apps/api` 另寫一份。HTTP framework 由 Phase 1 計畫選定。
- 核心資料：本地 Docker 執行 MySQL 8.4 LTS。
- 資料存取與 migration：TypeScript 的 MySQL 資料存取層與版本化 migration 工具（Phase 1 計畫選定），以 repository adapter 的形式實作 `packages/application` 的 `Repositories`／`UnitOfWork`，必須通過與 Guest 本機 adapter 相同的 contract tests。
- 前後端契約：request／response schema 只定義一份（以共用 TypeScript／zod schema 為來源，可再輸出 OpenAPI 文件），`packages/adapter-http` 與 `apps/api` 共用；不得手寫兩套不一致的 request／response type。
- Object Storage：本地使用 MinIO，透過 S3-compatible adapter 接入。
- Workshop 畫布：tldraw SDK 作為第一候選。
- Workshop Presence／共同編輯：Liveblocks 作為第一候選；Board metadata 與 Project 權限仍由 Press On 控制。
- Email：本地使用 Mailpit 攔截；Email adapter 不改變 MessageDraft 領域模型。
- 背景工作：TypeScript worker + Redis 佇列（具體套件由 Phase 1 計畫選定）；處理 Analytics 聚合、提醒與 Email 寄送。
- 正式部署、代管資料庫與正式寄信供應商不在目前本地開發技術決策內。

### 15.2 應用程式模組

- `identity`：Account、Session、Profile。
- `projects`：Project、Membership、Role、Milestone。
- `tasks`：Task、Dependency、Estimate、Quadrant、狀態歷史。
- `schedule`：CalendarEvent、ScheduledBlock、衝突檢查、重排建議。
- `prioritization`：Eligibility 與 Priority Score。
- `workshop`：Board metadata、room authorization、asset access。
- `messages`：Project snapshot、draft、delivery adapter。
- `analytics`：事件讀取、MetricBucket、規則式結論。
- `audit`：不可變 Audit Log 與管理查詢。

模組只能透過明確 service interface 或 domain event 溝通，不得跨模組直接修改彼此資料表。

### 15.3 背景工作與一致性

- 寫入核心資料與 Outbox Event 使用同一個 MySQL transaction。
- 背景 worker 從 Outbox dispatcher 接收 Analytics bucket、提醒及 Email 工作；所有 task 必須可重試且具冪等性。
- Redis 是 broker／短期協調資料，不是業務資料的唯一事實來源；Queue message 遺失時可由 MySQL Outbox 重送。
- Analytics 最終一致，目標在來源事件發生後 5 分鐘內更新；核心 Task 與 Schedule 畫面使用交易資料即時顯示。
- 對外 Provider timeout 不得長時間占用資料庫 transaction。

### 15.4 本地開發技術棧

| 層級 | 推薦選擇 | 責任 |
| --- | --- | --- |
| Frontend runtime／語言 | Node.js LTS、TypeScript strict | Next.js 與 React 開發。 |
| Backend runtime／語言 | Node.js LTS、TypeScript strict | `apps/api`、背景 worker；重用 `packages/domain`、`packages/application`。 |
| Package manager | pnpm workspace（前後端共用） | 單一 lockfile 鎖定所有 dependencies。 |
| Web framework | Next.js App Router | Web UI、routing、Server／Client Components；不保存核心業務規則。 |
| UI 基礎 | Tailwind CSS、shadcn/ui | 建立可控且可存取的元件基礎；視覺風格仍另行設計。 |
| 表單／驗證 | React Hook Form、Zod | Client form 狀態與 server boundary schema validation。 |
| Client server-state | TanStack Query | Schedule、Workshop 外圍與需要 optimistic update 的互動資料。 |
| API framework | TypeScript HTTP framework（Phase 1 計畫選定）、zod | REST API、request／response validation 與 WebSocket endpoint；可輸出 OpenAPI 文件。 |
| Database | MySQL 8.4 LTS | 核心交易資料、Audit Log、Outbox 與 Analytics buckets。 |
| 資料存取／Migration | TypeScript MySQL 資料存取層與 migration 工具（Phase 1 計畫選定） | 實作 `Repositories`／`UnitOfWork` 的 repository adapter 與版本化 schema migration。 |
| Auth | `apps/api` auth module（Email／Password、Google OAuth，套件由 Phase 1 計畫選定） | Account、Session 與 server-side authorization。 |
| Object storage | S3-compatible adapter；MinIO local | 頭像、Workshop 圖片及附件，以短效 signed URL 存取。 |
| Workshop canvas | tldraw SDK | 無限畫布、圖形、連接線、選取與 viewport。 |
| Workshop sync | Liveblocks development project | Presence、Cursor、選取、協作 room 與多人文件同步；本地 `apps/api` 簽發 room access。 |
| Background jobs | TypeScript worker、Redis 佇列（Phase 1 計畫選定） | Analytics 聚合、提醒、Email 寄送、retry 與排程工作。 |
| Email | Mailpit | 本地攔截與預覽 Email，不寄到真實收件者。 |
| Charts | Recharts | 月／週折線圖、柱狀圖及堆疊圖；同時提供 accessible data table。 |
| Frontend tests | Vitest、Testing Library、fast-check | React 元件、前端狀態與 property-based tests。 |
| Backend tests | Vitest、fast-check、HTTP 測試工具 | `apps/api`、領域公式（共用 conformance fixtures）、權限、repository contract 與 MySQL integration tests。 |
| Browser E2E | Playwright | 登入、Task、Schedule、Analytics、Project 與 Workshop 流程。 |
| Local observability | 結構化 `apps/api` logs、Next.js dev logs、worker logs | 本地錯誤、request、SQL 與背景工作追蹤。 |
| Local infrastructure | Docker Compose | MySQL、Redis、MinIO、Mailpit；前後端保留本機 hot reload。 |

技術邊界：

- 瀏覽器不得直接持有 MySQL credentials、Liveblocks secret、object-storage secret 或 Email provider key。
- 所有核心 mutation 經由 `apps/api` 執行的 `packages/application` 用例完成，不把領域規則散落在 React component、Next.js Route Handler、SQL trigger 或 Provider webhook 中。
- Next.js 可以執行 SSR、讀取安全 cookie 與代理 API，但不得建立另一套與 `apps/api` 重複的 Task／Project／Analytics domain service。
- 共用 request／response schema 是前後端 API contract 的唯一來源；CI 驗證 `packages/adapter-http` 與 `apps/api` 使用同一版 schema，並讓所有 storage adapter 通過同一套 contract tests。
- tldraw 負責畫布互動，Liveblocks 負責協作同步；兩者都不得成為 Project 權限或 Board metadata 的唯一事實來源。
- 背景 worker 只負責工作執行；Outbox 與 MySQL 保留業務事件來源，Redis 不保存唯一歷史。
- Recharts 只負責呈現；AnalyticsMetricBucket 與公式模組才是圖表數值來源。
- 套件版本在 implementation plan 建立時鎖定當時的穩定版本，使用 lockfile 與自動化更新檢查；本產品規格不綁定會快速過期的 patch version。

### 15.5 本地目錄結構

```text
press-on/
├── apps/
│   ├── web/                 # Next.js + React + TypeScript
│   └── api/                 # TypeScript 後端（Phase 1）：HTTP routes、auth、worker 進入點
├── packages/
│   ├── domain/              # 純函式領域規則與 conformance fixtures（前後端共用）
│   ├── application/         # 用例、PressOnClient 與 Repositories port、contract tests
│   ├── adapter-local/       # Guest：IndexedDB（Dexie）
│   ├── adapter-mysql/       # Phase 1：MySQL repository adapter（名稱可由 Phase 1 計畫調整）
│   ├── adapter-http/        # Phase 1：前端呼叫 apps/api 的 PressOnClient 實作
│   ├── api-contract/        # Phase 1：共用 request／response schema
│   └── design-tokens/       # tokens.css
├── infra/
│   └── compose.yaml         # MySQL, Redis, MinIO, Mailpit
├── docs/
└── .env.example
```

### 15.6 本地服務與連接

| 服務 | 預設本地位置 | 用途 |
| --- | --- | --- |
| Next.js | `http://localhost:3000` | Web UI。 |
| API（`apps/api`） | `http://localhost:8000` | REST API、OpenAPI 文件與 WebSocket。 |
| MySQL | `localhost:3306` | 開發資料庫；`utf8mb4`，時間以 UTC 寫入。 |
| Redis | `localhost:6379` | 背景工作佇列、短期 cache／協調。 |
| MinIO | `http://localhost:9000` | S3-compatible local object storage。 |
| Mailpit | `http://localhost:8025` | 攔截與預覽本地 Email，不寄到真實收件者。 |

本地啟動順序：

1. Docker Compose 啟動 MySQL、Redis、MinIO、Mailpit。
2. `apps/api` 啟動前執行資料庫 migration。
3. 啟動 `apps/api` development server 與背景 worker。
4. 啟動 Next.js development server（`adapter-http` 直接使用共用 schema，不需要產生 client）。

### 15.7 MySQL 約束

- 預設 character set 使用 `utf8mb4`，collation 在所有環境保持一致。
- 所有時間欄位使用 UTC 的 `DATETIME(6)`；應用層負責 Account timezone 轉換。
- 金鑰、狀態與 enum 值使用明確 constraint／reference table，不依賴前端驗證。
- JSON 僅用於 `context_snapshot`、可重建 metadata 等非關聯核心資料；ProjectMember、TaskDependency、Collaborator 等必須正規化。
- 所有 foreign key 與高頻查詢條件建立明確 index；migration 必須審查可能鎖表的變更。
- 測試與開發都使用 MySQL，不以 SQLite 代替，避免型別、constraint、transaction 與查詢行為不同。

## 16. API 與錯誤規格

- 所有 mutation 在伺服器端依 Account、ProjectMember role、資料 scope 與 version 驗證。
- 更新 Task、Project、ScheduledBlock 與 CalendarEvent 時傳入目前 `version`；版本不符回傳 `409 CONFLICT` 及最新資料。
- 建立與寄送等可重試操作接受 `Idempotency-Key`。
- 驗證錯誤回傳穩定的 machine code、欄位路徑及可顯示訊息；不得只回傳自由文字。
- `401` 表示未登入，`403` 表示無權限，`404` 不揭露無權限資源是否存在，`422` 表示領域規則不成立。
- API log 不記錄 Email body、密碼、token、完整收件地址或 Workshop 文件內容。

## 17. Security、Privacy 與資料管理

- 身分驗證第一版支援 Email／Password 與 Google 登入；Email 驗證後才能建立 Team Project 或寄送 Email。
- Session 使用安全、HttpOnly、SameSite cookie；所有 state-changing request 具 CSRF 防護。
- `apps/api` 在每個 application 用例執行 Account、Project role 與 scope 權限檢查；MySQL 使用 foreign key、unique constraint 與 transaction 維持資料完整性。
- 檔案使用私有 bucket 與短效 signed URL；禁止以可猜測永久 URL 暴露 Team asset。
- 登入、邀請、寄信、上傳與 room token 端點需 rate limit。
- Secrets 只存在伺服器環境及受管 secret store，不進入瀏覽器 bundle、log 或 repository。
- 使用者可匯出自己的 Task、Schedule、Project membership、個人 Analytics 與價值資料。
- 刪除 Account 前列出其擁有 Project，要求先移交 Owner；刪除完成後依保留政策匿名化非必要個資。
- 個人 Analytics 不得用於跨使用者訓練、排名或提供主管查看，除非未來取得明確、可撤回的另外同意。

## 18. 非功能需求

- 支援最新版及前一主要版本的 Chrome、Safari、Firefox、Edge。
- 核心非 Workshop 頁面在正常網路下，p95 server response 目標低於 500 ms；12 個月 Analytics 查詢目標低於 2 秒。
- Workshop 第一版目標支援同一 Board 25 位同時在線成員；Cursor 更新在正常網路下目標端到端低於 200 ms。
- 系統需符合 WCAG 2.2 AA；所有核心操作可使用鍵盤完成，圖表提供文字摘要與資料表替代。
- Task、Project、Schedule mutation 的錯誤不得造成部分寫入；關鍵操作有 transaction 或補償機制。
- 正式環境啟用結構化 log、錯誤追蹤、延遲指標、Job failure 告警與 Provider 狀態監控。
- 正式環境需每日備份核心 MySQL；正式上線前驗證還原流程，而不只確認備份存在。

## 19. 測試與驗收策略

- 單元測試：Priority Score、Eligibility、狀態機、權限矩陣、Analytics 公式與時間桶。
- Property-based test：依賴圖不得成環、分數排序確定性、時區邊界與百分比範圍。
- Integration test：MySQL transaction、`apps/api` authorization、Outbox、Email idempotency、軟刪除與還原。
- 多人協作 test：兩位 Editor 同時修改、Viewer 唯讀、斷線重連、Presence timeout、snapshot recovery。
- E2E：登入、建立 Individual Task、排入 Schedule、完成、查看 Analytics；建立 Team Project、邀請成員、共同編輯 Board、寄送 Project Email。
- Security test：水平越權、role escalation、signed URL 過期、room token 權限、速率限制與敏感 log 掃描。

## 20. 分階段交付

### 20.0 Phase 0：Guest Local Preview（2026-11-28 新增，來源：`docs/decisions/2026-11-28-gate-0.md`、review R-02）

Phase 0 是 Phase 1 之前、免登入、資料只存在使用者瀏覽器的預覽版，用來先驗證「現在最值得做什麼」的核心體驗。

**豁免（僅限 Phase 0）**：

- 伺服器端授權（§4、§17）：單一裝置、單一 Guest Account，資料不跨信任邊界；擁有權檢查仍在 application 層執行。
- `apps/api`、MySQL、背景 worker／Redis、Outbox、Docker Compose（§15）：改用瀏覽器 IndexedDB，經 Repository／UnitOfWork 介面存取。
- Auth、Email 驗證、Rate limit、CSRF（§17）。
- §15.4「Next.js 不得建立另一套 domain service」：Phase 0 的領域規則以 TypeScript 純函式套件實作並在瀏覽器執行；這是正式規格的參考實作，不放在 React 元件或 Next.js 伺服器端。
- §15.7「開發與測試使用 MySQL」。
- 「清除本機資料」：使用者可永久清除整個本機資料庫（等同刪除 Guest Account），不經 30 天軟刪除、不寫 Audit Log；必須明確確認並建議先匯出。

**仍須遵守**：UTC 儲存、UUIDv7 不可變 ID、`created_at`／`updated_at`／`created_by`、30 天軟刪除、Audit Log 與資料寫入同一交易、樂觀鎖 `version`、`algorithm_version`、TaskStatusHistory／QuadrantHistory／EstimateRevision 不可變、所有 Task／Schedule／推薦領域規則。目的是讓 Phase 0 產生的歷史日後可直接用於 Analytics。

**範圍限制**：只有 `Individual` 內容；不含 Team、ProjectMember 管理、Milestone、TaskDependency UI、Messages；不含自動重排引擎；桌面瀏覽器 ≥1024px。Workshop 只有版面 scaffold（`docs/views/workshop.md`）。Analytics 提供最小版指標：完成數、完成率、週期時間中位數、緊急化次數、象限分布、價值校準（`docs/views/analytics.md`，2026-11-29 依實作更新）。

**Guest Project（2026-11-28 新增，來源：使用者決定 2026-11-28；落地方式見 `docs/decisions/2026-11-28-gate-0.md` §11）**：Phase 0 提供個人 Project，資料同樣存在本機。

- 可以建立、編輯、封存與解除封存 Project；Project 的刪除延後。Guest Account 以 `ProjectMember(role = Owner)` 擁有自己建立的 Project，和 §10.2「Owner 只由 ProjectMember 表示」一致。
- Task 與 CalendarEvent 可以選擇歸屬一個 Project（`project_id`），`scope` 仍為 `individual`（§3.4 允許 Individual 內容關聯 Project）。ScheduledBlock 不另存 `project_id`，而是透過所屬 Task 推導。
- 已封存的 Project 不能再加入新的 Task 或 CalendarEvent；已歸屬的項目不受影響。
- Project 進度：「我的進度」= 歸屬該 Project、未刪除、未取消的 Task 中已完成的比例，只對建立者本人顯示；沒有 Task 時顯示「尚未有任務」，不顯示 0%。這不違反 R-36：R-36 規範的是**對其他成員可見**的 Project 進度只計入 `scope = team` 的 Task；本人看到的私人進度可以計入自己的 Individual Task。
- Project 不影響推薦分數（§11.3）。

**退出條件與承諾**：

- Guest 版提供含 `schema_version` 的 JSON 匯出。
- Phase 1 必須提供「匯入 Guest 資料到正式 Account」，並支援 `schema_version = 1`：保留原 ID 與時間戳，重新指派 `created_by`／assignee，寫入 Audit Log。
- Phase 0 的領域 conformance fixtures 是 Phase 1 後端必須通過的規格。

本產品包含多個可獨立驗收的子系統，不應用一份 implementation plan 同時實作全部功能：

1. **Core Personal Scheduler**：Auth、Account、Individual Task、四象限、Priority v1、Calendar Event、ScheduledBlock。
2. **Personal Analytics**：事件歷史、估時、MetricBucket、折線圖資料、規則式結論。
3. **Projects and Team**：Project、Membership、Role、Milestone、Team Task、私人 Analytics 隔離。
4. **Workshop**：Board、Presence、共同編輯、asset 與留言。
5. **Messages**：Project snapshot、模板草稿、人工確認與 Email 投遞。

每個階段都需要獨立 spec review、implementation plan、測試與可部署成果。後一階段不得阻擋前一階段形成可使用產品。

## 21. 明確延後項目

- 原生手機與桌面 App。
- 外部 Google／Microsoft Calendar 雙向同步與重複 Calendar Event。
- AI 排序、AI 價值評分、AI 自動寄信或 AI 績效判斷。
- 公開匿名 Workshop、投票、計時器、簡報與視訊。
- 跨 Account 個人績效分析、排行榜及主管績效儀表板。
- 微服務拆分；只有在模組具明確獨立負載或部署需求後再評估。

## 22. v1 收斂決策

- Team Task／Project 的預期價值由 Owner 或 Editor 填寫，實現價值由 assignee 提交並由 Owner／Editor確認；分數與項目內容對有效 Project 成員可見，但由此衍生的個人 Analytics 仍只對本人可見。
- 本地 Messages 使用 `noreply@press-on.local` 作為寄件地址，`Reply-To` 使用登入 Account 的 Email，並由 Mailpit 攔截；正式寄件網域屬於部署階段決策。
- Analytics 採第 12 節 `analytics-rules-v1` 初始門檻；未來只能建立新版本調整，不回寫歷史結論。
- 第一個 implementation plan 從 **Core Personal Scheduler** 開始；Personal Analytics、Projects and Team、Workshop、Messages 各自使用後續獨立計畫。

## 23. 技術選型參考

- [Next.js App Router](https://nextjs.org/docs/app)
- [Next.js Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [Liveblocks Presence](https://liveblocks.io/docs/products/sync/presence)
- [Liveblocks Canvas](https://liveblocks.io/docs/use-cases/canvas)
- （2026-11-28：FastAPI、SQLAlchemy、Alembic 參考已隨後端改為 TypeScript 移除；Phase 1 計畫選定套件後補上。）
- [MySQL 8.4 LTS](https://dev.mysql.com/doc/refman/8.4/en/which-version.html)
