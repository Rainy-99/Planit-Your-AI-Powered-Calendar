// components/sheets/ChatSheet.jsx
import React, { useState, useRef, forwardRef, useImperativeHandle, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import BottomSheet, {
  BottomSheetScrollView,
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
import { CHAT_BAR_HEIGHT } from './CollapsedChatBar';

function buildGreeting(events, tasks, agentName) {
  const today = dayjs();
  const todayEvents = events.filter((e) => dayjs(e.startTime).isSame(today, 'day') && !e.isAllDay);
  const todayTasks  = tasks.filter((t) => !t.isCompleted && dayjs(t.deadline).isSame(today, 'day'));

  const name = agentName || 'Planit';
  if (todayEvents.length === 0 && todayTasks.length === 0) {
    return `Hi! I'm ${name}. Your schedule is clear today. How can I help?`;
  }
  const parts = [];
  if (todayEvents.length > 0) {
    const first = todayEvents[0];
    parts.push(`${first.title} at ${dayjs(first.startTime).format('h:mm A')}`);
    if (todayEvents.length > 1) parts.push(`+${todayEvents.length - 1} more event${todayEvents.length > 2 ? 's' : ''}`);
  }
  if (todayTasks.length > 0) {
    parts.push(`${todayTasks.length} task${todayTasks.length > 1 ? 's' : ''} due`);
  }
  return `Hi! I'm ${name}. Today you have ${parts.join(', ')}. How can I help?`;
}

const ChatSheet = forwardRef(function ChatSheet(_, ref) {
  const theme = useTheme();
  const sheetRef = useRef(null);
  const scrollRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { addEvent } = useEventStore();
  const { addTask } = useTaskStore();
  const agentName = useSettingsStore((s) => s.agentName);

  const snapPoints = useMemo(() => ['75%', '95%'], []);

  useImperativeHandle(ref, () => ({
    open: () => sheetRef.current?.snapToIndex(0),
    close: () => sheetRef.current?.close(),
  }));

  function handleSheetChange(index) {
    if (index >= 0 && messages.length === 0) {
      const events = useEventStore.getState().events;
      const tasks  = useTaskStore.getState().tasks;
      const greeting = buildGreeting(events, tasks, agentName);
      setMessages([{ role: 'assistant', content: greeting }]);
    }
  }

  const renderBackdrop = useCallback(
    (props) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.4}
      />
    ),
    []
  );

  async function handleSend() {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    const userMsg = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages([...newMessages, { role: 'assistant', content: null, loading: true }]);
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
      setMessages([...newMessages, { role: 'assistant', content: 'Sorry, something went wrong.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }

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

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      onChange={handleSheetChange}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={{ width: 36, backgroundColor: theme.colors.outline }}
      backgroundStyle={{ backgroundColor: theme.colors.surface }}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
        <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>Chat to Agent</Text>
      </View>

      {/* Message list */}
      <BottomSheetScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
      >
        {messages.length === 0 && (
          <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
            Tell me what to add to your calendar.
          </Text>
        )}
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
                style={[styles.bubble, styles.bubbleAgent, { backgroundColor: theme.colors.surfaceVariant }]}
              >
                <Text style={[styles.bubbleText, { color: theme.colors.onSurfaceVariant }]}>…</Text>
              </View>
            ) : msg.confirmData ? (
              <View
                style={[
                  styles.confirmCard,
                  { backgroundColor: theme.colors.surfaceVariant, borderLeftColor: '#F5A623' },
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
      </BottomSheetScrollView>

      {/* Input bar — sticks above keyboard */}
      <View style={[styles.inputBar, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity style={styles.plusBtn}>
          <MaterialCommunityIcons name="plus" size={22} color={theme.colors.onSurfaceVariant} />
        </TouchableOpacity>
        <BottomSheetTextInput
          placeholder="Message..."
          placeholderTextColor={theme.colors.onSurfaceVariant}
          value={input}
          onChangeText={setInput}
          style={[styles.input, { color: theme.colors.onSurface }]}
          onSubmitEditing={handleSend}
          returnKeyType="send"
          multiline
        />
        <TouchableOpacity
          onPress={handleSend}
          style={[
            styles.sendBtn,
            { backgroundColor: input.trim() ? theme.colors.primary : 'transparent' },
          ]}
        >
          <MaterialCommunityIcons
            name="arrow-up"
            size={18}
            color={input.trim() ? '#fff' : theme.colors.onSurfaceVariant}
          />
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
});

export default ChatSheet;

const styles = StyleSheet.create({
  // ── Expanded sheet ────────────────────────────────────────────────────────
  header: {
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 17, fontWeight: '600' },
  messages: { flex: 1 },
  messagesContent: { padding: 16, paddingBottom: 16, gap: 12 },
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
  addBtn: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 7 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  cancelBtnText: { fontSize: 13 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  plusBtn: { padding: 4 },
  input: { flex: 1, fontSize: 15, maxHeight: 100, backgroundColor: 'transparent' },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
