// components/calendar/MonthView.jsx
import React, { useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import { EventColors, Semantic } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';

const EMPTY_ARR = [];

// DayCell receives pre-filtered dayEvents/dayTasks from parent to avoid
// O(n) filter × 35 cells on every render.
const DayCell = React.memo(function DayCell({ date, dayEvents = EMPTY_ARR, dayTasks = EMPTY_ARR, onPress, isToday, inMonth, darkMode, theme }) {

  return (
    <TouchableOpacity
      style={styles.dayCell}
      onPress={() => onPress(date)}
      activeOpacity={0.7}
    >
      {/* Date number */}
      <View style={[
        styles.dateCircle,
        isToday && { backgroundColor: darkMode ? Semantic.todayDark : Semantic.todayLight },
      ]}>
        <Text style={[
          styles.dateText,
          { color: isToday ? '#fff' : inMonth ? theme.colors.onSurface : theme.colors.onSurfaceVariant },
          isToday && { fontWeight: '700' },
        ]}>
          {date.date()}
        </Text>
      </View>

      {/* Events: colored filled chips, up to 2 */}
      {dayEvents.slice(0, 2).map((e, i) => {
        const col = EventColors[e.color]?.[darkMode ? 'dark' : 'light'];
        return (
          <View key={`e${i}`} style={[styles.chip, { backgroundColor: col?.bg || theme.colors.primaryContainer }]}>
            <Text numberOfLines={1} style={[styles.chipText, { color: col?.primary || theme.colors.primary }]}>{e.title}</Text>
          </View>
        );
      })}
      {dayEvents.length > 2 && (
        <Text style={[styles.moreText, { color: theme.colors.onSurfaceVariant }]}>
          +{dayEvents.length - 2} more
        </Text>
      )}

      {/* Tasks: filled amber chips, up to remaining slots */}
      {dayTasks.slice(0, Math.max(0, 3 - Math.min(dayEvents.length, 2))).map((t, i) => (
        <View key={`t${i}`} style={[styles.chip, {
          backgroundColor: t.isCompleted ? Semantic.taskCompletedBg : Semantic.taskIncompleteBg,
        }]}>
          <Text numberOfLines={1} style={[styles.chipText, {
            color: t.isCompleted ? Semantic.taskCompletedLight : Semantic.taskIncompleteLight,
            textDecorationLine: t.isCompleted ? 'line-through' : 'none',
          }]}>{t.title}</Text>
        </View>
      ))}
    </TouchableOpacity>
  );
});

export default function MonthView({ year, month, events, tasks, onDatePress }) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const today = dayjs();

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const e of events) {
      const key = dayjs(e.startTime).format('YYYY-MM-DD');
      (map[key] ??= []).push(e);
    }
    return map;
  }, [events]);

  const tasksByDate = useMemo(() => {
    const map = {};
    for (const t of tasks) {
      const key = dayjs(t.deadline).format('YYYY-MM-DD');
      (map[key] ??= []).push(t);
    }
    return map;
  }, [tasks]);

  const weeks = useMemo(() => {
    const firstDay = dayjs(new Date(year, month, 1));
    const start = firstDay.startOf('week');
    const lastDay = firstDay.endOf('month');
    const numWeeks = lastDay.endOf('week').diff(start, 'week') + 1;
    const grid = [];
    for (let w = 0; w < numWeeks; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        week.push(start.add(w * 7 + d, 'day'));
      }
      grid.push(week);
    }
    return grid;
  }, [year, month]);

  const handleDatePress = useCallback((date) => {
    onDatePress(date);
  }, [onDatePress]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, marginHorizontal: 16 }}>
      {/* Weekday headers */}
      <View style={styles.weekHeader}>
        {['SUN','MON','TUE','WED','THU','FRI','SAT'].map((d) => (
          <Text key={d} style={[styles.weekDay, { color: theme.colors.onSurfaceVariant }]}>{d}</Text>
        ))}
      </View>

      {/* Grid — flex:1 + space-between guarantees all 5–6 rows fill available height */}
      <View style={{ flex: 1, justifyContent: 'space-between' }}>
        {weeks.map((week, wi) => (
          <View key={wi} style={[styles.weekRow, { borderTopColor: theme.colors.outline }]}>
            {week.map((date, di) => (
              <DayCell
                key={di}
                date={date}
                dayEvents={eventsByDate[date.format('YYYY-MM-DD')] ?? EMPTY_ARR}
                dayTasks={tasksByDate[date.format('YYYY-MM-DD')] ?? EMPTY_ARR}
                onPress={handleDatePress}
                isToday={today.isSame(date, 'day')}
                inMonth={date.month() === month}
                darkMode={darkMode}
                theme={theme}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  weekHeader: { flexDirection: 'row', paddingVertical: 6 },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '600' },
  weekRow: { flex: 1, flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  dayCell: { flex: 1, paddingTop: 4, paddingHorizontal: 2, alignItems: 'center', overflow: 'hidden' },
  dateCircle: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  dateText: { fontSize: 13 },
  chip: { width: '100%', borderRadius: 4, paddingHorizontal: 3, paddingVertical: 1, marginBottom: 2 },
  chipText: { fontSize: 9, fontWeight: '500' },
  moreText: { fontSize: 9, paddingHorizontal: 3 },
});
