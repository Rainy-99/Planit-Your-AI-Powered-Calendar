// app/(tabs)/calendar.jsx
import React, { useState, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
} from 'react-native';
import { useTheme, FAB } from 'react-native-paper';
import { useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { useEventStore } from '../../store/eventStore';
import { useTaskStore } from '../../store/taskStore';
import MonthView from '../../components/calendar/MonthView';
import WeekView from '../../components/calendar/WeekView';
import TodayView from '../../components/calendar/TodayView';
import DaySheet from '../../components/sheets/DaySheet';
import AddSheet from '../../components/sheets/AddSheet';
import ChatSheet from '../../components/sheets/ChatSheet';
import { expandRepeatEvents } from '../../lib/repeatUtils';

const VIEWS = ['Month', 'Week', 'Today'];

export default function CalendarScreen() {
  const theme = useTheme();
  const router = useRouter();
  const events = useEventStore((s) => s.events);
  const tasks  = useTaskStore((s)  => s.tasks);

  const [viewIndex, setViewIndex] = useState(0);
  const [currentDate, setCurrentDate] = useState(dayjs());

  // Sheets
  const [daySheetDate, setDaySheetDate]   = useState(null);
  const [showDaySheet, setShowDaySheet]   = useState(false);
  const [showAddSheet, setShowAddSheet]   = useState(false);
  const [addSheetDate, setAddSheetDate]   = useState(null);
  const [showChatSheet, setShowChatSheet] = useState(false);

  // Expand repeat events for current render window
  const expandedEvents = useMemo(() => expandRepeatEvents(events, currentDate), [events, currentDate]);

  // Navigation
  const month = currentDate.month();
  const year  = currentDate.year();

  function goBack() {
    if (viewIndex === 0) setCurrentDate(currentDate.subtract(1, 'month'));
    else if (viewIndex === 1) setCurrentDate(currentDate.subtract(1, 'week'));
  }
  function goForward() {
    if (viewIndex === 0) setCurrentDate(currentDate.add(1, 'month'));
    else if (viewIndex === 1) setCurrentDate(currentDate.add(1, 'week'));
  }

  function handleDatePress(date) {
    setDaySheetDate(date);
    setShowDaySheet(true);
  }

  function handleAddFromFAB() {
    setAddSheetDate(null);
    setShowAddSheet(true);
  }

  function handleAddFromDay() {
    setShowDaySheet(false);
    setAddSheetDate(daySheetDate);
    setShowAddSheet(true);
  }

  const weekStart = currentDate.startOf('week');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* AppBar */}
      <View style={[styles.appBar, { borderBottomColor: theme.colors.outline }]}>
        {viewIndex < 2 && (
          <TouchableOpacity onPress={goBack} style={styles.navBtn}>
            <Text style={[styles.navArrow, { color: theme.colors.primary }]}>‹</Text>
          </TouchableOpacity>
        )}
        <View style={styles.titleArea}>
          <Text style={[styles.monthTitle, { color: theme.colors.onSurface }]}>
            {viewIndex === 0
              ? currentDate.format('MMMM YYYY')
              : viewIndex === 1
              ? `${weekStart.format('MMM D')} – ${weekStart.add(6, 'day').format('MMM D, YYYY')}`
              : dayjs().format('ddd, MMM D, YYYY')}
          </Text>
        </View>
        {viewIndex < 2 && (
          <TouchableOpacity onPress={goForward} style={styles.navBtn}>
            <Text style={[styles.navArrow, { color: theme.colors.primary }]}>›</Text>
          </TouchableOpacity>
        )}

        {/* View selector */}
        <View style={[styles.viewSelector, { backgroundColor: theme.colors.surfaceVariant }]}>
          {VIEWS.map((v, i) => (
            <TouchableOpacity
              key={v}
              style={[styles.viewTab, viewIndex === i && { backgroundColor: theme.colors.primary }]}
              onPress={() => setViewIndex(i)}
            >
              <Text style={[styles.viewTabText, { color: viewIndex === i ? '#fff' : theme.colors.onSurfaceVariant }]}>
                {v}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Calendar content */}
      <View style={{ flex: 1 }}>
        {viewIndex === 0 && (
          <MonthView
            year={year} month={month}
            events={expandedEvents} tasks={tasks}
            onDatePress={handleDatePress}
          />
        )}
        {viewIndex === 1 && (
          <WeekView
            weekStart={weekStart}
            events={expandedEvents} tasks={tasks}
            onEventPress={(e) => router.push(`/event/${e.eventId}`)}
            onTaskPress={(t)  => router.push(`/task/${t.taskId}`)}
          />
        )}
        {viewIndex === 2 && (
          <TodayView
            events={expandedEvents} tasks={tasks}
            onEventPress={(e) => router.push(`/event/${e.eventId}`)}
            onTaskPress={(t)  => router.push(`/task/${t.taskId}`)}
          />
        )}
      </View>

      {/* Bottom chat bar */}
      <TouchableOpacity
        style={[styles.chatBar, { backgroundColor: theme.colors.surfaceVariant, borderTopColor: theme.colors.outline }]}
        onPress={() => setShowChatSheet(true)}
        activeOpacity={0.8}
      >
        <Text style={[styles.chatPlaceholder, { color: theme.colors.onSurfaceVariant }]}>Chat to Agent</Text>
        <View style={[styles.sendIcon, { backgroundColor: theme.colors.primary }]}>
          <Text style={styles.sendArrow}>↑</Text>
        </View>
      </TouchableOpacity>

      {/* FAB */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        color="#fff"
        onPress={handleAddFromFAB}
      />

      {/* Sheets */}
      <DaySheet
        visible={showDaySheet}
        date={daySheetDate}
        events={expandedEvents}
        tasks={tasks}
        onClose={() => setShowDaySheet(false)}
        onAddPress={handleAddFromDay}
        onEventPress={(e) => { setShowDaySheet(false); router.push(`/event/${e.eventId}`); }}
        onTaskPress={(t)  => { setShowDaySheet(false); router.push(`/task/${t.taskId}`);  }}
      />

      <AddSheet
        visible={showAddSheet}
        mode="event"
        prefillDate={addSheetDate}
        onClose={() => setShowAddSheet(false)}
        onSaved={() => {}}
      />

      <ChatSheet visible={showChatSheet} onClose={() => setShowChatSheet(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexWrap: 'wrap', gap: 8,
  },
  navBtn: { padding: 4 },
  navArrow: { fontSize: 24, fontWeight: '300' },
  titleArea: { flex: 1, paddingHorizontal: 4 },
  monthTitle: { fontSize: 16, fontWeight: '600' },
  viewSelector: { flexDirection: 'row', borderRadius: 20, overflow: 'hidden' },
  viewTab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  viewTabText: { fontSize: 13, fontWeight: '500' },
  chatBar: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, marginBottom: 8, marginTop: 4,
    borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chatPlaceholder: { flex: 1, fontSize: 15 },
  sendIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sendArrow: { color: '#fff', fontSize: 14, fontWeight: '700' },
  fab: { position: 'absolute', right: 16, bottom: 80 },
});
