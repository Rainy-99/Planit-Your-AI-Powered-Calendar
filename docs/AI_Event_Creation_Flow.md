# AI 對話新增行程 User Flow 文檔

## 1️⃣ 頁面/UI 元件分佈

### 起始點：**AI 對話頁面 (ChatBottomSheet)**

- **位置**：底部 Bottom Sheet
- **觸發方式**：用戶點選底部導航 → 進入 Chat 分頁
- **初始狀態**：
  - 顯示歡迎問候語
  - 上方滑動區域顯示日程上下文（今天的行程、待做事項）
  - 下方文字輸入框 + 送出按鈕

### 確認畫面：**行程預覽卡片 (EventPreviewCard)**

- **形式**：ChatBottomSheet 內嵌入的卡片組件（不是彈窗）
- **呈現方式**：
  ```
  [AI 回應文字]
  ┌─────────────────────────────────┐
  │ 🗓️ 聚餐                          │
  │ 📅 下周三 (Jun 18, 2026)        │
  │ ⏰ 19:00 ~ 20:30                │
  │ 📍 信義區義大利餐廳              │
  │ 🔔 30 min before                │
  ├─────────────────────────────────┤
  │ [編輯] [確認加入]                │
  └─────────────────────────────────┘
  ```
- **用途**：讓用戶一眼看到 AI 解析結果，可即時修改或確認

### 結束點：**成功 Toast 通知 + 留在 Chat 頁**

- **成功流程**：
  ```
  ✅ Toast: "已新增行程到行事曆"
  ↓
  ChatBottomSheet 保持開啟
  卡片消失，回到等待新輸入狀態
  ```
- **用戶可選**：
  - 繼續在 Chat 新增更多行程
  - 點選左上方「返回」圖示退出 Chat 頁，查看行事曆

---

## 2️⃣ 系統判斷邏輯

### 🔷 判斷 1: **時間資訊是否完整？**

```
┌─────────────────────────────────────────┐
│ 用戶輸入: "下周三晚上七點要聚餐"        │
└────────────────┬────────────────────────┘
                 ↓
        ┌─────────────────────┐
        │ AI 提取關鍵信息:     │
        │ • 標題: 聚餐 ✓       │
        │ • 時間: 19:00 ✓    │
        │ • 日期: 下周三 ✓   │
        │ • 地點: 無 (可選)  │
        │ • 持續時間: 無 (推測 1h) │
        └──────────┬──────────┘
                   ↓
        [時間資訊完整?]
        /           \
      YES           NO
      ↓             ↓
   直接產生    觸發 AI 追問
   行程資料    "地點在哪裡?"
```

**判斷邏輯:**
| 必需欄位 | 狀態 | 行動 |
|---------|------|------|
| 行程標題 (title) | ✓ 必需 | 無法提取 → 要求重新輸入 |
| 日期 (date) | ✓ 必需 | 無法提取 → 詢問 "要排在哪一天?" |
| 時間 (startTime) | ✓ 必需 | 無法提取 → 詢問 "幾點開始?" |
| 結束時間 (endTime) | 推測 | 無法提取 → 推測 1 小時，顯示在卡片供修改 |
| 地點 (location) | 可選 | 無法提取 → 可跳過 |
| 提醒 (alert) | 可選 | 使用預設值 "30min before" |

### 🔷 判斷 2: **是否已取得行事曆授權？**

```
用戶點選「確認加入」
        ↓
┌─────────────────────────┐
│ System Check:          │
│ 檢查裝置授權狀態       │
└────────────┬────────────┘
             ↓
    [已授權?]
    /        \
  YES        NO
   ↓         ↓
  存入    彈出授權對話
  Firebase ↓
   ↓    [用戶同意?]
  成功    /        \
  ↓     YES       NO (拒絕)
 🎉    ↓          ↓
Toast 存入      顯示
並回 Firebase   "需要授權才能
到初始           新增行程"
狀態           返回 Chat

```

**判斷邏輯:**

```javascript
// 後端檢查
if (!eventStore.hasCalendarPermission) {
  // 請求系統授權 (iOS/Android)
  requestCalendarPermission();
  if (userGranted) {
    saveEventToFirebase();
  } else {
    showErrorSnackbar("Calendar permission denied");
  }
} else {
  saveEventToFirebase();
}
```

### 🔷 判斷 3: **事件儲存是否成功？**

