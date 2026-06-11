# AI 對話新增行程 - 完整流程圖

## 📊 Main Flow (主流程)

```mermaid
graph TD
    A["🔴 START<br/>用戶在行事曆主頁"]
    A -->|點選底部 Chat 圖示| B["📱 ChatBottomSheet<br/>從底部滑出"]
    B -->|看到歡迎訊息<br/>和日程上下文| C["⌨️ 輸入框可用<br/>例: 下周三晚上七點聚餐"]
    C -->|點選送出| D["⏳ AI 處理中...<br/>Loading 動畫"]

    D --> E["📝 AI 回應收到"]
    E --> F{{"🔷 判斷:<br/>時間信息完整?"}}

    F -->|❌ NO<br/>缺少時間/日期| G["💬 AI 追問<br/>例: 聚餐在哪裡?"]
    G -->|用戶回答| H["📝 AI 處理<br/>補充信息"]
    H --> F

    F -->|✅ YES<br/>信息完整| I["✨ 生成行程<br/>資料結構"]
    I --> J["📋 顯示<br/>EventPreviewCard"]

    J --> K{{"用戶確認<br/>還是編輯?"}}

    K -->|✏️ 編輯| L["🔄 跳轉 AddSheet<br/>完整編輯界面"]
    L --> M["🛠️ 用戶修改<br/>所有欄位"]
    M --> N{{"確認<br/>新增?"}}
    N -->|❌ NO| O["🚫 返回 Chat<br/>卡片消失"]
    N -->|✅ YES| P

    K -->|❌ 取消| O
    K -->|✅ 確認加入| P["🔐 系統檢查<br/>日曆授權"]

    P --> Q{{"已授權?"}}

    Q -->|❌ NO| R["🔔 iOS/Android<br/>系統授權對話"]
    R --> S{{"用戶同意?"}}
    S -->|❌ 拒絕| T["❌ 顯示錯誤提示<br/>返回 Chat"]
    S -->|✅ 同意| U["💾 系統記錄授權<br/>繼續保存"]

    Q -->|✅ YES| U

    U --> V["🌐 上傳至<br/>Firebase"]

    V --> W{{"保存<br/>成功?"}}

    W -->|✅ YES| X["🎉 Toast:<br/>已新增行程"]
    X --> Y["🔄 返回 Chat<br/>回到初始狀態"]

    W -->|❌ NO<br/>網路/DB 錯誤| Z["❌ 錯誤對話框<br/>顯示錯誤訊息"]
    Z --> AA{{"重試?"}}
    AA -->|✅ YES| V
    AA -->|❌ NO| AB["📌 卡片保留<br/>可繼續編輯"]
    AB --> Y

    O --> Y
    T --> Y

    Y --> AC{{"用戶操作"}}
    AC -->|新增更多| C
    AC -->|退出| AD["🏁 END<br/>返回行事曆"]

    style A fill:#ff6b6b
    style B fill:#4ecdc4
    style F fill:#ffe66d
    style J fill:#95e1d3
    style P fill:#f7b731
    style W fill:#ee5a6f
    style X fill:#26de81
    style AD fill:#ff6b6b
```

---

## 🔀 信息不完整時的分支流程

```mermaid
graph LR
    A["用戶輸入<br/>下周三晚上七點<br/>要聚餐"]
    B["AI 分析"]

    C["✓ 標題: 聚餐"]
    D["✓ 日期: 下周三"]
    E["✓ 時間: 19:00"]
    F["✗ 地點: 未提及"]
    G["✗ 持續時間: 未提及"]

    A --> B
    B --> C
    B --> D
    B --> E
    B --> F
    B --> G

    F --> H{{"是否<br/>必需欄位?"}}
    G --> H

    H -->|可選| I["地點可跳過<br/>使用預設1小時"]
    H -->|必需| J["❓ AI 追問<br/>地點在哪裡?"]

    I --> K["✨ 生成卡片"]
    J --> L["⌨️ 用戶補充"]
    L --> K

    style A fill:#a3e4d7
    style K fill:#f8b88b
```

---

## 🔑 授權流程 (詳細版)

```mermaid
graph TD
    A["用戶點選<br/>『確認加入』"]

    A --> B["📱 檢查系統授權"]

    B --> C{{"Calendar<br/>Permission?"}}

    C -->|已授予| D["✅ 直接跳過<br/>授權步驟"]

    C -->|未授予| E["🔔 調用系統<br/>授權對話"]
    E --> F["用戶看到:<br/>『Planit 想訪問<br/>你的行事曆』"]
    F --> G{{"用戶<br/>選擇"}}

    G -->|『允許』| H["✅ 授權成功<br/>保存狀態"]
    G -->|『不允許』| I["❌ 授權被拒"]

    D --> J["💾 保存行程<br/>到 Firebase"]
    H --> J
    I --> K["❌ 顯示 Snackbar<br/>『需要授權才能新增』<br/><br/>可選:『前往設定』按鈕"]

    J --> L{{"Firebase<br/>成功?"}}

    L -->|✅ YES| M["🎉 Toast<br/>『已新增行程』"]
    L -->|❌ NO| N["❌ 錯誤提示"]

    M --> O["🔄 回到 Chat"]
    N --> O
    K --> O

    style A fill:#ffd93d
    style E fill:#ff6b9d
    style J fill:#6bcf7f
    style M fill:#26de81
    style K fill:#ff6b6b
```

