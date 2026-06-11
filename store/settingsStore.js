// store/settingsStore.js
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fsUpdateSettings, fsGetSettings } from '../services/firebase';
import { scheduleDailyReminder, cancelDailyReminder } from '../services/notifications';

const DEFAULT_PERSONALITY = `You are a highly organized and efficient personal assistant. You communicate in a clear, professional, and friendly manner. You prioritize the user's time, proactively surface important deadlines, and provide concise, actionable responses. You adapt your tone to be warm but focused, always keeping the user's productivity as your top priority.`;

export const useSettingsStore = create(
  persist(
    (set, get) => ({
      agentName: 'Planit',
      personalityPrompt: DEFAULT_PERSONALITY,
      darkMode: false,
      syncEnabled: false,
      dailyReminderEnabled: false,
      dailyReminderHour: 8,
      dailyReminderMinute: 0,
      userId: null,
      isLoggedIn: false,

      setUserId: (userId, isLoggedIn = false) =>
        set({ userId, isLoggedIn, ...(!isLoggedIn && { syncEnabled: false }) }),

      updateSettings: async (updates) => {
        set(updates);
        const { userId, isLoggedIn } = get();
        if (isLoggedIn && userId) {
          await fsUpdateSettings(userId, updates);
        }
      },

      setDarkMode: (darkMode) => get().updateSettings({ darkMode }),

      setSyncEnabled: (syncEnabled) => get().updateSettings({ syncEnabled }),

      setDailyReminder: async (enabled, hour = 8, minute = 0, eventCount = 0, taskCount = 0) => {
        set({ dailyReminderEnabled: enabled, dailyReminderHour: hour, dailyReminderMinute: minute });
        if (enabled) {
          await scheduleDailyReminder(hour, minute, eventCount, taskCount);
        } else {
          await cancelDailyReminder();
        }
        const { userId, isLoggedIn } = get();
        if (isLoggedIn && userId) {
          await fsUpdateSettings(userId, { dailyReminderEnabled: enabled, dailyReminderHour: hour, dailyReminderMinute: minute });
        }
      },

      // Sync settings from Firestore after login
      loadFromFirestore: async (uid) => {
        const remote = await fsGetSettings(uid);
        if (remote) set(remote);
      },
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
