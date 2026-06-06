// app/(tabs)/settings.jsx
import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView, TouchableOpacity,
} from 'react-native';
import { useTheme, TextInput, Switch, Button, Divider, Snackbar } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useSettingsStore } from '../../store/settingsStore';
import { signOut } from '../../services/auth';
import ChatSheet from '../../components/sheets/ChatSheet';

export default function SettingsScreen() {
  const theme   = useTheme();
  const router  = useRouter();
  const settings = useSettingsStore();
  const {
    agentName, personalityPrompt, darkMode, syncEnabled,
    dailyReminderEnabled, dailyReminderHour,
    isLoggedIn, updateSettings, setDarkMode, setSyncEnabled, setDailyReminder,
  } = settings;

  const [accountExpanded, setAccountExpanded] = useState(false);
  const [snackMsg, setSnackMsg]   = useState('');
  const [showSnack, setShowSnack] = useState(false);
  const [showChat, setShowChat]   = useState(false);

  async function handleSignOut() {
    await signOut();
    setSnackMsg('Signed out. Local data retained.');
    setShowSnack(true);
  }

  function handleSyncToggle(val) {
    if (val && !isLoggedIn) {
      router.push('/login');
    } else {
      setSyncEnabled(val);
    }
  }

  const rowStyle = [styles.row, { borderBottomColor: theme.colors.outline }];
  const labelStyle = [styles.label, { color: theme.colors.onSurface }];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* AppBar */}
      <View style={[styles.appBar, { borderBottomColor: theme.colors.outline }]}>
        <Text style={[styles.title, { color: theme.colors.onSurface }]}>Settings</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* ── Account ─────────────────────────────────────── */}
        <SectionHeader label="Account" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
          {!isLoggedIn ? (
            <View style={rowStyle}>
              <View>
                <Text style={labelStyle}>Guest Mode</Text>
                <Text style={[styles.sub, { color: theme.colors.onSurfaceVariant }]}>Data stored locally</Text>
              </View>
              <Button mode="outlined" compact onPress={() => router.push('/login')}>
                Sign In
              </Button>
            </View>
          ) : (
            <>
              <TouchableOpacity style={rowStyle} onPress={() => setAccountExpanded(!accountExpanded)}>
                <View>
                  <Text style={labelStyle}>Signed In</Text>
                  <Text style={[styles.sub, { color: theme.colors.onSurfaceVariant }]}>
                    {/* email shown here in real implementation */}Syncing to cloud
                  </Text>
                </View>
                <Text style={[styles.chevron, { color: theme.colors.onSurfaceVariant }]}>
                  {accountExpanded ? '∧' : '∨'}
                </Text>
              </TouchableOpacity>
              {accountExpanded && (
                <View style={[styles.signOutRow, { borderTopColor: theme.colors.outline }]}>
                  <Button mode="contained" buttonColor={theme.colors.error} onPress={handleSignOut}>
                    Sign Out
                  </Button>
                </View>
              )}
            </>
          )}
        </View>

        {/* ── Personalization ─────────────────────────────── */}
        <SectionHeader label="Personalization" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
          <TextInput
            mode="outlined"
            label="Agent Name"
            value={agentName}
            onChangeText={(v) => updateSettings({ agentName: v })}
            style={styles.textInput}
            outlineColor={theme.colors.outline}
            activeOutlineColor={theme.colors.primary}
          />
          <TextInput
            mode="outlined"
            label="Personality Prompt"
            value={personalityPrompt}
            onChangeText={(v) => updateSettings({ personalityPrompt: v })}
            multiline
            numberOfLines={4}
            style={styles.textInput}
            outlineColor={theme.colors.outline}
            activeOutlineColor={theme.colors.primary}
          />
        </View>

        {/* ── Other Settings ───────────────────────────────── */}
        <SectionHeader label="Other Settings" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
          <View style={rowStyle}>
            <Text style={labelStyle}>Dark Mode</Text>
            <Switch value={darkMode} onValueChange={setDarkMode} color={theme.colors.primary} />
          </View>
          <View style={[rowStyle, { borderBottomWidth: 0 }]}>
            <Text style={labelStyle}>Sync</Text>
            <Switch value={syncEnabled} onValueChange={handleSyncToggle} color={theme.colors.primary} />
          </View>
        </View>

        {/* ── Notifications ───────────────────────────────── */}
        <SectionHeader label="Notifications" theme={theme} />
        <View style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
          <View style={[rowStyle, { borderBottomWidth: 0 }]}>
            <View>
              <Text style={labelStyle}>Daily Reminder</Text>
              <Text style={[styles.sub, { color: theme.colors.onSurfaceVariant }]}>
                {dailyReminderEnabled ? `Every day at ${dailyReminderHour}:00 AM` : 'Off'}
              </Text>
            </View>
            <Switch
              value={dailyReminderEnabled}
              onValueChange={(v) => setDailyReminder(v, dailyReminderHour, 0)}
              color={theme.colors.primary}
            />
          </View>
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Bottom chat bar */}
      <TouchableOpacity
        style={[styles.chatBar, { backgroundColor: theme.colors.surfaceVariant, borderTopColor: theme.colors.outline }]}
        onPress={() => setShowChat(true)}
      >
        <Text style={[styles.chatPlaceholder, { color: theme.colors.onSurfaceVariant }]}>Chat to Agent</Text>
        <View style={[styles.sendIcon, { backgroundColor: theme.colors.primary }]}>
          <Text style={styles.sendArrow}>↑</Text>
        </View>
      </TouchableOpacity>

      <ChatSheet visible={showChat} onClose={() => setShowChat(false)} />

      <Snackbar visible={showSnack} onDismiss={() => setShowSnack(false)} duration={2500}>
        {snackMsg}
      </Snackbar>
    </SafeAreaView>
  );
}

function SectionHeader({ label, theme }) {
  return (
    <Text style={[styles.sectionLabel, { color: theme.colors.onSurfaceVariant }]}>{label}</Text>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appBar: { paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 22, fontWeight: '700' },
  sectionLabel: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  card: { marginHorizontal: 16, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  label: { fontSize: 15 },
  sub: { fontSize: 12, marginTop: 2 },
  chevron: { fontSize: 16 },
  signOutRow: { paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
  textInput: { marginBottom: 12 },
  chatBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 8, marginTop: 4, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12, borderWidth: StyleSheet.hairlineWidth },
  chatPlaceholder: { flex: 1, fontSize: 15 },
  sendIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sendArrow: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
