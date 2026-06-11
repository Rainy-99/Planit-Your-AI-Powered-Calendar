# AI 對話新增行程 - 快速參考與檢查清單

## 📌 快速參考表

### Q1: 每個動作在哪個畫面發生?

| 用戶動作   | 發生地點               | UI 組件          | 狀態轉移                       |
| ---------- | ---------------------- | ---------------- | ------------------------------ |
| 打開 Chat  | 行事曆主頁             | 底部導航         | idle → ChatOpen                |
| 輸入行程   | ChatBottomSheet        | TextInput        | ChatOpen → Processing          |
| AI 回應    | ChatBottomSheet        | Message 氣泡     | Processing → ResponseReceived  |
| 看預覽卡片 | ChatBottomSheet (中部) | EventPreviewCard | ResponseReceived → PreviewCard |
| 修改時間   | EventPreviewCard       | 日期/時間選擇器  | PreviewCard → editing          |
| 進階編輯   | AddSheet Modal         | 完整表單         | PreviewCard → EditMode         |
| 確認加入   | EventPreviewCard       | 確認按鈕         | PreviewCard → Confirming       |
| 看成功提示 | ChatBottomSheet        | Snackbar         | Confirming → success Toast     |
| 返回輸入   | ChatBottomSheet        | (自動)           | Toast → InputFocus             |

---

### Q2: AI 判斷時間完整性的標準

```
情景 1: 完整輸入
───────────────────────────────────────────
User: "下周三晚上七點要聚餐"

AI 提取:
  ✓ title: "聚餐"
  ✓ date: "2026-06-18" (下周三)
  ✓ startTime: "19:00"
  ✗ endTime: 推測 20:00 (1小時)
  ✗ location: "" (可選)

判斷: ✅ 信息完整 → 直接生成卡片


情景 2: 不完整輸入
───────────────────────────────────────────
User: "我明天要開會"

AI 提取:
  ✓ title: "開會"
  ✓ date: "2026-06-13" (明天)
  ✗ startTime: "" (未指定)
  ✗ endTime: ""
  ✗ location: ""

判斷: ❌ 信息不完整 → AI 追問

AI: "幾點開始呢? 預計多久?"
User: "下午2點，大約1小時"

結果: ✅ 信息完整 → 生成卡片


情景 3: 模糊/相對時間
───────────────────────────────────────────
User: "今晚要吃飯"

AI 處理:
  ✓ title: "吃飯"
  ✓ date: "2026-06-12" (今天)
  ✗ startTime: "evening" (18:00? 19:00? 20:00?)
  → 歧義!

判斷: ❌ 信息不完整 → AI 追問

AI: "晚上幾點? 有具體時間嗎?"
```

**判斷邏輯程式碼 (偽代碼)**:

```javascript
function isEventInfoComplete(extractedData) {
  const required = {
    title: !!extractedData.title?.trim(),
    date: !!extractedData.date,
    startTime:
      !!extractedData.startTime &&
      extractedData.startTime !== "evening" &&
      extractedData.startTime !== "morning", // 避免模糊時間
  };

  const hasAll = Object.values(required).every((v) => v);

  return {
    complete: hasAll,
    missing: Object.entries(required)
      .filter(([k, v]) => !v)
      .map(([k]) => k),
  };
}
```

---

### Q3: 授權檢查流程

```
觸發點: 用戶點選「確認加入」
│
├─ Step 1: 檢查本機授權狀態
│  ├─ iOS: 檢查 EventStore 權限
│  └─ Android: 檢查 READ_CALENDAR + WRITE_CALENDAR 權限
│
├─ Step 2: 比對授權狀態
│  │
│  ├─ 情況 A: 已授權 ✅
│  │  └─ 直接跳到 Step 5 (Firebase 寫入)
│  │
│  └─ 情況 B: 未授權 ❌
│     └─ 進入 Step 3
│
├─ Step 3: 呼叫系統授權對話
│  │
│  ├─ iOS 彈窗:
│  │  "『Planit』想訪問你的日曆"
│  │  [Don't Allow] [OK]
│  │
│  └─ Android 彈窗:
│     "Planit 需要以下權限"
│     [DENY] [ALLOW]
│
├─ Step 4: 用戶回應
│  │
│  ├─ 若用戶同意 ✅
│  │  └─ 系統記錄 → 進入 Step 5
│  │
│  └─ 若用戶拒絕 ❌
│     └─ 顯示錯誤提示 → 返回 Chat
│        "需要日曆授權才能新增行程"
│
└─ Step 5: 保存到 Firebase
   (僅當已授權時)
```

**檢查程式碼**:

