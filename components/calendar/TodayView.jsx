// components/calendar/TodayView.jsx
import React, { useRef, useMemo } from "react";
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

const HOUR_HEIGHT = 64;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function TodayView({
  date,
  events,
  tasks,
  onEventPress,
  onTaskPress,
}) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const scrollRef = useRef(null);
  const now = dayjs();
  const viewDate = date ? dayjs(date) : now;
  const modeKey = darkMode ? "dark" : "light";
  const scrollTarget = Math.max(0, HOUR_HEIGHT * (now.hour() - 1));

  const allDayEvents = useMemo(
    () => events.filter((e) => dayjs(e.startTime).isSame(viewDate, "day") && e.isAllDay),
    [events, viewDate],
  );
  const todayEvents = useMemo(
    () => events.filter((e) => dayjs(e.startTime).isSame(viewDate, "day") && !e.isAllDay),
    [events, viewDate],
  );
  const todayTasks = useMemo(
    () => tasks.filter((t) => dayjs(t.deadline).isSame(viewDate, "day")),
    [tasks, viewDate],
  );
  const isActualToday = viewDate.isSame(now, "day");

  const nowTop = (now.hour() + now.minute() / 60) * HOUR_HEIGHT;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Day header */}
      <View
        style={[styles.header, { borderBottomColor: theme.colors.outline }]}
      >
        <Text style={[styles.headerDate, { color: theme.colors.primary }]}>
          {viewDate.format("ddd, MMM D")}
        </Text>
      </View>

      {/* All-day events — sticky above the time axis */}
      {allDayEvents.length > 0 && (
        <View
          style={[
            styles.allDaySection,
            { borderBottomColor: theme.colors.outline },
          ]}
        >
          <Text
            style={[
              styles.allDayLabel,
              { color: theme.colors.onSurfaceVariant },
            ]}
          >
            All-day
          </Text>
          <View style={styles.allDayList}>
            {allDayEvents.map((evt) => {
              const col = EventColors[evt.color]?.[modeKey];
              return (
                <TouchableOpacity
                  key={evt.eventId}
                  onPress={() => onEventPress(evt)}
                  style={[
                    styles.allDayChip,
                    {
                      backgroundColor: col?.bg || theme.colors.primaryContainer,
                      borderLeftColor: col?.primary || theme.colors.primary,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.allDayChipText,
                      { color: col?.primary || theme.colors.primary },
                    ]}
                  >
                    {evt.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        onLayout={() => {
          scrollRef.current?.scrollTo({ y: scrollTarget, animated: false });
        }}
      >
        <View style={styles.gridContainer}>
          {/* Time gutter */}
          <View style={styles.timeGutter}>
            {HOURS.map((h) => (
              <View key={h} style={[styles.hourSlot, { height: HOUR_HEIGHT }]}>
                {h > 0 && (
                  <Text
                    style={[
                      styles.hourLabel,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                  >
                    {dayjs().hour(h).minute(0).format("h A")}
                  </Text>
                )}
              </View>
            ))}
          </View>

          {/* Content column */}
          <View
            style={[
              styles.contentCol,
              { borderLeftColor: theme.colors.outline },
            ]}
          >
            {HOURS.map((h) => (
              <View
                key={h}
                style={[
                  styles.hourLine,
                  { height: HOUR_HEIGHT, borderTopColor: theme.colors.outline },
                ]}
              />
            ))}

            {/* Current time indicator — only on actual today */}
            {isActualToday && (
              <>
                <View
                  style={[
                    styles.nowLine,
                    { top: nowTop, backgroundColor: theme.colors.primary },
                  ]}
                />
                <View
                  style={[
                    styles.nowDot,
                    { top: nowTop - 4, backgroundColor: theme.colors.primary },
                  ]}
                />
              </>
            )}

            {/* Events */}
            {todayEvents.map((evt) => {
              const start = dayjs(evt.startTime);
              const end = dayjs(evt.endTime);
              const top = (start.hour() + start.minute() / 60) * HOUR_HEIGHT;
              const minHeight = Math.max(
                (end.diff(start, "minute") / 60) * HOUR_HEIGHT,
                44,
              );
              const color = EventColors[evt.color]?.[modeKey];
              return (
                <TouchableOpacity
                  key={evt.eventId}
                  onPress={() => onEventPress(evt)}
                  style={[
                    styles.eventBlock,
                    {
                      top,
                      minHeight,
                      backgroundColor:
                        color?.bg || theme.colors.primaryContainer,
                      borderLeftColor: color?.primary || theme.colors.primary,
                    },
                  ]}
                >
                  <Text style={[styles.eventTitle, { color: color?.primary }]}>
                    {evt.title}
                  </Text>
                  <Text style={[styles.eventTime, { color: color?.primary }]}>
                    {start.format("h:mm")}–{end.format("h:mm A")}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* Tasks */}
            {todayTasks.map((task) => {
              const dl = dayjs(task.deadline);
              const top = (dl.hour() + dl.minute() / 60) * HOUR_HEIGHT;
              return (
                <TouchableOpacity
                  key={task.taskId}
                  onPress={() => onTaskPress(task)}
                  style={[styles.taskBlock, { top }]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.taskText,
                      task.isCompleted
                        ? {
                            color: Semantic.taskCompletedLight,
                            textDecorationLine: "line-through",
                          }
                        : { color: "#F5A623" },
                    ]}
                  >
                    {task.isCompleted ? "" : "☐ "}
                    {task.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  headerDate: { fontSize: 22, fontWeight: "700" },
  allDaySection: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  allDayLabel: {
    fontSize: 11,
    fontWeight: "600",
    width: 44,
    paddingTop: 3,
    textAlign: "right",
  },
  allDayList: { flex: 1, gap: 4 },
  allDayChip: {
    borderLeftWidth: 3,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  allDayChipText: { fontSize: 13, fontWeight: "500" },
  gridContainer: { flexDirection: "row" },
  timeGutter: { width: 56 },
  hourSlot: {
    justifyContent: "flex-start",
    paddingTop: 4,
    paddingRight: 6,
    alignItems: "flex-end",
  },
  hourLabel: { fontSize: 11 },
  contentCol: {
    flex: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    position: "relative",
  },
  hourLine: { borderTopWidth: StyleSheet.hairlineWidth },
  nowLine: { position: "absolute", left: 0, right: 0, height: 2, zIndex: 10 },
  nowDot: {
    position: "absolute",
    left: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    zIndex: 11,
  },
  eventBlock: {
    position: "absolute",
    left: 4,
    right: 4,
    borderLeftWidth: 4,
    borderRadius: 6,
    padding: 6,
  },
  eventTitle: { fontSize: 14, fontWeight: "600", flexWrap: "wrap" },
  eventTime: { fontSize: 12, flexWrap: "wrap" },
  taskBlock: { position: "absolute", left: 4, right: 4, paddingVertical: 3 },
  taskText: { fontSize: 14 },
});