```
嘗試存入 Firebase
        ↓
   [成功?]
   /      \
  YES     NO (網路錯誤/DB失敗)
   ↓       ↓
  🎉    重試對話框
  |      "再試一次?"
  |      [重試][取消]
  |       /      \
  |      YES     NO
  |      ↓       ↓
  |     重試   返回編輯
  |     ↓      (卡片保留)
  └→ Toast

```

---

## 3️⃣ 使用者操作流程 (箭頭上的文字)

### 完整操作鏈：

```
🔴 START: 用戶在行事曆主頁

  [1] 點選底部 Chat 圖示
      ↓
  ✅ ChatBottomSheet 從底部滑出

  [2] 在輸入框輸入: "下周三晚上七點要聚餐"
      ↓
  💬 AI 處理中... (顯示 loading)

  [3A] 如果信息完整:
      ↓
      AI 直接生成行程卡片
      (無需追問)

  [3B] 如果信息不完整:
      ↓
      AI 回複: "聚餐在哪裡舉辦呢?"

      用戶輸入: "信義區義大利餐廳"
      ↓
      AI 再次生成行程卡片

  [4] 用戶看到卡片預覽:
      ├─ 如果覺得OK → [4A] 點選「✅ 確認加入」
      ├─ 如果發現時間錯誤 → [4B] 點選「✏️ 編輯」
      └─ 如果不要了 → [4C] 點選「❌ 取消」/ 滑動消除

  [4A] 點選「確認加入」分支:
      ↓
      系統檢查授權
      ↓
      [已授權?] → YES → 存入 Firebase
                  ↓
                🎉 Toast: "已新增行程"
                ↓
      [4A-END] 回到 Chat 初始狀態
               (用戶可繼續新增)

  [4B] 點選「編輯」分支:
      ↓
      🔄 轉跳到 AddSheet 編輯頁面
         (全功能編輯表單)
      ↓
      用戶修改所有欄位
      ↓
      點選「保存」
      ↓
      返回 Chat 頁 (卡片更新或消失)

  [4C] 點選「取消」或滑動消除:
      ↓
      卡片消失
      ↓
      回到等待狀態

```

---

## 4️⃣ 分支與異常處理

### ❌ 異常情景 1: **用戶拒絕確認 (時間錯誤)**

**場景**: 用戶看到卡片，發現 AI 抓錯了時間

- AI 說: 「下周三」
- 實際: 用戶想要「下周二」

**三種處理方式**:

#### 方案 A: 直接在卡片上修改 (推薦 ⭐⭐⭐⭐⭐)

```
卡片預覽
├─ 日期: [下周三 Jun 18] ← 可點擊
├─ 時間: [19:00] ← 可點擊
└─ [編輯][確認]

用戶點選日期欄 → 日期選擇器彈出
用戶選擇「下周二 Jun 17」
→ 卡片實時更新
→ 點選「確認加入」
```

**實現方法**:

```jsx
<EventPreviewCard
  event={generatedEvent}
  editable={true}
  onDateChange={(newDate) =>
    setGeneratedEvent({ ...generatedEvent, startTime: newDate })
  }
  onTimeChange={(newTime) =>
    setGeneratedEvent({ ...generatedEvent, startTime: newTime })
  }
  onConfirm={() => saveToFirebase()}
  onEdit={() => navigateToFullEdit()}
  onCancel={() => clearCard()}
/>
```

#### 方案 B: 進入完整編輯頁 (AddSheet)

```
卡片上的「編輯」按鈕
  ↓
跳轉到 AddSheet (全功能編輯表單)
  ↓
用戶修改所有欄位 (顏色、重複、提醒等)
  ↓
點選「保存」
  ↓
[是否新增?] → YES: 新增到 Firebase
              NO: 返回 Chat (卡片消失)
```

#### 方案 C: 讓 AI 再試一次 (智能修正)

```
用戶發現錯誤
  ↓
在 Chat 輸入: "不對，我是要下周二"
  ↓
AI 理解修正
  ↓
生成新卡片 (原卡片被替換)
```

**建議選擇**: **方案 A (卡片上直接編輯) + 方案 B (進階編輯)**

---

### ❌ 異常情景 2: **授權被拒**

**場景**: 用戶未授予日曆權限

