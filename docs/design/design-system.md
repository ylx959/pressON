# Press On 設計系統 v1

> 狀態：v1，Gate 0 有條件通過（2026-11-28，見 `docs/decisions/2026-11-28-gate-0.md`）；範圍與行為以計畫與 Gate 0 為準，本文件管外觀與文案。適用範圍：Guest 版 Web App（Next.js + Tailwind CSS + shadcn/ui）。
> Token 唯一來源：[`packages/design-tokens/tokens.css`](../../packages/design-tokens/tokens.css)。頁面規格：[`pages.md`](./pages.md)。風格比對：[`mockup-schedule.html`](./mockup-schedule.html)（直接用瀏覽器開啟）。
> 效果調研來源：[`research/2026-11-28-react-bits-21st-effects.md`](./research/2026-11-28-react-bits-21st-effects.md)。
> 第二風格參考（Savee）：[`research/2026-11-28-savee-style.md`](./research/2026-11-28-savee-style.md)。

## 0. 風格來源與覆寫規則

兩個參考來源，分工如下：

- **參考圖（Miro 式排程 App）決定「結構」**：外框卡片、霧面 Sidebar、白色主面板、TopBar 框、週視圖版面、粉彩事件卡、黑色「現在」。
- **Savee（savee.com/features）決定「材質」**：純中性灰（R=G=B）、近黑 `#0A0A0A` 與近白 `#FDFDFD`、單一克制強調色、緊字距標題、以 1px 細環線與 muted 底色分層取代陰影、`cubic-bezier(.25,.25,0,1)` 曲線、句子式文案。Savee 的 16px 卡片圓角與膠囊按鈕**不採用**。

視覺語言的結構取自使用者提供的參考圖（Miro 式極簡 App：淺灰畫布上一張外框卡片，左側霧面灰藍 Sidebar，右側白色主面板，黑白為主、粉彩只用於內容分類）。從參考圖取樣的事件粉彩已寫進 token（ `#FED6CD`／`#FEEECD`／`#CCF6E0`／`#E0F2FE`／`#E9E0FD`／`#CDD4FE`）。

和參考圖不同的地方：

1. **微微圓角（使用者指定，取代參考圖的大圓角與膠囊形）。** 依使用者另一個專案 Resite 的實際用法：控制元件 6px、卡片與浮層 8px、面板與 Modal 12px、外框卡片 14px 為上限。`rounded-full` 只留給 Avatar、狀態圓點、計數 badge。參考圖裡所有膠囊形（篩選 chip、主按鈕、「現在」時間標籤、底部圓形按鈕、Sidebar 選中項）在 Press On 一律是 6px 圓角矩形。
2. **中性色改為純中性灰（Savee）。** 參考圖的灰帶藍綠色偏；Press On 的灰階一律 R=G=B。唯一例外是 Sidebar 霧面（見 §2.1）。
3. **繁體中文排版。** 參考圖字很小（11px），中文在 11px 會糊。中文文字最小 12px；11px 只給純數字與拉丁字（時間軸、keycap、badge）。

## 1. 設計原則

1. **黑色只代表「現在」與「動作」；藍色只代表「系統狀態」。** 今天的欄頭、目前時間線、選中的篩選、主要按鈕、推薦第一名的錨點都用同一個近黑 `--surface-inverse`。畫面上任何黑色區塊都在說「看這裡、做這個」，所以不能拿黑色做裝飾。唯一的強調色電光藍 `#3E46FF` 只用在鍵盤焦點、文字連結、選取狀態，不用在按鈕或內容上。
2. **顏色屬於內容，不屬於介面。** 介面本身只有黑、白、灰；粉彩只出現在 Task／Event 本身（卡片底色、象限標記）。按鈕、導覽、標題永遠不帶粉彩。
3. **顏色永遠有第二個訊號。** 象限一定搭配 2×2 象限格標記與文字標籤；Task 與 Event 除了色相不同，還有圖示與斜紋；狀態一定有 icon 加文字。
4. **小而準，不靠大。** 層級靠字重、灰階與留白建立，不靠放大字級。頁面最大字只有 22px。
5. **平面靠環線，不靠陰影。** 同一平面的元件用 inset 1px 細環線與 muted 底色分層；只有真的浮在內容上的浮層才有極淡陰影。
6. **每個推薦都說得出原因。** 規格要求推薦可解釋，所以「為什麼排第一」是 Overview 上的一級資訊，不是藏在選單裡的說明。

## 2. 色彩

### 2.1 中性色（純中性灰，R=G=B）

數值對齊 Savee 的灰階刻度。

| Token | 值 | 用途 | 對比 |
| --- | --- | --- | --- |
| `--po-white` | `#FFFFFF` | 只給浮層（Popover、選單、Tooltip），比面板亮一階 | — |
| `--po-neutral-0` | `#FDFDFD` | 面板、卡片 `--surface-panel` | — |
| `--po-neutral-25` | `#FAFAFA` | 週末欄、停用區 `--surface-sunken` | — |
| `--po-neutral-100` | `#F5F5F5` | muted：灰 chip 底、分層底色 `--surface-subtle` | — |
| `--po-neutral-150` | `#EDEDED` | hairline `--border-hairline` | — |
| `--grid-line` | `#F0F0F0` | 行事曆格線（刻意比 hairline 淡）| — |
| `--po-neutral-200` | `#E5E5E5` | 一般邊框 `--border-default` | — |
| `--po-neutral-300` | `#D4D4D4` | 強邊框 | 1.5 |
| `--po-neutral-400` | `#A3A3A3` | placeholder、disabled、裝飾 icon（**不可做正文**）| 2.5 |
| `--po-neutral-500` | `#737373` | 次要文字 `--text-secondary`，**只用在白面上** | 4.7（對 `#F5F5F5` 僅 4.35，不可用）|
| `--po-neutral-600` | `#525252` | muted 底與霧面上的次要文字 `--text-secondary-on-subtle` | 7.2（muted）／6.2（霧面）|
| `--po-neutral-800` | `#2F2F2F` | icon | — |
| `--po-neutral-950` | `#0A0A0A` | 主要文字、黑色元件 `--surface-inverse` | 19.5 |
| `--po-canvas` | `#D9D9D9` | App 外背景 | — |

不使用純黑 `#000` 與純白以外的暖灰。

**Sidebar 霧面：保留，但把色偏壓到極淡。** 漸層改為 `#E2E6E6 → #E9EBEB → #F4F4F4`（各通道差 ≤ 4，原本參考圖是 14）。理由：

1. 霧面 Sidebar 是參考圖最容易被認出的特徵，使用者要求強烈複製參考圖；改成純灰漸層會讓這塊變成一片髒灰，失去磨砂玻璃的通透感。
2. 色偏壓到這個程度後，肉眼只讀得到「冷一點的霧面」，讀不出「青綠色」，不會和純中性的主面板打架。
3. 這是全系統唯一帶色偏的中性面，而且是導覽背景，不承載內容；其他所有灰（邊框、文字、chip、格線）都是 R=G=B。
4. 外框卡片內緣加一圈 55% 白的 inset 環線（`--ring-shell`），用亮邊代替投影表現玻璃厚度。

