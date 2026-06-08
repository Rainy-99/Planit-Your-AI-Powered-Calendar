import React, { useState, useRef, useMemo, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Keyboard } from 'react-native';
import BottomSheet, {
  BottomSheetScrollView,
  BottomSheetFooter,
  BottomSheetTextInput,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEventStore } from '../../store/eventStore';
import { useTaskStore } from '../../store/taskStore';
import { useSettingsStore } from '../../store/settingsStore';
import { sendMessage } from '../../services/groq';
import dayjs from 'dayjs';

function buildGreeting(events, tasks, agentName) {
  const today = dayjs();
  const todayEvents = events.filter((e) => dayjs(e.startTime).isSame(today, 'day') && !e.isAllDay);
  const todayTasks = tasks.filter((t) => !t.isCompleted && dayjs(t.deadline).isSame(today, 'day'));
  const name = agentName || 'Planit';
  if (todayEvents.length === 0 && todayTasks.length === 0) {
    return `Hi! I'm ${name}. Your schedule is clear today. How can I help?`;
  }
  const parts = [];
  if (todayEvents.length > 0) {
    const first = todayEvents[0];
    parts.push(`${first.title} at ${dayjs(first.startTime).format('h:mm A')}`);
    if (todayEvents.length > 1)
      parts.push(`+${todayEvents.length - 1} more event${todayEvents.length > 2 ? 's' : ''}`);
  }
  if (todayTasks.length > 0) {
    parts.push(`${todayTasks.length} task${todayTasks.length > 1 ? 's' : ''} due`);
  }
  return `Hi! I'm ${name}. Today you have ${parts.join(', ')}. How can I help?`;
}

// snapPoints: [84dp input-only | 52% mid | 92% full]
const INPUT_BAR_HEIGHT = 84;

