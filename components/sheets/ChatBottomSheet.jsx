/**
 * ChatBottomSheet — v9
 *
 * keyboardBehavior 選擇對照：
 *
 *   "interactive"  sheet 底部跟著鍵盤移動，height 維持 snap 比例。
 *                  問題：snap % 會相對「鍵盤後的可用高度」重算，
 *                  導致鍵盤開啟時 sheet 縮水，且 snapToIndex 呼叫
 *                  與 interactive 動畫互相覆蓋，行為不穩定。
 *
 *   "extend"       鍵盤開啟時，sheet 自動延伸至填滿鍵盤上方所有空間。
 *                  不重算 snap %，不與 snapToIndex 衝突。
 *                  BottomSheetFooter 在 sheet 底部 = 鍵盤正上方。✓
 *                  鍵盤關閉後由 keyboardBlurBehavior 或手動 snap 控制。
 *
 * 因此 v9 改用 "extend"，並完全移除 snapToIndex(2) 的呼叫。
 * 鍵盤開啟 → extend 自動全展開。
 * 鍵盤關閉 → keyboardDidHide 手動 snapToIndex(1)。
 *
 * Guard 邏輯（防止對其他 input 的鍵盤事件誤反應）：
 *   inputFocusedRef   onFocus=true / onBlur=false
 *   ownedKeyboardRef  onFocus=true / keyboardDidHide 後=false
 *   willShowPendingRef IME switch guard
 */

import React, {
  useState,
  useRef,
  useMemo,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
} from "react-native";
import BottomSheet, {
  BottomSheetScrollView,
  BottomSheetFooter,
  BottomSheetBackdrop,
  BottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEventStore } from "../../store/eventStore";
import { useTaskStore } from "../../store/taskStore";
import { useSettingsStore } from "../../store/settingsStore";
import { sendMessage } from "../../services/groq";
import dayjs from "dayjs";

// ─── Greeting ─────────────────────────────────────────────────────────────────

function buildGreeting(events, tasks, agentName) {
  const today = dayjs();
  const name = agentName || "Planit";

  const todayEvents = events
    .filter((e) => dayjs(e.startTime).isSame(today, "day") && !e.isAllDay)
    .sort(
      (a, b) => dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf(),
    );

  const todayTasks = tasks
    .filter((t) => !t.isCompleted && dayjs(t.deadline).isSame(today, "day"))
    .sort((a, b) => dayjs(a.deadline).valueOf() - dayjs(b.deadline).valueOf());

  const overdueTasks = tasks.filter(
    (t) => !t.isCompleted && dayjs(t.deadline).isBefore(today, "day"),
  );

  if (
    todayEvents.length === 0 &&
    todayTasks.length === 0 &&
    overdueTasks.length === 0
  ) {
    return `Hi! I'm ${name}. Your schedule is clear today — what can I help you plan?`;
  }

  const lines = [`Hi! I'm ${name}. Here's your day:`];
  todayEvents.forEach((e) =>
    lines.push(`📅 ${e.title} · ${dayjs(e.startTime).format("h:mm A")}`),
  );
  todayTasks.forEach((t) =>
    lines.push(`☐ ${t.title} due ${dayjs(t.deadline).format("h:mm A")}`),
  );
  if (overdueTasks.length > 0)
    lines.push(
      `⚠️ ${overdueTasks.length} overdue task${overdueTasks.length > 1 ? "s" : ""} — don't forget!`,
    );
  lines.push("How can I help?");
  return lines.join("\n");
}

// ─── Constants ────────────────────────────────────────────────────────────────

const HANDLE_HEIGHT = 24;
const INPUT_BAR_HEIGHT = 60;

const SNAP_MIN = HANDLE_HEIGHT + INPUT_BAR_HEIGHT; // 104 px
const SNAP_DEFAULT = "42%";
const SNAP_FULL = "90%";

// ─── ChatHandle ───────────────────────────────────────────────────────────────

const ChatHandle = React.memo(function ChatHandle() {
  const theme = useTheme();
  return (
    <View style={[styles.handle, { backgroundColor: theme.colors.surface }]}>
      <View
        style={[styles.handlePill, { backgroundColor: theme.colors.outline }]}
      />
    </View>
  );
});

// ─── ChatInputBar ─────────────────────────────────────────────────────────────

