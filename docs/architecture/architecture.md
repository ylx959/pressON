# Press On 架構（Guest MVP 現況）

> 描述目前程式碼的實際架構：單一 Next.js App，資料存在瀏覽器 IndexedDB。舊版（pnpm monorepo、`packages/*`、TanStack Query、`/app/*` 路由）已不再適用，內容可從 git 歷史查到。
> 依據：spec（`docs/specs/press-on-product-spec.md`，Phase 0 規則見 §20.0）、gate-0（`docs/decisions/2026-11-28-gate-0.md`）。詞彙見 `docs/GLOSSARY.md`；頁面規格見 `docs/views/`。

## 0. 一句話架構

**純函式（domain、algorithms）→ 用例（services，只透過 repository 介面存取資料）→ 儲存實作（IndexedDB）；UI 只透過 `lib/data-client.ts` 取得資料。** 之後換成 Supabase 時，只要新增 repository 實作與 API route，再讓 `data-client` 改接過去，domain 和 UI 都不用改。

## 1. 分層

```text
src/app/<route>/page.tsx      路由：只 import 一個 view
src/views/<page>.tsx          每個頁面一個檔案
src/components/global/        跨頁共用：shell、UI primitives、TaskEditor、TaskRow
src/components/<page>/        只給單一頁面用的元件
src/features/tasks/           UI 端的 Task 共用邏輯：格式化、useTaskActions、取消未來區塊的建議
src/hooks/                    useData（查詢＋任何寫入後重新查詢）、useNow
────────────────────────────── UI 只能經過下面這一層 ──────────────────────────────
src/lib/data-client.ts        composition root：建立 services、注入 clock／ID／時區，寫入後通知訂閱者
src/lib/local-db/             Dexie／IndexedDB 的 UnitOfWork
src/server/services/          用例：版本檢查、同一個 unit of work 寫 audit、軟刪除
src/server/repositories/      repository 介面，以及測試用的 in-memory UnitOfWork
src/server/domain/            純規則：task 狀態機、project、schedule、quadrant、errors
src/server/algorithms/        純計算：priority-v1、analytics summary
src/types/、src/utils/        實體型別（snake_case 欄位）、時區運算（Intl，沒有額外依賴）、cn()
```

### 1.1 依賴規則（`tooling/dependency-cruiser.cjs` ＋ ESLint 強制）

| 規則 | 內容 |
| --- | --- |
| `server-has-no-ui` | `src/server/**` 不可 import React、Next.js 或 UI 層 |
| `pure-logic-is-pure` | `server/domain`、`server/algorithms` 不可 import services、repositories、`src/lib` 或 Dexie；ESLint 另外禁止它們讀時鐘與亂數。`now` 與 ID 一律由呼叫端傳入 |
| `services-use-repository-interfaces` | `server/services` 只能透過 `server/repositories` 的介面存取資料，不可直接 import `lib/local-db` 或 Dexie |
| `ui-uses-data-client` | `app`、`views`、`components`、`features`、`hooks` 只能透過 `lib/data-client.ts` 取得資料 |
| `no-circular` | 禁止循環依賴 |

檢查指令：`pnpm lint:deps`、`pnpm lint`。

## 2. 資料存取

### 2.1 `data-client.ts`

- `getClient()` 第一次呼叫時，用 `createLocalUnitOfWork()`、`clock.now = new Date().toISOString()`、`uuidv7()`、`detectTimeZone()` 建立 `createServices(...)`，同時呼叫 `navigator.storage.persist()`。
- 回傳的 `Services` 會包一層：不在讀取清單（`getAccount`、`listProjects`、`getProject`、`listTasks`、`getRanking`、`getSchedule`、`futureBlocksOf`、`getAnalytics`、`exportData`）裡的函式都視為寫入，成功後通知同一分頁的訂閱者，並透過 `BroadcastChannel('press-on:data')` 通知其他分頁。
- `useData(query, deps)` 訂閱 `onDataChange`，收到通知就重新查詢。這個專案沒有快取層，也沒有全域 store。

### 2.2 Services（`src/server/services/index.ts`）

| 範圍 | 函式 |
| --- | --- |
| Account | `getAccount`（第一次呼叫時建立 Guest Account，並清除超過 30 天的軟刪除資料）、`updateAccount` |
| Project | `listProjects`、`getProject`、`createProject`、`updateProject`、`setProjectArchived`、`deleteProject` |
| Task | `listTasks`、`createTask`、`updateTask`、`changeStatus`、`reviewValue`、`deleteTask`、`restoreTask` |
| 推薦 | `getRanking`（priority-v1） |
| 排程 | `getSchedule(start, end)`、`createEvent`、`deleteEvent`、`planBlock`、`cancelBlocks`、`futureBlocksOf` |
| Workshop | `listBoards`、`getBoard`、`createBoard`、`renameBoard`、`duplicateBoard`、`moveBoardToProject`、`markBoardOpened`、`deleteBoard`、`restoreBoard` |
| Analytics | `getAnalytics(windowDays)` |
| 資料 | `exportData`（`schema_version: 1`）、`clearAll` |