// Defined outside ChatBottomSheet so its component type is always the same reference.
// This prevents gorhom from remounting the footer on every keystroke.
const ChatInputBar = React.memo(
  forwardRef(function ChatInputBar({ onSend, onFocus, theme }, ref) {
    const [text, setText] = useState('');

    function submit() {
      const t = text.trim();
      if (!t) return;
      onSend(t);
      setText('');
    }

    return (
      <View style={[styles.inputRow, { borderTopColor: theme.colors.outline, backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity style={[styles.plusBtn, { backgroundColor: theme.colors.surfaceVariant }]}>
          <MaterialCommunityIcons name="plus" size={18} color={theme.colors.onSurfaceVariant} />
        </TouchableOpacity>
        <BottomSheetTextInput
          ref={ref}
          placeholder="Message..."
          placeholderTextColor={theme.colors.onSurfaceVariant}
          value={text}
          onChangeText={setText}
          style={[styles.input, { color: theme.colors.onSurface, backgroundColor: theme.colors.surfaceVariant }]}
          onSubmitEditing={submit}
          returnKeyType="send"
          onFocus={onFocus}
        />
        <TouchableOpacity
          onPress={submit}
          style={[styles.sendBtn, { backgroundColor: text.trim() ? theme.colors.primary : 'transparent' }]}
        >
          <MaterialCommunityIcons
            name="arrow-up"
            size={18}
            color={text.trim() ? '#fff' : theme.colors.primary}
          />
        </TouchableOpacity>
      </View>
    );
  })
);

const ChatBottomSheet = forwardRef(function ChatBottomSheet(_, ref) {
  const theme = useTheme();
  const sheetRef = useRef(null);
  const scrollRef = useRef(null);
  const textInputRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const currentSnapIndexRef = useRef(1);

  const { addEvent } = useEventStore();
  const { addTask } = useTaskStore();
  const agentName = useSettingsStore((s) => s.agentName);

  const snapPoints = useMemo(() => [INPUT_BAR_HEIGHT, '52%', '92%'], []);

  useImperativeHandle(ref, () => ({
    open: () => sheetRef.current?.snapToIndex(1),
    snapToIndex: (i) => sheetRef.current?.snapToIndex(i),
  }));

  useEffect(() => {
    const events = useEventStore.getState().events;
    const tasks = useTaskStore.getState().tasks;
    const greeting = buildGreeting(events, tasks, agentName);
    setMessages([{ role: 'assistant', content: greeting }]);
  }, []);

  // "Latest ref" pattern: handleSendRef always points to the freshest closure
  // so stableOnSend (empty deps) never goes stale.
  const handleSendRef = useRef(null);
  handleSendRef.current = async function handleSend(text) {
    if (!text || loading) return;
    const userMsg = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages([...newMessages, { role: 'assistant', content: null, loading: true }]);
    sheetRef.current?.snapToIndex(2);
    setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 100);
    setLoading(true);
    try {
      const res = await sendMessage(
        newMessages.map((m) => ({ role: m.role, content: m.content || '' }))
      );
      if (res.type === 'confirm') {
        setMessages([...newMessages, { role: 'assistant', content: null, confirmData: res.data }]);
      } else {
        setMessages([...newMessages, { role: 'assistant', content: res.content }]);
      }
    } catch {
      setMessages([
        ...newMessages,
        { role: 'assistant', content: 'Sorry, something went wrong.' },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 100);
    }
  };

  // Stable callbacks — deps are only refs, so these never change between renders.
  const stableOnSend = useCallback((text) => handleSendRef.current(text), []);
  const handleFocus = useCallback(() => {
    if (currentSnapIndexRef.current < 2) {
      sheetRef.current?.snapToIndex(2);
    }
  }, []);

  async function handleConfirm(data, msgIndex) {
    if (data.type === 'event') await addEvent(data);
    else await addTask(data);
    setMessages((prev) =>
      prev.map((m, i) =>
        i === msgIndex ? { ...m, confirmData: null, content: `"${data.title}" added!` } : m
      )
    );
  }

  function handleCancel(msgIndex) {
    setMessages((prev) =>
      prev.map((m, i) =>
        i === msgIndex ? { ...m, confirmData: null, content: 'Cancelled.' } : m
      )
    );
  }

  const renderBackdrop = useCallback(
    (props) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={2}
        disappearsOnIndex={1}
        pressBehavior={1}
        onPress={() => Keyboard.dismiss()}
      />
    ),
    []
  );

  // renderFooter deps no longer include `input` or `handleSend` — both are stable.
  // gorhom uses footerComponent as a component type; if its reference is stable,
  // the footer won't remount on every keystroke.
  const renderFooter = useCallback(
    (props) => (
      <BottomSheetFooter {...props} bottomInset={0}>
        <ChatInputBar
          ref={textInputRef}
          onSend={stableOnSend}
          onFocus={handleFocus}
          theme={theme}
        />
      </BottomSheetFooter>
    ),
    [stableOnSend, handleFocus, theme]
  );

  return (
    <BottomSheet
      ref={sheetRef}
      index={1}
      snapPoints={snapPoints}
      keyboardBehavior="extend"
      keyboardBlurBehavior="none"
      onChange={(index) => { if (index >= 0 && index <= 2) currentSnapIndexRef.current = index; }}
      backdropComponent={renderBackdrop}
      footerComponent={renderFooter}
      enablePanDownToClose={false}
      handleIndicatorStyle={{ width: 36, backgroundColor: theme.colors.outline }}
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
                msg.role === 'user' && styles.senderLabelUser,
              ]}
            >
              {msg.role === 'user' ? 'You' : 'Agent'}
            </Text>
            {msg.loading ? (
              <View
                style={[
                  styles.bubble,
                  styles.bubbleAgent,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <Text style={[styles.bubbleText, { color: theme.colors.onSurfaceVariant }]}>
                  …
                </Text>
              </View>
            ) : msg.confirmData ? (
              <View
                style={[
                  styles.confirmCard,
                  {
                    backgroundColor: theme.colors.surfaceVariant,
                    borderLeftColor: '#F5A623',
                  },
                ]}
              >
                <Text style={[styles.confirmTitle, { color: theme.colors.onSurface }]}>
                  {msg.confirmData.title}
                </Text>
                <Text style={[styles.confirmDeadline, { color: theme.colors.onSurfaceVariant }]}>
                  {msg.confirmData.deadline
                    ? `Deadline: ${dayjs(msg.confirmData.deadline).format('ddd, MMM D · h:mm A')}`
                    : msg.confirmData.startTime
                    ? dayjs(msg.confirmData.startTime).format('ddd, MMM D · h:mm A')
                    : ''}
                </Text>
                <View style={styles.confirmActions}>
                  <TouchableOpacity
                    onPress={() => handleConfirm(msg.confirmData, i)}
                    style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}
                  >
                    <Text style={styles.addBtnText}>+ Add</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleCancel(i)}>
                    <Text style={[styles.cancelBtnText, { color: theme.colors.onSurfaceVariant }]}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.bubble,
                  msg.role === 'user'
                    ? [styles.bubbleUser, { backgroundColor: theme.colors.primary }]
                    : [styles.bubbleAgent, { backgroundColor: theme.colors.surfaceVariant }],
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    { color: msg.role === 'user' ? '#fff' : theme.colors.onSurface },
                  ]}
                >
                  {msg.content}
                </Text>
              </View>
            )}
          </View>
        ))}
        <View style={{ height: INPUT_BAR_HEIGHT }} />
      </BottomSheetScrollView>
    </BottomSheet>
  );
});

export default ChatBottomSheet;

const styles = StyleSheet.create({
  messages: { flex: 1 },
  messagesContent: { padding: 16, paddingBottom: 8, gap: 12 },
  emptyText: { textAlign: 'center', fontSize: 14, paddingTop: 20 },
  msgWrapper: { gap: 4 },
  senderLabel: { fontSize: 12, paddingLeft: 2 },
  senderLabelUser: { textAlign: 'right', paddingRight: 2 },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: 12 },
  bubbleUser: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  bubbleAgent: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  confirmCard: { borderLeftWidth: 4, borderRadius: 12, padding: 14, gap: 6 },
  confirmTitle: { fontSize: 15, fontWeight: '700' },
  confirmDeadline: { fontSize: 12 },
  confirmActions: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  addBtn: {
    alignSelf: 'flex-start',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  cancelBtnText: { fontSize: 13 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    alignItems: 'center',
    justifyContent: 'center',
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
    alignItems: 'center',
    justifyContent: 'center',
  },
});
