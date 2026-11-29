# Press On 架構（Guest MVP 起點，2026-11-28）

> 狀態：**已通過 Gate 0（有條件，2026-11-28）**，決策見 `docs/decisions/2026-11-28-gate-0.md`（下稱 gate-0）。本版已納入 gate-0 必改項 M-01～M-09（2026-11-28 修訂）。實作計畫：`docs/plans/2026-11-28-guest-mvp.md`。
> 依據：`docs/spec/press-on-product-spec.md`（下稱 spec，v1.1；Phase 0 規則見 spec §20.0）、`docs/spec/spec-review-2026-11-28.md`（下稱 review，條目 `R-xx`）。
> 詞彙：`docs/GLOSSARY.md`。

## 0. 一句話架構

**純函式 domain → 用例層 application（定義兩個 port）→ adapter 實作 port → UI 只透過 `PressOnClient` port 取得資料。** Guest 版的 adapter 是瀏覽器 IndexedDB；之後換成真後端時，UI 改接 HTTP adapter，domain 與 UI 都不用改。

## 1. 分層與依賴方向

```text
        ┌───────────────────────────────────────────────┐
        │ UI（apps/web）                                  │  Next.js 路由、React 元件、TanStack Query
        └──────────────┬────────────────────────────────┘
                       │ 只依賴 PressOnClient 介面與 domain 型別
        ┌──────────────▼────────────────────────────────┐
        │ application（packages/application）            │  用例、PressOnClient 介面、Repository 介面
        └──────────────┬────────────────────────────────┘
                       │ 依賴
        ┌──────────────▼────────────────────────────────┐
        │ domain（packages/domain）                      │  純函式：狀態機、推薦排序、時間、衝突、驗證
        └───────────────────────────────────────────────┘

        ┌───────────────────────────────────────────────┐
        │ infrastructure adapters                        │  adapter-local（Dexie/IndexedDB）
        │ （packages/adapter-*）                          │  未來：adapter-http（呼叫後端 API）
        └───────────────────────────────────────────────┘
          實作 application 的 port；依賴 application + domain
```

### 1.1 依賴規則

| 層 | 可以依賴 | 不可依賴 |
| --- | --- | --- |
| `domain` | `temporal-polyfill`（時間）、`zod`（schema） | React、Next.js、Dexie、瀏覽器 API（`window`、`indexedDB`、`localStorage`）、`Date.now()`、亂數 |
| `application` | `domain` | React、Next.js、Dexie、任何 adapter |
| `adapter-local` | `application`、`domain`、`dexie` | React、Next.js、`apps/web` |
| `apps/web` 一般程式碼 | `application`（只用型別與介面）、`domain`（型別、純顯示輔助函式） | `adapter-*`、`dexie` |
| `apps/web/src/composition/` | 全部 | — 整個 App 唯一能 import adapter 的地方（composition root） |

另外有三條規則：
- domain 不讀時鐘、不產生 ID。`now: Instant`、`newId()` 一律由呼叫端傳入，確保相同輸入得到相同輸出（spec §6.2）。
- domain 函式回傳 `Result`，不 throw。application 把錯誤轉成 `PressOnError` 後 throw，UI 依 `code` 顯示訊息。
- 錯誤碼對齊 spec §16 的分類，見 §3.4，方便之後對應 HTTP 狀態碼。

### 1.2 如何強制

1. **套件邊界**：每一層是獨立的 pnpm workspace package。pnpm 預設是嚴格模式，沒宣告在 `package.json` 的套件無法 import，所以「domain 沒有宣告 react」本身就會擋住。
2. **dependency-cruiser**（`tooling/dependency-cruiser.cjs`，CI 執行 `pnpm lint:deps`）規則：
   - `domain-is-pure`：`packages/domain/**` 不可 import `react`、`next`、`dexie`、`packages/application`、`packages/adapter-*`。
   - `application-no-infra`：`packages/application/**` 不可 import `dexie`、`packages/adapter-*`、`react`。
   - `ui-no-adapters`：`apps/web/src/**` 除了 `apps/web/src/composition/**` 以外，不可 import `@press-on/adapter-*`、`dexie`。
   - `no-circular`：禁止循環依賴。
3. **ESLint `no-restricted-globals`**（只套用在 `packages/domain`、`packages/application`）：禁止 `window`、`document`、`indexedDB`、`localStorage`、`Date.now`、`Math.random`、`crypto`。
4. **`no-restricted-syntax`**：domain 禁止 `new Date()` 不帶參數的寫法（等同讀時鐘）。
5. **contract test**：每個 adapter 都要跑 `packages/application/src/testing/contract/` 的同一套測試，確保可以互換。

## 2. 領域模組與公開介面

每個模組只有一個 `index.ts` 作為公開介面，其他檔案都是內部實作（dependency-cruiser 規則 `no-deep-import`：只能 import 模組的 `index.ts`）。原則是深模組、窄介面：盡量少的函式，背後承擔完整規則。

> 欄位命名：實體欄位沿用 spec 的 `snake_case`，函式與變數用 `camelCase`，這樣實體可以和 spec、未來 API 一對一對照（ADR-08）。

### 2.1 `shared`（基礎型別）

```ts
type Brand<T, B> = T & { readonly __brand: B };
export type Instant = Brand<string, 'Instant'>;   // UTC ISO 8601，毫秒精度，結尾 'Z'
export type LocalDate = Brand<string, 'LocalDate'>; // 'YYYY-MM-DD'
export type TimeZoneId = Brand<string, 'TimeZoneId'>; // IANA，例如 'Asia/Taipei'
export type AccountId = Brand<string, 'AccountId'>;  // UUIDv7
export type TaskId = Brand<string, 'TaskId'>;
export type CalendarEventId = Brand<string, 'CalendarEventId'>;
export type ScheduledBlockId = Brand<string, 'ScheduledBlockId'>;

export type Result<T, E = DomainError> = { ok: true; value: T } | { ok: false; error: E };
export interface DomainError { code: DomainErrorCode; message: string; issues?: FieldIssue[] }
export interface FieldIssue { path: string; code: string; message: string }
export type DomainErrorCode = 'VALIDATION_FAILED' | 'INVALID_TRANSITION' | 'TASK_NOT_MUTABLE' | 'TASK_NOT_SCHEDULABLE' | 'BLOCK_IN_PAST';
```

### 2.2 `time`（時間與時區）

外部只看得到下列函式，內部用 Temporal（polyfill）實作。