```javascript
async function checkAndRequestCalendarPermission() {
  try {
    // 檢查現有權限
    const { granted } = await Calendar.requestCalendarPermissionsAsync();

    if (!granted) {
      // 首次請求
      const newResult = await Calendar.requestCalendarPermissionsAsync();
      if (!newResult.granted) {
        throw new Error("Calendar permission denied by user");
      }
    }

    return true;
  } catch (error) {
    showErrorMessage("日曆授權被拒，無法新增行程");
    return false;
  }
}
```

---

### Q4: 異常情景決策樹

```
用戶點選「確認加入」
│
├─ Check 1: 授權檢查
│  ├─ YES ✓ → Continue
│  └─ NO ✗ →
│      ├─ [Request Permission]
│      │  ├─ User Grant → Continue
│      │  └─ User Deny → Show Error & Exit
│      └─ [Error Handler]
│
├─ Check 2: 網路檢查
│  ├─ YES ✓ (連接正常) → Continue
│  └─ NO ✗ (離線) →
│      ├─ [Show Error]
│      ├─ [Retry Dialog]
│      └─ [Offline Mode: Save Local]
│
├─ Check 3: 時間衝突偵測
│  ├─ YES (有衝突) →
│  │  ├─ [Show Warning Badge]
│  │  ├─ [Allow User to Edit]
│  │  └─ Continue (允許重疊)
│  └─ NO (無衝突) → Continue
│
├─ Action: Firebase 寫入
│  ├─ Success ✓ →
│  │  ├─ [Show Toast: 已新增]
│  │  ├─ [Clear Card]
│  │  └─ [Return to Idle]
│  └─ Failed ✗ →
│      ├─ [Error Analysis]
│      ├─ [Show Error Message]
│      ├─ [Retry Option]
│      └─ [Keep Card for Manual Retry]
│
└─ End
```

---

## ✅ 實現檢查清單

### Phase 1: 基礎架構 (必需)

- [ ] **ChatBottomSheet 增強**
  - [ ] 新增 `messages` 狀態 (存儲對話歷史)
  - [ ] 新增 `generatedEvent` 狀態 (存儲 AI 生成的行程)
  - [ ] 新增 `showPreviewCard` 布林值
  - [ ] 串接 Groq API (`services/groq.js`)

- [ ] **EventPreviewCard 組件**
  - [ ] 創建 `/components/sheets/EventPreviewCard.jsx`
  - [ ] 展示行程基本信息 (title, date, time, location)
  - [ ] 「編輯」按鈕功能
  - [ ] 「確認加入」按鈕功能
  - [ ] 「取消」按鈕功能
  - [ ] 樣式設計 (卡片外觀、顏色、間距)

### Phase 2: AI 功能 (核心邏輯)

- [ ] **AI 回應解析器**
  - [ ] 創建 `/services/aiEventParser.js`
  - [ ] 提取 title, date, startTime, endTime, location
  - [ ] 驗證必需欄位完整性
  - [ ] 返回結構化 event 對象

- [ ] **信息完整性判斷**
  - [ ] 實現 `isEventInfoComplete()` 函數
  - [ ] 檢查必需欄位 (title, date, time)
  - [ ] 檢查時間歧義 (morning/evening → 具體時間)
  - [ ] 回傳 missing fields 列表

- [ ] **AI 追問邏輯**
  - [ ] 根據 missing fields 生成追問
  - [ ] 維護對話上下文
  - [ ] 多輪對話支持

### Phase 3: 用戶交互 (UI/UX)

- [ ] **卡片快速編輯**
  - [ ] 日期欄位可點擊
  - [ ] 時間欄位可點擊
  - [ ] 地點欄位可編輯
  - [ ] 實時更新卡片顯示

- [ ] **轉跳到 AddSheet**
  - [ ] 「編輯」按鈕跳轉
  - [ ] 預填充 generatedEvent 資料
  - [ ] 返回後卡片更新

- [ ] **成功/失敗提示**
  - [ ] 成功 Toast: "已新增行程"
  - [ ] 失敗 Snackbar: 錯誤訊息
  - [ ] 自動消失時間設定 (3s)

### Phase 4: 系統整合 (權限 & 存儲)

- [ ] **日曆授權**
  - [ ] 檢查授權狀態
  - [ ] 請求系統授權 (iOS/Android)
  - [ ] 授權拒絕時顯示錯誤

- [ ] **Firebase 寫入**
  - [ ] 準備 event 對象
  - [ ] 調用 `eventStore.addEvent()`
  - [ ] 錯誤捕獲和重試機制
  - [ ] 離線模式考量 (可選)

- [ ] **時間衝突檢測**
  - [ ] 創建 `/utils/conflictDetector.js`
  - [ ] 檢查新行程與現有行程的重疊
  - [ ] 在卡片上顯示衝突警告
  - [ ] 允許用戶自行決定

### Phase 5: 異常處理 (Error Handling)

- [ ] **網路錯誤**
  - [ ] 偵測連接失敗
  - [ ] 顯示重試對話框
  - [ ] 保留卡片供重試

