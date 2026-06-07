// app/(tabs)/calendar.jsx
import React, { useState, useMemo, useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme, FAB, Menu, IconButton } from "react-native-paper";
import { useRouter } from "expo-router";
import dayjs from "dayjs";
import { useEventStore } from "../../store/eventStore";
import { useTaskStore } from "../../store/taskStore";
import MonthView from "../../components/calendar/MonthView";
import WeekView from "../../components/calendar/WeekView";
import TodayView from "../../components/calendar/TodayView";
import DaySheet from "../../components/sheets/DaySheet";
import AddSheet from "../../components/sheets/AddSheet";
import {
  CollapsedChatBar,
  CHAT_BAR_HEIGHT,
} from "../../components/sheets/CollapsedChatBar";
import { expandRepeatEvents } from "../../lib/repeatUtils";
import ChatSheet from "../../components/sheets/ChatSheet";

const VIEWS = ["Month", "Week", "Today"];

export default function CalendarScreen() {
  const theme = useTheme();
  const router = useRouter();
  const events = useEventStore((s) => s.events);
  const tasks = useTaskStore((s) => s.tasks);

  const [viewIndex, setViewIndex] = useState(0);
  const [currentDate, setCurrentDate] = useState(dayjs());

  const [daySheetDate, setDaySheetDate] = useState(null);
  const [showDaySheet, setShowDaySheet] = useState(false);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [addSheetDate, setAddSheetDate] = useState(null);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);

  const chatSheetRef = useRef(null);

  const expandedEvents = useMemo(
    () => expandRepeatEvents(events, currentDate),
    [events, currentDate],
  );

  const month = currentDate.month();
  const year = currentDate.year();

  function goBack() {
    if (viewIndex === 0) setCurrentDate((d) => d.subtract(1, "month"));
    else if (viewIndex === 1) setCurrentDate((d) => d.subtract(1, "week"));
    else setCurrentDate((d) => d.subtract(1, "day"));
  }
  function goForward() {
    if (viewIndex === 0) setCurrentDate((d) => d.add(1, "month"));
    else if (viewIndex === 1) setCurrentDate((d) => d.add(1, "week"));
    else setCurrentDate((d) => d.add(1, "day"));
  }
  function goToday() {
    setCurrentDate(dayjs());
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

  const weekStart = currentDate.startOf("week");

  const titleText = currentDate.format("YYYY, MMM").toUpperCase();

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      {/* AppBar */}
      <View style={styles.appBar}>
        {/* Left: nav arrows + title */}
        <View style={styles.navCluster}>
          <IconButton
            icon="chevron-left"
            size={22}
            onPress={goBack}
            iconColor={theme.colors.onSurface}
            style={styles.navBtn}
          />
          <Text style={[styles.monthTitle, { color: theme.colors.onSurface }]}>
            {titleText}
          </Text>
          <IconButton
            icon="chevron-right"
            size={22}
            onPress={goForward}
            iconColor={theme.colors.onSurface}
            style={styles.navBtn}
          />
        </View>

        {/* Right: Today button + view pill */}
        <View style={styles.rightCluster}>
          <TouchableOpacity
            onPress={goToday}
            style={[styles.todayBtn, { borderColor: theme.colors.outline }]}
          >
            <Text style={[styles.todayBtnText, { color: theme.colors.primary }]}>
              Today
            </Text>
          </TouchableOpacity>

          <Menu
            visible={viewMenuOpen}
            onDismiss={() => setViewMenuOpen(false)}
            contentStyle={[
              styles.menuSurface,
              { backgroundColor: theme.colors.surfaceVariant },
            ]}
            anchor={
              <TouchableOpacity
                onPress={() => setViewMenuOpen(true)}
                style={[
                  styles.viewPill,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <Text
                  style={[styles.viewPillText, { color: theme.colors.onSurface }]}
                >
                  {VIEWS[viewIndex]}
                </Text>
                <Text
                  style={[
                    styles.viewPillChevron,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  ▾
                </Text>
              </TouchableOpacity>
            }
          >
            {VIEWS.map((v, i) => (
              <Menu.Item
                key={v}
                title={v}
                leadingIcon={
                  i === viewIndex
                    ? "check"
                    : (props) => <View style={{ width: props.size }} />
                }
                onPress={() => {
                  setViewIndex(i);
                  setViewMenuOpen(false);
                }}
              />
            ))}
          </Menu>
        </View>
      </View>

      {/* Calendar fills remaining space — paddingBottom reserves space for chat bar */}
      <View style={{ flex: 1, paddingBottom: CHAT_BAR_HEIGHT }}>
        {viewIndex === 0 && (
          <MonthView
            year={year}
            month={month}
            events={expandedEvents}
            tasks={tasks}
            onDatePress={handleDatePress}
          />
        )}
        {viewIndex === 1 && (
          <WeekView
            weekStart={weekStart}
            events={expandedEvents}
            tasks={tasks}
            onEventPress={(e) => router.push(`/event/${e.eventId}`)}
            onTaskPress={(t) => router.push(`/task/${t.taskId}`)}
          />
        )}
        {viewIndex === 2 && (
          <TodayView
            date={currentDate}
            events={expandedEvents}
            tasks={tasks}
            onEventPress={(e) => router.push(`/event/${e.eventId}`)}
            onTaskPress={(t) => router.push(`/task/${t.taskId}`)}
          />
        )}
      </View>

      {/* Collapsed chat bar — absolute, sits flush above tab bar */}
      <CollapsedChatBar onPress={() => chatSheetRef.current?.open()} />

      {/* FAB sits above the collapsed chat bar */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        color="#fff"
        onPress={handleAddFromFAB}
      />

      <DaySheet
        visible={showDaySheet}
        date={daySheetDate}
        events={expandedEvents}
        tasks={tasks}
        onClose={() => setShowDaySheet(false)}
        onAddPress={handleAddFromDay}
        onEventPress={(e) => {
          setShowDaySheet(false);
          router.push(`/event/${e.eventId}`);
        }}
        onTaskPress={(t) => {
          setShowDaySheet(false);
          router.push(`/task/${t.taskId}`);
        }}
      />

      <AddSheet
        visible={showAddSheet}
        mode="event"
        prefillDate={addSheetDate}
        onClose={() => setShowAddSheet(false)}
        onSaved={() => {}}
      />

      {/* ChatSheet last — renders on top of everything in this screen's z-order */}
      <ChatSheet ref={chatSheetRef} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 6,
  },
  navCluster: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  navBtn: { margin: 0 },
  monthTitle: { fontSize: 18, fontWeight: "800", letterSpacing: 0.3 },
  rightCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingRight: 8,
  },
  todayBtn: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  todayBtnText: { fontSize: 13, fontWeight: "600" },
  viewPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  viewPillText: { fontSize: 14, fontWeight: "600" },
  viewPillChevron: { fontSize: 11, marginTop: 1 },
  menuSurface: { borderRadius: 16, paddingVertical: 4 },
  fab: {
    position: "absolute",
    right: 16,
    bottom: CHAT_BAR_HEIGHT + 16,
  },
});