```ts
export function parseInstant(iso: string): Result<Instant>;
export function instantFromLocal(date: LocalDate, time: `${number}:${number}`, tz: TimeZoneId): Instant; // DST 採 'compatible'（R-24）
export function toLocalParts(at: Instant, tz: TimeZoneId): { date: LocalDate; time: string; weekday: 1|2|3|4|5|6|7 };
export function startOfLocalDay(date: LocalDate, tz: TimeZoneId): Instant;
export function allDayDueAt(date: LocalDate, tz: TimeZoneId): Instant;           // 隔天 00:00（R-21）
export function weekRange(anchor: Instant, tz: TimeZoneId, weekStartsOn: 1|7): { start: Instant; end: Instant; days: LocalDate[] };
export function diffMs(a: Instant, b: Instant): number;
export function addMinutes(at: Instant, minutes: number): Instant;
export function compareInstant(a: Instant, b: Instant): -1 | 0 | 1;
```

### 2.3 `task`（Task 實體、狀態機、驗證）

```ts
export type TaskStatus = 'not_started' | 'in_progress' | 'paused' | 'completed' | 'cancelled';
export interface Task {
  id: TaskId; title: string; description: string;
  scope: 'individual';                 // Guest 版只有 individual；型別預留 'team'
  project_id: null; milestone_id: null;
  created_by: AccountId; assignee_account_id: AccountId;
  status: TaskStatus; quadrant: Quadrant; version: number;
  available_from: Instant | null; due_at: Instant | null; due_is_all_day: boolean;
  started_at: Instant | null; completed_at: Instant | null;
  pause_count: number; paused_total_ms: number; paused_since: Instant | null;
  reopen_count: number; status_before_cancel: TaskStatus | null;
  estimated_duration_minutes: number | null;
  expected_value_score: 1|2|3|4|5 | null; realized_value_score: 1|2|3|4|5 | null; value_reviewed_at: Instant | null;
  created_at: Instant; updated_at: Instant; archived_at: Instant | null; deleted_at: Instant | null;
}

// 建立與修改：驗證 + 產生副作用紀錄（估時版本、象限歷史），不碰 I/O
export function createTask(input: CreateTaskInput, ctx: { id: TaskId; accountId: AccountId; now: Instant; tz: TimeZoneId; newId: () => string }):
  Result<{ task: Task; estimateRevision: TaskEstimateRevision | null }>;
export function editTask(task: Task, patch: TaskPatch, ctx: { now: Instant; accountId: AccountId; tz: TimeZoneId; newId: () => string }):
  Result<{ task: Task; estimateRevision: TaskEstimateRevision | null; quadrantChange: TaskQuadrantChange | null }>;

// 狀態機：唯一能改 status / started_at / completed_at / 暫停欄位的地方
// 用「動作」而非「目標狀態」表達轉換：restore 的目標由 status_before_cancel 決定，UI 不必知道規則
export type TaskAction = 'start' | 'pause' | 'resume' | 'complete' | 'cancel' | 'reopen' | 'restore';
export function transitionTask(task: Task, action: TaskAction, ctx: { now: Instant; accountId: AccountId; id: string }):
  Result<{ task: Task; change: TaskStatusChange }>;
export function allowedActions(task: Task): TaskAction[];   // 給 UI 決定要顯示哪些按鈕

// 實現價值評分：只限 completed；回傳舊值供 audit（task.value_reviewed）
export function reviewTaskValue(task: Task, score: 1|2|3|4|5, ctx: { now: Instant }): Result<{ task: Task; before: 1|2|3|4|5 | null }>;

export type TaskPatch = Partial<CreateTaskInput>;               // 不含 realized_value_score；估時修改一律記 reason 'correction'
export const taskFormSchema: ZodType<CreateTaskInput>;          // UI 表單與 application 共用
```

狀態轉換規則（spec §5.2 v1.1，gate-0 R-04、R-06）：

| from | 允許的 action → 目標 |
| --- | --- |
| not_started | start → in_progress；**complete → completed（直接完成，`started_at` 保持 null）**；cancel → cancelled |
| in_progress | pause → paused；complete → completed；cancel → cancelled |
| paused | resume → in_progress；complete → completed；cancel → cancelled |
| completed | reopen → in_progress（保留 `started_at`、暫停累計、`realized_value_score`；`started_at` 為 null 時設為 now） |
| cancelled | restore → 取消前為 not_started 時回 not_started；取消前為 in_progress／paused 時回 **paused**（`paused_since = now`；取消前為 in_progress 時 `pause_count + 1`；取消期間不計入暫停總時間） |

`archived_at` 或 `deleted_at` 有值時任何 action 都回 `TASK_NOT_MUTABLE`。

### 2.4 `quadrant`

```ts
export type Quadrant = 'important_urgent' | 'important_not_urgent' | 'not_important_urgent' | 'not_important_not_urgent';
export const QUADRANTS: readonly Quadrant[];
export function isImportant(q: Quadrant): boolean;
export function isUrgent(q: Quadrant): boolean;
```

### 2.5 `prioritization`（Eligibility + Priority Score）

這是整個系統最深的模組：一個函式承擔篩選、評分、排序、解釋四件事。

```ts
export const PRIORITY_ALGORITHM_VERSION = 'priority-v1';
export function rankTasks(input: {
  tasks: Task[];
  blockers: ReadonlyArray<{ task_id: TaskId; blocker_task_id: TaskId }>; // Guest 版為 []
  accountId: AccountId;
  calculatedAt: Instant;
}): RankingResult;

export interface RankingResult {
  algorithm_version: 'priority-v1';
  calculated_at: Instant;
  ranked: RankedTask[];      // 依名次排序
  excluded: ExcludedTask[];  // 列出每筆被排除 Task 的全部原因，不只第一個
}
export interface RankedTask {
  task_id: TaskId; rank: number; score: number;
  components: ScoreComponents;  // { quadrant_base, deadline_pressure, overdue_pressure, continuity_bonus }
  importance_factor: 1 | 0.4;    // 不重要象限的期限與逾期壓力 ×0.4（spec §11.2 v1.1，R-10）
  deadline: { kind: 'none' | 'far' | 'approaching' | 'overdue'; hours: number | null };
}
export type EligibilityReason =
  | 'archived' | 'deleted' | 'completed' | 'cancelled' | 'paused'
  | 'not_yet_available' | 'blocked' | 'missing_estimate' | 'no_permission';
export interface ExcludedTask { task_id: TaskId; reasons: EligibilityReason[] }
```

