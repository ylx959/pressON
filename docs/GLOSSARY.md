# Press On 詞彙表

**Account**：使用 Press On 的一個身分。所有資料以不可變的 Account ID 關聯，不以名稱或 Email 關聯。
_避免_：User、使用者帳號

**Guest Account**：第一次開啟 App 時在本機自動建立的 Account，不需註冊；資料只存在該瀏覽器。
_避免_：匿名使用者、訪客帳號（作為技術詞）

**Project**：把相關 Task 與 CalendarEvent 收在一起、追蹤進度的容器。Guest 版只有個人 Project，不影響推薦分數。
_避免_：資料夾、清單

**Task**：需要執行並完成的工作。有象限、狀態、估時，會納入完成率分析。
_避免_：待辦、Todo、Item

**CalendarEvent**：會議、航班、休假等固定時段。沒有象限，也沒有完成狀態，只占用時間。
_避免_：Event（單獨使用）、行程

**ScheduledBlock**：把某筆 Task 安排在某段時間執行的計畫區塊。只代表計畫，不代表實際投入的工時。
_避免_：時段、工時紀錄、Session

**Quadrant（象限）**：使用者為 Task 選擇的「重要／緊急」組合，共四種，系統不代為指定。
_避免_：優先級、Priority（指象限時）

**Priority Score**：可執行 Task 依象限基礎分與期限壓力算出的確定性分數，帶演算法版本。
_避免_：權重、AI 分數

**Eligibility**：判斷一筆 Task 此刻能不能被推薦；不符資格的 Task 會附上排除原因。
_避免_：過濾（單獨使用）

**Recommendation（推薦排序）**：在某個計算時間點，所有符合資格的 Task 依 Priority Score 排出的順序。
_避免_：建議清單、AI 推薦

**Cycle Time（週期時間）**：Task 從開始到完成經過的時間，包含暫停與等待，不是實際工時。
_避免_：工時、實際投入時間

**Estimate Revision（估時版本）**：每次新增或修改估時時留下的不可變紀錄。
_避免_：估時歷史（作為可修改的欄位）

**Estimate Overrun**：Task 已排定的區塊全部結束，但 Task 仍未完成的事件。
_避免_：延誤、超時（作為能力評價）

**Schedule Suggestion**：系統提出、必須經使用者確認才會套用的排程變更，例如取消未來區塊、更新估時。
_避免_：自動調整

**Audit Log**：記錄誰在何時把什麼從什麼改成什麼的不可變稽核紀錄。
_避免_：操作日誌、Log（單獨使用）

**Soft Delete（軟刪除）**：標記為已刪除、30 天內可以還原的狀態；30 天後才永久清除。
_避免_：刪除（指永久刪除時）

**Archive（封存）**：不再進行、但保留查詢與分析的資料生命週期狀態，和業務狀態互相獨立。
_避免_：完成（兩者不同）

**Scope（內容範圍）**：`Individual`（只有建立者可見）或 `Team`（隸屬 Project，繼承成員權限）。
_避免_：Workspace、空間

**Calendar**：週視圖頁面（`/calendar`），顯示 CalendarEvent 與 ScheduledBlock。spec §9 稱為 Schedule；UI 與路由一律用 Calendar。
_避免_：排程頁、行程

**Board**：Workshop 裡的一張白板。Guest 版只有版面 scaffold。
_避免_：畫布（指整個功能時）