### 2.2 粉彩分類色

每個色相有五個角色。`ink` 用於卡片標題，`ink-muted` 用於卡片上的時間等次要字；兩者對各自 `bg` 都通過 WCAG AA。

| 色相 | bg | edge（hover 描邊）| ink（對比）| ink-muted（對比）| solid（圓點、圖例）|
| --- | --- | --- | --- | --- | --- |
| coral | `#FED6CD` | `#F6B8AA` | `#7C2D1D`（7.0）| `#8E3B2C`（5.6）| `#E0634B` |
| butter | `#FEEECD` | `#F3D69B` | `#6E4708`（7.1）| `#8A5A0E`（5.2）| `#D29A2E` |
| mint | `#CCF6E0` | `#A3E6C3` | `#165C3B`（6.8）| `#1E6E48`（5.3）| `#35A86E` |
| sky | `#E0F2FE` | `#B8DDF6` | `#164E73`（7.7）| `#1F5F88`（6.0）| `#3B9EDB` |
| lilac | `#E9E0FD` | `#D2C2F7` | `#4A2F86`（8.1）| `#5B3F9A`（6.3）| `#8B6BE0` |
| periwinkle | `#CDD4FE` | `#AFB9F6` | `#2E3A84`（7.0）| `#3F4BA0`（5.3）| `#6475E8` |
| fog | `#EDEDED` | `#DADADA` | `#404040`（8.7）| `#575757`（6.0）| `#8F8F8F` |

`solid` 對白只有約 3:1，**只能用於圖形**（圓點、象限格、圖例），不能承載文字。

### 2.3 語意色

| 角色 | fg（文字）| icon | bg |
| --- | --- | --- | --- |
| success | `#157443`（5.8）| `#22A05A` | `#E9F8EF` |
| warning | `#A15C07`（5.2）| `#E19A1B` | `#FEF5E4` |
| danger | `#B42318`（6.6）| `#D93A2B` | `#FDECEA` |
| info | sky ink | sky solid | sky bg |
| unread dot | — | `#F2774B`（只做 7px 圓點）| — |

### 2.4 強調色：電光藍（採用，限定用途）

決定：**採用 Savee 的單一強調色 `#3E46FF`，但只用來表示「系統狀態」，不做品牌裝飾。**

| 用途 | Token | 理由 |
| --- | --- | --- |
| 鍵盤焦點環 | `--focus-ring` | 原本的黑色焦點環在黑色按鈕、黑色選中 chip、今天欄頭上會和元件本身混在一起。藍色對黑 3.3:1、對 coral 4.5:1、對白 5.9:1，任何表面都清楚 |
| 文字連結 | `--link-fg` | 「補上預估時間」「查看計算方式」這類行內連結需要和一般文字區分；對白 5.9:1 |
| 選取狀態 | `--selection-ring`、`--selection-bg` | 多選中的事件卡（2px 藍環）、拖放目標格、日期選擇器的選取範圍、清單的已選列（`#EEEFFF` 底）|
| 文字反白 | `--text-selection` | `::selection` 18% 藍 |

不用在：主要按鈕（黑）、「現在」（黑）、導覽選中（白塊）、任何內容分類（粉彩）、icon 裝飾。一個畫面上藍色出現時，應該只代表「你正在操作的那個東西」。

## 3. Press On 概念映射

### 3.1 四象限

依 Eisenhower 矩陣的標準位置排列（上排「重要」、左欄「緊急」）：

| 象限 | 色 | Token | 象限格（亮起那格）| 短標籤 | 選色理由 |
| --- | --- | --- | --- | --- | --- |
| Q1 重要且緊急 | coral | `--q1-*` | 左上 | 重要緊急 | 唯一的暖紅，最先被看見 |
| Q2 重要但不緊急 | mint | `--q2-*` | 右上 | 重要不急 | 長期價值、成長；是 Press On 最想讓使用者多排的象限，給它最「健康」的顏色 |
| Q3 不重要但緊急 | butter | `--q3-*` | 左下 | 緊急不重要 | 黃色＝注意但不嚴重 |
| Q4 不重要且不緊急 | fog（已改為純中性 `#EDEDED`）| `--q4-*` | 右下 | 不急不重要 | 中性灰，視覺上主動退後 |

**象限格標記（Quadrant Mark）** 是 Press On 的標誌性元件：一個 2×2 小方格（卡片內 4px 格、2px 圓角；大尺寸 6px 格），亮起的那一格就是象限，其他三格 22% 透明度。它讓色盲或灰階列印下仍可辨識象限，也直接教會使用者四象限的空間位置。凡是出現象限色的地方（事件卡、清單列、Now 卡、篩選選單、圖例、Analytics 圖表）都必須同時出現象限格或文字標籤。

完整象限名稱（「重要但不緊急」）用於表單、Tooltip、螢幕閱讀器；短標籤用於空間受限處。

### 3.2 Task 與 CalendarEvent 在行事曆上的區分

| | Task（ScheduledBlock）| CalendarEvent |
| --- | --- | --- |
| 底色 | 象限粉彩（coral／mint／butter／fog）| sky 天藍，四象限不會用到這個色 |
| 紋理 | 純色 | 135° 白色細斜紋（7px 間距、1px 線、55% 白）＝「被固定占用的時段」|
| 標題前 | 象限格標記 | `calendar` icon |
| 狀態標籤 | 有（進行中／已完成／暫停）| 無（Event 沒有完成狀態）|
| 完成勾選 | `allowedActions` 含 `complete` 時顯示（未開始、進行中、暫停）| 無 |

lilac 與 periwinkle 不用於 Task／Event，保留給 Project 色標、Workshop 等其他分類。

### 3.3 Individual／Team

- **Guest MVP：隱藏**（Gate 0 §7 問題 3）。Guest 版只有個人內容，不顯示範圍 chip、卡片上的範圍 icon，也不顯示表單的範圍欄位。
- Phase 1 加入團隊後：篩選用 chip 組 `全部`／`個人`／`團隊`（單選，選中為黑底白字並帶白色勾）；卡片上以 `user`／`users` 12px icon 標示範圍，不使用顏色區分範圍。

### 3.4 推薦順位「現在最值得做」

「黑色＝現在」原則延伸到 Overview：第一名放在一張大的 Now 卡裡，卡片上方有一個黑色時間標籤（與行事曆的目前時間標籤同一個元件），卡內用一條分段橫條顯示分數組成（象限基礎分、截止壓力、逾期壓力、延續加分），每段標數值。第 2–5 名是編號清單（可「顯示更多」）；這裡用數字是因為順序本身就是資訊。完整規格見 `pages.md` §2。

### 3.5 Task 狀態圖示

改編自 React Bits Status Mark，14px 線框圓：

| 狀態 | 圖示 | 文字 |
| --- | --- | --- |
| `not_started` | 空心圓 | 未開始 |
| `in_progress` | 圓 + 中心實點（`circle-dot`）| 進行中 |
| `paused` | 圓 + 兩道直線（`circle-pause`）| 已暫停 |
| `completed` | 綠色 `circle-check` | 已完成 |
| `cancelled` | 圓 + 斜線（`circle-slash`），標題加刪除線 | 已取消 |

