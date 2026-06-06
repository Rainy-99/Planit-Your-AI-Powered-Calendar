// components/calendar/MonthView.jsx
import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import { EventColors, Semantic } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';

export default function MonthView({ year, month, events, tasks, onDatePress }) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const today = dayjs();

  // Build 6-week grid
  const weeks = useMemo(() => {
    const start = dayjs(new Date(year, month, 1)).startOf('week');
    const grid = [];
    for (let w = 0; w < 6; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        week.push(start.add(w * 7 + d, 'day'));
      }
      grid.push(week);
    }
    return grid;
  }, [year, month]);

  function getItemsForDay(date) {
    const dateStr = date.format('YYYY-MM-DD');
    const dayEvents = events.filter((e) => dayjs(e.startTime).format('YYYY-MM-DD') === dateStr);
    const dayTasks  = tasks.filter((t)  => dayjs(t.deadline).format('YYYY-MM-DD') === dateStr);
    return { dayEvents, dayTasks };
  }

  const isCurrentMonth = (date) => date.month() === month;
  const isToday = (date) => date.isSame(today, 'day');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Weekday headers */}
      <View style={styles.weekHeader}>
        {['SUN','MON','TUE','WED','THU','FRI','SAT'].map((d) => (
          <Text key={d} style={[styles.weekDay, { color: theme.colors.onSurfaceVariant }]}>{d}</Text>
        ))}
      </View>

      {/* Grid */}
      {weeks.map((week, wi) => (
        <View key={wi} style={[styles.weekRow, { borderTopColor: theme.colors.outline }]}>
          {week.map((date, di) => {
            const { dayEvents, dayTasks } = getItemsForDay(date);
            const inMonth = isCurrentMonth(date);
            const todayFlag = isToday(date);

            return (
              <TouchableOpacity
                key={di}
                style={styles.dayCell}
                onPress={() => onDatePress(date)}
                activeOpacity={0.7}
              >
                {/* Date number */}
                <View style={[
                  styles.dateCircle,
                  todayFlag && { backgroundColor: theme.colors.primary },
                ]}>
                  <Text style={[
                    styles.dateText,
                    { color: todayFlag ? '#fff' : inMonth ? theme.colors.onSurface : theme.colors.onSurfaceVariant },
                    todayFlag && { fontWeight: '700' },
                  ]}>
                    {date.date()}
                  </Text>
                </View>

                {/* Event dots */}
                <View style={styles.dotRow}>
                  {dayEvents.slice(0, 3).map((e, i) => (
                    <View key={i} style={[
                      styles.dot,
                      { backgroundColor: EventColors[e.color]?.[darkMode ? 'dark' : 'light'].primary || theme.colors.primary },
                    ]} />
                  ))}
                </View>

                {/* Tasks */}
                {dayTasks.slice(0, 2).map((t, i) => (
                  <Text key={i} numberOfLines={1} style={[
                    styles.taskLabel,
                    t.isCompleted
                      ? { color: Semantic.taskCompletedLight, textDecorationLine: 'line-through' }
                      : { color: Semantic.taskIncompleteLight },
                  ]}>
                    {t.isCompleted ? '' : '☐ '}{t.title}
                  </Text>
                ))}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  weekHeader: { flexDirection: 'row', paddingVertical: 8 },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '600' },
  weekRow: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  dayCell: { flex: 1, minHeight: 72, padding: 2, alignItems: 'center' },
  dateCircle: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  dateText: { fontSize: 13 },
  dotRow: { flexDirection: 'row', gap: 2, marginBottom: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  taskLabel: { fontSize: 9, width: '100%', paddingHorizontal: 1 },
});