數值規則（R-11、R-12、R-13）由本模組實作並以 `packages/domain/fixtures/priority-v1/*.json` 鎖定。補充：
- 重要性係數：原始壓力先封頂（deadline ≤ 40、overdue ≤ 30），再乘 `importance_factor`，每個組成各自 `round2`，`score = round2(總和)`。因此不重要象限最高 Q3 = 53、Q4 = 38（不含 continuity），永遠低於沒有期限的 Q1（60）。
- blocker（spec §11.1 v1.1，R-15）：只有在輸入中找得到、未刪除、狀態不是 completed／cancelled 的 blocker 才會阻擋。
- `RecommendationSnapshot`（`prioritization/types.ts`）只在使用者從推薦卡片按「開始」或「完成」時保存，記錄 `acted_action: 'start' | 'complete'`、名次與前 5 名的分數組成（R-18）。
- `priority-v1` 在 Guest MVP 首次發布後凍結；之後修改必須開 `priority-v2`。

### 2.6 `calendar-event`

```ts
export interface CalendarEvent {
  id: CalendarEventId; title: string; description: string; location: string;
  scope: 'individual'; project_id: null; owner_account_id: AccountId;
  all_day: boolean; start_date: LocalDate | null; end_date: LocalDate | null; // all_day 時的事實來源（R-22）
  starts_at: Instant; ends_at: Instant;                                       // 非全天時的事實來源
  is_busy: boolean;                                                           // R-29，預設 true
  version: number; created_by: AccountId; created_at: Instant; updated_at: Instant;
  archived_at: Instant | null; deleted_at: Instant | null;
}
export function createCalendarEvent(input: CalendarEventInput, ctx: { id: CalendarEventId; accountId: AccountId; now: Instant; tz: TimeZoneId }): Result<CalendarEvent>;
export function editCalendarEvent(ev: CalendarEvent, patch: Partial<CalendarEventInput>, ctx: { now: Instant; tz: TimeZoneId }): Result<CalendarEvent>;
export function occupiedInterval(ev: CalendarEvent, tz: TimeZoneId): { starts_at: Instant; ends_at: Instant }; // 全天事件依目前時區推導
```

### 2.7 `schedule`（ScheduledBlock、衝突、估時差額、「現在」）

```ts
export interface ScheduledBlock {
  id: ScheduledBlockId; task_id: TaskId; scheduled_for_account_id: AccountId;
  starts_at: Instant; ends_at: Instant; status: 'planned' | 'cancelled';
  created_with_conflict: boolean; version: number;
  created_by: AccountId; created_at: Instant; updated_at: Instant;
}
export function planBlock(input: { task: Task; starts_at: Instant; ends_at: Instant; existing: ScheduleOccupants; now: Instant;
  ctx: { id: ScheduledBlockId; accountId: AccountId } }): Result<{ block: ScheduledBlock; warnings: ScheduleWarning[] }>;
export function rescheduleBlock(block: ScheduledBlock, next: { starts_at: Instant; ends_at: Instant }, existing: ScheduleOccupants, now: Instant):
  Result<{ block: ScheduledBlock; warnings: ScheduleWarning[] }>;
export function cancelBlock(block: ScheduledBlock, now: Instant): Result<ScheduledBlock>;
export function findConflicts(candidate: { starts_at: Instant; ends_at: Instant; exclude_block_id?: ScheduledBlockId }, existing: ScheduleOccupants): Conflict[];
export function summarizeTaskSchedule(task: Task, blocks: ScheduledBlock[]): { estimate_minutes: number | null; scheduled_minutes: number; unscheduled_minutes: number; exceeds_estimate: boolean };
export function blocksToSuggestCancel(blocks: ScheduledBlock[], at: Instant): ScheduledBlockId[];  // Task 完成或取消時間 at 之後（含）才開始的 planned 區塊
// 「現在」列（R-14、R-16）：涵蓋 now 的 planned 區塊（半開區間；多筆取 starts_at 最早、再比 id）與 busy 事件
export function nowInSchedule(input: { now: Instant; tz: TimeZoneId; blocks: ScheduledBlock[]; events: CalendarEvent[] }):
  { block: ScheduledBlock | null; busyEvents: CalendarEvent[] };

export type ScheduleWarning =
  | { kind: 'conflict'; conflicts: Conflict[] }
  | { kind: 'exceeds_estimate'; scheduled_minutes: number; estimate_minutes: number };
export interface ScheduleOccupants { events: Array<{ id: CalendarEventId; title: string; starts_at: Instant; ends_at: Instant }>; blocks: ScheduledBlock[] }
```

`planBlock` 回傳 `warnings`，不直接拒絕；要不要照存由 application 依使用者的 `confirm` 決定，落實 spec §5.4「顯示衝突並要求確認，不可靜默覆蓋」。

- `planBlock` 在 `ends_at ≤ now` 時回 `BLOCK_IN_PAST`（spec §5.4 v1.1，R-31）；`starts_at < now < ends_at` 可以建立。`rescheduleBlock` 不套用這條（gate-0 原文「既有區塊可以修改」，見計畫 §6 N-01）。
- 對應 Task 已軟刪除的區塊不改狀態，但由用例從 `ScheduleOccupants`、`range` 與 `nowInSchedule` 的輸入中排除（R-28）。
- **Estimate overrun 不在 Guest MVP 實作**（gate-0 M-03，延後項目 3）。條件已寫入 spec §5.1.1 v1.1；日後可由 `scheduled_block.*` audit 與 Task 狀態歷史回推，不會遺失資料。

### 2.8 `audit`

```ts
export type AuditEventType =
  | 'task.created' | 'task.status_changed' | 'task.quadrant_changed' | 'task.value_reviewed'
  | 'task.deleted' | 'task.restored' | 'task.purged'
  | 'calendar_event.deleted' | 'calendar_event.restored' | 'calendar_event.purged'
  | 'scheduled_block.created' | 'scheduled_block.rescheduled' | 'scheduled_block.cancelled'
  | 'account.settings_changed' | 'recommendation.acted';
export interface AuditLogEntry {
  id: string; event_type: AuditEventType; actor_account_id: AccountId;
  target_type: 'task' | 'calendar_event' | 'scheduled_block' | 'account';
  target_id: string; occurred_at: Instant; before: unknown; after: unknown;
}
export function auditEntry(e: Omit<AuditLogEntry, 'id' | 'occurred_at'>, ctx: { id: string; now: Instant }): AuditLogEntry;
```

各事件的 `before`／`after`（gate-0 M-04 新增的兩項以粗體標示）：

