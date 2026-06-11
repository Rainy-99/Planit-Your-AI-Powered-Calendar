// app/_layout.jsx
import 'react-native-gesture-handler';
import 'react-native-get-random-values';
import { useEffect } from 'react';
import { LogBox, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { PaperProvider } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { StatusBar } from 'expo-status-bar';
import { useSettingsStore } from '../store/settingsStore';
import { useEventStore } from '../store/eventStore';
import { useTaskStore } from '../store/taskStore';
import { subscribeAuthState } from '../services/auth';
import { getOrCreateGuestId } from '../lib/guestId';
import { LightTheme, DarkTheme } from '../constants/theme';
import EventDetailSheet from '../components/sheets/EventDetailSheet';
import TaskDetailSheet from '../components/sheets/TaskDetailSheet';
LogBox.ignoreLogs([
  'expo-notifications: Android Push notifications',
  '`expo-notifications` functionality is not fully supported in Expo Go',
]);

export default function RootLayout() {
  const darkMode = useSettingsStore((s) => s.darkMode);
  const theme = darkMode ? DarkTheme : LightTheme;

  useEffect(() => {
    (async () => {
      const guestId = await getOrCreateGuestId();
      useEventStore.getState().setUserId(guestId, false);
      useTaskStore.getState().setUserId(guestId, false);
      useSettingsStore.getState().setUserId(guestId, false);
    })();

    const unsub = subscribeAuthState(async (user) => {
      if (user) {
        useEventStore.getState().startSync(user.uid);
        useTaskStore.getState().startSync(user.uid);
        useSettingsStore.getState().setUserId(user.uid, true);
        await useSettingsStore.getState().loadFromFirestore(user.uid);
      } else {
        const guestId = await getOrCreateGuestId();
        useEventStore.getState().stopSync(guestId);
        useTaskStore.getState().stopSync(guestId);
        useSettingsStore.getState().setUserId(guestId, false);
      }
    });

    return unsub;
  }, []);

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <BottomSheetModalProvider>
        <PaperProvider theme={theme}>
          <StatusBar style={darkMode ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="event/[id]" options={{ presentation: 'card' }} />
            <Stack.Screen name="task/[id]"  options={{ presentation: 'card' }} />
            <Stack.Screen name="login"    options={{ presentation: 'modal' }} />
            <Stack.Screen name="register" options={{ presentation: 'modal' }} />
          </Stack>
          {/* Global detail sheets — mounted once, driven by useDetailSheetStore */}
          <EventDetailSheet />
          <TaskDetailSheet />
        </PaperProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