---

## 🚨 異常處理流程

### 場景 1: 時間錯誤修正

```mermaid
graph LR
    A["📋 卡片預覽<br/>下周三 19:00"]
    B["👤 用戶發現<br/>時間錯了"]
    C{{"修正方式"}}

    D["方案A: 卡片快速編輯<br/>點選日期 ↓<br/>日期選擇器"]
    E["方案B: 進入 AddSheet<br/>點選『編輯』↓<br/>完整編輯表單"]
    F["方案C: AI 重新理解<br/>輸入『不對是下周二』↓<br/>AI 重新生成"]

    A --> B
    B --> C
    C --> D
    C --> E
    C --> F

    D --> G["✅ 更新卡片<br/>下周二 19:00"]
    E --> G
    F --> G

    G --> H["確認加入"]

    style A fill:#95e1d3
    style B fill:#ff6b6b
    style G fill:#26de81
```

### 場景 2: 時間衝突偵測

```mermaid
graph TD
    A["生成行程<br/>聚餐<br/>Jun 18, 19:00-20:30"]

    B["檢查現有日程<br/>發現:<br/>健身房 Jun 18, 20:00-21:00"]

    C["⚠️ 時間衝突!"]

    D{{"提示策略"}}

    E["方案1: 警告提示<br/>卡片顯示衝突標示<br/>『與「健身房」重疊』"]
    F["方案2: AI 主動建議<br/>『要不要改到8點?』<br/>自動生成新卡片"]
    G["方案3: 允許衝突<br/>直接顯示卡片<br/>讓用戶決定"]

    A --> B
    B --> C
    C --> D
    D --> E
    D --> F
    D --> G

    E --> H["用戶可編輯時間<br/>或取消"]
    F --> I["生成新卡片<br/>聚餐改到20:30-22:00"]
    G --> J["允許新增<br/>雙時段"]

    style C fill:#ff6b6b
    style E fill:#ffd93d
    style F fill:#ffd93d
    style G fill:#ffd93d
```

### 場景 3: Firebase 保存失敗

```mermaid
graph TD
    A["💾 嘗試保存<br/>到 Firebase"]

    B{{"連接<br/>成功?"}}

    B -->|✅ 是| C["📤 上傳數據"]
    C --> D{{"寫入<br/>成功?"}}
    D -->|✅ 是| E["🎉 完成"]
    D -->|❌ 否| F["DB 寫入失敗"]

    B -->|❌ 否| G["🌐 網路連接失敗"]

    G --> H["❌ 錯誤對話框<br/>『新增行程失敗<br/>網路連接問題』<br/><br/>[重試][返回編輯]"]
    F --> H

    H --> I{{"用戶<br/>點選"}}

    I -->|重試| A
    I -->|返回編輯| J["📌 卡片保留<br/>可編輯或<br/>重新嘗試"]

    E --> K["✅ 行程已<br/>加入行事曆"]

    style A fill:#4ecdc4
    style H fill:#ff6b6b
    style K fill:#26de81
    style J fill:#ffd93d
```

---

## 📲 UI 狀態轉移圖

```mermaid
stateDiagram-v2
    [*] --> ChatOpen: 點選 Chat 圖示

    ChatOpen: 🟢 Chat 頁面打開
    ChatOpen --> InputFocus: 用戶點擊輸入框

    InputFocus: ⌨️ 用戶輸入中
    InputFocus --> Processing: 點選送出

    Processing: ⏳ AI 處理中...
    Processing --> ResponseReceived: AI 回應完成

    ResponseReceived: 📝 AI 回應顯示
    ResponseReceived --> AskMore: 信息不完整
    ResponseReceived --> PreviewCard: 信息完整

    AskMore: ❓ AI 追問
    AskMore --> InputFocus: 用戶繼續輸入

    PreviewCard: 📋 顯示預覽卡片
    PreviewCard --> UserDecision: 用戶操作

    UserDecision: 用戶選擇
    UserDecision --> EditMode: 點選『編輯』
    UserDecision --> Confirming: 點選『確認加入』
    UserDecision --> CardRemove: 點選『取消』

    EditMode: 🔄 跳轉到 AddSheet
    EditMode --> InputFocus: 返回 Chat

    Confirming: 🔐 授權檢查中
    Confirming --> AuthFailed: 授權被拒
    Confirming --> Saving: 授權通過

    AuthFailed: ❌ 授權失敗
    AuthFailed --> InputFocus: 返回

    Saving: 💾 保存到 Firebase
    Saving --> SaveSuccess: ✅ 保存成功
    Saving --> SaveFailed: ❌ 保存失敗

    SaveSuccess: 🎉 成功提示
    SaveSuccess --> InputFocus: 回到初始狀態

    SaveFailed: ❌ 錯誤提示
    SaveFailed --> InputFocus: 返回重試

    CardRemove: 卡片消除
    CardRemove --> InputFocus: 回到初始

    InputFocus --> ChatClose: 點選返回
    ChatClose --> [*]: 返回行事曆
```