## 4. 字體

| 角色 | 字體 | 理由 |
| --- | --- | --- |
| 拉丁字與數字 | **Geist**（400／500／600）| 參考圖的字感是窄而精密的幾何無襯線。Geist 字面緊湊、數字清楚，適合大量時間數字的排程。用 `geist` 套件（`next/font/local`）在建置時自帶。 |
| 中文 | **Noto Sans TC**（400／500／600）| 字重與 Geist 匹配度最好的開源繁中黑體。用 `next/font/google` **在建置時自架**，執行時不連到 Google Fonts（Gate 0 §7 問題 9：隱私、效能、離線）。若 CJK 字檔讓 build 或首屏明顯變慢，可設 `preload: false` 或改以系統字型為主要中文字型。 |
| 中文 fallback | PingFang TC → Microsoft JhengHei → Heiti TC | macOS／Windows 系統字 |
| 等寬（keycap、分數、時間標籤）| **Geist Mono** | 推薦分數組成需要對齊的數字 |

```css
--font-family-sans: "Geist", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", system-ui, sans-serif;
--font-family-mono: "Geist Mono", "Noto Sans TC", ui-monospace, "SFMono-Regular", Menlo, monospace;
```

Geist 放在 Noto Sans TC 前面，瀏覽器會用 Geist 畫拉丁字與數字、遇到中文字再落到 Noto Sans TC。

**OpenType 特性（對應 Savee 的 `"liga","calt","cv01","ss07"`）：**

```css
body {
  font-feature-settings: var(--font-features);          /* "liga" 1, "calt" 1 */
  font-optical-sizing: auto;
  -webkit-font-smoothing: antialiased;
}
/* 時間、分數、計數、時間軸：等寬數字 */
.tabular { font-feature-settings: var(--font-features-numeric); } /* + "tnum" 1 */
```

- Savee 的 `cv01`／`ss07` 是它自家字體的替代字形，名稱在不同字體間不通用，不能直接搬到 Geist。實作時用 wakamaifondue 或 fontTools 檢查 Geist 實際提供的 `ss0x`／`cv0x`；若有單層 `a`、帶尾 `l` 或斜線 `0` 這類能增加辨識度的替代字形，再加入 `--font-features`。未確認前只開 `liga`、`calt`。
- `tnum` 不再全域開啟：正文用比例數字比較緊湊（Savee 做法），只有需要對齊的數字欄位開等寬。

**字重：介面文字預設 500（Savee 的 `font-medium`）。** Nav、按鈕、chip、卡片標題、label、標題都用 500；長段落說明、時間軸、卡片上的時間、圖例、分組標題用 400，讓次要資訊退後。600 只給 Account 名稱與強調數字。

## 5. 字級

Savee 的規則：字越大負字距越多（16px −1%、24px −3%、36px −5%），標題行高收緊。Press On 的最大字只有 22px，所以照比例套用，並把中文標題的負字距上限設為 −0.025em（方塊字比拉丁字更容易擠在一起）。正文維持中文需要的 1.57 行高，不跟著收緊。

| Token | 尺寸／行高 | 字距 `--ls-*` | 字重 | 用途 |
| --- | --- | --- | --- | --- |
| `--fs-display` | 22／26 | −0.025em | 500 | 頁面標題（Schedule 的週範圍、Overview 的日期）|
| `--fs-title-lg` | 18／24 | −0.02em | 500 | Now 卡任務標題、Modal 標題 |
| `--fs-title` | 15／20 | −0.01em | 500 | 區塊標題（「接下來」「今天」）|
| `--fs-body` | 14／22 | −0.005em | 400 段落／500 介面 | 正文、表單輸入 |
| `--fs-body-sm` | 13／20 | 0 | 500 | Nav、按鈕、chip、麵包屑 |
| `--fs-caption` | 12／18 | 0 | 400／500 | 事件卡、Tooltip、輔助說明、Sidebar 分組標題 |
| `--fs-micro` | 11／16 | +0.01em | 400／500 | **只限數字與拉丁字**：時間軸、keycap、計數 badge |

小字（12px 以下）不做負字距，必要時微正字距，維持可讀性。

## 6. 間距

4px 基礎，另有 2／6／10 細刻度給緊湊元件。`--space-0-5`(2) `-1`(4) `-1-5`(6) `-2`(8) `-2-5`(10) `-3`(12) `-4`(16) `-5`(20) `-6`(24) `-8`(32) `-10`(40) `-12`(48) `-16`(64)。

固定節奏：

- 畫布到外框卡片 12px（`--shell-inset`）；外框卡片到主面板 8px（`--panel-inset`）。
- 主面板內左右 24–28px；區塊間 24px；同一區塊內元素 8–12px。
- Sidebar 項目間 2px；分組間 26px。

## 7. 圓角

| Token | 值 | Tailwind | 用在 |
| --- | --- | --- | --- |
| `--radius-sm` | 4px | `rounded-sm` | keycap、事件卡內的白色狀態標籤、checkbox、卡片上的「…」按鈕 |
| `--radius-md` | 6px | `rounded-md` | 按鈕、篩選 chip、輸入框、NavItem 選中態、IconButton、今天欄頭上緣、目前時間標籤、Toast 內按鈕 |
| `--radius-lg` | 8px | `rounded-lg` | 事件卡、Task 卡、選單、Popover、Tooltip、Toast、TopBar 框 |
| `--radius-xl` | 12px | `rounded-xl` | 主內容面板、Modal、Drawer、Overview 區塊卡 |
| `--radius-2xl` | 14px | `rounded-2xl` | **只限 App 外框卡片這一個元件**（全系統上限）。外框內含 8px 內距與 12px 面板，外層略大才不會看起來向內凹。不得新增其他 14px 以上的用途。 |
| `--radius-full` | 9999px | `rounded-full` | **只限** Avatar、狀態圓點、未讀點、計數 badge |

巢狀規則：內層圓角不大於外層。

## 8. 深度：環線與分層（取代陰影）

Savee 幾乎不用陰影，邊界由 `inset 0 0 0 1px` 細環線表現，層次由 muted 底色表現。Press On 照做：

| Token | 值 | 用在 |
| --- | --- | --- |
| `--ring-hairline` | inset 1px 6% 黑 | Sidebar 選中項、keycap、Avatar |
| `--ring-default` | inset 1px 10% 黑 | IconButton、secondary 按鈕、輸入框、TopBar 框 |
| `--ring-strong` | inset 1px 18% 黑 | 上述元件 hover |
| `--ring-inverse` | inset 1px 12% 白 | 黑色表面上的次要按鈕（Toast 的「復原」）|
| `--ring-shell` | inset 1px 55% 白 | 外框卡片內緣亮邊（取代原本的大投影）|

分層順序（由下到上）：canvas `#D9D9D9` → 霧面 Sidebar／外框 → 面板 `#FDFDFD` → muted 區塊 `#F5F5F5`（chip、分組底）→ 浮層 `#FFFFFF`。

只有「真的浮在內容上」的元件保留極淡陰影，而且一律搭配 1px 環線：