| 事件 | before | after |
| --- | --- | --- |
| `task.status_changed` | `{ status }` | `{ status }` |
| `task.quadrant_changed` | `{ quadrant }` | `{ quadrant }` |
| **`task.value_reviewed`** | `{ realized_value_score }`（舊值，可為 null） | `{ realized_value_score }` |
| **`scheduled_block.created`** | `null` | `{ task_id, starts_at, ends_at, created_with_conflict }` |
| `scheduled_block.rescheduled` | `{ starts_at, ends_at }` | `{ starts_at, ends_at }` |
| `scheduled_block.cancelled` | `{ status: 'planned' }` | `{ status: 'cancelled' }` |
| `account.settings_changed` | 只含變更的欄位 | 只含變更的欄位 |
| `recommendation.acted` | `null` | `{ rank, action, algorithm_version, calculated_at }` |
| `*.created`／`*.deleted`／`*.restored`／`*.purged` | 依事件 | 依事件（purged 只記 ID 與類型） |

「清除本機資料」不寫任何 audit（spec §20.0 豁免）。

### 2.9 `account`（Account／Guest identity）

```ts
export interface Account {
  id: AccountId; kind: 'guest';            // 未來加入 'registered'
  email: null; display_name: string; avatar_url: null;
  timezone: TimeZoneId; locale: 'zh-TW'; week_starts_on: 1 | 7; version: number;
  created_at: Instant; updated_at: Instant; deleted_at: null;
}
export function createGuestAccount(ctx: { id: AccountId; now: Instant; detectedTimeZone: string }): Account;
export function canAccess(account: Account, resource: { scope: 'individual'; created_by: AccountId }): boolean; // 擁有權檢查，預留權限矩陣
```

### 2.10 `project`（佔位）

Guest 版不建立 Project 實體。只保留型別 `ProjectId` 與 `Task.project_id: null`，讓 schema 形狀和 spec 一致。Project 頁面是 UI 佔位頁。之後的 Projects and Team 階段再新增 `project` 模組（Project、ProjectMember、Milestone、權限矩陣）。

## 3. Port 與 Adapter

系統有兩個 seam，各自有兩個以上的 adapter，所以都是真實存在的 seam，不是假設性的（ADR-03）。

| Seam | 介面 | 現在的 adapter | 未來的 adapter |
| --- | --- | --- | --- |
| UI ↔ 應用 | `PressOnClient` | `createLocalClient()`（用例 + 本機 repository） | `createHttpClient()`（呼叫後端 API，用例在伺服器上執行） |
| 用例 ↔ 儲存 | `Repositories` + `UnitOfWork`（加上 `StorageAdmin`） | Dexie（IndexedDB）、in-memory（測試用） | 若後端採 TS（R-03 選項 B）：MySQL |

### 3.1 `PressOnClient`（UI 唯一的資料入口）

```ts
// packages/application/src/ports/press-on-client.ts
export interface PressOnClient {
  session: SessionPort;
  tasks: TaskPort;
  schedule: SchedulePort;
  recommendations: RecommendationPort;
  data: DataPort;
  /** 資料變更通知；本機版用 BroadcastChannel 跨分頁，HTTP 版可用 SSE／輪詢 */
  onChange(listener: (notice: ChangeNotice) => void): () => void;
}

export type ChangeNotice =
  | { entity: 'task' | 'calendar_event' | 'scheduled_block' | 'account' | 'suggestion'; ids: string[] }
  | { entity: 'reset' };   // clearAll 之後：UI 清空快取並重新載入

export interface SessionPort {
  /** Guest：第一次呼叫時建立 Guest Account；之後回傳同一個 */
  current(): Promise<Account>;
  updateSettings(expectedVersion: number, patch: { display_name?: string; timezone?: TimeZoneId; week_starts_on?: 1 | 7 }): Promise<Account>;
}

export interface TaskPort {
  list(filter?: TaskFilter): Promise<Task[]>;
  get(id: TaskId): Promise<Task>;                                       // 找不到：NOT_FOUND
  create(input: CreateTaskInput): Promise<Task>;
  update(id: TaskId, expectedVersion: number, patch: TaskPatch): Promise<Task>;
  changeStatus(id: TaskId, expectedVersion: number, action: TaskAction): Promise<Task>;
  remove(id: TaskId, expectedVersion: number): Promise<void>;          // 軟刪除
  restore(id: TaskId): Promise<Task>;
  reviewValue(id: TaskId, expectedVersion: number, score: 1|2|3|4|5): Promise<Task>;  // 只限 completed；寫 task.value_reviewed
}
export interface TaskFilter { statuses?: TaskStatus[]; quadrants?: Quadrant[]; deleted?: 'exclude' | 'only' }

export interface SchedulePort {
  range(range: { start: Instant; end: Instant }): Promise<{ events: CalendarEvent[]; blocks: ScheduledBlock[]; tasks: Task[] }>;
  summaries(taskIds: TaskId[]): Promise<Record<TaskId, TaskScheduleSummary>>;
  createBlock(input: { task_id: TaskId; starts_at: Instant; ends_at: Instant }, confirm?: Confirmations): Promise<ScheduledBlock>;
  updateBlock(id: ScheduledBlockId, expectedVersion: number, next: { starts_at: Instant; ends_at: Instant }, confirm?: Confirmations): Promise<ScheduledBlock>;
  cancelBlock(id: ScheduledBlockId, expectedVersion: number): Promise<ScheduledBlock>;
  createEvent(input: CalendarEventInput): Promise<CalendarEvent>;
  updateEvent(id: CalendarEventId, expectedVersion: number, patch: Partial<CalendarEventInput>): Promise<CalendarEvent>;
  removeEvent(id: CalendarEventId, expectedVersion: number): Promise<void>;
  restoreEvent(id: CalendarEventId): Promise<CalendarEvent>;
  suggestions(): Promise<ScheduleSuggestion[]>;   // Guest MVP 只有完成／取消後的「取消未來區塊」建議
  resolveSuggestion(id: string, decision: 'accept' | 'dismiss'): Promise<void>;
}
/** 未帶 confirm 而有警告時 throw PressOnError('CONFIRMATION_REQUIRED', { warnings }) */
export interface Confirmations { conflicts?: true; exceeds_estimate?: true }

export interface RecommendationPort {
  now(): Promise<RankingResult>;                  // adapter 用注入的 clock 決定 calculated_at
  /** R-18：只在使用者從推薦卡片按「開始」或「完成」時呼叫，且必須在 changeStatus 之前；task_id 不在 ranked 中時 VALIDATION_FAILED */
  recordAction(input: { calculated_at: Instant; task_id: TaskId; action: 'start' | 'complete' }): Promise<void>;
}

export interface DataPort {
  /** payload keys：account、tasks、calendar_events、scheduled_blocks、history、audit_log、suggestions、recommendation_snapshots。
   *  schema_version = 1 是 Phase 1 必須能匯入的格式（spec §20.0），發布後不得改動 */
  exportAll(): Promise<{ schema_version: 1; exported_at: Instant; payload: GuestExportPayload }>;
  /** 永久清除整個本機資料庫（spec §20.0 豁免：不經軟刪除、不寫 audit）；之後 session.current() 會建立新的 Guest Account */
  clearAll(): Promise<void>;
}
```

