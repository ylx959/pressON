# Workshop

> 路由：`/workshop`（Board 清單）、`/workshop/[id]`（Board 畫布）。
> 程式：`src/views/workshop.tsx`、`src/components/workshop/*`。
> 依據：spec §8（即時協作）、§13（Workshop v1）；Board 清單的需求由使用者提出（2026-11-29）。狀態記號同 [README](./README.md)。

## 目的

Miro 式白板：在無限畫布上整理想法，之後和 Project 成員即時共同編輯。進入 Workshop 時先看到自己所有的 Board，可以篩選、切換清單或格狀顯示，再點進某一張 Board。

**目前狀態（2026-11-29）**：Board 清單與 Board 資料已完成（只存在本機的 Private Board）；畫布仍是 scaffold，沒有物件功能，也還不會產生縮圖。

## 資料：Board

依 spec §13.2 的 metadata，加上清單需要的欄位。Guest 版存在 IndexedDB（新增 `boards` table，透過 repository 介面存取）。

| 欄位 | 說明 |
| --- | --- |
| `id` | UUIDv7 |
| `title` | 必填，1–120 字，前後空白自動去掉；新建時預設 "Untitled board" |
| `scope` | `individual`（Private）或 `team`（Team）。Guest 版只能建立 `individual` |
| `project_id` | 選填。Private 和 Team Board 都可以連到一個 Project，也可以不連（使用者決定，2026-11-29） |
| `created_by` | 建立者 Account ID |
| `created_at`、`updated_at` | `updated_at` 在 Board **內容**或 metadata 變更時更新 |
| `last_opened_at` | 本人最後一次打開的時間（排序用；屬於個人狀態，Team 版時改存在每位成員自己的紀錄） |
| `thumbnail` | 縮圖（見「縮圖」一節），可為 null |
| `version` | 樂觀鎖，過期的寫入丟 `VERSION_CONFLICT` |
| `archived_at`、`deleted_at` | 軟刪除 30 天，之後永久清除 |
| `sync_room_id` | Team 版即時同步用，Guest 版為 null |

Board 的**內容**（畫布上的物件）和 metadata 分開存放（`board_documents`），清單頁只讀 metadata 與縮圖，不載入內容。

Audit：`board.created`、`board.renamed`（before／after 為 `{ title }`）、`board.duplicated`、`board.deleted`、`board.restored`，和資料變更寫在同一個 unit of work。

## `/workshop`：Board 清單

### 版面

```
TopBar：Guest › Workshop                                              [+ New board]
PageHeader：Boards                       [Search…] [Updated ⌄] [All|Private|Team] [≡|▦]
──────────────────────────────────────────────────────────────────────────────────
清單模式（預設）
┌──────────────────────────────────────────────────────────────────────────────┐
│ ▢  Launch brainstorm        🔒 Private   Launch        Edited 2 hours ago  ⋯ │
└──────────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────────────────────┐
│ ▢  Q1 roadmap               👥 Team      Roadmap       Edited yesterday    ⋯ │
└──────────────────────────────────────────────────────────────────────────────┘

格狀模式
┌───────────────┐ ┌───────────────┐ ┌───────────────┐
│   [ 縮圖 ]    │ │   [ 縮圖 ]    │ │   [ 縮圖 ]    │
│ Launch brain… │ │ Q1 roadmap    │ │ Retro notes   │
│ 🔒 Private · 2h│ │ 👥 Team · 1d  │ │ 🔒 Private · 3d│
└───────────────┘ └───────────────┘ └───────────────┘
```

（🔒、👥 在實作時是 Lucide 的 `lock`、`users`，不用 emoji。）

### 清單模式（預設）

- 每一張 Board 是一條**長條狀圓角區塊**：高 56、圓角 8px（`rounded-lg`）、`inset-shadow-hairline`，區塊之間間距 6px；hover 時環線變成 `inset-shadow-default`。整條可點，點了開啟 Board。
- 由左到右：
  1. 40×28 小縮圖（6px 圓角）；沒有縮圖時顯示點狀底的預設圖。
  2. 標題（14px 500，一行，太長就截斷，完整標題放在 `title`）。
  3. **可見度標籤**：`Private`（`lock` icon）或 `Team`（`users` icon），6px 圓角的灰底小標籤；Team 用同一種樣式，不另外加色（顏色只屬於內容）。
  4. 所屬 Project 名稱（沒有就不顯示）。
  5. 時間：「Edited 2 hours ago」（相對時間；超過 7 天顯示日期，例如 "Nov 12"）。滑過時顯示完整的當地時間。
  6. 列尾 `⋯` 選單按鈕（見「每張 Board 的動作」）。
