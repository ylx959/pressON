# Workshop

> 路由：`/workshop`。
> 程式：`src/views/workshop.tsx`、`src/components/workshop/BoardCanvas.tsx`、`BoardToolbar.tsx`。
> 依據：spec §8（即時協作）、§13（Workshop v1）。狀態記號同 [README](./README.md)。

## 目的

Miro 式白板：在無限畫布上整理想法，之後和 Project 成員即時共同編輯。**目前只有 scaffold**：版面與控制項已經就位，但沒有任何 Board 功能。

## 版面（已完成）

| 元件 | 內容 | 狀態記號 |
| --- | --- | --- |
| TopBar | `Workshop › Untitled board`；右側 `Share`（目前只跳 Toast "Sharing arrives with team accounts."） | ✅ scaffold |
| 畫布 | 全幅點狀背景，點距隨縮放變化 | ✅ scaffold |
| 工具列 | 左側直排：Select (V)、Sticky note (S)、Text (T)、Shape (R)、Connector (L)、Image (I)、Frame (F)、Comment (C)，以及 Undo／Redo；選了工具只會跳 "Board editing is coming soon." | ✅ scaffold |
| 縮放控制 | `−`／百分比（點擊重設）／`+`，固定刻度 | ✅ scaffold |
| 空白提示 | 畫布中央的說明卡 | ✅ scaffold |

## 待辦

Workshop 的完整功能屬於 spec §20 的第 4 個子系統，需要 Team 與後端（Phase 0 範圍限制：「不含 Workshop」）。開工前要先決定兩件事：Guest 版是否提供只存在本機的個人 Board？畫布要用 tldraw SDK（spec §15.4 的建議），還是自己做？

- [ ] **決策** Guest 版是否提供本機個人 Board；若提供，要定義 Board 的資料形狀（spec §13.2 的 metadata）與 IndexedDB 儲存方式。
- [ ] **決策** 採用 tldraw SDK 還是自建畫布（CLAUDE.md 目前限定 UI 依賴只有 `lucide-react`、`sonner`、`geist`，採用就要更新這條規則）。
- [ ] **後續** 畫布操作：選取、拖曳、縮放與平移手勢（滾輪、觸控板、空白鍵拖曳）。
- [ ] **後續** 物件：文字、便利貼、基本圖形、連接線、圖片、Frame、留言。
- [ ] **後續** 複製貼上、Undo／Redo（以每位使用者自己的操作為界，不撤銷別人的操作）。
- [ ] **後續** Board 清單與命名（目前標題固定為 "Untitled board"）。
- [ ] **後續** 即時同步：可合併衝突的文件模型、snapshot 加增量更新、斷線重連（spec §13.2）。
- [ ] **後續** Presence：cursor、頭像、選取物件、viewport；每秒最多 20 次更新；30 秒 timeout（spec §8、§13.3）。
- [ ] **後續** 權限：依 ProjectMember 角色簽發 room token，Owner／Editor 可寫，Viewer 唯讀但可留言。
- [ ] **後續** 圖片上傳到受權限保護的物件儲存，Board 只引用 asset ID。
- [ ] **後續** `Share` 功能（需要 Team 帳號）。

不在 v1 範圍：投票、計時器、簡報模式、視訊、AI 生成、第三方嵌入、公開匿名編輯（spec §13.1）。