```
用戶點選「確認加入」
  ↓
[檢查授權]
  ↓
系統請求: "Planit 想訪問你的日曆"
  [允許] [不允許]

  IF 用戶點「不允許":
    ↓
  ❌ 彈出 Snackbar:
     "需要日曆權限才能新增行程
      請在設定中開啟"
    ↓
  可選操作:
  ├─ [前往設定] → 打開系統設定
  └─ [返回編輯] → 回到卡片
```

**程式邏輯**:

```javascript
async function handleConfirm() {
  try {
    const hasPermission = await checkCalendarPermission();
    if (!hasPermission) {
      const granted = await requestCalendarPermission();
      if (!granted) {
        showErrorSnackbar("Calendar permission required");
        return;
      }
    }
    await saveEvent();
  } catch (error) {
    handleError(error);
  }
}
```

---

### ❌ 異常情景 3: **網路錯誤 / Firebase 保存失敗**

**場景**: 點選「確認加入」後，網路中斷或 Firebase 寫入失敗

```
saveToFirebase()
  ↓
[寫入成功?]
  /        \
YES        NO (Network Error / DB Error)
↓          ↓
🎉       ❌ 錯誤對話框
Toast    ┌───────────────────┐
         │ 新增行程失敗       │
         │ 錯誤: 網路連接問題 │
         ├───────────────────┤
         │ [重試] [返回編輯] │
         └───┬───────────┬───┘
            /           \
          [重試]      [返回編輯]
           ↓            ↓
         再次嘗試   卡片保留,
         保存       等待用戶操作
```

**實現方式**:

```javascript
async function saveEvent() {
  try {
    setSaving(true);
    await firebaseDB.collection('events').add(eventData);
    showSuccessToast("已新增行程");
    clearCard();
  } catch (error) {
    if (error.code === 'permission-denied') {
      showErrorDialog("沒有權限新增行程");
    } else if (error.code === 'network-error') {
      showErrorDialog(
        "網路連接失敗，是否重試?",
        onRetry: () => saveEvent(),
        onCancel: () => {} // 卡片保持
      );
    }
  } finally {
    setSaving(false);
  }
}
```

---

### ❌ 異常情景 4: **AI 無法理解輸入**

**場景**: 用戶輸入過於模糊，AI 無法解析

```
用戶輸入: "明天有事"
  ↓
AI 分析:
  ✓ 標題: "有事"
  ✗ 具體時間: 不明確
  ✗ 事項內容: 不明確

  ↓
[信息是否足夠?] → NO
  ↓
💬 AI 回複:
"能告訴我更多詳情嗎?
例如:
• 什麼事?
• 幾點開始?
• 持續多久?"
  ↓
用戶重新輸入: "明天下午3點開會"
  ↓
AI 成功解析 → 生成卡片
```

**AI Prompt 設計**:

```
系統提示:
"如果用戶的輸入缺少時間/標題等必要資訊，
請禮貌地詢問缺失的部分，不要自動推測。"
```

---

### ❌ 異常情景 5: **用戶輸入已存在的行程時間衝突**

**場景**: AI 即將新增一個與現有行程重疊的事件

```
生成的行程:
  標題: 聚餐
  時間: Jun 18, 19:00-20:30

檢查現有行程:
  ✓ 行程: "健身房" Jun 18, 20:00-21:00

  → 時間衝突!

[是否提示用戶?]
  ↓
💡 可選方案:

  方案1 (提示衝突):
    卡片顯示: ⚠️ "與『健身房』時間衝突"
    用戶可編輯時間

  方案2 (自動調整):
    AI: "看起來你下午有健身房,
         要不要把聚餐改到8點?"
    生成新卡片

  方案3 (允許衝突):
    直接顯示卡片, 讓用戶決定
    (某些場景可能需要重疊)
```

**建議**: 採用 **方案1 + 警告**

---

## 5️⃣ 完整 Flow Chart (Mermaid 圖)