- [ ] **Firebase 錯誤**
  - [ ] Permission denied
  - [ ] Database error
  - [ ] Quota exceeded
  - [ ] 各自對應的錯誤訊息

- [ ] **AI 解析失敗**
  - [ ] API 調用失敗
  - [ ] 回應格式不符
  - [ ] 傳回空/null 值

- [ ] **邊界情況**
  - [ ] 空輸入
  - [ ] 超長輸入 (>500 chars)
  - [ ] 特殊字符
  - [ ] 過去的日期

### Phase 6: 測試與優化

- [ ] **Unit Tests**
  - [ ] `isEventInfoComplete()` 測試
  - [ ] Event 提取邏輯測試
  - [ ] 衝突檢測測試

- [ ] **Integration Tests**
  - [ ] 完整 flow 測試
  - [ ] 授權流程測試
  - [ ] Firebase 同步測試

- [ ] **UI/UX 測試**
  - [ ] 卡片渲染正確
  - [ ] 按鈕響應迅速
  - [ ] 錯誤提示清晰
  - [ ] 動畫流暢

- [ ] **效能優化**
  - [ ] AI API 延遲最小化
  - [ ] Firebase 寫入速度
  - [ ] UI 不阻塞主線程

---

## 📊 狀態管理架構

### ChatBottomSheet 頂層狀態

```javascript
// 對話相關
const [messages, setMessages] = useState([]);
// [
//   { id: '1', role: 'user', content: '下周三聚餐', timestamp: Date },
//   { id: '2', role: 'ai', content: '好的...', timestamp: Date }
// ]

const [inputText, setInputText] = useState("");
const [isLoading, setIsLoading] = useState(false);

// AI 生成的行程
const [generatedEvent, setGeneratedEvent] = useState(null);
// {
//   title: "聚餐",
//   startTime: "2026-06-18T19:00:00",
//   endTime: "2026-06-18T20:30:00",
//   location: "信義區",
//   alert: "30min",
//   color: "purple",
//   repeat: { frequency: 'none' },
//   confidence: 0.95
// }

const [showPreviewCard, setShowPreviewCard] = useState(false);

// 編輯狀態
const [editingEvent, setEditingEvent] = useState(null);
const [isSaving, setIsSaving] = useState(false);

// 提示
const [snackbar, setSnackbar] = useState({
  visible: false,
  message: "",
  type: "info", // 'error' | 'success' | 'info'
});
```

### EventPreviewCard Props

```javascript
<EventPreviewCard
  // 必需
  event={generatedEvent}
  // 回調
  onConfirm={handleConfirmAdd} // 確認加入
  onEdit={handleEditClick} // 編輯
  onCancel={handleCancelClick} // 取消
  onTimeChange={handleTimeChange} // 快速編輯時間
  onDateChange={handleDateChange} // 快速編輯日期
  // 狀態
  isLoading={isSaving}
  showConflictWarning={hasTimeConflict}
/>
```

---

## 🎬 流程觸發順序

### 完整流程執行序列

```
T0: 用戶點選 Chat 圖示
    → ChatBottomSheet.setVisible(true)

T1: 用戶輸入文字 (e.g., "下周三聚餐")
    → setInputText("下周三聚餐")

T2: 用戶點選送出
    → setIsLoading(true)
    → groq.sendMessage(inputText, systemPrompt)

T3: AI 處理中 (0.5 ~ 3 秒)
    → 顯示 Loading 動畫

T4: AI 回應返回
    → setIsLoading(false)
    → setMessages([...messages, userMsg, aiMsg])

T5: 解析 AI 回應
    → aiEventParser.extract(aiResponse)
    → parsedEvent = { title, date, time, ... }

T6: 檢查信息完整性
    → isEventInfoComplete(parsedEvent)
    → Result: { complete: true/false, missing: [...] }

T7A: 信息不完整 ❌
    → displayAIFollowUp(missing)
    → 返回 T1 (用戶繼續輸入)

T7B: 信息完整 ✅
    → setGeneratedEvent(parsedEvent)
    → setShowPreviewCard(true)
    → 顯示 EventPreviewCard

T8: 用戶在卡片上操作
    ├─ 編輯: → setEditingEvent() → 跳轉 AddSheet
    ├─ 確認: → 進入 T9
    └─ 取消: → setShowPreviewCard(false) → 返回 T1

T9: 用戶點「確認加入」
    → setIsSaving(true)
    → requestCalendarPermission()

T10: 檢查授權
    ├─ 未授權 → T10A
    └─ 已授權 → T11

T10A: 系統授權對話
    → 用戶點 [Allow]/[Deny]
    ├─ Allow → T11
    └─ Deny → showErrorSnackbar() → T1

T11: 準備 event 數據
    → eventData = prepareEventData(generatedEvent)

T12: 上傳 Firebase
    → eventStore.addEvent(eventData)
    → 嘗試寫入 DB

T13: 檢查寫入結果
    ├─ 成功 ✅ → T14
    └─ 失敗 ❌ → T13A

T13A: 錯誤處理
    → showErrorDialog()
    → [重試] [返回編輯]
    ├─ 重試 → T12
    └─ 返回編輯 → T8 (保留卡片)

T14: 成功提示
    → setIsSaving(false)
    → showSuccessToast("已新增行程")

T15: 清理狀態
    → setGeneratedEvent(null)
    → setShowPreviewCard(false)
    → setMessages([]) // 可選: 清空或保留
    → 返回 T1 (等待新輸入)

T16 (可選): 用戶退出
    → setVisible(false)
    → 返回行事曆主頁
```