- Team Board 在時間前面多顯示成員頭像堆疊（最多 3 個圓角方形頭像加 "+2"）。Guest 版沒有 Team Board，所以不會出現。

### 格狀模式

- `repeat(auto-fill, minmax(240px, 1fr))`，間距 12px。
- 每張卡：8px 圓角、`inset-shadow-hairline`；上方是 **16:10 縮圖**（`surface-sunken` 底），下方內距 10／12：標題一行，第二行是可見度標籤＋所屬 Project（有連才顯示，`folder-kanban` icon＋名稱，太長截斷）＋「· 2h」短時間。
- `⋯` 選單按鈕在卡片右上角，滑過或聚焦時才顯示（觸控裝置一直顯示）。
- 整張卡可點，點了開啟 Board。

### 切換清單／格狀

- PageHeader 右側的兩格分段控制：`list`／`layout-grid` icon，各附 `aria-label`（"List view"、"Grid view"）。
- 選擇存在 URL：`?layout=grid`（預設 list，不寫參數），並記在 localStorage，下次進來沿用。

### 篩選、排序、搜尋

| 控制 | 選項 | 規則 |
| --- | --- | --- |
| 可見度 | `All`（預設）、`Private`、`Team` | 分段控制。**登入功能上線前隱藏整個控制項**（Guest 只有 Private Board） |
| 時間 | `Any time`（預設）、`Today`、`Past 7 days`、`Past 30 days` | 依**最後編輯**（`updated_at`）篩選；「Today」以 Account 時區的當日 00:00 為準 |
| 排序 | `Last edited`（預設）、`Last opened`、`Name`、`Date created` | 和時間篩選放在同一個下拉選單，分成兩組 |
| 搜尋 | 標題包含關鍵字（不分大小寫） | 輸入後即時篩選（150ms debounce） |

- 所有篩選都寫進 URL：`?scope=private&since=7d&sort=name&q=launch`，可以分享，重新整理後保留。
- 有任何篩選生效時，PageHeader 下方顯示「Showing 3 of 12 boards」與 `Clear filters` 文字按鈕。

### 每張 Board 的動作

`⋯` 選單（白底、8px、`shadow-popover`，項目高 32）：

| 動作 | 行為 |
| --- | --- |
| Open | 開啟 `/workshop/[id]`（等同點整條／整張卡） |
| Rename | 標題就地變成輸入框並全選；`Enter` 或失去焦點時儲存，`Esc` 取消；空白標題不允許（"Give the board a name."）。成功後 Toast "Board renamed." |
| Duplicate | 複製 metadata 與內容，標題加上 " (copy)"，成為新的 Private Board，複製完捲到並短暫標示新的那一張 |
| Move to project | 選擇或清除所屬 Project（只列未封存的 Project） |
| Invite people | 只有 Team Board 才有；打開「Invite people」對話框（見下方） |
| Delete | 選單最下方，分隔線之後，用 `DeleteButton`：先顯示垃圾桶 icon，按一下展開成紅色 `Delete`，再按一下才刪除。軟刪除，Toast "Board moved to trash." 附 `Undo`；30 天內可以從 Settings › Trash 還原 |

- Team Board 的 Rename、Move to project、Delete 只有 Owner／Editor 可以做；Viewer 的選單只有 Open 和 Duplicate（spec §3.3）。
- 鍵盤：清單項目可用 `Tab` 走訪，`Enter` 開啟；聚焦在項目上按 `F2` 改名、`Delete` 鍵等同按下垃圾桶（仍然要再確認一次）。

### 新增 Board

- TopBar 主按鈕 `New board` 旁有一個 `⌄`（分離式按鈕）：
  - 按主按鈕：立刻建立一張 "Untitled board"（Private），直接進入畫布，並讓標題處於可編輯狀態。
  - 按 `⌄` → `Team board…`：開啟「New team board」對話框（見下方），建立時就可以順便邀請人。
- 從 Project 詳情頁建立時，預先帶入 `project_id`（Project 頁加入 Boards 區塊之後）。

**New team board 對話框**（寬 440、12px 圓角）