```mermaid
graph TD
    A["🔴 用戶在行事曆主頁"] -->|點選 Chat 圖示| B["✅ ChatBottomSheet 打開"]
    B -->|輸入行程描述| C["💬 AI 處理中..."]
    C -->|提交文本| D{{"🔷 時間資訊完整?"}}

    D -->|NO| E["❓ AI 追問缺失信息"]
    E -->|用戶回答| D

    D -->|YES| F["📋 生成行程預覽卡片"]

    F --> G{{"用戶確認?"}}

    G -->|編輯| H["🔄 跳轉到 AddSheet<br/>完整編輯"]
    H -->|修改完成| I{{"確認新增?"}}
    I -->|YES| J
    I -->|NO| K["❌ 返回 Chat<br/>卡片消失"]

    G -->|取消| K
    G -->|確認加入| J["🔐 檢查授權"]

    J -->|未授權| L{{"用戶授予權限?"}}
    L -->|NO| M["❌ 顯示授權拒絕提示"]
    M -->|返回| K

    L -->|YES| N["💾 保存到 Firebase"]
    J -->|已授權| N

    N -->|成功| O["🎉 Toast: 已新增行程"]
    O -->|自動返回| B

    N -->|失敗| P{{"是否重試?"}}
    P -->|YES| N
    P -->|NO| Q["❌ 卡片保留<br/>等待用戶操作"]
    Q -->|用戶編輯| H
    Q -->|用戶取消| K

    K --> R["⏳ 回到初始狀態<br/>等待新輸入"]
    R -->|繼續新增| C
    R -->|退出| S["🏁 返回行事曆"]
```

---

## 6️⃣ 建議的 UI 組件實現

### ChatBottomSheet 內新增的子組件:

```
/components/sheets/ChatBottomSheet.jsx
  ├─ <Message />
  ├─ <EventPreviewCard /> ⭐ 新增
  │   ├─ 編輯日期/時間的快速編輯
  │   ├─ 編輯按鈕 → 跳轉 AddSheet
  │   ├─ 確認按鈕
  │   └─ 取消按鈕
  ├─ <LoadingIndicator />
  ├─ <InputBar />
  │   ├─ TextInput
  │   └─ SendButton
  └─ <SnackBar /> (錯誤/成功提示)
```

### 新增文件:

```
/components/sheets/EventPreviewCard.jsx
  - 展示 AI 生成的行程資訊
  - 提供快速編輯界面
  - 處理確認/編輯/取消操作

/services/aiEventParser.js
  - 解析 AI 回應並提取事件資料
  - 驗證必需欄位
  - 返回完整 event 對象

/utils/conflictDetector.js
  - 檢測新行程與現有行程的時間衝突
  - 提示用戶衝突情況
```

---

## 7️⃣ 狀態管理

### ChatBottomSheet 需要追蹤的狀態:

```javascript
// 對話相關
const [messages, setMessages] = useState([]);
const [inputText, setInputText] = useState("");
const [isLoading, setIsLoading] = useState(false);

// 生成的行程卡片
const [generatedEvent, setGeneratedEvent] = useState(null);
const [showPreviewCard, setShowPreviewCard] = useState(false);

// 錯誤/成功提示
const [snackbar, setSnackbar] = useState({
  visible: false,
  message: "",
  type: "info", // 'error' | 'success' | 'info'
});

// 編輯狀態
const [editingEvent, setEditingEvent] = useState(null);
const [isSaving, setIsSaving] = useState(false);
```

---

## 📋 檢查清單

在正式上線前，確保以下功能已實現:

- [ ] ChatBottomSheet 基本對話框架
- [ ] AI 回應解析（提取 title, date, time, location）
- [ ] EventPreviewCard 組件
- [ ] 卡片上的快速編輯 (日期/時間)
- [ ] 「編輯」按鈕跳轉到 AddSheet
- [ ] 「確認加入」流程
- [ ] 授權檢查邏輯
- [ ] Firebase 寫入
- [ ] 網路錯誤重試機制
- [ ] 時間衝突檢測
- [ ] 成功/失敗 Toast 提示
- [ ] AI 追問邏輯 (信息不完整時)
- [ ] 卡片消除/返回邏輯

---

## 補充: 訊息格式範例

### 用戶輸入:

```
"下周三晚上七點要聚餐，在信義區義大利餐廳，大約1.5小時"
```

### AI 應該返回:

```javascript
{
  title: "聚餐",
  startTime: "2026-06-18T19:00:00+08:00",
  endTime: "2026-06-18T20:30:00+08:00",
  location: "信義區義大利餐廳",
  alert: "30min",
  color: "purple",
  repeat: { frequency: 'none' },
  confidence: 0.95  // AI 對結果的信心度
}
```

### AI 追問範例:

```
User: "我要排一個會議"
AI: "👋 Hi! 好的，我幫你排會議。
    請告訴我：
    📅 什麼時候？
    ⏰ 幾點開始？
    (持續時間我預設1小時)"
```

---

**文檔版本**: v1.0  
**最後更新**: 2026-06-12  
**狀態**: 🟢 完成
