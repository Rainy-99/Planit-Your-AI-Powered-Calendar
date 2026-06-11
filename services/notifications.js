// services/notifications.js
import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';
import dayjs from 'dayjs';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ── Notification identifier helpers ───────────────────────────────────
export const notifId = {
  event:  (id) => `event_${id}`,
  task:   (id) => `task_${id}`,
  overdue:(id) => `overdue_${id}`,
  daily:  'daily_reminder',
};

// ── Permission ─────────────────────────────────────────────────────────
export async function requestNotificationPermission() {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const { status: newStatus } = await Notifications.requestPermissionsAsync();
    return newStatus === 'granted';
  }
  return true;
}

// kept for backward compat
export const requestPermissions = requestNotificationPermission;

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
  const permitted = await requestNotificationPermission();
  if (!permitted) return null;
  const minutes = eventAlertOffset(event.alert);
  const date = dayjs(event.startTime).subtract(minutes, 'minute').toDate();
  if (date <= new Date()) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: event.title,
      body: `${event.title} is starting soon`,
      data: { eventId: event.eventId },
    },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date },
    identifier: notifId.event(event.eventId),
  });
}

// ── Schedule Task reminder ─────────────────────────────────────────────
export async function scheduleTaskNotification(task) {
  if (task.alert === 'none') return null;
  const permitted = await requestNotificationPermission();
  if (!permitted) return null;
  const minutes = taskAlertOffset(task.alert);
  const date = dayjs(task.deadline).subtract(minutes, 'minute').toDate();
  if (date <= new Date()) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: task.title,
      body: `${task.title} is due soon`,
      data: { taskId: task.taskId },
    },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date },
    identifier: notifId.task(task.taskId),
  });
}

// ── Overdue Task notification ──────────────────────────────────────────
export async function scheduleOverdueNotification(task) {
  if (task.isCompleted) return null;
  const date = dayjs(task.deadline).add(1, 'minute').toDate();
  if (date <= new Date()) return null;

  const permitted = await requestNotificationPermission();
  if (!permitted) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Task Overdue',
      body: `${task.title} is overdue. Don't forget to complete it!`,
      data: { taskId: task.taskId },
    },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date },
    identifier: notifId.overdue(task.taskId),
  });
}

export async function cancelOverdueNotification(taskId) {
  try {
    await Notifications.cancelScheduledNotificationAsync(notifId.overdue(taskId));
  } catch {}
}

// ── Cancel notification ────────────────────────────────────────────────
export async function cancelNotification(id) {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {}
}

// ── Daily reminder ─────────────────────────────────────────────────────
export async function scheduleDailyReminder(hour = 8, minute = 0, eventCount = 0, taskCount = 0) {
  const permitted = await requestNotificationPermission();
  if (!permitted) return;
  await Notifications.cancelScheduledNotificationAsync(notifId.daily);
  const eWord = eventCount === 1 ? 'event' : 'events';
  const tWord = taskCount === 1 ? 'task' : 'tasks';
  const body = `You have ${eventCount} ${eWord} and ${taskCount} ${tWord} today`;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Good morning! ☀️',
      body,
    },
    trigger: { type: SchedulableTriggerInputTypes.DAILY, hour, minute },
    identifier: notifId.daily,
  });
}

export async function cancelDailyReminder() {
  await Notifications.cancelScheduledNotificationAsync(notifId.daily);
}