| 欄位 | 規則 |
| --- | --- |
| Name | 必填，預設 "Untitled board" 並全選 |
| Project | 選填，預設 "No project"；只列自己是 Owner／Editor 的 Team Project |
| Invite people | 選填，和「邀請」對話框的輸入區相同（Email chips＋角色）；可以先空著，之後再邀請 |
| 按鈕 | 主按鈕 `Create board`（有填 Email 時文字改為 `Create and invite`）、次按鈕 `Cancel` |

建立成功後進入畫布；有送出邀請時 Toast "Board created. 3 invites sent."。

### 邀請成員（Team Board）

建立 Team Board 時可以直接邀請，之後也可以隨時從這三個地方打開同一個「Invite people」對話框：

1. 畫布 TopBar 的 `Share` 按鈕。
2. 清單 `⋯` 選單的 `Invite people`（只有 Team Board 才有這個項目）。
3. 清單模式 Team Board 列上的頭像堆疊：點頭像堆疊等同打開邀請對話框。

**Invite people 對話框**（寬 480、12px 圓角）

```
Invite to “Q1 roadmap”                                           ✕
┌──────────────────────────────────────────────┐ ┌──────────┐
│ ana@studio.com ✕  lee@studio.com ✕  type…    │ │ Editor ⌄ │ [Send invites]
└──────────────────────────────────────────────┘ └──────────┘
Add a note (optional)
──────────────────────────────────────────────────────────────
Invite link   https://…/join/8f3k…        [Copy link]  Anyone with the link joins as Viewer ⌄
──────────────────────────────────────────────────────────────
People with access
▣ Yang (you)                                   Owner
▣ ana@studio.com                Pending · Resend · ✕   Editor ⌄
▣ Lee Chen                                     Viewer ⌄   🗑
```

- **快速輸入 Email**：輸入後按 `Enter`、`,`、空白或貼上多個地址，就變成一個個 chip；格式錯誤的 chip 顯示紅框並在下方說明 "Check this email address."；重複的地址自動合併；已經是成員的地址提示 "Already has access."。
- **角色**：`Owner`、`Editor`（預設）或 `Viewer`，套用到這一批邀請。角色定義依 spec §3.3：Owner 可以管理成員與設定，Editor 可以編輯，Viewer 只能看和留言。只有 Owner 能發出 Owner 邀請；Editor 的角色選單裡沒有 Owner。
- **附註**：選填，最多 280 字，會放進邀請信。
- **送出**：`Send invites`（數量 > 1 時顯示 "Send 3 invites"）。送出後 chip 清空，被邀請的人出現在下方清單並標示 `Pending`；Toast "3 invites sent."。
- **邀請連結**：`Copy link` 複製可加入的連結，旁邊選擇用連結加入的角色（`Editor` 或 `Viewer`，預設 Viewer；連結不能給 Owner，Owner 一律用 Email 指名邀請），7 天後失效；可以 `Reset link` 讓舊連結失效。連結只有 Owner 能產生與重設。
- **成員清單**：顯示目前成員與待接受的邀請。Owner／Editor 可以改角色；待接受的邀請可以 `Resend` 或撤銷（✕）；移除成員用 `DeleteButton`（垃圾桶 → `Remove`）。自己是 Owner 時不能移除自己。
- **權限**：只有 Owner／Editor 看得到 Email 輸入區；Viewer 打開時只看到成員清單。
- **同一份邀請，兩個入口**（使用者決定，2026-11-29）：Workshop 和 Project 詳情頁用的是**同一個** `InviteDialog` 元件、同一種邀請資料。邀請的對象（target）由 Board 決定：
  - Board **有連 Project**：邀請的就是那個 Project。從 Board 發出或從 Project 發出完全一樣，受邀者成為 ProjectMember（spec §3.2 的繼承規則），看得到該 Project 的 Team 內容，包括這張 Board。對話框說明："They'll join the Launch project as Editor."
  - Board **沒有連 Project**：邀請只針對這張 Board，受邀者成為 BoardMember，只看得到這張 Board。對話框說明："They'll get access to this board only."
  - 之後把 Board 連到 Project 時，原本的 BoardMember 保留在 Board 上；對話框提示可以把他們一併邀請進 Project。
- **Guest 版**：沒有 Team Board，所以不會出現這個對話框；`Share` 維持現在的 Toast 說明。

**資料（後端上線時）**：`Invitation`（`id`、`target_type: project|board`、`target_id`、`email`、`role: owner|editor|viewer`、`invited_by`、`note`、`token`、`status: pending|accepted|revoked|expired`、`expires_at`（7 天）、`created_at`），寄信走 spec §14 的 Email 投遞；audit `invitation.sent`、`invitation.revoked`、`member.joined`、`member.role_changed`、`member.removed`（`target_type` 標示是 Project 還是 Board）。沒連 Project 的 Team Board 需要新增 `BoardMember`（`board_id`、`account_id`、`role`），spec §3 要補上這條規則。