| Token | 用途 |
| --- | --- |
| `--shadow-popover` | Popover、選單、Tooltip、Toast |
| `--shadow-drawer` | 右側 Drawer |
| `--shadow-card-drag` | 拖曳中的事件卡（只在拖曳期間）|

`--shadow-shell`、`--shadow-nav-active` 保留為相容舊名，值已改成環線。為什麼用 inset 環線而不是 `border`：環線不佔版面尺寸，hover 從 10% 換到 18% 時不會造成 1px 位移，也能直接疊在背景圖（Event 斜紋）上。

## 9. Icon

- 套件：**Lucide**（`lucide-react`），與 shadcn/ui 預設一致。
- 線寬統一 `1.5`（勾選類小圖示在 10px 以下時用 `2.5`）。
- 尺寸：Nav 16px、IconButton 內 16px、chip 內 14px、事件卡內 12px、Legend 13px。
- 顏色預設 `--icon-default`；裝飾性 icon 加 `aria-hidden`；只有 icon 的按鈕必須有 `aria-label`。
- Press On 導覽 icon：總覽 `house`、專案 `folder-kanban`、排程 `calendar-clock`、協作板 `shapes`、訊息 `message-square`、分析 `chart-line`、設定 `settings`。
- 象限格標記不是 Lucide icon，是自製元件（見 §3.1）。
- 禁用 emoji。

## 10. 基礎動態

| Token | 值 | 用途 |
| --- | --- | --- |
| `--duration-instant` | 80ms | 按壓位移 |
| `--duration-fast` | 140ms | hover 色彩、Tooltip 進場 |
| `--duration-base` | 200ms | chip 切換、Popover、勾選筆畫 |
| `--duration-slow` | 280ms | Drawer、Modal、勾選彈跳 |
| `--ease-out` | `cubic-bezier(0.25, 0.25, 0, 1)` | 預設（Savee）：hover、Tooltip、chip、Toast |
| `--ease-in-out` | `cubic-bezier(0.3, 0, 0, 1)` | 位移較大：Drawer、推薦重排、卡片彈回（`--ease-emphasis` 為相容別名）|
| `--ease-spring` | `cubic-bezier(0.3, 2, 0.5, 1)` | 只給完成勾選的彈跳 |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | 離場，時長為進場的 70% |

- 只動 `transform` 與 `opacity`。Sidebar 收合是唯一例外（`grid-template-columns`，200ms）。
- 按壓回饋：按鈕 `translateY(1px)`，事件卡 `scale(0.99)`。
- hover 以顏色變化為主（Savee）：文字從次要灰變主色、環線從 10% 變 18%；主要按鈕 hover 降為 82% 不透明度，不換色。
- 沒有任何持續循環的動畫。目前時間線每 60 秒更新位置一次，不做過場。
- `prefers-reduced-motion: reduce` 時，`tokens.css` 把所有 duration 設為 0.01ms；元件裡的 keyframe（勾選彈跳、骨架 pulse）另外以 media query 關閉。

## 11. 動態與特殊效果

原則：每個效果都要回答「它讓使用者更快知道什麼」。產品內不使用 WebGL／three.js／shader；那些只留給未來的行銷頁。所有效果都必須尊重 `prefers-reduced-motion`，並改成 6–8px 圓角矩形（React Bits 與 21st 的元件多半是膠囊形）。

### 11.1 採用

