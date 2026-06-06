# Planit — Your AI-Powered Calendar

An AI-powered personal calendar app built with React Native (Expo SDK 54) and Material Design 3. Manage events and tasks with natural language via a built-in AI agent (Groq), with full offline support and optional Firebase cloud sync.

---

## Features

- **Three calendar views** — Month, Week, Today
- **AI Agent** — Natural language input via Groq (llama-3.3-70b), parses intent into events/tasks with a confirm card before writing
- **Guest mode** — Full functionality without login; data stored locally via AsyncStorage
- **Cloud sync** — Firebase Firestore with real-time onSnapshot; local data merged on login via localId dedup
- **Repeat events** — Daily / Weekly / Monthly / Yearly, dynamically expanded at render time (one Firestore doc per series)
- **Task management** — Filter by All / To-Do / Completed / Overdue, grouped by deadline
- **Completion animation** — Checkbox bounce + strikethrough + background fade
- **Push notifications** — Per-alert scheduling, daily reminder, offline-compatible
- **Dark mode** — Full MD3 light/dark theme support

---

## Setup

### 1. Install dependencies

```bash
pnpm install
# or
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
EXPO_PUBLIC_GROQ_API_KEY=your_groq_api_key_here
EXPO_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key_here
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id_here
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id_here
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id_here
```

- **Groq API key** → [console.groq.com](https://console.groq.com)
- **Firebase config** → Firebase Console → Project Settings → Your Apps

> These keys are bundled into the client bundle. Fine for personal/side projects — do not store secrets that need server-side protection here.

### 3. Run

```bash
npx expo start
```

Scan the QR code with Expo Go, or press `i` / `a` for iOS/Android simulator.

### 4. Build for production

```bash
eas build --platform ios
eas build --platform android
```

---

## Tech Stack

| Layer | Package | Version |
|---|---|---|
| Framework | expo | ~54.0.0 |
| React Native | react-native | 0.81.5 |
| UI | react-native-paper (MD3) | ^5.12.0 |
| Navigation | expo-router | ~6.0.24 |
| State | zustand | ^5.0.0 |
| Local storage | @react-native-async-storage/async-storage | 2.2.0 (locked — 3.x incompatible with SDK 54) |
| Database | firebase JS SDK | ^12.0.0 |
| AI | groq-sdk | latest |
| Notifications | expo-notifications | ~0.32.17 |
| Dates | dayjs | ^1.11.10 |
| Date picker | @react-native-community/datetimepicker | 8.4.4 |

---

## Architecture & File Structure

```
planit/
│
├── app/                         # Expo Router — file-based navigation
│   ├── _layout.jsx              # Root: PaperProvider, auth observer, guest ID init
│   ├── (tabs)/
│   │   ├── _layout.jsx          # Bottom tab navigator (Calendar / Task / Settings)
│   │   ├── calendar.jsx         # Calendar home — Month/Week/Today views + chat bar
│   │   ├── task.jsx             # Task list — filter chips, grouped sections, FAB
│   │   └── settings.jsx         # Agent name, personality, dark mode, sync, notifications
│   ├── event/[id].jsx           # Event detail (read-only) + edit sheet + delete dialog
│   ├── task/[id].jsx            # Task detail + completion toggle + delete dialog
│   ├── login.jsx                # Login modal (email/password, forgot password)
│   └── register.jsx             # Register modal
│
├── components/
│   ├── calendar/
│   │   ├── MonthView.jsx        # 6-week grid, event dots, task labels
│   │   ├── WeekView.jsx         # 7-column time grid, positioned event blocks
│   │   └── TodayView.jsx        # Single-day time grid, current-time indicator
│   ├── sheets/
│   │   ├── AddSheet.jsx         # Context-driven form: Event mode or Task mode
│   │   ├── DaySheet.jsx         # Bottom sheet on date tap — lists day's items
│   │   └── ChatSheet.jsx        # AI agent chat, confirm card, write to store
│   └── tasks/
│       └── TaskListItem.jsx     # Checkbox, completion animation, overdue badge
│
├── store/                       # Zustand stores (persisted via AsyncStorage)
│   ├── eventStore.js            # Events CRUD, Firestore sync start/stop
│   ├── taskStore.js             # Tasks CRUD, toggleComplete, Firestore sync
│   └── settingsStore.js         # Agent settings, dark mode, sync, daily reminder
│
├── services/
│   ├── firebase.js              # Firestore CRUD helpers, onSnapshot subscriptions
│   ├── auth.js                  # Firebase Auth + Strategy C localId dedup merge
│   ├── groq.js                  # Groq API call, system prompt builder, JSON parsing
│   └── notifications.js         # Expo Notifications — schedule/cancel per alert value
│
├── lib/
│   ├── guestId.js               # UUID guest ID — created once, persisted in AsyncStorage
│   └── repeatUtils.js           # Expand repeat events into ±1 month window at render time
│
├── constants/
│   ├── colors.js                # MD3 light/dark tokens, semantic colors, event color map
│   └── theme.js                 # React Native Paper theme objects (light + dark)
│
├── types/
│   ├── event.js                 # JSDoc typedef: Event, RepeatConfig, DEFAULT_REPEAT
│   └── task.js                  # JSDoc typedef: Task
│
├── assets/
│   └── icon.png                 # App icon
│
├── app.config.js                # Expo config — reads keys from process.env
├── babel.config.js              # babel-preset-expo + module-resolver + reanimated
└── .env                         # API keys (not committed to git)
```

### Data Flow

```
App launch
  └── Restore Zustand from AsyncStorage → render immediately (no auth gate)

Guest operation
  └── Add/edit/delete → Zustand only → persisted to AsyncStorage

Login
  └── Firebase Auth → merge local (localId dedup) → onSnapshot starts
      └── Zustand now mirrors Firestore in real time

Logged-in operation
  └── Optimistic update to Zustand → write to Firestore
      └── onSnapshot confirms and syncs other devices

Logout
  └── Cancel onSnapshot → clear in-memory Zustand → AsyncStorage retained → revert to guestId

AI Agent
  └── User message → Groq API (with today + store context in system prompt)
      └── JSON response → confirm card → user taps Add → write to store
      └── Plain text response → display in chat bubble
```