### 縮圖

- 離開畫布時（或內容變更停止 2 秒後），把目前的內容範圍畫成 480×300 的 PNG（WebP 可用時用 WebP），存在 `thumbnail`。
- 內容是空的就存 null，清單顯示預設的點狀底圖。
- 縮圖只是預覽，產生失敗不影響儲存。

### 狀態

| 狀態 | 呈現 |
| --- | --- |
| 載入 | 超過 300ms 才顯示骨架：清單模式 4 條灰色長條、格狀模式 6 張灰卡 |
| 沒有任何 Board | 空狀態 "No boards yet." ／ "Create a board to sketch ideas, map a project, or run a retro." ＋ `New board` |
| 篩選後沒有結果 | "No boards match these filters." ＋ `Clear filters` |
| 載入失敗 | 區塊內錯誤 "Couldn't load your boards." ＋ `Reload` |
| 版本衝突（改名時） | Toast "This board was changed somewhere else. The list is up to date now." |

## `/workshop/[id]`：Board 畫布

目前的 scaffold 改搬到這個路由，標題改成讀取 Board 的 `title`。

| 元件 | 內容 | 狀態記號 |
| --- | --- | --- |
| TopBar | `Workshop › {board title}`；標題可以點擊改名（新建時自動進入改名）；右側 `Share`（目前只跳 Toast "Sharing arrives with team accounts."） | ✅ |
| 返回 | breadcrumb 的 "Workshop" 可以點，回到清單並保留原本的篩選（存在 sessionStorage） | ✅ |
| 畫布 | 全幅點狀背景，點距隨縮放變化 | ✅ scaffold |
| 工具列 | 左側直排：Select (V)、Sticky note (S)、Text (T)、Shape (R)、Connector (L)、Image (I)、Frame (F)、Comment (C)，以及 Undo／Redo；選了工具目前只跳 "Board editing is coming soon." | ✅ scaffold |
| 縮放控制 | `−`／百分比（點擊重設）／`+`，固定刻度 | ✅ scaffold |
| 空白提示 | 畫布中央的說明卡 | ✅ scaffold |
| 找不到 | "This board doesn't exist." ／ "It may have been deleted." ＋ `Back to boards` | ✅ |

## 實作說明（2026-11-29）

- 程式：`src/server/domain/board.ts`（純規則）、services 的 `listBoards`、`getBoard`、`createBoard`、`renameBoard`、`duplicateBoard`、`moveBoardToProject`、`markBoardOpened`、`deleteBoard`、`restoreBoard`；`src/features/workshop/boards.ts`（URL 狀態、篩選、排序、相對時間）；`src/components/workshop/BoardItem.tsx`、`BoardMenu.tsx`、`BoardBits.tsx`、`MoveBoardDialog.tsx`；`src/views/workshop.tsx`（`Workshop`、`WorkshopBoard`）。
- IndexedDB schema 升到 version 2，新增 `boards`、`boardDocuments` 兩個 table（只加 table，舊資料不用轉換）。
- 打開 Board 只更新 `last_opened_at`，不算編輯、不寫 audit。刪除 Project 時，所屬 Board 會解除連結並保留。
- 版面細節：清單模式所有列共用同一組欄寬（`BOARD_ROW_GRID`），上方有 Name／Access／Project／Last edited 欄位標題；格狀卡片裡嵌一個 6px 圓角的縮圖框；項目進場依序上移 4px 淡入（`animate-rise`，每項延遲 30ms，最多 8 項）；按下時縮到 99.5%。空狀態左文右圖，不置中。
- 鍵盤：聚焦在 Board 標題上按 `F2` 改名，按 `Delete` 會打開選單並直接展開刪除按鈕（仍要再按一次才刪除）。
- 尚未做：縮圖產生（要等畫布的技術決策）。

## 待辦

### Board 清單（先做）