---

## 📋 決策表 (Decision Table)

| 步驟  | 判斷條件           | YES 結果        | NO 結果         |
| ----- | ------------------ | --------------- | --------------- |
| **1** | 時間信息完整?      | ✅ 生成卡片     | ❓ AI 追問      |
| **2** | 用戶點『確認』?    | 進入授權檢查    | 🚫 返回 Chat    |
| **3** | 已有日曆授權?      | ✅ 跳過授權     | 🔔 請求授權     |
| **4** | 用戶同意授權?      | ✅ 繼續保存     | ❌ 提示並返回   |
| **5** | 網路連接正常?      | 上傳 Firebase   | 🌐 顯示網路錯誤 |
| **6** | Firebase 寫入成功? | 🎉 Toast 成功   | ⚠️ 重試對話框   |
| **7** | 用戶點『重試』?    | 返回步驟 5      | 📌 卡片保留     |
| **8** | 時間與現有衝突?    | ⚠️ 顯示衝突標示 | ✅ 直接顯示卡片 |

---

## 🎯 快速查詢表

### 各個頁面的職責

| 頁面/組件            | 職責                           | 何時打開           | 何時關閉               |
| -------------------- | ------------------------------ | ------------------ | ---------------------- |
| **ChatBottomSheet**  | 對話、行程生成、用戶交互       | 點選底部 Chat 圖示 | 點選返回/滑下          |
| **EventPreviewCard** | 展示 AI 生成結果，提供快速編輯 | AI 生成行程後      | 用戶確認/取消/編輯     |
| **AddSheet**         | 完整行程編輯表單               | 點選『編輯』按鈕   | 點選『保存』或『取消』 |
| **日曆授權對話**     | 請求系統權限                   | 首次保存 & 無授權  | 用戶同意/拒絕          |
| **Snackbar**         | 提示成功/失敗/錯誤             | 操作完成時         | 自動消失 (3s)          |

---

## 🔄 狀態機圖 (簡化版)

```
            ┌─────────────────────────────────────────┐
            │         CHAT PAGE IDLE                   │
            │   (等待用戶輸入)                         │
            │   User: "" | AIResponse: null           │
            └──────────────┬──────────────────────────┘
                           │ 用戶輸入 + 送出
                           ↓
            ┌─────────────────────────────────────────┐
            │         PROCESSING                       │
            │   (AI 處理中)                            │
            │   User: "..." | AIResponse: loading     │
            └──────────────┬──────────────────────────┘
                           │ AI 完成
                           ↓
            ┌─────────────────────────────────────────┐
            │      AI RESPONSE RECEIVED               │
            │   (AI 回應已收)                          │
            │   User: "..." | AIResponse: "..."      │
            └──────────────┬──────────────────────────┘
                    /      |      \
                   /       |       \
          信息不完整 /   信息完整  \
                  /         |       \
                 ↓          ↓        ↓
               ❓         ✨        ✨
             AI追問    生成卡片   生成卡片
               │          │        │
               └──→ 返回 IDLE      │
                                   ↓
                    ┌──────────────────────────────┐
                    │  PREVIEW CARD SHOWN          │
                    │  (展示卡片)                  │
                    └──────────────┬───────────────┘
                        /    |    \
                       /     |     \
                      /      |      \
                  編輯/  確認加入  取消
                    /        |        \
                   ↓         ↓         ↓
                AddSheet  授權檢查   返回IDLE
                   │        │
                   └──→  📌 核心邏輯
                        ├─ 檢查授權
                        ├─ Firebase 寫入
                        ├─ 錯誤處理
                        └─ 成功提示
                             │
                             ↓
                        返回 IDLE
```

---

## 💡 關鍵實現要點

### 1. ChatBottomSheet 需要新增:

- ✅ `<EventPreviewCard />` 子組件
- ✅ AI 回應解析邏輯
- ✅ 追問機制
- ✅ 預覽卡片狀態管理

### 2. EventPreviewCard 功能:

- ✅ 展示生成的行程卡片
- ✅ 提供日期/時間快速編輯
- ✅ 『編輯』→ 跳轉 AddSheet
- ✅ 『確認』→ 觸發保存流程
- ✅ 『取消』→ 消除卡片

### 3. 系統整合點:

- ✅ `services/groq.js` - AI 解析
- ✅ `services/firebase.js` - 行程保存
- ✅ `store/eventStore.js` - 狀態管理
- ✅ Calendar Permission API - 授權檢查

---

**版本**: v2.0  
**圖表類型**: Mermaid Flowchart + State Diagram  
**最後更新**: 2026-06-12
