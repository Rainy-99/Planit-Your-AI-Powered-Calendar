// components/sheets/ChatSheet.jsx
import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, Modal, Pressable,
  StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity,
} from 'react-native';
import { useTheme, TextInput, IconButton, Button, Card } from 'react-native-paper';
import { useSettingsStore } from '../../store/settingsStore';
import { useEventStore } from '../../store/eventStore';
import { useTaskStore } from '../../store/taskStore';
import { sendMessage } from '../../services/groq';

export default function ChatSheet({ visible, onClose }) {
  const theme = useTheme();
  const settings = useSettingsStore();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  const { addEvent } = useEventStore();
  const { addTask }  = useTaskStore();

  const agentName = settings.agentName || 'Planit';

  async function handleSend() {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');

    const userMsg = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages([...newMessages, { role: 'assistant', content: null, loading: true }]);
    setLoading(true);

    try {
      const res = await sendMessage(newMessages.map((m) => ({ role: m.role, content: m.content || '' })));
      if (res.type === 'confirm') {
        setMessages([...newMessages, { role: 'assistant', content: null, confirmData: res.data }]);
      } else {
        setMessages([...newMessages, { role: 'assistant', content: res.content }]);
      }
    } catch (e) {
      setMessages([...newMessages, { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }

  async function handleConfirm(data, msgIndex) {
    if (data.type === 'event') await addEvent(data);
    else await addTask(data);
    setMessages((prev) => prev.map((m, i) =>
      i === msgIndex ? { ...m, confirmData: null, content: `✅ ${data.type === 'event' ? 'Event' : 'Task'} "${data.title}" added!` } : m
    ));
  }

  function handleCancel(msgIndex) {
    setMessages((prev) => prev.map((m, i) =>
      i === msgIndex ? { ...m, confirmData: null, content: '❌ Cancelled.' } : m
    ));
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.wrapper}
      >
        <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
          {/* Handle */}
          <View style={[styles.handle, { backgroundColor: theme.colors.onSurfaceVariant }]} />

          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
            <Text style={[styles.title, { color: theme.colors.onSurface }]}>{agentName}</Text>
            <IconButton icon="close" size={20} onPress={onClose} iconColor={theme.colors.onSurfaceVariant} />
          </View>

          {/* Messages */}
          <ScrollView
            ref={scrollRef}
            style={styles.messages}
            contentContainerStyle={styles.messagesContent}
          >
            {messages.length === 0 && (
              <View style={styles.welcome}>
                <Text style={[styles.welcomeText, { color: theme.colors.onSurfaceVariant }]}>
                  Hi! I'm {agentName}. Tell me what to add to your calendar.
                </Text>
              </View>
            )}
            {messages.map((msg, i) => (
              <View key={i} style={[styles.msgRow, msg.role === 'user' && styles.msgRowUser]}>
                {msg.loading ? (
                  <View style={[styles.bubble, styles.bubbleAgent, { backgroundColor: theme.colors.surfaceVariant }]}>
                    <Text style={[styles.bubbleText, { color: theme.colors.onSurfaceVariant }]}>…</Text>
                  </View>
                ) : msg.confirmData ? (
                  <View style={[styles.confirmCard, { backgroundColor: theme.colors.primaryContainer }]}>
                    <Text style={[styles.confirmTitle, { color: theme.colors.onPrimaryContainer }]}>
                      {msg.confirmData.type === 'event' ? '📅 New Event' : '✅ New Task'}
                    </Text>
                    <Text style={[styles.confirmBody, { color: theme.colors.onPrimaryContainer }]}>
                      {JSON.stringify(msg.confirmData, null, 2)}
                    </Text>
                    <View style={styles.confirmActions}>
                      <Button mode="contained" onPress={() => handleConfirm(msg.confirmData, i)} style={styles.confirmBtn}>
                        Add
                      </Button>
                      <Button mode="text" onPress={() => handleCancel(i)} textColor={theme.colors.error}>
                        Cancel
                      </Button>
                    </View>
                  </View>
                ) : (
                  <View style={[
                    styles.bubble,
                    msg.role === 'user'
                      ? [styles.bubbleUser, { backgroundColor: theme.colors.primary }]
                      : [styles.bubbleAgent, { backgroundColor: theme.colors.surfaceVariant }],
                  ]}>
                    <Text style={[
                      styles.bubbleText,
                      { color: msg.role === 'user' ? theme.colors.onPrimary : theme.colors.onSurface },
                    ]}>
                      {msg.content}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>

          {/* Input bar */}
          <View style={[styles.inputBar, { borderTopColor: theme.colors.outline, backgroundColor: theme.colors.surface }]}>
            <TextInput
              mode="outlined"
              placeholder="Chat to Agent"
              value={input}
              onChangeText={setInput}
              style={styles.input}
              outlineColor="transparent"
              activeOutlineColor="transparent"
              onSubmitEditing={handleSend}
              returnKeyType="send"
              right={
                <TextInput.Icon
                  icon="send"
                  onPress={handleSend}
                  color={input.trim() ? theme.colors.primary : theme.colors.onSurfaceVariant}
                />
              }
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)' },
  wrapper: { justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    height: '80%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8, borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 8 },
  title: { fontSize: 16, fontWeight: '600' },
  messages: { flex: 1 },
  messagesContent: { padding: 16, gap: 8 },
  welcome: { alignItems: 'center', paddingVertical: 24 },
  welcomeText: { fontSize: 14, textAlign: 'center' },
  msgRow: { alignItems: 'flex-start' },
  msgRowUser: { alignItems: 'flex-end' },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: 12 },
  bubbleUser: { borderBottomRightRadius: 4 },
  bubbleAgent: { borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  confirmCard: { borderRadius: 12, padding: 16, width: '100%' },
  confirmTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  confirmBody: { fontSize: 11, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', marginBottom: 12 },
  confirmActions: { flexDirection: 'row', gap: 8 },
  confirmBtn: { flex: 1 },
  inputBar: { borderTopWidth: StyleSheet.hairlineWidth, padding: 8 },
  input: { backgroundColor: 'transparent' },
});
