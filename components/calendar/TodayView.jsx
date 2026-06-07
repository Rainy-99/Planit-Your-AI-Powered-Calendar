// components/calendar/TodayView.jsx
import React, { useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import { EventColors, Semantic } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';

const HOUR_HEIGHT = 64;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function TodayView({ date, events, tasks, onEventPress, onTaskPress }) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const scrollRef = useRef(null);
  const now = dayjs();
  const viewDate = date ? dayjs(date) : now;
  const modeKey = darkMode ? 'dark' : 'light';

  React.useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollTo({ y: HOUR_HEIGHT * (now.hour() - 1), animated: false }), 100);
  }, []);

  const todayEvents = events.filter((e) => dayjs(e.startTime).isSame(viewDate, 'day') && !e.isAllDay);
  const todayTasks  = tasks.filter((t) => dayjs(t.deadline).isSame(viewDate, 'day'));
  const isActualToday = viewDate.isSame(now, 'day');

  const nowTop = (now.hour() + now.minute() / 60) * HOUR_HEIGHT;

  return (
    <ScrollView ref={scrollRef} style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Day header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
        <Text style={[styles.headerDate, { color: theme.colors.primary }]}>
          {viewDate.format('ddd, MMM D')}
        </Text>
      </View>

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

          {/* Current time indicator — only on actual today */}
          {isActualToday && (
            <>
              <View style={[styles.nowLine, { top: nowTop, backgroundColor: theme.colors.primary }]} />
              <View style={[styles.nowDot, { top: nowTop - 4, backgroundColor: theme.colors.primary }]} />
            </>
          )}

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
                    : { color: '#F5A623' },
                ]}>
                  {task.isCompleted ? '' : '☐ '}{task.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  headerDate: { fontSize: 22, fontWeight: '700' },
  gridContainer: { flexDirection: 'row' },
  timeGutter: { width: 56 },
  hourSlot: { justifyContent: 'flex-start', paddingTop: 4, paddingRight: 6, alignItems: 'flex-end' },
  hourLabel: { fontSize: 11 },
  contentCol: { flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, position: 'relative' },
  hourLine: { borderTopWidth: StyleSheet.hairlineWidth },
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2, zIndex: 10 },
  nowDot: { position: 'absolute', left: -4, width: 8, height: 8, borderRadius: 4, zIndex: 11 },
  eventBlock: {
    position: 'absolute', left: 4, right: 4,
    borderLeftWidth: 4, borderRadius: 6, padding: 6, overflow: 'hidden',
  },
  eventTitle: { fontSize: 14, fontWeight: '600' },
  eventTime:  { fontSize: 12 },
  taskBlock:  { position: 'absolute', left: 4, right: 4, paddingVertical: 3 },
  taskText:   { fontSize: 14 },
});