const ChatInputBar = React.memo(
  forwardRef(function ChatInputBar({ onSend, onFocus, onBlur }, ref) {
    const theme = useTheme();
    const [text, setText] = useState("");

    function submit() {
      const t = text.trim();
      if (!t) return;
      onSend(t);
      setText("");
    }

    return (
      <View
        style={[
          styles.inputRow,
          {
            borderTopColor: theme.colors.outline,
            backgroundColor: theme.colors.surface,
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.plusBtn,
            { backgroundColor: theme.colors.surfaceVariant },
          ]}
          accessibilityLabel="Attach"
        >
          <MaterialCommunityIcons
            name="plus"
            size={18}
            color={theme.colors.onSurfaceVariant}
          />
        </TouchableOpacity>

        <BottomSheetTextInput
          ref={ref}
          placeholder="Chat to Agent"
          placeholderTextColor={theme.colors.onSurfaceVariant}
          value={text}
          onChangeText={setText}
          style={[
            styles.input,
            {
              color: theme.colors.onSurface,
              backgroundColor: theme.colors.surfaceVariant,
            },
          ]}
          onSubmitEditing={submit}
          returnKeyType="send"
          onFocus={onFocus}
          onBlur={onBlur}
        />

        <TouchableOpacity
          onPress={submit}
          accessibilityLabel="Send"
          style={[
            styles.sendBtn,
            {
              backgroundColor: text.trim()
                ? theme.colors.primary
                : "transparent",
            },
          ]}
        >
          <MaterialCommunityIcons
            name="arrow-up"
            size={18}
            color={text.trim() ? "#fff" : theme.colors.primary}
          />
        </TouchableOpacity>
      </View>
    );
  }),
);

// ─── ChatBottomSheet ──────────────────────────────────────────────────────────

const ChatBottomSheet = forwardRef(function ChatBottomSheet(_, ref) {
  const theme = useTheme();
  const sheetRef = useRef(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const { addEvent } = useEventStore();
  const { addTask } = useTaskStore();
  const agentName = useSettingsStore((s) => s.agentName);

  const snapPoints = useMemo(() => [SNAP_MIN, SNAP_DEFAULT, SNAP_FULL], []);

  // ── Focus tracking refs ───────────────────────────────────────────────────
  const inputFocusedRef = useRef(false); // TextInput 當前有 focus
  const ownedKeyboardRef = useRef(false); // 我們持有本次鍵盤 session
  const willShowPendingRef = useRef(false); // IME switch guard

  // ── Keyboard listeners ────────────────────────────────────────────────────
  useEffect(() => {
    // IME switch guard：iOS 切換輸入法時連發 WillHide→WillShow
    // 只有我們的 input 在 focus 時才設旗標
    const willShowSub = Keyboard.addListener("keyboardWillShow", () => {
      if (!ownedKeyboardRef.current) return;
      willShowPendingRef.current = true;
    });

    // keyboardDidHide：鍵盤完全消失
    // 只在我們持有本次 session 時才 snap 回 1
    const didHideSub = Keyboard.addListener("keyboardDidHide", () => {
      if (!ownedKeyboardRef.current) return; // 不是我們的 session
      ownedKeyboardRef.current = false;
      if (!willShowPendingRef.current) {
        sheetRef.current?.snapToIndex(1);
      }
      willShowPendingRef.current = false;
    });

    return () => {
      willShowSub.remove();
      didHideSub.remove();
    };
  }, []);

  // ── Imperative handle ─────────────────────────────────────────────────────
  useImperativeHandle(ref, () => ({
    open: () => sheetRef.current?.snapToIndex(1),
    snapToIndex: (i) => sheetRef.current?.snapToIndex(i),
  }));

  // ── Greeting on mount ─────────────────────────────────────────────────────
  useEffect(() => {
    const events = useEventStore.getState().events;
    const tasks = useTaskStore.getState().tasks;
    setMessages([
      { role: "assistant", content: buildGreeting(events, tasks, agentName) },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Send ──────────────────────────────────────────────────────────────────
  const handleSendRef = useRef(null);
  handleSendRef.current = async function handleSend(text) {
    if (!text || loading) return;
    const userMsg = { role: "user", content: text };
    const newMessages = [...messages, userMsg];

    setMessages([
      ...newMessages,
      { role: "assistant", content: null, loading: true },
    ]);
    setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 100);

    setLoading(true);
    try {
      const res = await sendMessage(
        newMessages.map((m) => ({ role: m.role, content: m.content || "" })),
      );
      setMessages([
        ...newMessages,
        res.type === "confirm"
          ? { role: "assistant", content: null, confirmData: res.data }
          : { role: "assistant", content: res.content },
      ]);
    } catch {
      setMessages([
        ...newMessages,
        { role: "assistant", content: "Sorry, something went wrong." },
      ]);
    } finally {
      setLoading(false);
      setTimeout(
        () => scrollRef.current?.scrollToEnd?.({ animated: true }),
        100,
      );
    }
  };

  const stableOnSend = useCallback((text) => handleSendRef.current(text), []);

  // handleFocus：設定 ref，不呼叫 snapToIndex
  // keyboardBehavior="extend" 鍵盤開啟後自動填滿可用空間
  const handleFocus = useCallback(() => {
    inputFocusedRef.current = true;
    ownedKeyboardRef.current = true;
  }, []);

  // handleBlur：只重設 inputFocusedRef
  // ownedKeyboardRef 保留到 keyboardDidHide 才清除
  const handleBlur = useCallback(() => {
    inputFocusedRef.current = false;
  }, []);

  // ── Confirm / Cancel ──────────────────────────────────────────────────────
  async function handleConfirm(data, msgIndex) {
    if (data.type === "event") await addEvent(data);
    else await addTask(data);
    setMessages((prev) =>
      prev.map((m, i) =>
        i === msgIndex
          ? { ...m, confirmData: null, content: `"${data.title}" added!` }
          : m,
      ),
    );
  }

  function handleCancel(msgIndex) {
    setMessages((prev) =>
      prev.map((m, i) =>
        i === msgIndex ? { ...m, confirmData: null, content: "Cancelled." } : m,
      ),
    );
  }

  // ── Backdrop ──────────────────────────────────────────────────────────────
  const renderBackdrop = useCallback(
    (props) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={2}
        disappearsOnIndex={1}
        pressBehavior="collapse"
        onPress={() => Keyboard.dismiss()}
      />
    ),
    [],
  );

  // ── Footer ────────────────────────────────────────────────────────────────
  const renderFooter = useCallback(
    (props) => (
      <BottomSheetFooter {...props} bottomInset={0}>
        <ChatInputBar
          ref={inputRef}
          onSend={stableOnSend}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
      </BottomSheetFooter>
    ),
    [stableOnSend, handleFocus, handleBlur],
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <BottomSheet
      ref={sheetRef}
      index={1}
      snapPoints={snapPoints}
      keyboardBehavior="extend"
      keyboardBlurBehavior="none"
      backdropComponent={renderBackdrop}
      footerComponent={renderFooter}
      handleComponent={ChatHandle}
      enablePanDownToClose={false}
      backgroundStyle={{ backgroundColor: theme.colors.surface }}
    >
      <BottomSheetScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((msg, i) => (
          <View key={i} style={styles.msgWrapper}>
            <Text
              style={[
                styles.senderLabel,
                { color: theme.colors.onSurfaceVariant },
                msg.role === "user" && styles.senderLabelUser,
              ]}
            >
              {msg.role === "user" ? "You" : "Agent"}
            </Text>

            {msg.loading ? (
              <View
                style={[
                  styles.bubble,
                  styles.bubbleAgent,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  …
                </Text>
              </View>
            ) : msg.confirmData ? (
              <View
                style={[
                  styles.confirmCard,
                  {
                    backgroundColor: theme.colors.surfaceVariant,
                    borderLeftColor: "#F5A623",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.confirmTitle,
                    { color: theme.colors.onSurface },
                  ]}
                >
                  {msg.confirmData.title}
                </Text>
                <Text
                  style={[
                    styles.confirmDeadline,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  {msg.confirmData.deadline
                    ? `Deadline: ${dayjs(msg.confirmData.deadline).format("ddd, MMM D · h:mm A")}`
                    : msg.confirmData.startTime
                      ? dayjs(msg.confirmData.startTime).format(
                          "ddd, MMM D · h:mm A",
                        )
                      : ""}
                </Text>
                <View style={styles.confirmActions}>
                  <TouchableOpacity
                    onPress={() => handleConfirm(msg.confirmData, i)}
                    style={[
                      styles.addBtn,
                      { backgroundColor: theme.colors.primary },
                    ]}
                  >
                    <Text style={styles.addBtnText}>+ Add</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleCancel(i)}>
                    <Text
                      style={[
                        styles.cancelBtnText,
                        { color: theme.colors.onSurfaceVariant },
                      ]}
                    >
                      Cancel
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.bubble,
                  msg.role === "user"
                    ? [
                        styles.bubbleUser,
                        { backgroundColor: theme.colors.primary },
                      ]
                    : [
                        styles.bubbleAgent,
                        { backgroundColor: theme.colors.surfaceVariant },
                      ],
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    {
                      color:
                        msg.role === "user" ? "#fff" : theme.colors.onSurface,
                    },
                  ]}
                >
                  {msg.content}
                </Text>
              </View>
            )}
          </View>
        ))}

        <View style={{ height: INPUT_BAR_HEIGHT + 8 }} />
      </BottomSheetScrollView>
    </BottomSheet>
  );
});

export default ChatBottomSheet;

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  handle: {
    height: HANDLE_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  handlePill: { width: 36, height: 4, borderRadius: 2 },

  messages: { flex: 1 },
  messagesContent: { padding: 16, paddingBottom: 8, gap: 12 },
  msgWrapper: { gap: 4 },
  senderLabel: { fontSize: 12, paddingLeft: 2 },
  senderLabelUser: { textAlign: "right", paddingRight: 2 },

  bubble: { maxWidth: "80%", borderRadius: 16, padding: 12 },
  bubbleUser: { alignSelf: "flex-end", borderBottomRightRadius: 4 },
  bubbleAgent: { alignSelf: "flex-start", borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, lineHeight: 20 },

  confirmCard: { borderLeftWidth: 4, borderRadius: 12, padding: 14, gap: 6 },
  confirmTitle: { fontSize: 15, fontWeight: "700" },
  confirmDeadline: { fontSize: 12 },
  confirmActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  addBtn: {
    alignSelf: "flex-start",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  addBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  cancelBtnText: { fontSize: 13 },

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  plusBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});
