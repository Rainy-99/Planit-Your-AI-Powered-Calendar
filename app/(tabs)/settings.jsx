// app/(tabs)/settings.jsx
import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Keyboard,
  Modal, Pressable, KeyboardAvoidingView, Platform, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, Switch, Snackbar, Divider, Portal, Dialog, Button, Paragraph } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import PickerColumn from '../../components/common/PickerColumn';
import { BottomSheetModal, BottomSheetView, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import dayjs from 'dayjs';
import { getAuth } from 'firebase/auth';
import { useSettingsStore } from '../../store/settingsStore';
import { useEventStore } from '../../store/eventStore';
import { useTaskStore } from '../../store/taskStore';
import { signOut } from '../../services/auth';

const HOURS   = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

function EditSheet({ visible, title, onDone, onClose, children, surface, sub, txt }) {
  const theme = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.sheetContent, { backgroundColor: surface }]}>
          <View style={[styles.sheetHandle, { backgroundColor: theme.colors.outline }]} />
          <View style={styles.sheetHeader}>
            <TouchableOpacity onPress={onClose}>
              <Text style={{ color: sub, fontSize: 16 }}>Cancel</Text>
            </TouchableOpacity>
            <Text style={{ color: txt, fontSize: 17, fontWeight: '600' }}>{title}</Text>
            <TouchableOpacity onPress={onDone}>
              <Text style={{ color: theme.colors.primary, fontSize: 16, fontWeight: '600' }}>Done</Text>
            </TouchableOpacity>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function SettingsScreen() {
  const theme  = useTheme();
  const router = useRouter();

  const {
    darkMode, syncEnabled, isLoggedIn,
    agentName, personalityPrompt,
    dailyReminderEnabled, dailyReminderHour, dailyReminderMinute,
    setDarkMode, setSyncEnabled, updateSettings, setDailyReminder,
  } = useSettingsStore();

  const events = useEventStore((s) => s.events);
  const tasks  = useTaskStore((s) => s.tasks);

  const [snackMsg, setSnackMsg]       = useState('');
  const [showSnack, setShowSnack]     = useState(false);
  const [showSignOutDialog, setShowSignOutDialog] = useState(false);

  const [agentNameVisible, setAgentNameVisible]       = useState(false);
  const [personalityVisible, setPersonalityVisible]   = useState(false);
  const [editingAgentName, setEditingAgentName]       = useState('');
  const [editingPersonality, setEditingPersonality]   = useState('');
  const [selHour, setSelHour]                         = useState(0);
  const [selMinute, setSelMinute]                     = useState(0);

  const reminderSheetRef = useRef(null);

  const auth         = getAuth();
  const firebaseUser = auth.currentUser;
  const displayName  = firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'User';
  const email        = firebaseUser?.email || '';
  const avatarLetter = (isLoggedIn ? displayName : 'G')[0].toUpperCase();

  const bg      = theme.colors.background;
  const row     = theme.colors.surfaceVariant;
  const txt     = theme.colors.onSurface;
  const sub     = theme.colors.onSurfaceVariant;
  const pri     = theme.colors.primary;
  const surface = theme.colors.surface;

  async function handleSignOut() {
    await signOut();
    setSnackMsg('Signed out.');
    setShowSnack(true);
  }

  function handleSyncToggle(val) {
    if (val && !isLoggedIn) router.push('/login');
    else setSyncEnabled(val);
  }

  function openAgentNameSheet() {
    setEditingAgentName(agentName);
    setAgentNameVisible(true);
  }

  function openPersonalitySheet() {
    setEditingPersonality(personalityPrompt);
    setPersonalityVisible(true);
  }

  function openReminderTimeSheet() {
    setSelHour(dailyReminderHour);
    setSelMinute(dailyReminderMinute);
    reminderSheetRef.current?.present();
  }

  function handleAgentNameDone() {
    Keyboard.dismiss();
    updateSettings({ agentName: editingAgentName });
    setAgentNameVisible(false);
  }

  function handlePersonalityDone() {
    Keyboard.dismiss();
    updateSettings({ personalityPrompt: editingPersonality });
    setPersonalityVisible(false);
  }

  async function handleReminderTimeDone() {
    const today = dayjs().startOf('day');
    const todayEventCount = events.filter((e) => dayjs(e.startTime).isSame(today, 'day')).length;
    const todayTaskCount  = tasks.filter((t) => !t.isCompleted && dayjs(t.deadline).isSame(today, 'day')).length;
    await setDailyReminder(true, selHour, selMinute, todayEventCount, todayTaskCount);
    reminderSheetRef.current?.dismiss();
  }

  async function handleReminderToggle(val) {
    if (!val) reminderSheetRef.current?.dismiss();
    const today = dayjs().startOf('day');
    const todayEventCount = events.filter((e) => dayjs(e.startTime).isSame(today, 'day')).length;
    const todayTaskCount  = tasks.filter((t) => !t.isCompleted && dayjs(t.deadline).isSame(today, 'day')).length;
    await setDailyReminder(val, dailyReminderHour, dailyReminderMinute, todayEventCount, todayTaskCount);
  }

  const reminderTimeLabel = dayjs().hour(dailyReminderHour).minute(dailyReminderMinute).format('h:mm A');

  function renderBackdrop(props) {
    return (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    );
  }

  return (
    <>
      <SafeAreaView style={[styles.container, { backgroundColor: bg }]}>
        <Text style={[styles.pageTitle, { color: txt }]}>Settings</Text>

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Account card */}
          <TouchableOpacity
            style={[styles.userCard, { backgroundColor: row }]}
            onPress={() => isLoggedIn ? null : router.push('/login')}
            activeOpacity={isLoggedIn ? 1 : 0.7}
          >
            <View style={[styles.avatar, { backgroundColor: pri }]}>
              <Text style={styles.avatarText}>{avatarLetter}</Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: txt }]}>
                {isLoggedIn ? displayName : 'Guest Mode'}
              </Text>
              <Text style={[styles.userEmail, { color: sub }]}>
                {isLoggedIn ? email : 'Sign in to sync your data'}
              </Text>
            </View>
            {!isLoggedIn && <MaterialCommunityIcons name="chevron-right" size={20} color={sub} />}
          </TouchableOpacity>

          {/* PERSONALIZATION */}
          <Text style={[styles.sectionLabel, { color: sub }]}>PERSONALIZATION</Text>

          <TouchableOpacity
            style={[styles.toggleRow, { backgroundColor: row }]}
            onPress={openAgentNameSheet}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="creation" size={20} color={pri} style={styles.rowIcon} />
            <Text style={[styles.rowLabel, { color: txt }]}>Agent Name</Text>
            <Text style={[styles.valueLabel, { color: sub }]} numberOfLines={1}>
              {agentName || 'Not set'}
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={sub} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleRow, { backgroundColor: row }]}
            onPress={openPersonalitySheet}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="account-outline" size={20} color={pri} style={styles.rowIcon} />
            <Text style={[styles.rowLabel, { color: txt }]}>Personality Prompt</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={sub} />
          </TouchableOpacity>

          {/* OTHER SETTINGS */}
          <Text style={[styles.sectionLabel, { color: sub }]}>OTHER SETTINGS</Text>

          <View style={[styles.toggleRow, { backgroundColor: row }]}>
            <MaterialCommunityIcons
              name={darkMode ? 'weather-night' : 'weather-sunny'}
              size={20} color={pri} style={styles.rowIcon}
            />
            <Text style={[styles.rowLabel, { color: txt }]}>Dark Mode</Text>
            <Switch value={darkMode} onValueChange={setDarkMode} color={pri} />
          </View>

          <View style={[styles.toggleRow, { backgroundColor: row }]}>
            <MaterialCommunityIcons name="sync" size={20} color={pri} style={styles.rowIcon} />
            <Text style={[styles.rowLabel, { color: txt }]}>Sync</Text>
            <Switch value={syncEnabled} onValueChange={handleSyncToggle} color={pri} />
          </View>

          {/* NOTIFICATIONS */}
          <Text style={[styles.sectionLabel, { color: sub }]}>NOTIFICATIONS</Text>

          <View style={[styles.notifCard, { backgroundColor: row }]}>
            <View style={styles.cardRow}>
              <MaterialCommunityIcons name="bell-outline" size={20} color={pri} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: txt }]}>Daily Reminder</Text>
              <Switch value={dailyReminderEnabled} onValueChange={handleReminderToggle} color={pri} />
            </View>

            {dailyReminderEnabled && (
              <>
                <Divider />
                <TouchableOpacity style={styles.cardRow} onPress={openReminderTimeSheet} activeOpacity={0.7}>
                  <Text style={[styles.rowLabel, { color: txt }]}>Reminder Time</Text>
                  <Text style={[styles.valueLabel, { color: sub }]}>{reminderTimeLabel}</Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={sub} />
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* ACCOUNT */}
          {isLoggedIn && (
            <>
              <Text style={[styles.sectionLabel, { color: sub }]}>ACCOUNT</Text>
              <TouchableOpacity
                style={[styles.navRow, { backgroundColor: row }]}
                onPress={() => setShowSignOutDialog(true)}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="logout" size={20} color={theme.colors.error} style={styles.rowIcon} />
                <Text style={[styles.rowLabel, { color: theme.colors.error }]}>Sign Out</Text>
              </TouchableOpacity>
            </>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>

        <Snackbar visible={showSnack} onDismiss={() => setShowSnack(false)} duration={2500}>
          {snackMsg}
        </Snackbar>

        <Portal>
          <Dialog
            visible={showSignOutDialog}
            onDismiss={() => setShowSignOutDialog(false)}
            style={{ borderRadius: 28 }}
          >
            <Dialog.Title>Sign Out</Dialog.Title>
            <Dialog.Content>
              <Paragraph>You'll be signed out. Your local data will be kept.</Paragraph>
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setShowSignOutDialog(false)}>Cancel</Button>
              <Button
                onPress={() => { setShowSignOutDialog(false); handleSignOut(); }}
                textColor={theme.colors.error}
              >
                Sign Out
              </Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      </SafeAreaView>

      {/* Agent Name sheet */}
      <EditSheet
        visible={agentNameVisible}
        title="Agent Name"
        onDone={handleAgentNameDone}
        onClose={() => setAgentNameVisible(false)}
        surface={surface}
        sub={sub}
        txt={txt}
      >
        <View style={[styles.inputCard, { backgroundColor: row }]}>
          <TextInput
            value={editingAgentName}
            onChangeText={setEditingAgentName}
            placeholder="Agent Name"
            placeholderTextColor={sub}
            style={[styles.input, { color: txt }]}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleAgentNameDone}
          />
        </View>
      </EditSheet>

      {/* Personality Prompt sheet */}
      <EditSheet
        visible={personalityVisible}
        title="Personality Prompt"
        onDone={handlePersonalityDone}
        onClose={() => setPersonalityVisible(false)}
        surface={surface}
        sub={sub}
        txt={txt}
      >
        <View style={[styles.inputCard, { backgroundColor: row }]}>
          <TextInput
            value={editingPersonality}
            onChangeText={setEditingPersonality}
            multiline
            placeholder="Personality Prompt"
            placeholderTextColor={sub}
            style={[styles.input, styles.inputMultiline, { color: txt }]}
            autoFocus
          />
        </View>
      </EditSheet>

      {/* Reminder Time bottom sheet — opens on tap, backdrop tap cancels without saving */}
      <BottomSheetModal
        ref={reminderSheetRef}
        snapPoints={[320]}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: surface }}
        handleIndicatorStyle={{ backgroundColor: theme.colors.outline, width: 36 }}
        enablePanDownToClose
      >
        <BottomSheetView style={styles.reminderSheetContent}>
          <View style={styles.reminderSheetHeader}>
            <TouchableOpacity
              onPress={() => reminderSheetRef.current?.dismiss()}
              style={styles.reminderSheetSide}
            >
              <Text style={[styles.reminderHeaderBtn, { color: sub }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.reminderSheetTitle, { color: txt }]}>Set Reminder Time</Text>
            <TouchableOpacity
              onPress={handleReminderTimeDone}
              style={[styles.reminderSheetSide, styles.reminderSheetRight]}
            >
              <Text style={[styles.reminderHeaderBtn, styles.reminderDoneBtn, { color: pri }]}>Confirm</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.reminderPickerRow}>
            <PickerColumn
              items={HOURS}
              selectedIndex={selHour}
              onSelect={setSelHour}
              theme={theme}
            />
            <View style={styles.reminderPickerDivider} />
            <PickerColumn
              items={MINUTES}
              selectedIndex={selMinute}
              onSelect={setSelMinute}
              theme={theme}
            />
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    </>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1 },
  pageTitle:  { fontSize: 28, fontWeight: '800', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20 },

  userCard: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, borderRadius: 14, padding: 14, marginBottom: 24,
  },
  avatar:     { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  userInfo:   { flex: 1 },
  userName:   { fontSize: 15, fontWeight: '600' },
  userEmail:  { fontSize: 13, marginTop: 1 },

  sectionLabel: {
    fontSize: 11, fontWeight: '600', letterSpacing: 1.2,
    paddingHorizontal: 16, paddingBottom: 12, paddingTop: 16,
  },

  toggleRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, borderRadius: 14, padding: 16, marginBottom: 8,
  },
  navRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, borderRadius: 14, padding: 16, marginBottom: 8,
  },
  notifCard: {
    marginHorizontal: 16, borderRadius: 14, marginBottom: 8, overflow: 'hidden',
  },
  cardRow:    { flexDirection: 'row', alignItems: 'center', padding: 16 },
  rowIcon:    { marginRight: 12 },
  rowLabel:   { flex: 1, fontSize: 15 },
  valueLabel: { fontSize: 15, marginRight: 4, flexShrink: 1 },

  // EditSheet styles
  sheetContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  sheetHandle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: 'center', marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 16,
  },

  inputCard:       { marginHorizontal: 16, borderRadius: 12 },
  input:           { fontSize: 16, paddingHorizontal: 16, paddingVertical: 12 },
  inputMultiline:  { minHeight: 120, textAlignVertical: 'top', paddingTop: 12 },

  // Reminder Time BottomSheetModal styles
  reminderSheetContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 16,
  },
  reminderSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    marginBottom: 4,
  },
  reminderSheetSide: { width: 72 },
  reminderSheetRight: { alignItems: 'flex-end' },
  reminderSheetTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  reminderHeaderBtn: { fontSize: 16 },
  reminderDoneBtn: { fontWeight: '600' },
  reminderPickerRow: { flexDirection: 'row' },
  reminderPickerDivider: {
    width: 1,
    alignSelf: 'center',
    height: 60,
    backgroundColor: 'rgba(128,128,128,0.2)',
    marginHorizontal: 4,
  },
});
