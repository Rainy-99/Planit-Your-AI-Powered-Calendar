// services/notifications.js
import * as Notifications from 'expo-notifications';
import dayjs from 'dayjs';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestPermissions() {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// ── Alert offset helpers ───────────────────────────────────────────────
function eventAlertOffset(alert) {
  return { none: 0, '5min': 5, '30min': 30, '1hour': 60 }[alert] || 0;
}
function taskAlertOffset(alert) {
  return { none: 0, '30min': 30, '1hour': 60, '1day': 1440 }[alert] || 0;
}

// ── Schedule Event reminder ────────────────────────────────────────────
export async function scheduleEventNotification(event) {
  if (event.alert === 'none') return null;
  const minutes = eventAlertOffset(event.alert);
  const trigger = dayjs(event.startTime).subtract(minutes, 'minute').toDate();
  if (trigger <= new Date()) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: event.title,
      body: `${event.title} is starting soon`,
      data: { eventId: event.eventId },
    },
    trigger,
    identifier: `event_${event.eventId}`,
  });
}

// ── Schedule Task reminder ─────────────────────────────────────────────
export async function scheduleTaskNotification(task) {
  if (task.alert === 'none') return null;
  const minutes = taskAlertOffset(task.alert);
  const trigger = dayjs(task.deadline).subtract(minutes, 'minute').toDate();
  if (trigger <= new Date()) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: task.title,
      body: `${task.title} is due soon`,
      data: { taskId: task.taskId },
    },
    trigger,
    identifier: `task_${task.taskId}`,
  });
}

// ── Cancel notification ────────────────────────────────────────────────
export async function cancelNotification(id) {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {}
}

// ── Daily reminder ─────────────────────────────────────────────────────
export async function scheduleDailyReminder(hour = 8, minute = 0) {
  await Notifications.cancelScheduledNotificationAsync('daily_reminder');
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Good morning! ☀️',
      body: "Here's what's on your schedule today.",
    },
    trigger: { hour, minute, repeats: true },
    identifier: 'daily_reminder',
  });
}

export async function cancelDailyReminder() {
  await Notifications.cancelScheduledNotificationAsync('daily_reminder');
}