每個用例的流程都一樣：`uow.run` → 讀取實體 → 用 `assertVersion` 檢查版本（版本不符就 throw `VERSION_CONFLICT`）→ 呼叫純函式 → `put` 寫回 → 在同一個 unit of work 裡寫 audit。

### 2.3 Repository 與 UnitOfWork（`src/server/repositories/types.ts`）

- `Repositories`：`accounts`、`projects`、`tasks`、`events`、`blocks`、`boards`、`boardDocuments`（`EntityRepo`：`get`／`list`／`put`／`delete`），以及 `statusChanges`、`snapshots`、`audit`（`AppendRepo`：`append`／`list`）。
- `UnitOfWork.run(fn)`：`fn` 裡的寫入要嘛全部成功，要嘛全部不生效。`UnitOfWork.wipe()`：只給「Clear local data」使用。
- `EntityRepo.delete` 只用在 30 天後的永久清除；一般刪除都是設定 `deleted_at` 後 `put`。

### 2.4 IndexedDB（`src/lib/local-db/index.ts`）

- Dexie 資料庫 `press-on`，每個 table 的主鍵都是 `id`。Schema version 1 是原本 8 個 table；version 2（2026-11-29）新增 `boards`、`boardDocuments`。
- `run` 的做法：先把 table 載入成記憶體副本，在副本上執行用例，最後在**一個** Dexie transaction 裡寫入有變動的資料列。這樣用例就不用遵守 Dexie「交易內不能 await 非 IndexedDB promise」的限制；用例 throw 時，副本直接丟掉。同一個分頁內的 run 依序執行。Guest 資料量小，所以可以這樣做。
- 測試：`local-db.test.ts` 用 `fake-indexeddb`；services 的測試用 in-memory UnitOfWork。

## 3. 領域規則（實作必須遵守）

### 3.1 時間

- 存的時間一律是含毫秒、以 `Z` 結尾的 UTC ISO 字串；顯示時轉成 Account 的時區。時區運算在 `src/utils/time.ts`，用 `Intl` 實作，沒有額外依賴。
- 全天截止日的 `due_at`＝建立當下 Account 時區的隔天 00:00（不含）；準時的條件是 `completed_at < due_at`。之後變更時區也不會回寫（R-21）。
- `week_starts_on` 預設 1（週一），可以改成 7（週日）。

### 3.2 Task 狀態機（`server/domain/task.ts`）

| 原狀態 | 允許的動作（→ 目標狀態） |
| --- | --- |
| not_started | start → in_progress；complete → completed（直接完成，`started_at` 保持 null）；cancel → cancelled |
| in_progress | pause → paused；complete → completed；cancel → cancelled |
| paused | resume → in_progress；complete → completed；cancel → cancelled |
| completed | reopen → in_progress（保留 `started_at`、暫停累計、`realized_value_score`；`started_at` 是 null 時設為 now） |
| cancelled | restore → 取消前是 not_started 就回到 not_started；取消前是 in_progress 或 paused 就回到 **paused** |

- `allowedActions(task)` 是 UI 決定顯示哪些狀態按鈕的唯一依據。`archived_at` 或 `deleted_at` 有值時回傳 `[]`。
- 象限是使用者選的，必填、不預選；系統不會自動改象限。在表單裡改象限不需要確認，但會寫 `task.quadrant_changed` audit。
- 只有使用者從 Now 卡按 Start 或 Complete 時，才保存 RecommendationSnapshot（`acted_action: 'start' | 'complete'`，R-18）。

### 3.3 推薦 priority-v1（`server/algorithms/priority.ts`）

- Eligibility：被封存、刪除、已完成、已取消、暫停、還沒到 `available_from`、被 blocker 擋住、缺估時的 Task 都會排除，並列出**全部**排除原因。
- 分數＝象限基礎分＋截止壓力（上限 40）＋逾期壓力（上限 30）＋延續加分。不重要象限的兩種壓力先封頂再 ×0.4（`importance_factor`），每項各自 `round2`。所以不重要象限最高只有 Q3＝53、Q4＝38，不會超過沒有期限的 Q1（60）。
- 結果是確定性的（相同輸入一定得到相同輸出），並帶 `algorithm_version`。**首次發布後凍結**，之後要改就開 `priority-v2`。

### 3.4 排程（`server/domain/schedule.ts`）

