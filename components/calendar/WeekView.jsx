// components/calendar/WeekView.jsx
import React, { useMemo, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import { EventColors, Semantic } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';

const HOUR_HEIGHT = 60;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function WeekView({ weekStart, events, tasks, onEventPress, onTaskPress }) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const today = dayjs();
  const scrollRef = useRef(null);

  const days = useMemo(() =>
    Array.from({ length: 7 }, (_, i) => dayjs(weekStart).add(i, 'day'))
  , [weekStart]);

  // Scroll to 7am on mount
  React.useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollTo({ y: HOUR_HEIGHT * 7, animated: false }), 100);
  }, []);

  function getEventsForDay(date) {
    const dateStr = date.format('YYYY-MM-DD');
    return events.filter((e) => dayjs(e.startTime).format('YYYY-MM-DD') === dateStr && !e.isAllDay);
  }
  function getTasksForDay(date) {
    return tasks.filter((t) => dayjs(t.deadline).format('YYYY-MM-DD') === date.format('YYYY-MM-DD'));
  }

  const modeKey = darkMode ? 'dark' : 'light';

  return (
    <View style={{ flex: 1 }}>
      {/* Day headers */}
      <View style={[styles.dayHeader, { borderBottomColor: theme.colors.outline }]}>
        <View style={styles.timeGutter} />
        {days.map((day, i) => {
          const isToday = day.isSame(today, 'day');
          return (
            <View key={i} style={styles.dayCol}>
              <Text style={[styles.dayName, { color: theme.colors.onSurfaceVariant }]}>
                {day.format('ddd').toUpperCase()}
              </Text>
              <View style={[styles.dayNumCircle, isToday && { backgroundColor: theme.colors.primary }]}>
                <Text style={[styles.dayNum, { color: isToday ? '#fff' : theme.colors.onSurface }]}>
                  {day.date()}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Time grid */}
      <ScrollView ref={scrollRef} style={{ flex: 1 }}>
        <View style={styles.gridContainer}>
          {/* Hour labels */}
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

          {/* Day columns */}
          {days.map((day, di) => {
            const dayEvents = getEventsForDay(day);
            const dayTasks  = getTasksForDay(day);
            return (
              <View key={di} style={[styles.dayColumn, { borderLeftColor: theme.colors.outline }]}>
                {/* Hour lines */}
                {HOURS.map((h) => (
                  <View key={h} style={[styles.hourLine, { height: HOUR_HEIGHT, borderTopColor: theme.colors.outline }]} />
                ))}

                {/* Events */}
                {dayEvents.map((evt) => {
                  const start = dayjs(evt.startTime);
                  const end   = dayjs(evt.endTime);
                  const top   = (start.hour() + start.minute() / 60) * HOUR_HEIGHT;
                  const height = Math.max(((end.diff(start, 'minute')) / 60) * HOUR_HEIGHT, 28);
                  const color = EventColors[evt.color]?.[modeKey];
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
                      <Text numberOfLines={1} style={[styles.eventTitle, { color: color?.primary || theme.colors.primary }]}>
                        {evt.title}
                      </Text>
                      <Text style={[styles.eventTime, { color: color?.primary || theme.colors.primary }]}>
                        {start.format('h:mm')}–{end.format('h:mm A')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {/* Tasks at deadline time */}
                {dayTasks.map((task) => {
                  const dl   = dayjs(task.deadline);
                  const top  = (dl.hour() + dl.minute() / 60) * HOUR_HEIGHT;
                  return (
                    <TouchableOpacity
                      key={task.taskId}
                      onPress={() => onTaskPress(task)}
                      style={[styles.taskBlock, { top }]}
                    >
                      <Text numberOfLines={1} style={[
                        styles.taskBlockText,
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
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  dayHeader: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  timeGutter: { width: 52 },
  dayCol: { flex: 1, alignItems: 'center' },
  dayName: { fontSize: 10, fontWeight: '600' },
  dayNumCircle: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  dayNum: { fontSize: 13, fontWeight: '500' },
  gridContainer: { flexDirection: 'row' },
  hourSlot: { justifyContent: 'flex-start', paddingTop: 4, paddingRight: 4, alignItems: 'flex-end' },
  hourLabel: { fontSize: 10 },
  dayColumn: { flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, position: 'relative' },
  hourLine: { borderTopWidth: StyleSheet.hairlineWidth },
  eventBlock: {
    position: 'absolute', left: 2, right: 2,
    borderLeftWidth: 3, borderRadius: 4, padding: 3, overflow: 'hidden',
  },
  eventTitle: { fontSize: 10, fontWeight: '600' },
  eventTime: { fontSize: 9 },
  taskBlock: {
    position: 'absolute', left: 2, right: 2,
    backgroundColor: 'transparent', paddingVertical: 2,
  },
  taskBlockText: { fontSize: 10 },
});