### 3.2 `Repositories` 與 `UnitOfWork`（儲存 seam）

```ts
// packages/application/src/ports/repositories.ts
export interface UnitOfWork {
  /** 函式內所有讀寫屬於同一個交易；throw 會整批回滾（spec §18 不得部分寫入） */
  run<T>(fn: (repos: Repositories) => Promise<T>): Promise<T>;
}
export interface Repositories {
  accounts: EntityStore<Account, AccountId> & { findGuest(): Promise<Account | null> };
  tasks: EntityStore<Task, TaskId> & { query(f: TaskFilter & { accountId: AccountId }): Promise<Task[]> };
  calendarEvents: EntityStore<CalendarEvent, CalendarEventId> & { overlapping(r: { start: Instant; end: Instant }, accountId: AccountId): Promise<CalendarEvent[]> };
  scheduledBlocks: EntityStore<ScheduledBlock, ScheduledBlockId> & {
    overlapping(r: { start: Instant; end: Instant }, accountId: AccountId): Promise<ScheduledBlock[]>;
    byTask(taskId: TaskId): Promise<ScheduledBlock[]>;
  };
  history: AppendOnly<TaskStatusChange | TaskQuadrantChange | TaskEstimateRevision>;
  audit: AppendOnly<AuditLogEntry>;
  suggestions: EntityStore<ScheduleSuggestion, string> & { open(accountId: AccountId): Promise<ScheduleSuggestion[]> };
  recommendationSnapshots: AppendOnly<RecommendationSnapshot>;
  meta: { get(key: 'guest_account_id' | 'last_purge_at'): Promise<string | null>; set(key: 'guest_account_id' | 'last_purge_at', value: string): Promise<void> };
}
export interface EntityStore<T extends { id: K }, K> {
  get(id: K): Promise<T | null>;
  /** expectedVersion=null 表示新建；版本不符 throw StorageVersionConflict（compare-and-set） */
  put(entity: T, expectedVersion: number | null): Promise<void>;
  purgeDeletedBefore(cutoff: Instant): Promise<K[]>;
}
export interface AppendOnly<T> { append(...items: T[]): Promise<void> }

// packages/application/src/ports/storage-admin.ts
/** 只給 DataPort.clearAll 使用；不在 UnitOfWork.run 內呼叫。in-memory：清空所有集合；Dexie：close → Dexie.delete → open */
export interface StorageAdmin { wipe(): Promise<void> }
```

這組介面刻意沒有 `delete`。軟刪除是 domain 改 `deleted_at` 後 `put`；永久清除只能透過 `purgeDeletedBefore`。這讓「軟刪除 30 天」在介面層就無法被繞過。唯一的例外是 `StorageAdmin.wipe()`，它是獨立的窄介面，只清除整個資料庫（spec §20.0「清除本機資料」），不能用來刪除單筆資料。

### 3.3 用例（application）如何組合

`createApplication({ uow, storage, clock, ids, changeFeed, detectTimeZone }) → PressOnClient`。每個用例的流程固定為：

1. `uow.run`（交易開始）
2. 讀取實體 → 用 `canAccess` 做擁有權檢查（`FORBIDDEN`／`NOT_FOUND`）
3. 呼叫 domain 純函式（例如 `transitionTask`）→ 得到新實體與歷史紀錄
4. 用 `put(entity, expectedVersion)` 寫入（版本不符時轉成 `VERSION_CONFLICT`，附最新資料）
5. 在同一交易內 `append` history 與 audit
6. 交易成功後 `changeFeed.publish(notice)`

### 3.4 錯誤模型

```ts
export class PressOnError extends Error {
  code: 'NOT_FOUND' | 'FORBIDDEN' | 'VERSION_CONFLICT' | 'VALIDATION_FAILED' | 'INVALID_TRANSITION'
      | 'TASK_NOT_MUTABLE' | 'TASK_NOT_SCHEDULABLE' | 'BLOCK_IN_PAST' | 'CONFIRMATION_REQUIRED' | 'STORAGE_UNAVAILABLE';
  issues?: FieldIssue[];        // VALIDATION_FAILED
  latest?: unknown;             // VERSION_CONFLICT
  warnings?: ScheduleWarning[]; // CONFIRMATION_REQUIRED
}
```

對應 HTTP（未來）：NOT_FOUND→404、FORBIDDEN→403（或依 spec §16 改回 404）、VERSION_CONFLICT→409、VALIDATION_FAILED／INVALID_TRANSITION／TASK_NOT_MUTABLE／TASK_NOT_SCHEDULABLE／BLOCK_IN_PAST→422、CONFIRMATION_REQUIRED→422（帶 warnings）。

### 3.5 Guest 版本機儲存（`packages/adapter-local`）

- **Dexie 4 + IndexedDB**，資料庫名稱 `press-on-guest`，schema 版本從 1 開始，用 Dexie `version(n).upgrade()` 做 migration。
- Tables 與索引：
  - `meta`（key）：`guest_account_id`、`last_purge_at`
  - `accounts`（id）
  - `tasks`（id, status, deleted_at, created_by）
  - `calendar_events`（id, starts_at, ends_at, deleted_at）
  - `scheduled_blocks`（id, task_id, starts_at, ends_at, status）
  - `history`（id, task_id, kind, occurred_at）
  - `audit_log`（id, target_id, occurred_at）
  - `suggestions`（id, status）
  - `recommendation_snapshots`（id, calculated_at）
