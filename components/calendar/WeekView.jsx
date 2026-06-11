// components/calendar/WeekView.jsx
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useTheme } from "react-native-paper";
import dayjs from "dayjs";
import { EventColors, Semantic } from "../../constants/colors";
import { useSettingsStore } from "../../store/settingsStore";

const DAYS = 7;

export default function WeekView({
  weekStart,
  events,
  tasks,
  onEventPress,
  onTaskPress,
}) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const today = dayjs();
  const modeKey = darkMode ? "dark" : "light";
  const [containerHeight, setContainerHeight] = useState(0);

  const days = useMemo(
    () =>
      Array.from({ length: DAYS }, (_, i) => dayjs(weekStart).add(i, "day")),
    [weekStart],
  );

  const rowHeight =
    containerHeight > 0 ? Math.floor(containerHeight / DAYS) : 56;
  const ITEM_HEIGHT_EST = 40;
  const maxVisibleItems = Math.max(
    1,
    Math.floor((rowHeight - 16) / ITEM_HEIGHT_EST),
  );

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const e of events) {
      const key = dayjs(e.startTime).format("YYYY-MM-DD");
      (map[key] ??= []).push(e);
    }
    return map;
  }, [events]);

  const tasksByDate = useMemo(() => {
    const map = {};
    for (const t of tasks) {
      const key = dayjs(t.deadline).format("YYYY-MM-DD");
      (map[key] ??= []).push(t);
    }
    return map;
  }, [tasks]);

  return (
    <View
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      onLayout={(e) => setContainerHeight(e.nativeEvent.layout.height)}
    >
      <ScrollView scrollEnabled={false} showsVerticalScrollIndicator={false}>
        {days.map((day, di) => {
          const dayStr = day.format("YYYY-MM-DD");
          const dayEvents = eventsByDate[dayStr] ?? [];
          const dayTasks = tasksByDate[dayStr] ?? [];
          const isToday = day.isSame(today, "day");
          const hasItems = dayEvents.length > 0 || dayTasks.length > 0;
          const allItems = dayEvents.length + dayTasks.length;
          const overflowCount = Math.max(0, allItems - maxVisibleItems);
          const visibleEventCount = Math.min(dayEvents.length, maxVisibleItems);
          const visibleTaskCount = Math.min(
            dayTasks.length,
            Math.max(0, maxVisibleItems - visibleEventCount),
          );

          return (
            <View
              key={di}
              style={[
                styles.dayRow,
                {
                  borderBottomColor: theme.colors.outline,
                  height: rowHeight,
                  minHeight: rowHeight,
                },
              ]}
            >
              {/* Left: date circle + day name */}
              <View style={styles.dateCol}>
                <View
                  style={[
                    styles.dateCircle,
                    isToday && {
                      backgroundColor: darkMode
                        ? Semantic.todayDark
                        : Semantic.todayLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dateNum,
                      { color: isToday ? "#fff" : theme.colors.onSurface },
                      isToday && { fontWeight: "700" },
                    ]}
                  >
                    {day.date()}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.dayName,
                    {
                      color: isToday
                        ? theme.colors.primary
                        : theme.colors.onSurfaceVariant,
                    },
                  ]}
                >
                  {day.format("ddd").toUpperCase()}
                </Text>
              </View>

              {/* Right: events and tasks */}
              <View style={styles.itemsCol}>
                {!hasItems && (
                  <Text
                    style={[
                      styles.noSchedule,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                  >
                    No Schedule
                  </Text>
                )}

                {dayEvents.slice(0, visibleEventCount).map((evt) => {
                  const col = EventColors[evt.color]?.[modeKey];
                  const start = dayjs(evt.startTime);
                  return (
                    <TouchableOpacity
                      key={evt.eventId}
                      onPress={() => onEventPress(evt)}
                      style={[
                        styles.eventBlock,
                        {
                          backgroundColor:
                            col?.bg || theme.colors.primaryContainer,
                          borderLeftColor: col?.primary || theme.colors.primary,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.eventTitle,
                          { color: col?.primary || theme.colors.primary },
                        ]}
                      >
                        {evt.title}
                      </Text>
                      <Text
                        style={[
                          styles.eventTime,
                          { color: col?.primary || theme.colors.primary },
                        ]}
                      >
                        {start.format("h:mm A")}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {dayTasks.slice(0, visibleTaskCount).map((task) => {
                  const dl = dayjs(task.deadline);
                  const taskColor = task.isCompleted
                    ? Semantic.taskCompletedLight
                    : Semantic.taskIncompleteLight;
                  const taskBg = task.isCompleted
                    ? Semantic.taskCompletedBg
                    : Semantic.taskIncompleteBg;
                  return (
                    <TouchableOpacity
                      key={task.taskId}
                      onPress={() => onTaskPress(task)}
                      style={[
                        styles.taskBlock,
                        { backgroundColor: taskBg, borderLeftColor: taskColor },
                      ]}
                    >
                      <Text
                        style={[
                          styles.taskTitle,
                          {
                            color: taskColor,
                            textDecorationLine: task.isCompleted
                              ? "line-through"
                              : "none",
                          },
                        ]}
                      >
                        {task.title}
                      </Text>
                      <Text style={[styles.taskTime, { color: taskColor }]}>
                        {dl.format("h:mm A")}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {overflowCount > 0 && (
                  <Text
                    style={[
                      styles.overflowText,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                  >
                    +{overflowCount}
                  </Text>
                )}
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
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
    overflow: "hidden",
  },
  dateCol: { width: 44, alignItems: "center", paddingTop: 2 },
  dateCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  dateNum: { fontSize: 16, fontWeight: "500" },
  dayName: { fontSize: 11, fontWeight: "600" },
  itemsCol: { flex: 1, gap: 6, justifyContent: "flex-start" },
  noSchedule: { fontSize: 12 },
  eventBlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  eventTitle: { fontSize: 14, fontWeight: "600", flex: 1, flexWrap: "wrap" },
  eventTime: { fontSize: 12, flexWrap: "wrap" },
  taskBlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  taskTitle: { fontSize: 14, fontWeight: "500", flex: 1, flexWrap: "wrap" },
  taskTime: { fontSize: 12, flexWrap: "wrap" },
  overflowText: { fontSize: 11, fontWeight: "600" },
});