- 只有未完成、有估時的 Task 才能排入（`isSchedulable`）。
- `ends_at ≤ now` 的區塊不能建立（`BLOCK_IN_PAST`）；`starts_at < now < ends_at` 的可以建立。
- 有衝突或超出估時的時候，`planBlock` 回傳 `needsConfirmation`；只有使用者確認（`confirmed: true`）後才會儲存，並記錄 `created_with_conflict`。`is_busy = false` 的事件不算衝突。
- Task 完成或取消後，系統只會**提議**取消之後的 planned 區塊（`futureBlocksOf` → `cancelBlocks`），不會自動取消。

### 3.5 Project（`server/domain/project.ts`）

- 個人 Project；Task 與 Event 可以帶 `project_id`。已封存的 Project 不能再加入新項目。
- 進度＝歸屬該 Project、未刪除、未取消的 Task 中，已完成的比例；沒有 Task 時不顯示 0%。

### 3.6 資料生命週期

- 每個可變實體都有 `version`；寫入時版本不符就 throw `VERSION_CONFLICT`。
- 刪除＝軟刪除（`deleted_at`）。`getAccount` 每次執行時，會永久清除刪除超過 30 天的 Task 與 Project（`purgeExpired`）。CalendarEvent 目前不會被清除，列在 `docs/views/settings.md` 的待辦。
- Audit 和資料變更在同一個 unit of work 寫入。只有「Clear local data」不經軟刪除、也不寫 audit（spec §20.0 豁免）。
- 匯出的 `schema_version: 1` 是 Phase 1 必須能匯入的格式，發布後不得改動形狀。

## 4. 前端

- 路由都在根層：`/overview`、`/projects`、`/projects/[id]`、`/calendar`、`/workshop`、`/analytics`、`/settings`。`/` 用 307 導向 `/overview`（`next.config.ts`），保留給未來的行銷頁；行銷頁上線時刪掉這條 redirect 即可。
- `app/layout.tsx` 載入 Geist（`geist` 套件）與 `globals.css`，並把頁面包在 `AppShell` 裡（裡面有 `TaskEditorProvider` 與 sonner `Toaster`）。
- 頁面都是 Client Component（IndexedDB 只存在瀏覽器）。不使用 Server Actions 或 Route Handlers。
- 可以分享的檢視狀態放在 URL（例如 Overview 的 `?view=`、`?status=`、`?q=`），暫時的 UI 狀態用 `useState`。
- UI 依賴只有 `lucide-react`、`sonner`、`geist`。不裝 `@dnd-kit`、`motion`，也不用全域 store。沒有任何拖曳；唯一的快捷鍵是 `N`（新增 Task）。
- 設計 token 的唯一來源是 `src/app/tokens.css`，由 `src/app/globals.css` 的 `@theme inline` 對照成 Tailwind v4 utility（見 design-system.md §15）。

## 5. 測試與品質閘門

| 指令 | 內容 |
| --- | --- |
| `pnpm typecheck` | `next typegen` ＋ `tsc --noEmit` |
| `pnpm lint`、`pnpm lint:deps` | ESLint（`--max-warnings=0`）、dependency-cruiser 分層規則 |
| `pnpm test` | Vitest：`priority`、`task`、`schedule`、`time`、services、analytics、local-db |
| `pnpm e2e` | Playwright（build 後在 :3100 啟動）：`e2e/smoke.spec.ts` |

## 6. 遷移到 Supabase（之後）

1. 新增 `src/lib/supabase/`，實作同一組 `Repositories`／`UnitOfWork`。
2. 新增 `src/app/api/*` route，在伺服器端呼叫同一組 `createServices`；權限檢查移到伺服器。
3. `data-client.ts` 依登入狀態改接 API client；UI 程式碼不變。
4. 提供「匯入 Guest 資料」：讀取 `schema_version = 1` 的匯出檔，保留原 ID 與時間戳，重新指派 `created_by`，並寫 audit（spec §20.0）。

## 7. 關鍵決策

| 決策 | 理由 |
| --- | --- |
| 單一 Next.js App，用資料夾分層加 dependency-cruiser 強制邊界（取代原本的 pnpm monorepo） | 規模還小，邊界交給工具檢查，不必維護多個 package |
| Guest 資料存在 IndexedDB，UI 只透過 `data-client` 存取 | 之後換後端時不必改 UI；版本檢查、交易、audit 從第一天就和伺服器版一致 |
| 規則寫成框架無關的純函式（`server/domain`、`server/algorithms`） | 可以單元測試；之後伺服器端可以直接重用 |
| 不用快取函式庫，改用「任何寫入就重新查詢」 | Guest 資料量小，一個訂閱機制就夠了 |
| 時間用 UTC ISO 字串，時區運算用 `Intl` | 字串可以排序、可以直接 JSON 化，而且不需要 polyfill |
| 實體欄位沿用 spec 的 snake_case | 和 spec、未來的 API 一對一對照 |
| ID 用 UUIDv7，在用戶端產生 | 時間有序；離線也能產生；Phase 1 匯入時可以沿用 |
