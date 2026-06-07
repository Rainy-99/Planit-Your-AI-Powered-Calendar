// app/(tabs)/settings.jsx
import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, Switch, Snackbar, TextInput } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import { getAuth } from 'firebase/auth';
import { useSettingsStore } from '../../store/settingsStore';
import { useEventStore } from '../../store/eventStore';
import { useTaskStore } from '../../store/taskStore';
import { signOut } from '../../services/auth';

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

  const [agentNameLocal, setAgentNameLocal]     = useState(agentName);
  const [personalityLocal, setPersonalityLocal] = useState(personalityPrompt);
  const [showTimePicker, setShowTimePicker]     = useState(false);
  const [snackMsg, setSnackMsg]                 = useState('');
  const [showSnack, setShowSnack]               = useState(false);

  // Firebase Auth current user
  const auth = getAuth();
  const firebaseUser = auth.currentUser;
  const displayName = firebaseUser?.displayName || firebaseUser?.email?.split('@')[0] || 'User';
  const email = firebaseUser?.email || '';
  const avatarLetter = (isLoggedIn ? displayName : 'G')[0].toUpperCase();

  async function handleSignOut() {
    await signOut();
    setSnackMsg('Signed out.');
    setShowSnack(true);
  }

  function handleSyncToggle(val) {
    if (val && !isLoggedIn) router.push('/login');
    else setSyncEnabled(val);
  }

  function handleAgentNameBlur() {
    updateSettings({ agentName: agentNameLocal });
  }

  function handlePersonalityBlur() {
    updateSettings({ personalityPrompt: personalityLocal });
  }

  async function handleReminderToggle(val) {
    const today = dayjs().startOf('day');
    const todayEventCount = events.filter((e) => dayjs(e.startTime).isSame(today, 'day')).length;
    const todayTaskCount  = tasks.filter((t) => !t.isCompleted && dayjs(t.deadline).isSame(today, 'day')).length;
    await setDailyReminder(val, dailyReminderHour, dailyReminderMinute, todayEventCount, todayTaskCount);
  }

  async function handleReminderTimeChange(_, date) {
    setShowTimePicker(false);
    if (!date) return;
    const h = date.getHours();
    const m = date.getMinutes();
    const today = dayjs().startOf('day');
    const todayEventCount = events.filter((e) => dayjs(e.startTime).isSame(today, 'day')).length;
    const todayTaskCount  = tasks.filter((t) => !t.isCompleted && dayjs(t.deadline).isSame(today, 'day')).length;
    await setDailyReminder(true, h, m, todayEventCount, todayTaskCount);
  }

  const reminderTime = dayjs().hour(dailyReminderHour).minute(dailyReminderMinute).format('h:mm A');

  const bg  = theme.colors.background;
  const row = theme.colors.surfaceVariant;
  const txt = theme.colors.onSurface;
  const sub = theme.colors.onSurfaceVariant;
  const pri = theme.colors.primary;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg }]}>
      <Text style={[styles.pageTitle, { color: txt }]}>Settings</Text>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* User card */}
        <TouchableOpacity
          style={[styles.userCard, { backgroundColor: row }]}
          onPress={() => isLoggedIn ? null : router.push('/login')}
          activeOpacity={isLoggedIn ? 1 : 0.7}
        >
          <View style={[styles.avatar, { backgroundColor: pri }]}>
            <Text style={styles.avatarText}>{avatarLetter}</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: txt }]}>{isLoggedIn ? displayName : 'Guest Mode'}</Text>
            <Text style={[styles.userEmail, { color: sub }]}>
              {isLoggedIn ? email : 'Sign in to sync your data'}
            </Text>
          </View>
          {!isLoggedIn && <MaterialCommunityIcons name="chevron-right" size={20} color={sub} />}
        </TouchableOpacity>

        {/* Personalization */}
        <Text style={[styles.sectionLabel, { color: sub }]}>PERSONALIZATION</Text>

        <View style={[styles.inputCard, { backgroundColor: row }]}>
          <TextInput
            mode="outlined"
            label="Agent Name"
            value={agentNameLocal}
            onChangeText={setAgentNameLocal}
            onBlur={handleAgentNameBlur}
            outlineColor="transparent"
            activeOutlineColor={pri}
            style={[styles.textField, { backgroundColor: row }]}
            contentStyle={{ backgroundColor: row }}
            dense
          />
        </View>

        <View style={[styles.inputCard, { backgroundColor: row }]}>
          <TextInput
            mode="outlined"
            label="Personality Prompt"
            value={personalityLocal}
            onChangeText={setPersonalityLocal}
            onBlur={handlePersonalityBlur}
            multiline
            numberOfLines={4}
            outlineColor="transparent"
            activeOutlineColor={pri}
            style={[styles.textField, { backgroundColor: row }]}
            contentStyle={{ backgroundColor: row }}
          />
        </View>

        {/* Other Settings */}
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

        {/* Notifications */}
        <Text style={[styles.sectionLabel, { color: sub }]}>NOTIFICATIONS</Text>

        <View style={[styles.toggleRow, { backgroundColor: row }]}>
          <MaterialCommunityIcons name="bell-outline" size={20} color={pri} style={styles.rowIcon} />
          <Text style={[styles.rowLabel, { color: txt }]}>Daily Reminder</Text>
          <Switch value={dailyReminderEnabled} onValueChange={handleReminderToggle} color={pri} />
        </View>

        {dailyReminderEnabled && (
          <TouchableOpacity
            style={[styles.toggleRow, { backgroundColor: row }]}
            onPress={() => setShowTimePicker(true)}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="clock-outline" size={20} color={pri} style={styles.rowIcon} />
            <Text style={[styles.rowLabel, { color: txt }]}>Reminder Time</Text>
            <Text style={[styles.timeValue, { color: pri }]}>{reminderTime}</Text>
          </TouchableOpacity>
        )}

        {/* Account */}
        {isLoggedIn && (
          <>
            <Text style={[styles.sectionLabel, { color: sub }]}>ACCOUNT</Text>
            <TouchableOpacity
              style={[styles.navRow, { backgroundColor: row }]}
              onPress={handleSignOut}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="logout" size={20} color={theme.colors.error} style={styles.rowIcon} />
              <Text style={[styles.rowLabel, { color: theme.colors.error }]}>Sign Out</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {showTimePicker && (
        <DateTimePicker
          value={dayjs().hour(dailyReminderHour).minute(dailyReminderMinute).toDate()}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleReminderTimeChange}
        />
      )}

      <Snackbar visible={showSnack} onDismiss={() => setShowSnack(false)} duration={2500}>
        {snackMsg}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1 },
  pageTitle:   { fontSize: 28, fontWeight: '800', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20 },
  userCard: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, borderRadius: 14, padding: 14, marginBottom: 24,
  },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  userInfo: { flex: 1 },
  userName:  { fontSize: 15, fontWeight: '600' },
  userEmail: { fontSize: 13, marginTop: 1 },
  sectionLabel: {
    fontSize: 11, fontWeight: '600', letterSpacing: 1.2,
    paddingHorizontal: 16, paddingBottom: 8, paddingTop: 4,
  },
  inputCard: {
    marginHorizontal: 16, borderRadius: 14, marginBottom: 8,
    overflow: 'hidden',
  },
  textField: { marginHorizontal: 0 },
  navRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, borderRadius: 14, padding: 16, marginBottom: 8,
  },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, borderRadius: 14, padding: 16, marginBottom: 8,
  },
  rowIcon: { marginRight: 12 },
  rowLabel: { flex: 1, fontSize: 15 },
  timeValue: { fontSize: 15, fontWeight: '600' },
});