- `UnitOfWork.run` 對應到 `db.transaction('rw', 所有 tables, fn)`。fn 內只能做 Dexie 操作，不能 await 其他非 IndexedDB 的 Promise，否則交易會自動提交。因此用例在交易內只呼叫純函式。
- 時鐘：`clock: () => Instant`；ID：`uuidv7()`。兩者都在 composition root 注入。
- 跨分頁：成功寫入後透過 `BroadcastChannel('press-on:changes')` 廣播 `ChangeNotice`；版本檢查負責處理兩個分頁同時編輯的情況。
- 開機程序（`SessionPort.current()` 第一次呼叫時）：建立或讀取 Guest Account → 清除超過 30 天的軟刪除資料（每天最多一次）。沒有 overrun 偵測（gate-0 M-03）。
- 持久化：composition root（`apps/web/src/composition/persist.ts`）在開機時呼叫一次 `navigator.storage.persist()`（R-42）；這是瀏覽器 API，不放在 application。
- 清除本機資料：`StorageAdmin.wipe()` = `db.close()` → `Dexie.delete('press-on-guest')` → 重新 `open()`；用例接著重設開機 memo，並廣播 `{ entity: 'reset' }`，所有分頁清空快取並重新載入。
- 不能用 IndexedDB 時（例如部分瀏覽器的隱私模式）throw `STORAGE_UNAVAILABLE`，UI 顯示說明頁。
- 也提供 **in-memory adapter**（`packages/application/src/testing/in-memory.ts`）給用例單元測試；contract test 對兩個 adapter 都跑。

### 3.6 遷移到真後端與 Auth

| 步驟 | 變更 | 不變 |
| --- | --- | --- |
| 1. 後端上線 | 新增 `packages/adapter-http`：實作 `PressOnClient`，呼叫後端 API。型別由後端 OpenAPI 產生（spec §15.4），在 adapter 內轉換成 domain 型別。 | UI、domain、`PressOnClient` 介面 |
| 2. Auth | `SessionPort.current()` 改成讀取伺服器 session；未登入時 throw `UNAUTHENTICATED`（新增錯誤碼），UI 導向登入頁。`Account.kind` 加入 `'registered'`。 | 其他 port |
| 3. 授權 | 權限檢查移到伺服器。前端的 `canAccess` 只用來決定按鈕顯示與否（spec §4）。 | domain 權限規則的語意（伺服器端重用或移植） |
| 4. Guest 資料搬遷 | 用 `DataPort.exportAll()` 的 JSON（`schema_version = 1`）加上伺服器的匯入端點（spec §20.0 承諾）。Guest 版本身不提供匯入。 | ID、時間戳（UUIDv7 可直接沿用） |
| 5. composition root | `apps/web/src/composition/client.ts` 依環境選擇 `createLocalClient`（Guest）或 `createHttpClient`（登入）。 | 其他所有 UI 程式碼 |

後端語言（R-03）：
- **選項 A（FastAPI）**：Python 依 `packages/domain/fixtures/` 重新實作 domain 並通過同一套 fixtures；`packages/application` 的用例當作規格參考。
- **選項 B（TS 後端）**：伺服器直接重用 `packages/domain` 與 `packages/application`，只新增 MySQL repository adapter（並跑同一套 contract test）。

## 4. 前端架構

### 4.1 路由結構

`/` 保留給未來的行銷頁，App 本體全部放在 `/app/...`。

```text
apps/web/src/app/
├── layout.tsx                    # <html>、字型（next/font 自架 Geist、Noto Sans TC）、globals.css
├── (marketing)/                  # 未來的行銷頁；Guest MVP 不建立此資料夾
└── app/                          # URL 前綴 /app
    ├── layout.tsx                # ClientProviders：PressOnClient、QueryClient、GuestGate
    ├── (shell)/
    │   ├── layout.tsx            # Sidebar（spec §9 順序）＋主內容區
    │   ├── overview/page.tsx     # /app/overview?view=next|quadrant|all（預設 next）
    │   ├── projects/page.tsx     # 佔位
    │   ├── schedule/page.tsx     # /app/schedule?week=2026-11-23&plan=<taskId>（M2）
    │   ├── workshop/page.tsx     # 佔位
    │   ├── messages/page.tsx     # 佔位
    │   ├── analytics/page.tsx    # 佔位
    │   └── settings/page.tsx     # 個人資料、時間、資料（匯出、清除本機資料）、垃圾桶
    └── page.tsx                  # /app → /app/overview
```

- **Sidebar 標籤**：路由與程式識別字用英文（`overview`、`schedule`…），畫面顯示中文：總覽／專案／排程／協作板／訊息／分析／設定（gate-0 §7 問題 1；對照見 `docs/GLOSSARY.md`「UI 標籤對照」）。Sidebar 只有 spec §9 的項目，沒有「更新與說明」分組，不提供手動收合（1024–1179px 自動窄欄）。
- **總覽三種檢視**：同一個頁面以分段控制「建議順序｜四象限｜全部任務」切換，狀態放在 `?view=`（gate-0 M-06、R-32）。四象限是唯讀分組（只含未完成的 Task，格內依推薦排序）；全部任務的篩選放在 `?status=`、`?quadrant=`（逗號分隔）。不新增 Tasks 導覽項目。
- **`/` 的處理**：Guest MVP 在 `next.config.ts` 的 `redirects()` 加入 `/` → `/app/overview`（`permanent: false`，307）。之後加入行銷頁時，只要刪掉這條 redirect、新增 `(marketing)/page.tsx`，App 路由完全不用搬動。
- **為什麼用 `/app` 前綴，不用子網域**：子網域（`app.press-on.com`）需要部署與 cookie 網域決策，這些在 spec §2.2 都是延後項目；前綴不需要任何基礎設施，以後要改成子網域也只是加一層 rewrite。`(marketing)` 與 `app/` 兩個子樹也讓各自的 layout（行銷頁不載入 QueryClient 與 IndexedDB）完全分開。
- **為什麼不把 App 放在根路徑、行銷頁放 `/home`**：使用者分享的 App 連結和 SEO 首頁會搶同一個 `/`，以後改動的成本最高。

### 4.2 渲染策略

- `app/app/layout.tsx` 是 Client Component 邊界：IndexedDB 只存在於瀏覽器，所以 App 的資料區一律在 client 渲染。`GuestGate` 在 `session.current()` 完成前顯示骨架畫面，避免 hydration mismatch。
- 外框（字型、`<html>`）仍是 Server Component，保留未來 SSR 的空間。
- Guest MVP 不使用 Server Actions、Route Handlers、`cookies()`，避免讓領域規則跑到 Next.js 伺服器端（spec §15.4）。

### 4.3 狀態管理與資料流

| 狀態類型 | 放在哪裡 | 工具 |
| --- | --- | --- |
| 領域資料（Task、事件、區塊、推薦） | `PressOnClient` → TanStack Query 快取 | `@tanstack/react-query` v5 |
| 可分享的檢視狀態（目前週、篩選） | URL search params | `useSearchParams` |
| 暫時 UI 狀態（對話框開關、hover） | 元件 local state | `useState` |
| 表單 | React Hook Form + `taskFormSchema`（domain 的 zod） | `react-hook-form`、`@hookform/resolvers` |