- [x] **MVP** 型別與儲存：`Board` 型別、`boards` 與 `board_documents` table（Dexie schema 升到 version 2）、repository 介面、in-memory 版本。
- [x] **MVP** Services：`listBoards`、`createBoard`、`renameBoard`、`duplicateBoard`、`moveBoardToProject`、`deleteBoard`、`restoreBoard`、`markBoardOpened`，含版本檢查與 audit；`purgeExpired` 一併清除 Board；`exportData` 加入 boards。
- [x] **MVP** 路由：`/workshop` 改成清單，畫布搬到 `/workshop/[id]`。
- [x] **MVP** 清單模式的長條圓角區塊（含所屬 Project）、格狀模式的縮圖卡，以及兩者的切換（URL＋localStorage）。
- [x] **MVP** 時間（最後編輯）、排序、搜尋的篩選，全部寫進 URL；`Clear filters`。可見度篩選登入後才顯示。
- [x] **MVP** `⋯` 選單：Open、Rename（就地編輯）、Duplicate、Move to project、Delete（`DeleteButton`＋Undo）。
- [x] **MVP** Settings › Trash 列出已刪除的 Board，可以還原。
- [x] **MVP** 空狀態、篩選無結果、載入骨架、錯誤與 Reload。
- [x] **MVP** 畫布頁讀取 Board 標題、可改名、找不到時的空狀態。
- [x] **MVP** 測試：services 單元測試（改名驗證、軟刪除、複製）、E2E（建立 → 改名 → 切換格狀 → 篩選 → 刪除再 Undo）。

### Board 畫布

- [ ] **決策** 採用 tldraw SDK 還是自建畫布（CLAUDE.md 目前限定 UI 依賴只有 `lucide-react`、`sonner`、`geist`，採用就要更新這條規則；tldraw 的正式環境授權條款要先確認）。這也決定了縮圖怎麼產生、`board_documents` 存什麼格式。
- [ ] **MVP** 縮圖產生：離開畫布或停止編輯 2 秒後寫入 `thumbnail`（依上面的決策實作）。
- [ ] **後續** 畫布操作：選取、拖曳、縮放與平移手勢（滾輪、觸控板、空白鍵拖曳）。
- [ ] **後續** 物件：文字、便利貼、基本圖形、連接線、圖片、Frame、留言。
- [ ] **後續** 複製貼上、Undo／Redo（以每位使用者自己的操作為界，不撤銷別人的操作）。

### Team（需要登入與後端）

- [ ] **後續** 建立 Team Board：`New board ⌄ → Team board…` 對話框（Name、Project 選填、建立時邀請）；登入後才顯示 Team 篩選；成員頭像堆疊。
- [ ] **後續** 共用的 `InviteDialog`（Workshop 與 Project 詳情頁用同一個）：Email chips 快速輸入、角色（Owner／Editor／Viewer，只有 Owner 能發 Owner 邀請）、附註、邀請連結（Copy／Reset）、成員與待接受邀請清單（改角色、Resend、撤銷、移除）；入口在 `Share`、`⋯` 選單、頭像堆疊。
- [ ] **後續** `Invitation`（target 為 Project 或 Board）與 `BoardMember` 資料、7 天到期、接受邀請流程（登入後加入 Project 或 Board）、邀請信（依 spec §14 的 Email 投遞），以及相關 audit。
- [ ] **後續** 權限：依 ProjectMember 角色簽發 room token，Owner／Editor 可寫，Viewer 唯讀但可留言；清單的動作依角色顯示。
- [ ] **後續** 即時同步：可合併衝突的文件模型、snapshot 加增量更新、斷線重連（spec §13.2）。
- [ ] **後續** Presence：cursor、頭像、選取物件、viewport；每秒最多 20 次更新；30 秒 timeout（spec §8、§13.3）。
- [ ] **後續** 圖片上傳到受權限保護的物件儲存，Board 只引用 asset ID。
- [ ] **後續** `Share` 功能。

不在 v1 範圍：投票、計時器、簡報模式、視訊、AI 生成、第三方嵌入、公開匿名編輯（spec §13.1）。

## 已確認的決定（2026-11-29）

1. 可見度篩選（All／Private／Team）在登入功能上線前**隱藏**。
2. 時間篩選依**最後編輯**（`updated_at`）；「最後打開」只用在排序。
3. 格狀卡片**顯示所屬 Project**。Board（Private 或 Team）可以連 Project，也可以不連。
4. 邀請可以從 Workshop 發，也可以從 Project 發，兩邊是**同一份邀請、同一個對話框**。Board 有連 Project 時邀請進 Project；沒連時只邀請進這張 Board（spec 需要新增 BoardMember）。
5. 邀請可以指定 **Owner、Editor 或 Viewer**；只有 Owner 能發 Owner 邀請。邀請連結只能給 Editor 或 Viewer（預設 Viewer），7 天失效。