| # | 效果 | 使用位置 | 觸發 | 時長／easing | 參考 | 改造 |
| --- | --- | --- | --- | --- | --- | --- |
| E1 | 暖啟動 Tooltip | 排程卡片 hover 摘要、所有 IconButton | 第一次 hover／focus 延遲 450ms；關閉後 300ms 內移到相鄰目標立即顯示 | 進場 140ms `--ease-out`，opacity + 上移 4px；暖啟動時 0ms | [Warm Tooltip](https://reactbits.dev/micro/warm-tooltip) | 直接用 shadcn Tooltip（Radix）的 `delayDuration={450}`、`skipDelayDuration={300}`，不必搬 React Bits 程式碼。白底、8px 圓角、`--shadow-popover`、寬 232px。**mockup 已示範。** |
| E2 | 彈跳勾選 + 刪除線 | Task 完成：清單列 checkbox、排程卡片、Now 卡「完成」 | 點擊勾選 | 方塊 280ms 由 0.85 放大到 1，回彈由 `--ease-spring` 曲線產生；勾筆畫 200ms 延遲 60ms；刪除線顏色淡入 200ms | [Spring Check](https://reactbits.dev/micro/spring-check) | 4px 圓角方塊、黑底白勾；不放彩帶或粒子。依 R-04，`not_started`、`in_progress`、`paused` 都可以直接勾選完成；是否顯示一律由 `allowedActions(task)` 是否包含 `complete` 決定。完成後跳出 E3 的復原 Toast。**mockup 已示範。** |
| E3 | 可復原 Toast | 完成 Task、軟刪除、移動排程區塊、象限變更確認後 | 動作成功後 | 進場 200ms 上移 8px；停留 5 秒；hover 時暫停計時 | [Sonner](https://21st.dev/@shadcn/components/sonner)、[Undo Pill](https://21st.dev/@arihantcodes_1f7b8c4d/components/undo-pill.md) | 黑底白字、8px 圓角矩形（不是膠囊）、底部置中；按鈕文字與動作同名（「已標記完成」→「復原」）。`role="status"`。 |
| E4 | 狀態圖示轉場 | Task 狀態 icon（清單、卡片、Drawer）| 狀態改變 | 200ms 交叉淡入 | [Status Mark](https://reactbits.dev/micro/status-mark) | 只取「空圈 → 進度 → 勾」的概念，用 Lucide 五個圖示（§3.5）交叉淡入，不畫進度弧（v1 沒有百分比進度）。 |
| E6 | 清單首載交錯 | Overview「接下來」第 2–5 名 | 首次載入 | 每列 200ms opacity + 上移 4px，間隔 40ms，最多 5 列 | [Animated List](https://reactbits.dev/components/animated-list) | 只在首次載入，捲動、篩選時不重播。 |
| E7 | 推薦更新 | Overview 推薦清單、四象限檢視 | 重新計算後順序改變 | 清單整體 opacity 交叉淡入 200ms `--ease-out` | — | Gate 0：不裝 `motion`，不做 layout 位移動畫。Now 卡換人時內容同樣交叉淡入 200ms。 |
| E8 | 滑動指示器 | Overview 的「建議順序｜四象限｜全部任務」切換、排程建立對話框的「任務｜事件」切換、Task 表單的截止日「無／指定時間／全天」 | 點擊 | 指示器 200ms `--ease-out` 位移 | [Segmented Control](https://21st.dev/@ddoemonn/components/segmented-control.md)、[Sliding Tabs](https://21st.dev/@ruixen.ui/components/sliding-tabs.md) | 6px 圓角，白色指示器在 `--surface-subtle` 軌道上。用 CSS transform 實作即可。 |
| E9 | 骨架載入 | 所有資料區塊載入中 | 請求超過 300ms 才顯示 | 1.6s 透明度呼吸（0.55 ↔ 1）| [Skeleton with card](https://21st.dev/@mynaui/components/skeleton/with-card.md)、[Skeleton table](https://21st.dev/@uiable/components/uiable-skeleton-table.md) | 骨架形狀照實際版面（行事曆骨架是格線 + 灰色卡片佔位）。不用掃光 shimmer。reduced-motion 停在 0.7。 |
| E10 | 空狀態結構 | 所有空狀態 | — | 無動畫 | [shadcn Empty](https://21st.dev/@shadcn/components/empty) | 改為左對齊；圖示用放大的象限格或 Lucide icon，不放插畫。 |
| E11 | 側欄自動窄欄 | Sidebar | 視窗寬度小於 1180px（MVP 不提供手動收合與 `[` 快捷鍵）| 200ms `--ease-out` | [shadcn Sidebar](https://21st.dev/@shadcn/components/sidebar.md)、[Rail Panel Sidebar](https://21st.dev/@dhxwhy/components/rail-panel-sidebar.md) | 用 shadcn Sidebar `collapsible="icon"` 為基底；不做 hover 展開預覽（會遮住行事曆）。 |
| E12 | 可排序表格 | Project 內任務列表（Phase 3）、未來的全部任務清單 | 點欄頭 | 無動畫，排序箭頭 icon 切換 | [Origin UI Table](https://21st.dev/@originui/components/table/resizable-and-sortable-columns-made-with-tan-stack-table.md)、[Data Grid Table](https://21st.dev/@sean0205/components/data-grid-table/row-selection-table.md) | 移除斑馬紋；列高 40px；hairline 分隔線；象限欄用象限格 + 短標籤。  **MVP 延後。** |
| E13 | 拖曳調整數值 | Task Drawer「預估時間」欄位 | 在欄位標籤上左右拖曳 | 即時 | [Scrub Field](https://reactbits.dev/micro/scrub-field) | 以 15 分鐘為一格；同時保留可直接輸入與方向鍵（±15）；觸控裝置停用拖曳。屬次要增強，可延到 Phase 1 之後。  **MVP 延後。** |
| E14 | 月曆 | Task 表單與排程對話框的日期選擇器（Overview 小月曆不做）| — | — | [shadcn Calendar](https://21st.dev/@shadcn/components/calendar) | 今天＝黑底白字 6px；選取日＝黑框；有到期 Task 的日期下方 4px 圓點。 |

### 11.2 不採用

| 效果 | 原因 |
| --- | --- |
| Magic Bento、Spotlight Card | hover 發光、粒子、聚光燈跟「黑白 + 粉彩、極少陰影」衝突；Overview 的層級靠版面與黑色錨點建立即可。 |
| Stack、Card Swap、Flip Card、Counter（滾輪數字）| 遊戲化，會讓推薦順序看起來像抽卡，削弱「可解釋、確定性」的產品承諾。 |
| Pill Nav、Gooey Nav、Line Sidebar | 膠囊形與流體變形違反微圓角規則；Sidebar 選中態用白色 6px 塊已足夠。 |
| Rubber Segment、Squish Switch | 橡皮彈跳太俏皮；E8 的平移指示器已解決同一件事。 |
| Fuse Button、Hold Button、Sling Button、Shredder、Bell Toggle | 刪除與完成都走「立即執行 + 復原 Toast」，不讓使用者等倒數或長按。 |
| Swipe Row、Swipe Toast | v1 是 Web first；滑動手勢延到行動版。Sonner 本身已支援滑動關閉。 |
| Editable Data Table | 行內直接編輯會繞過 Drawer 的驗證與版本檢查（規格 §4 樂觀鎖）；v1 編輯一律進 Drawer。 |
| 第三方 Event Calendar、Calendar with event slots | 資料模型（ScheduledBlock 指向 Task、Event 無象限、衝突需確認）與互動規則都是 Press On 特有，套用現成元件改造成本高於自建。 |
| Shiny／Blur／Split Text、Scroll Reveal、Gradual Blur、Noise、Fade Content、Dither Veil | 文字特效屬行銷頁語彙，放在工具型介面會干擾閱讀。 |
| Morph Slider、Warp Text、Dome Gallery、Model Viewer、Lanyard、Fluid Glass、Splash Cursor、Metallic Paint、21st Shaders／Gradients | WebGL／shader，只留給未來行銷頁。 |
| Glide Select | 下拉選單用 shadcn Select 的標準高亮即可；效益不足以新增一個實作。 |

### 11.3 依賴（Gate 0 定案）

| 依賴 | 用於 | 狀態 |
| --- | --- | --- |
| `lucide-react` | 全部 icon | 安裝 |
| shadcn/ui（Radix：tooltip、dialog、popover、dropdown-menu、select…）| E1、E8、Dialog／Sheet、表單 | 安裝 |
| `sonner` | E3 Toast | 安裝 |
| `react-day-picker` | E14（隨 shadcn Calendar）| 安裝 |
| `geist`、`next/font/google`（Noto Sans TC）| 字體，建置時自帶 | 安裝 |
| `@dnd-kit/*` | — | **不裝**。MVP 沒有任何拖曳；未來排進拖曳時由 planner 與 designer 再評估（排程格可能仍自建 Pointer Events）|
| `motion` | — | **不裝**。E7 改為交叉淡入，其餘效果皆為純 CSS |
| `@tanstack/react-table` | E12 | 延後 |
| GSAP、three.js、Lottie | — | 不需要 |

## 12. 元件規格

尺寸單位 px。所有可互動元件都要有 hover、active、focus-visible、disabled 四態。

> **語意 token 與 Tailwind utility 對照表：§15 即為最終版本（Gate 0 D-04）。** T2.2 的 `globals.css` 直接照 §15.2 貼上；本節元件規格中的 token 名稱，對應的 utility 一律是 `bg-<token>`、`text-<token>`、`border-<token>`（例如 `--surface-subtle` → `bg-surface-subtle`），環線是 `inset-shadow-<hairline|default|strong|inverse|shell>`。

### 12.1 App Shell

- `body` 背景 `--surface-canvas`。
- 外框卡片：外距 12px，高 `100dvh - 24px`，圓角 14px，背景 `--surface-sidebar`（168° 漸層）再疊兩層 radial 柔光（左下白、左上極淡冷灰）做出霧面感；不用投影，以 `--ring-shell` 內緣亮邊與畫布色差區隔。
- 欄位：`grid-template-columns: 232px minmax(0, 1fr)`。
- 主面板：外距 8px（上、右、下），白底，圓角 12px，`overflow: hidden`；面板內自行捲動。

### 12.2 Sidebar

- 內距 20／14／18／18。由上到下：品牌列（高 32，下距 28）→「主選單」組 → 自動撐開的空白 → 設定 →「帳戶」標籤 → Account。不設「更新與說明」組。品牌列右側不放收合鈕（MVP 不提供手動收合）。
- 分組標題：12px、`--text-secondary-on-subtle`，下距 8，與品牌 logo 左緣對齊（比項目少縮排 12px）。
- 主選單順序依規格 §9：總覽、專案、排程、協作板、訊息、分析；未來一級功能插在分析與設定之間。
- Account：34px 圓形 Avatar（conic 粉彩漸層底 + `display_name` 首字，預設「訪」）、名稱 13px 600 顯示 `display_name`（預設「訪客」）、第二行 12px「資料只存在這台裝置」。點擊只導向設定頁。

### 12.3 NavItem

- 高 32，左內距 12、右內距 10，icon 與文字間距 10，13px 500 `--po-neutral-800`。
- hover：背景 `rgb(255 255 255 / .55)`。
- 選中（`aria-current="page"`）：白底、6px 圓角、`--ring-hairline`，文字變主色。
- 右側附屬：計數 badge（總覽 = 未處理的建議數）。MVP 不顯示 keycap。
- 窄欄模式：40×36，只留 icon；計數 badge 縮為 16px 貼在右上角；文字改為 Tooltip。

### 12.4 TopBar

- 主面板內距 12px，高 48，`--ring-default` 環線，圓角 8px，左內距 14、右內距 8。
- 左：麵包屑（`訪客 › [icon] 頁名`），上層 `--text-secondary`，目前頁 500 字重並帶頁面 icon。
- 右：該頁的主要動作（例如「新增任務」黑色按鈕）。**不放通知、訊息、搜尋 icon**（沒有功能的 icon 不放，Gate 0 §5.3 第 3 條）；它們連同未讀橘點、`⌘K` 命令面板延後到對應功能上線。

### 12.5 IconButton

| 變體 | 尺寸 | 樣式 |
| --- | --- | --- |
| outline（預設）| 32×32，icon 16 | 白底、`--ring-default`、6px 圓角；hover `--surface-subtle` + `--ring-strong` |
| ghost | 28×28 | 無框；hover 背景 `--surface-subtle`（霧面上用 60% 白）|

觸控裝置把點擊熱區擴到 44×44（透明 `::before`），視覺尺寸不變。

### 12.6 Chip（篩選）

- 高 28，左右內距 11，6px 圓角，13px。
- 未選：`--surface-subtle` 底、`--text-secondary-on-subtle` 字；hover 底 `--po-neutral-150`、字變主色。
- 選中：黑底白字，前方 14px 白色圓形內含黑勾（`aria-pressed="true"`）。
- 單選組用 `role="group"` 並給 `aria-label`。
- 下拉型文字按鈕（「本週 ⌄」）：無底色，`--text-secondary`，hover 加 `--surface-subtle` 底。

### 12.7 Button

| 變體 | 樣式 | 用途 |
| --- | --- | --- |
| primary | 黑底白字、高 32、6px、500 字重；hover 降為 82% 不透明度 | 每個畫面最多一個：「新增」「儲存任務」「開始」 |
| secondary | 白底、`--ring-default`；hover `--surface-subtle` + `--ring-strong` | 「篩選」「排入排程」「取消」 |
| ghost | 無框無底，`--text-secondary`；hover 文字變主色 | 次要文字動作 |
| link | `--link-fg` 藍字，hover 加底線 | 行內連結（「補上」「查看計算方式」）|
| danger | 白底、`--danger-fg` 字、1px `--danger-icon` 25% 框 | 「移到垃圾桶」 |

- 大尺寸（表單底部）：高 40。
- 載入中：文字保留、左側 icon 換成 14px spinner，`aria-busy="true"`，寬度不變。

### 12.8 Badge

- 計數：最小 18×18、`rounded-full`、黑底白字 11px Geist Mono；99 以上顯示「99+」；必須有 `aria-label`（例如「2 項待確認」）。
- 未讀點：7px `--unread-dot` + 2px 面板色描邊；只能搭配有 `aria-label` 的按鈕。
- 狀態標籤（事件卡內）：高 20、4px 圓角、白底、12px、icon 12px；完成用 success icon、重疊用 warning icon。

### 12.9 EventCard（行事曆卡片）

- 位置：`top = (開始 - 首小時) × 64 + 2`，`height = 長度 × 64 - 3`，左右各縮 4。
- 內距 7／8／6／9；8px 圓角；背景依類型（§3.2）。
- 第一列：象限格或 `calendar` icon（12px）+ 標題（12px／16、500、`ink`、最多 2 行）；右上 20×20「…」按鈕（4px 圓角，hover 60% 白底）。
- 第二列：範圍 icon（12px）+ 時間「09:45 – 11:15」，`ink-muted`。
- 底部（高度允許時）：狀態標籤；`allowedActions` 含 `complete` 的 Task 卡片右下加 20×20 完成勾選（E2）。
- 30 分鐘以下（高度小於 40）：單行「象限格 + 標題 + 開始時間」，隱藏「…」。
- hover：1px inset `edge` 描邊 + 450ms 後顯示 Tooltip 摘要（E1）。
- 拖曳（延後）：原位置留 40% 透明殘影；跟隨指標的卡片加 `--shadow-card-drag`。MVP 改時間一律在編輯對話框中進行。
- 選取與多選（延後）：2px `--selection-ring` 藍色環線，外距 1px。
- 已確認的時間重疊：後開始者左緣從 36% 開始，疊在上層，2px 面板色描邊；在其狀態標籤顯示「重疊」。三項以上重疊依序再縮排 20%。
- 每張卡片 `tabindex="0"`，`aria-label` 讀出：類型、象限全名、範圍、標題、起訖、狀態。

### 12.10 週視圖格線

- 欄：`56px（時間軸） + 7 × minmax(112px, 1fr)`。
- 欄頭：高 24、12px、sticky；「23 週一」日期數字 500。今天：黑底白字、上緣 6px 圓角，文字加「・今天」。週末欄頭與欄身 `--surface-sunken`。
- 列：每小時 64px；格線 1px `--grid-line`（比一般 hairline 更淡）；預設顯示 08:00–18:00，可捲動到 00:00–24:00，進入頁面時捲到「現在 - 1 小時」。
- 時間軸：11px、`--text-secondary`、靠右 12px、垂直置中在整點線上。
- 目前時間：今天欄內 2px 黑線，橫跨整欄並壓在卡片之上；左側黑色 6px 圓角時間標籤（Geist Mono 11px 白字）突出到前一欄。
- 未排定的 Task 改由右側 UnscheduledPanel 呈現（`pages.md` §3），不再使用每天底部的 lane（Gate 0 §5.3 第 17 條）。mockup 底部的 lane 只是舊版風格示意。

### 12.11 Avatar

- 尺寸 24／28／34。`rounded-full`。
- 有圖片：`object-fit: cover`，1px 6% 黑內框。
- Guest 或無圖片：conic 粉彩漸層 + 姓名首字（13px 600 `--po-neutral-800`）。

### 12.12 空狀態

- 版面左對齊，最大寬 360，放在該區塊垂直上方 1/3 處。
- 結構：40×40 圖示框（8px 圓角、`--surface-subtle` 底；內放 Lucide icon 或大號象限格）→ 標題 15px 600 → 說明 13px `--text-secondary`，最多兩行 → 一個主要按鈕（＋可選的次要文字連結）。
- 文案：說明「這裡會出現什麼」以及「怎麼讓它出現」，不道歉、不賣萌。標題與說明都是完整句子、句尾加句號（見 §12.15）。各頁文案見 `pages.md`。

### 12.13 Tooltip／Popover／選單

- Tooltip：白底、8px、`--shadow-popover`、12px，內距 10／12，最大寬 232；第一行類型（`--text-secondary`），第二行標題（13px 500 主色），其後為時間與排程資訊，區段間 hairline。
- Popover／選單：白底、8px、`--shadow-popover`，項目高 32、6px 圓角 hover `--surface-subtle`。

### 12.14 表單欄位

- Label 在上（13px 500），欄位與 label 間距 6，欄位下方說明 12px `--text-secondary`，錯誤 12px `--danger-fg` 並帶 `circle-alert` icon。
- 輸入框：高 40、6px、`--ring-default`、白底；hover `--ring-strong`；focus 時環線改為 1px `--brand` 並加標準焦點環。
- 錯誤欄位：1px `--danger-icon` 邊框；`aria-invalid` 與 `aria-describedby` 指向錯誤文字。

### 12.15 文案語氣（Savee 式句子）

- **空狀態標題、空狀態說明、錯誤訊息、提示列、Toast、確認對話框的內文**：完整句子，句尾加全形句號「。」。例：「還沒有任務。」「無法載入這週的排程。」「已標記完成。」
- **不加句號**：按鈕、Nav、chip、欄位 label、欄頭、Tooltip 的類型行、頁面標題（「排程」）、區塊標題（「接下來」）、確認對話框的問句標題（以「？」結尾）。
- 動詞開頭、具體、不道歉；同一個動作從按鈕到 Toast 用同一個詞（「完成」→「已標記完成。」→「復原」）。

## 13. 響應式

MVP 最低支援 1024px（spec §20.0、Gate 0 §5.3 第 24 條）。

| 寬度 | 行為 |
| --- | --- |
| ≥ 1180 | 完整版：外框卡片 + 232px Sidebar + 週視圖 7 欄 + 排程右側 UnscheduledPanel |
| 1024–1179 | Sidebar 自動縮為 68px 窄欄（icon + Tooltip），不提供手動展開；UnscheduledPanel 縮為 240px |
| < 1024 | 不另做排版：外框維持最小寬 1024px，視窗出現橫向捲動。手機與平板版延後 |

- 所有高度用 `dvh`。週視圖格線在自己的容器內捲動。

## 14. 無障礙

- 對比：正文與標籤 ≥ 4.5:1（各色值已在 §2 列出實測比值）；`--po-neutral-400` 與所有 `solid` 色不得承載文字。
- 焦點：全域 `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px }`，顏色為電光藍 `#3E46FF`（§2.4），在白、muted、粉彩、黑色元件上都清楚（最低對黑 3.3:1，符合非文字 3:1）。Toast 等深色表面內改用 `--focus-ring-inverse`（白）。不得移除焦點樣式。
- 鍵盤：
  - 全域：MVP 只有 `N` 新增任務（焦點在輸入框內時不觸發）。
  - 行事曆：方向鍵在卡片間移動；`Enter` 開啟；`Space` 進入「移動模式」後用方向鍵移動 15 分鐘或跨日、`Shift + ↑/↓` 調整長度、`Enter` 確認、`Esc` 取消。
  - 四象限檢視：唯讀，卡片可聚焦，`Enter` 開啟編輯。
- 語意：Sidebar `<nav aria-label="主要導覽">`、選中 `aria-current="page"`；今天欄頭 `aria-current="date"`；每天欄為 `role="list"`、卡片為 `listitem`；篩選 chip 用 `aria-pressed`；Toast `role="status"`；確認對話框用 `alertdialog`。
- 顏色以外的訊號：象限格 + 文字、Event 斜紋 + icon、狀態 icon + 文字、範圍 icon。
- 動態：遵守 `prefers-reduced-motion`（§10）。
- 中文最小 12px；瀏覽器放大到 200% 不得截斷主要操作。

## 15. 與 Tailwind v4 對接：語意 token 名稱表

> 給 T2.2 撰寫 `globals.css`。token 唯一來源：`packages/design-tokens/tokens.css`（Gate 0 M-05，frontend-designer 擁有），以 `@import "@press-on/design-tokens/tokens.css";` 引入，不另存副本。

### 15.1 命名規則

- **顏色**：每個語意顏色 token 原名對照成 `--color-<原名>`，所以 utility 名稱就是 `bg-<原名>`／`text-<原名>`／`border-<原名>`。例如 `--surface-panel` → `bg-surface-panel`、`--text-secondary` → `text-text-secondary`、`--q1-ink` → `text-q1-ink`。
- **元件只能用語意 token**，不能用 `--po-*` primitive，也不能用 Tailwind 預設色票（`gray-*` 等）。
- **與 Tailwind 命名空間同名的 token**（`--radius-*`、`--ease-out`／`--ease-in`／`--ease-in-out`、`--shadow-*`）：`tokens.css` 是未分層的 `:root`，會覆蓋 Tailwind theme layer 的同名預設值。`rounded-md`、`ease-out` 直接就是本系統的值，不需要對照；`shadow-popover` 等新名稱只要在 `@theme` 宣告同名 key 讓 utility 產生即可（值會被 `tokens.css` 覆蓋）。
- **不能同名的 token** 用 `@theme inline` 轉接：字族（`--font-family-*` → `--font-*`）、字級（`--fs-*`／`--lh-*`／`--ls-*` → `--text-*`）、環線（`--ring-*` → `--inset-shadow-*`）。
- 圓角只用 `rounded-sm`（4）、`rounded-md`（6）、`rounded-lg`（8）、`rounded-xl`（12）、`rounded-full`；`rounded-2xl`（14）**只允許出現在 App 外框卡片元件**；`rounded-3xl` 以上禁用。

### 15.2 `globals.css`

```css
@import "tailwindcss";
@import "@press-on/design-tokens/tokens.css";

@theme inline {
  /* 表面 */
  --color-surface-canvas: var(--surface-canvas);
  --color-surface-shell: var(--surface-shell);
  --color-surface-panel: var(--surface-panel);
  --color-surface-raised: var(--surface-raised);
  --color-surface-subtle: var(--surface-subtle);
  --color-surface-sunken: var(--surface-sunken);
  --color-surface-inverse: var(--surface-inverse);
  --color-surface-nav-active: var(--surface-nav-active);
  --color-surface-overlay: var(--surface-overlay);
  /* 文字與 icon */
  --color-text-primary: var(--text-primary);
  --color-text-secondary: var(--text-secondary);
  --color-text-secondary-on-subtle: var(--text-secondary-on-subtle);
  --color-text-tertiary: var(--text-tertiary);
  --color-text-inverse: var(--text-inverse);
  --color-icon-default: var(--icon-default);
  --color-icon-muted: var(--icon-muted);
  /* 邊框 */
  --color-border-hairline: var(--border-hairline);
  --color-border-default: var(--border-default);
  --color-border-strong: var(--border-strong);
  --color-grid-line: var(--grid-line);
  /* 語意狀態 */
  --color-success-fg: var(--success-fg);  --color-success-icon: var(--success-icon);  --color-success-bg: var(--success-bg);
  --color-warning-fg: var(--warning-fg);  --color-warning-icon: var(--warning-icon);  --color-warning-bg: var(--warning-bg);
  --color-danger-fg: var(--danger-fg);    --color-danger-icon: var(--danger-icon);    --color-danger-bg: var(--danger-bg);
  --color-info-fg: var(--info-fg);        --color-info-icon: var(--info-icon);        --color-info-bg: var(--info-bg);
  --color-unread-dot: var(--unread-dot);
  /* 強調色（系統狀態）*/
  --color-brand: var(--brand);
  --color-link-fg: var(--link-fg);
  --color-selection-ring: var(--selection-ring);
  --color-selection-bg: var(--selection-bg);
  /* 現在 */
  --color-now-line: var(--now-line);
  --color-now-pill-bg: var(--now-pill-bg);
  --color-now-pill-fg: var(--now-pill-fg);
  /* 四象限與事件（每組五個角色）*/
  --color-q1-bg: var(--q1-bg); --color-q1-edge: var(--q1-edge); --color-q1-ink: var(--q1-ink); --color-q1-ink-muted: var(--q1-ink-muted); --color-q1-solid: var(--q1-solid);
  --color-q2-bg: var(--q2-bg); --color-q2-edge: var(--q2-edge); --color-q2-ink: var(--q2-ink); --color-q2-ink-muted: var(--q2-ink-muted); --color-q2-solid: var(--q2-solid);
  --color-q3-bg: var(--q3-bg); --color-q3-edge: var(--q3-edge); --color-q3-ink: var(--q3-ink); --color-q3-ink-muted: var(--q3-ink-muted); --color-q3-solid: var(--q3-solid);
  --color-q4-bg: var(--q4-bg); --color-q4-edge: var(--q4-edge); --color-q4-ink: var(--q4-ink); --color-q4-ink-muted: var(--q4-ink-muted); --color-q4-solid: var(--q4-solid);
  --color-event-bg: var(--event-bg); --color-event-edge: var(--event-edge); --color-event-ink: var(--event-ink); --color-event-ink-muted: var(--event-ink-muted); --color-event-solid: var(--event-solid);

  /* 字族 */
  --font-sans: var(--font-family-sans);
  --font-mono: var(--font-family-mono);

  /* 字級：text-display 等同時帶出行高與字距 */
  --text-display: var(--fs-display);   --text-display--line-height: var(--lh-display);   --text-display--letter-spacing: var(--ls-display);
  --text-title-lg: var(--fs-title-lg); --text-title-lg--line-height: var(--lh-title-lg); --text-title-lg--letter-spacing: var(--ls-title-lg);
  --text-title: var(--fs-title);       --text-title--line-height: var(--lh-title);       --text-title--letter-spacing: var(--ls-title);
  --text-body: var(--fs-body);         --text-body--line-height: var(--lh-body);         --text-body--letter-spacing: var(--ls-body);
  --text-body-sm: var(--fs-body-sm);   --text-body-sm--line-height: var(--lh-body-sm);   --text-body-sm--letter-spacing: var(--ls-body-sm);
  --text-caption: var(--fs-caption);   --text-caption--line-height: var(--lh-caption);   --text-caption--letter-spacing: var(--ls-caption);
  --text-micro: var(--fs-micro);       --text-micro--line-height: var(--lh-micro);       --text-micro--letter-spacing: var(--ls-micro);

  /* 環線：inset-shadow-hairline 等（值本身已含 inset）*/
  --inset-shadow-hairline: var(--ring-hairline);
  --inset-shadow-default: var(--ring-default);
  --inset-shadow-strong: var(--ring-strong);
  --inset-shadow-inverse: var(--ring-inverse);
  --inset-shadow-shell: var(--ring-shell);
}

/* 與 Tailwind 命名空間同名：宣告 key 讓 utility 產生，實際值由 tokens.css 覆蓋 */
@theme {
  --shadow-popover: 0 0 #0000;
  --shadow-drawer: 0 0 #0000;
  --shadow-card-drag: 0 0 #0000;
  --ease-spring: cubic-bezier(0.3, 2, 0.5, 1);
}

@layer base {
  html { background: var(--surface-canvas); color: var(--text-primary); }
  body {
    font-family: var(--font-family-sans);
    font-size: var(--fs-body); line-height: var(--lh-body); letter-spacing: var(--ls-body);
    font-weight: var(--weight-medium);
    font-feature-settings: var(--font-features);
    font-optical-sizing: auto;
    -webkit-font-smoothing: antialiased;
  }
  ::selection { background: var(--text-selection); }
  :focus-visible { outline: var(--focus-ring-width) solid var(--focus-ring); outline-offset: var(--focus-ring-offset); }
}

@utility tabular { font-feature-settings: var(--font-features-numeric); }
@utility duration-fast { transition-duration: var(--duration-fast); }
@utility duration-base { transition-duration: var(--duration-base); }
@utility duration-slow { transition-duration: var(--duration-slow); }
```

### 15.3 Lint 規則（給 T1.1／T2.2）

- 禁止：`(bg|text|border|ring|fill|stroke)-(gray|slate|zinc|neutral|stone|red|blue|…)-\d+`、`rounded-(3xl|4xl)`（`rounded-2xl` 僅允許在 AppShell 檔案）、`shadow-(sm|md|lg|xl|2xl)`、行內 hex。
- 允許的 shadow utility 只有 `shadow-popover`、`shadow-drawer`、`shadow-card-drag`；其他深度一律用 `inset-shadow-*` 環線。

## 16. 暗色模式

v1 不提供。`tokens.css` 已預留 `[data-theme="dark"]` 區塊，只覆寫 Semantic 層；依 Savee 做法以同一組語意 token 換成反轉灰階（頁底約 `#0E0E0E`、卡片 `#1E1E1E`、邊框 `#2F2F2F`）。屆時粉彩要改成「深底 + 亮 ink」，`--surface-inverse` 反轉為白底黑字，以維持「反轉色＝現在」原則。

## 17. 未來行銷頁（不用於產品內）

Savee 有些元素只適合行銷頁，記錄在此，產品 App 內不使用：

- **大字級負字距標題**：72px／−0.05em、96px／−0.06em，行高 1.05。中文標題同樣大字時負字距上限 −0.03em。
- **圖像為主的網格**：20 張以上的產品截圖或使用情境圖，AVIF 格式、延遲載入；每段「一個標題 + 一段說明 + 一組圖」，一段只講一個主題。
- **寬鬆版面**：導覽高 100px、頁邊距＝導覽高 ÷ 3、容器最大寬 72rem、區塊間距 48–64px。
- **彈性曲線**：`cubic-bezier(.3,2,.5,1)` 可用在進場與 hover，比產品內寬鬆。
- **WebGL／shader 效果**（§11.2 列出的 Morph Slider、Fluid Glass 等）也只在這裡考慮。
- 行銷頁同樣維持 6／8／12px 微圓角，不使用膠囊按鈕與 16px 卡片圓角，讓行銷頁與產品看起來是同一個東西。