不引入全域 store（Redux、Zustand）。

- **Query keys**（`apps/web/src/data/query-keys.ts`）：`['tasks', filter]`、`['task', id]`、`['schedule', start, end]`、`['summaries', ids]`、`['recommendations']`、`['suggestions']`、`['session']`。
- **失效策略**：`client.onChange(notice)` → 依 `notice.entity` 讓對應 key 失效（task 變更也會讓 `recommendations`、`summaries`、`schedule`、`suggestions` 失效；`suggestion` 讓 `suggestions` 失效）。`{ entity: 'reset' }` → `queryClient.clear()` 並重新載入 `/app/overview`。同一分頁的 mutation 和其他分頁的 BroadcastChannel 通知走同一條路徑。
- **推薦的時間基準**：`recommendations` query 設 `refetchInterval: 60_000`，畫面顯示 `calculated_at`（「09:41 計算」）。
- **版本衝突**：mutation 收到 `VERSION_CONFLICT` 時，以 `latest` 更新快取，但**保留表單中使用者的輸入**；表單頂部顯示「這項任務已在其他地方被修改。」與「載入最新版本」（會捨棄目前輸入，需要確認）。不碰剪貼簿（gate-0 §5.3 第 20 條）。
- **確認流程**：收到 `CONFIRMATION_REQUIRED` 時開啟確認對話框，列出 warnings；使用者確認後帶 `confirm` 重送。確認只用於系統提出的變更與容易誤觸的操作；使用者在 Task 表單裡自己改象限**不跳確認**（仍寫 audit 與象限歷史）。
- **對話框**：所有對話框（含右側 Drawer 外觀的 Task 表單）都是模態：背幕、焦點鎖定、`Esc` 關閉、焦點回到觸發元素。

### 4.4 設計 token 接入 Tailwind（v4）

- **唯一來源：`packages/design-tokens/tokens.css`**（frontend-designer 擁有；gate-0 §8、M-05）。T1.1 以 `git mv docs/design/tokens.css packages/design-tokens/tokens.css` 搬移；之後只改這一份。沒有 `docs/design/` 副本、沒有 `apps/web/src/styles/` 副本，也沒有 `sync:tokens` 腳本或 CI 步驟。
- `apps/web/src/app/globals.css`（完整對照表以 `docs/design/design-system.md` **§15.2** 為準）：

  ```css
  @import "tailwindcss";
  @import "@press-on/design-tokens/tokens.css";
  @theme inline {
    /* 顏色：每個語意 token 原名對照成 --color-<原名>，utility 即 bg-<原名>／text-<原名>／border-<原名> */
    --color-surface-panel: var(--surface-panel);   /* → bg-surface-panel */
    --color-text-primary: var(--text-primary);     /* → text-text-primary */
    --color-q1-bg: var(--q1-bg);                   /* → bg-q1-bg */
    /* … 其餘依 design-system.md §15.2 */
    /* 字族：token 原名是 --font-family-*，不可寫成 --font-sans: var(--font-sans)（自我引用循環） */
    --font-sans: var(--font-family-sans);
    --font-mono: var(--font-family-mono);
  }
  ```
- 與 Tailwind 命名空間同名的 token（`--radius-*`、`--ease-*`、`--shadow-*`）由 `tokens.css` 直接覆蓋，不需對照；字級與環線的轉接規則見 design-system.md §15.1。
- 元件只能使用語意 token 產生的 utility（`bg-surface-panel`、`text-q1-ink`），不能直接用 primitive（`--po-*`）或 Tailwind 預設色（`bg-gray-100`）。lint 規則見 design-system.md §15.3。
- 字型用 `next/font` 在 build 時自架（`geist` 套件與 `next/font/google` 的 Noto Sans TC），不在執行時連到 Google Fonts；字型變數指定到 `--font-family-sans`。
- 象限顏色只透過 `quadrantTone(q)` → `'q1' | 'q2' | 'q3' | 'q4'`，集中在 `apps/web/src/ui/quadrant.ts` 對應。錯誤與危險狀態用獨立的 danger token，不沿用 q1 coral。
- UI 依賴只允許 shadcn/ui（Radix）、`lucide-react`、`sonner`、`react-day-picker`；不安裝 `@dnd-kit`、`motion`（gate-0 §1.1）。

## 5. 目錄結構草案

```text
press-on/
├── apps/
│   └── web/                      # Next.js App Router（UI 層）
│       ├── src/app/              # 路由（見 §4.1）
│       ├── src/features/         # overview/、tasks/、schedule/、settings/、placeholders/
│       ├── src/ui/               # 套用 token 的基礎元件（Button、Dialog、Field…）
│       ├── src/data/             # ClientProvider、query hooks、query keys、錯誤對應
│       ├── src/composition/      # composition root：唯一 import adapter 的地方
│       ├── src/i18n/             # zh-TW.ts 字串表
│       └── e2e/                  # Playwright
├── packages/
│   ├── domain/                   # 純函式領域（src/<module>/index.ts、fixtures/）
│   ├── application/              # 用例、ports、errors、testing/（contract、in-memory）
│   ├── adapter-local/            # Dexie／IndexedDB、BroadcastChannel change feed
│   └── design-tokens/            # tokens.css：設計 token 唯一來源（frontend-designer 擁有）
├── tooling/                      # eslint、dependency-cruiser、tsconfig 基底
├── docs/                         # spec、plans、architecture、design、adr、GLOSSARY.md
├── package.json / pnpm-workspace.yaml
└── .github/workflows/ci.yml      # typecheck、lint、lint:deps、test、e2e
```

未來：`apps/api`（後端，依 R-03 決定語言）、`packages/adapter-http`、`packages/api-client`（OpenAPI 產生）。

## 6. 圖

### 6.1 系統架構

```mermaid
flowchart TB
  subgraph Browser["瀏覽器"]
    subgraph Web["apps/web（Next.js App Router）"]
      Routes["/app/... 路由與頁面"]
      Features["features：overview / tasks / schedule / settings"]
      Query["TanStack Query 快取"]
      Comp["composition root"]
    end
    subgraph App["packages/application"]
      Client["PressOnClient 介面"]
      UseCases["用例（交易、權限、版本、audit）"]
      Repos["Repositories / UnitOfWork 介面"]
    end
    Domain["packages/domain（純函式）<br/>task 狀態機・prioritization・schedule・time"]
    subgraph Local["packages/adapter-local"]
      Dexie["Dexie repositories"]
      BC["BroadcastChannel change feed"]
    end
    IDB[("IndexedDB<br/>press-on-guest")]
  end

  Routes --> Features --> Query --> Client
  Comp -. 建立並注入 .-> Client
  Client --> UseCases --> Domain
  UseCases --> Repos
  Dexie -. 實作 .-> Repos
  Dexie --> IDB
  UseCases --> BC
  BC -. onChange 讓快取失效 .-> Query

  subgraph Future["未來（Phase 1+）"]
    Http["packages/adapter-http"]
    API["後端 API + Auth<br/>（FastAPI 或 TS，見 R-03）"]
    DB[("MySQL")]
  end
  Comp -. 登入後改用 .-> Http
  Http -. 實作 .-> Client
  Http --> API --> DB
```

