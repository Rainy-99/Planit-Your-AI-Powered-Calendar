// components/calendar/WeekView.jsx
import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import { EventColors, Semantic } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';

const DAYS = 7;

export default function WeekView({ weekStart, events, tasks, onEventPress, onTaskPress }) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const today = dayjs();
  const modeKey = darkMode ? 'dark' : 'light';
  const [containerHeight, setContainerHeight] = useState(0);

  const days = useMemo(() =>
    Array.from({ length: DAYS }, (_, i) => dayjs(weekStart).add(i, 'day'))
  , [weekStart]);

  const rowHeight = containerHeight > 0 ? Math.floor(containerHeight / DAYS) : 56;

  function getEventsForDay(date) {
    const dateStr = date.format('YYYY-MM-DD');
    return events.filter((e) => dayjs(e.startTime).format('YYYY-MM-DD') === dateStr);
  }
  function getTasksForDay(date) {
    return tasks.filter((t) => dayjs(t.deadline).format('YYYY-MM-DD') === date.format('YYYY-MM-DD'));
  }

  return (
    <View
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      onLayout={(e) => setContainerHeight(e.nativeEvent.layout.height)}
    >
      <ScrollView scrollEnabled={false} showsVerticalScrollIndicator={false}>
        {days.map((day, di) => {
          const dayEvents = getEventsForDay(day);
          const dayTasks  = getTasksForDay(day);
          const isToday   = day.isSame(today, 'day');
          const hasItems  = dayEvents.length > 0 || dayTasks.length > 0;

          return (
            <View
              key={di}
              style={[
                styles.dayRow,
                { borderBottomColor: theme.colors.outline, height: rowHeight, minHeight: rowHeight },
              ]}
            >
              {/* Left: date circle + day name */}
              <View style={styles.dateCol}>
                <View style={[
                  styles.dateCircle,
                  isToday && { backgroundColor: darkMode ? Semantic.todayDark : Semantic.todayLight },
                ]}>
                  <Text style={[
                    styles.dateNum,
                    { color: isToday ? '#fff' : theme.colors.onSurface },
                    isToday && { fontWeight: '700' },
                  ]}>
                    {day.date()}
                  </Text>
                </View>
                <Text style={[
                  styles.dayName,
                  { color: isToday ? theme.colors.primary : theme.colors.onSurfaceVariant },
                ]}>
                  {day.format('ddd').toUpperCase()}
                </Text>
              </View>

              {/* Right: events and tasks */}
              <View style={styles.itemsCol}>
                {!hasItems && (
                  <Text style={[styles.noSchedule, { color: theme.colors.onSurfaceVariant }]}>
                    No Schedule
                  </Text>
                )}

                {dayEvents.map((evt) => {
                  const col = EventColors[evt.color]?.[modeKey];
                  const start = dayjs(evt.startTime);
                  return (
                    <TouchableOpacity
                      key={evt.eventId}
                      onPress={() => onEventPress(evt)}
                      style={[
                        styles.eventBlock,
                        {
                          backgroundColor: col?.bg || theme.colors.primaryContainer,
                          borderLeftColor: col?.primary || theme.colors.primary,
                        },
                      ]}
                    >
                      <Text style={[styles.eventTitle, { color: col?.primary || theme.colors.primary }]}>
                        {evt.title}
                      </Text>
                      <Text style={[styles.eventTime, { color: col?.primary || theme.colors.primary }]}>
                        {start.format('h:mm A')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {dayTasks.map((task) => {
                  const dl = dayjs(task.deadline);
                  const taskColor = task.isCompleted ? Semantic.taskCompletedLight : Semantic.taskIncompleteLight;
                  const taskBg = task.isCompleted
                    ? 'rgba(174,174,178,0.15)'
                    : darkMode ? 'rgba(245,166,35,0.15)' : 'rgba(245,166,35,0.12)';
                  return (
                    <TouchableOpacity
                      key={task.taskId}
                      onPress={() => onTaskPress(task)}
                      style={[styles.taskBlock, { backgroundColor: taskBg, borderLeftColor: taskColor }]}
                    >
                      <Text style={[
                        styles.taskTitle,
                        { color: taskColor, textDecorationLine: task.isCompleted ? 'line-through' : 'none' },
                      ]}>
                        {task.title}
                      </Text>
                      <Text style={[styles.taskTime, { color: taskColor }]}>{dl.format('h:mm A')}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  dayRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
    overflow: 'hidden',
  },
  dateCol: { width: 44, alignItems: 'center', paddingTop: 2 },
  dateCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  dateNum: { fontSize: 16, fontWeight: '500' },
  dayName: { fontSize: 11, fontWeight: '600' },
  itemsCol: { flex: 1, gap: 6, justifyContent: 'flex-start' },
  noSchedule: { fontSize: 12 },
  eventBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  eventTitle: { fontSize: 14, fontWeight: '600', flex: 1 },
  eventTime: { fontSize: 12 },
  taskBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  taskTitle: { fontSize: 14, fontWeight: '500', flex: 1 },
  taskTime: { fontSize: 12 },
});