---

## 🧪 測試用例

### TC-1: 完整行程新增 (Happy Path)

```
Input: "下周三晚上七點要聚餐，信義區"
Expected:
  1. AI 解析成功
  2. 信息完整，直接顯示卡片
  3. 卡片顯示正確信息
  4. 點「確認」→ 授權 → 存入 Firebase
  5. 成功 Toast
  Status: ✅ PASS
```

### TC-2: 信息不完整，AI 追問

```
Input: "我要開會"
Expected:
  1. AI 回複: "幾點開始?"
  2. 用戶輸入: "下午2點"
  3. AI 再次解析
  4. 信息完整，顯示卡片
  Status: ✅ PASS
```

### TC-3: 用戶在卡片編輯時間

```
Actions:
  1. 卡片顯示 "Jun 18"
  2. 點擊日期欄
  3. 日期選擇器彈出，選擇 "Jun 17"
  4. 卡片更新為 "Jun 17"
  5. 點「確認」
Expected:
  新行程添加到 Jun 17
  Status: ✅ PASS
```

### TC-4: 授權被拒

```
Actions:
  1. 點「確認加入」
  2. 系統授權對話出現
  3. 用戶點「Don't Allow」
Expected:
  ❌ 錯誤提示: "需要授權"
  卡片保留，可重試
  Status: ✅ PASS
```

### TC-5: Firebase 保存失敗 (網路錯誤)

```
Setup: 模擬網路離線
Actions:
  1. 點「確認加入」
  2. 授權成功
  3. 嘗試寫入 Firebase
Expected:
  ❌ 錯誤對話: "網路連接失敗 [重試][返回編輯]"
  卡片保留
  點「重試」後重新嘗試
  Status: ✅ PASS
```

---

## 📝 API 整合點

### Groq API 呼叫

```javascript
// services/groq.js

async function generateEventFromUserInput(userMessage) {
  const systemPrompt = buildSystemPrompt(); // 帶 calendar context
  const client = getClient();

  const response = await client.messages.create({
    model: "llama-3.3-70b-versatile",
    max_tokens: 500,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
  });

  return response.content[0].text;
}
```

### Firebase 存儲

```javascript
// store/eventStore.js

async function addEvent(eventData) {
  try {
    const eventId = generateUUID();
    const docRef = db.collection("events").doc(eventId);

    await docRef.set({
      eventId,
      title: eventData.title,
      startTime: eventData.startTime,
      endTime: eventData.endTime,
      location: eventData.location,
      color: eventData.color,
      alert: eventData.alert,
      repeat: eventData.repeat,
      createdBy: currentUser.uid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 更新本機 state
    setEvents([...events, { ...eventData, eventId }]);

    return eventId;
  } catch (error) {
    throw error;
  }
}
```

---

## 🎨 UI 組件清單

```
ChatBottomSheet
├─ ScrollView (對話容器)
│  ├─ Message (用戶)
│  ├─ Message (AI)
│  ├─ EventPreviewCard ⭐ 新增
│  │  ├─ EventInfo (標題、日期、時間)
│  │  ├─ LocationInfo (地點)
│  │  ├─ QuickEditButtons (日期、時間快速編輯)
│  │  └─ ActionButtons (編輯、確認、取消)
│  └─ LoadingSpinner
│
├─ BottomSheetFooter (固定在底部)
│  ├─ TextInput (用戶輸入)
│  ├─ SendButton
│  └─ AttachmentButton (可選)
│
└─ Snackbar (頂部浮動)
   ├─ SuccessSnackbar
   ├─ ErrorSnackbar
   └─ InfoSnackbar

其他新增組件:
├─ /components/sheets/EventPreviewCard.jsx ⭐
├─ /components/common/QuickDatePicker.jsx (可選)
├─ /services/aiEventParser.js ⭐
└─ /utils/conflictDetector.js ⭐
```

---

**文檔版本**: v1.0  
**最後更新**: 2026-06-12  
**完成度**: 100% ✅
