// components/calendar/TodayView.jsx
import React, { useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import { EventColors, Semantic } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';

const HOUR_HEIGHT = 64;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function TodayView({ events, tasks, onEventPress, onTaskPress }) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const scrollRef = useRef(null);
  const now = dayjs();
  const modeKey = darkMode ? 'dark' : 'light';

  React.useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollTo({ y: HOUR_HEIGHT * (now.hour() - 1), animated: false }), 100);
  }, []);

  const todayEvents = events.filter((e) => dayjs(e.startTime).isSame(now, 'day') && !e.isAllDay);
  const todayTasks  = tasks.filter((t) => dayjs(t.deadline).isSame(now, 'day'));
  const hasItems = todayEvents.length > 0 || todayTasks.length > 0;

  const nowTop = (now.hour() + now.minute() / 60) * HOUR_HEIGHT;

  return (
    <ScrollView ref={scrollRef} style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Today header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
        <Text style={[styles.headerDate, { color: theme.colors.primary }]}>{now.format('ddd, MMM D')}</Text>
        <Text style={[styles.headerYear, { color: theme.colors.onSurfaceVariant }]}>{now.format('YYYY')}</Text>
      </View>

      {!hasItems ? (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>No Schedule</Text>
        </View>
      ) : (
        <View style={styles.gridContainer}>
          {/* Time gutter */}
          <View style={styles.timeGutter}>
            {HOURS.map((h) => (
              <View key={h} style={[styles.hourSlot, { height: HOUR_HEIGHT }]}>
                {h > 0 && (
                  <Text style={[styles.hourLabel, { color: theme.colors.onSurfaceVariant }]}>
                    {dayjs().hour(h).minute(0).format('h A')}
                  </Text>
                )}
              </View>
            ))}
          </View>

          {/* Content column */}
          <View style={[styles.contentCol, { borderLeftColor: theme.colors.outline }]}>
            {HOURS.map((h) => (
              <View key={h} style={[styles.hourLine, { height: HOUR_HEIGHT, borderTopColor: theme.colors.outline }]} />
            ))}

            {/* Current time indicator */}
            <View style={[styles.nowLine, { top: nowTop, backgroundColor: theme.colors.primary }]} />
            <View style={[styles.nowDot, { top: nowTop - 4, backgroundColor: theme.colors.primary }]} />

            {/* Events */}
            {todayEvents.map((evt) => {
              const start = dayjs(evt.startTime);
              const end   = dayjs(evt.endTime);
              const top    = (start.hour() + start.minute() / 60) * HOUR_HEIGHT;
              const height = Math.max(((end.diff(start, 'minute')) / 60) * HOUR_HEIGHT, 32);
              const color  = EventColors[evt.color]?.[modeKey];
              return (
                <TouchableOpacity
                  key={evt.eventId}
                  onPress={() => onEventPress(evt)}
                  style={[styles.eventBlock, {
                    top, height,
                    backgroundColor: color?.bg || theme.colors.primaryContainer,
                    borderLeftColor: color?.primary || theme.colors.primary,
                  }]}
                >
                  <Text style={[styles.eventTitle, { color: color?.primary }]}>{evt.title}</Text>
                  <Text style={[styles.eventTime,  { color: color?.primary }]}>
                    {start.format('h:mm')}–{end.format('h:mm A')}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* Tasks */}
            {todayTasks.map((task) => {
              const dl  = dayjs(task.deadline);
              const top = (dl.hour() + dl.minute() / 60) * HOUR_HEIGHT;
              return (
                <TouchableOpacity key={task.taskId} onPress={() => onTaskPress(task)} style={[styles.taskBlock, { top }]}>
                  <Text numberOfLines={1} style={[
                    styles.taskText,
                    task.isCompleted
                      ? { color: Semantic.taskCompletedLight, textDecorationLine: 'line-through' }
                      : { color: Semantic.taskIncompleteLight },
                  ]}>
                    {task.isCompleted ? '' : '☐ '}{task.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  headerDate: { fontSize: 20, fontWeight: '700' },
  headerYear: { fontSize: 13, marginTop: 2 },
  emptyState: { flex: 1, alignItems: 'center', paddingTop: 80 },
  emptyText: { fontSize: 15 },
  gridContainer: { flexDirection: 'row' },
  timeGutter: { width: 56 },
  hourSlot: { justifyContent: 'flex-start', paddingTop: 4, paddingRight: 6, alignItems: 'flex-end' },
  hourLabel: { fontSize: 10 },
  contentCol: { flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, position: 'relative' },
  hourLine: { borderTopWidth: StyleSheet.hairlineWidth },
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2, zIndex: 10 },
  nowDot: { position: 'absolute', left: -4, width: 8, height: 8, borderRadius: 4, zIndex: 11 },
  eventBlock: {
    position: 'absolute', left: 4, right: 4,
    borderLeftWidth: 4, borderRadius: 6, padding: 6, overflow: 'hidden',
  },
  eventTitle: { fontSize: 13, fontWeight: '600' },
  eventTime:  { fontSize: 11 },
  taskBlock:  { position: 'absolute', left: 4, right: 4, paddingVertical: 3 },
  taskText:   { fontSize: 12 },
});