### 6.2 資料流程：建立 Task → 推薦排序 → Overview 顯示

```mermaid
sequenceDiagram
  autonumber
  actor U as 使用者
  participant F as TaskForm（RHF + taskFormSchema）
  participant Q as TanStack Query
  participant C as PressOnClient（local）
  participant UC as 用例 createTask
  participant D as domain
  participant R as Dexie（交易）
  participant BC as ChangeFeed
  participant O as Overview

  U->>F: 填寫標題、象限、截止日、估時
  F->>F: zod 驗證（失敗則顯示欄位錯誤）
  F->>Q: mutate(create)
  Q->>C: tasks.create(input)
  C->>UC: 執行
  UC->>R: uow.run 開始交易
  UC->>D: createTask(input, {id, accountId, now, tz, newId})
  D-->>UC: Task + TaskEstimateRevision
  UC->>R: tasks.put(task, null)、history.append、audit.append(task.created)
  R-->>UC: commit
  UC->>BC: publish({entity:'task', ids:[id]})
  BC-->>Q: invalidate ['tasks'], ['recommendations']
  Q->>C: recommendations.now()
  C->>R: 讀取 tasks（未刪除、本人）
  C->>D: rankTasks({tasks, blockers:[], accountId, calculatedAt: clock()})
  D-->>C: RankingResult（ranked + excluded + components, priority-v1）
  C-->>Q: RankingResult
  Q-->>O: 重新渲染
  O-->>U: 「現在最該做」卡片＋分數拆解、接下來清單、需要處理（例如缺估時）
```

## 7. 關鍵架構決策（ADR 摘要）

架構確認後，各條會拆成 `docs/adr/000N-*.md`。

| ADR | 決策 | 理由 | 被否決的方案 |
| --- | --- | --- | --- |
| 01 | Guest 版資料存 IndexedDB，UI 只透過 `PressOnClient` 存取 | 之後換後端不必改 UI；版本檢查、交易、audit 的形狀從第一天就和伺服器版一致 | 元件直接用 Dexie（會綁死儲存）；在 UI 用 Dexie `liveQuery`（反應式查詢無法換成 HTTP）；先做後端再做前端（拖慢使用者驗證） |
| 02 | domain 與 application 寫成框架無關的 TS 套件，附 JSON conformance fixtures | 純函式可單元測試；fixtures 讓未來 Python 或 TS 後端都能證明結果一致 | 規則寫在 React hooks 裡（無法重用與測試）；等 Python 後端完成才寫規則（Guest 版做不出來） |
| 03 | 兩個 seam：`PressOnClient`（UI↔應用）與 `Repositories/UnitOfWork`（用例↔儲存） | 前者讓後端上線時用例可以整批移到伺服器；後者讓用例能用 in-memory 快速測試，TS 後端也能重用 | 只有 repository seam（後端上線時用例會留在瀏覽器，權限無法在伺服器驗證）；只有 client seam（用例只能透過 IndexedDB 慢速測試） |
| 04 | App 放在 `/app/...`，`/` 保留給行銷頁；目前用暫時性 redirect | 加入行銷頁時零搬遷；兩邊的 layout 與依賴可以分開 | 子網域（需要部署決策）；App 放根路徑、行銷放 `/home`（衝突與 SEO 問題） |
| 05 | Next.js App Router，Guest 版以 client 渲染為主 | 和 spec §15 一致，以後 SSR、cookie session、BFF 都能沿用 | Vite + React SPA（目前比較輕，但 Phase 1 要整個搬到 Next.js）；Remix／TanStack Start（偏離 spec） |
| 06 | Dexie 4 包 IndexedDB | 有交易、索引、版本 migration、`fake-indexeddb` 可測試 | localStorage（同步阻塞、約 5MB、沒有交易）；`idb`（太薄，migration 要自己寫）；SQLite WASM／OPFS、PGlite（套件體積大、Safari 相容風險，對 MVP 過度） |
| 07 | 時間：domain 用 UTC ISO 字串（`Instant`），時區運算由 `time` 模組包 Temporal polyfill | 字串可排序、可直接 JSON 化、方便 IndexedDB 索引；Temporal 對 IANA 時區與 DST 處理正確 | 直接用 `Date` 運算（時區與 DST 錯誤多）；`date-fns-tz`／`dayjs`（可行，但 zoned 運算的 API 不如 Temporal 完整，未來也會被原生 Temporal 取代） |
| 08 | 實體欄位用 spec 的 snake_case | 和 spec、未來 API 一對一對照，減少轉換錯誤 | camelCase（TS 慣例，但要在每個 adapter 寫轉換） |
| 09 | 用 pnpm workspace 套件與 dependency-cruiser 強制分層 | 邊界由工具檢查，不靠 code review 記憶 | 單一套件加資料夾慣例（容易被跨層 import 侵蝕）；Nx／Turborepo 的 module boundary（目前規模不需要） |
| 10 | IDs 用 UUIDv7，由用戶端產生 | 時間有序，tie-break 字典序等於建立順序；離線可產生；可兼作 idempotency key | 自增整數（Guest 與伺服器會衝突）；UUIDv4（無序）；ULID（UUID 欄位相容性較差） |

## 8. 審查清單（Gate 0 已審查：五點全部通過，見 gate-0 §1.1）

1. 分層與依賴方向（§1），以及用 dependency-cruiser 強制的方式。
2. 兩個 seam 與 `PressOnClient`／`Repositories` 介面形狀（§3）。
3. 路由：`/` 暫時 redirect 到 `/app/overview`，App 全部放在 `/app/...`（§4.1）。
4. 技術棧：Next.js App Router、TypeScript strict、Tailwind v4、TanStack Query、RHF + zod、Dexie、Temporal polyfill、Vitest、fast-check、Playwright（§4、ADR）。
5. 後端語言（R-03）是否延到 Phase 1 前再決定（本架構兩種選項都相容）。
