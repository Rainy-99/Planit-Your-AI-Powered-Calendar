// app/(tabs)/task.jsx
import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme, FAB, Chip, Searchbar, Appbar } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { useTaskStore } from "../../store/taskStore";
import TaskListItem from "../../components/tasks/TaskListItem";
import AddSheet from "../../components/sheets/AddSheet";
import ChatSheet from "../../components/sheets/ChatSheet";

const FILTERS = ["All", "To-Do", "Completed", "Overdue"];

export default function TaskScreen() {
  const theme = useTheme();
  const tasks = useTaskStore((s) => s.tasks);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [searchVisible, setSearchVisible] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  function toggleSearch() {
    if (searchVisible) setSearch("");
    setSearchVisible((v) => !v);
  }

  const filtered = useMemo(() => {
    const now = dayjs();
    let list = tasks;

    if (search)
      list = list.filter((t) =>
        t.title.toLowerCase().includes(search.toLowerCase()),
      );

    switch (filter) {
      case "To-Do":
        list = list.filter((t) => !t.isCompleted);
        break;
      case "Completed":
        list = list.filter((t) => t.isCompleted);
        break;
      case "Overdue":
        list = list.filter(
          (t) => !t.isCompleted && dayjs(t.deadline).isBefore(now),
        );
        break;
    }
    return list;
  }, [tasks, filter, search]);

  const grouped = useMemo(() => {
    const now = dayjs();
    const today = now.startOf("day");
    const tmrw = today.add(1, "day");

    const groups = {};

    for (const task of filtered) {
      const dl = dayjs(task.deadline);
      let label;
      if (task.isCompleted) {
        label = "Completed";
      } else if (dl.isBefore(today)) {
        label = "Overdue";
      } else if (dl.isSame(today, "day")) {
        label = "Today";
      } else if (dl.isSame(tmrw, "day")) {
        label = "Tomorrow";
      } else {
        label = dl.format("MMM D");
      }
      if (!groups[label]) groups[label] = [];
      groups[label].push(task);
    }

    const ORDER = ["Overdue", "Today", "Tomorrow"];
    const sortedKeys = Object.keys(groups).sort((a, b) => {
      const ai = ORDER.indexOf(a);
      const bi = ORDER.indexOf(b);
      if (a === "Completed") return 1;
      if (b === "Completed") return -1;
      if (ai !== -1 && bi !== -1) return ai - bi;
      if (ai !== -1) return -1;
      if (bi !== -1) return 1;
      return dayjs(a, "MMM D").diff(dayjs(b, "MMM D"));
    });

    return sortedKeys.map((key) => ({
      label: key,
      tasks: groups[key].sort((a, b) => {
        if (key === "Completed")
          return dayjs(b.completedAt).diff(dayjs(a.completedAt));
        return dayjs(a.deadline).diff(dayjs(b.deadline));
      }),
    }));
  }, [filtered]);

  const isEmpty = grouped.length === 0;

  // chatSheetRef lets the empty-state button open the sheet
  const chatSheetRef = React.useRef(null);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      {/* AppBar — title left-aligned per MD3 TopAppBar */}
      <Appbar.Header
        statusBarHeight={0}
        style={{ backgroundColor: theme.colors.background }}
        elevation={0}
      >
        <Appbar.Content
          title="Task"
          titleStyle={[
            styles.appBarTitle,
            { color: theme.colors.onSurface, textAlign: "left" },
          ]}
        />
        <Appbar.Action
          icon={searchVisible ? "close" : "magnify"}
          onPress={toggleSearch}
          iconColor={theme.colors.onSurface}
        />
      </Appbar.Header>

      {/* Search bar */}
      {searchVisible && (
        <Searchbar
          placeholder="Search tasks..."
          value={search}
          onChangeText={setSearch}
          autoFocus
          style={[
            styles.searchbar,
            { backgroundColor: theme.colors.surfaceVariant },
          ]}
          inputStyle={{ fontSize: 14 }}
          elevation={0}
        />
      )}

      {/* Filter chips — 16dp horizontal padding, aligned with page content */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsContent}
      >
        {FILTERS.map((f) => {
          const isSelected = filter === f;
          return (
            <Chip
              key={f}
              selected={isSelected}
              onPress={() => setFilter(f)}
              mode="flat"
              showSelectedCheck
              selectedColor={theme.colors.onPrimaryContainer}
              style={[
                styles.chip,
                isSelected
                  ? { backgroundColor: theme.colors.primaryContainer }
                  : {
                      backgroundColor: theme.colors.surfaceVariant,
                      borderWidth: 1,
                      borderColor: theme.colors.outline,
                    },
              ]}
              textStyle={
                isSelected
                  ? { color: theme.colors.onPrimaryContainer, fontSize: 13 }
                  : { color: theme.colors.onSurfaceVariant, fontSize: 13 }
              }
            >
              {f}
            </Chip>
          );
        })}
      </ScrollView>

      {/* Task list */}
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {isEmpty ? (
          <EmptyState
            theme={theme}
            onOpenChat={() => chatSheetRef.current?.open()}
          />
        ) : (
          grouped.map(({ label, tasks: groupTasks }) => (
            <View key={label}>
              <View
                style={[
                  styles.sectionHeader,
                  { borderBottomColor: theme.colors.outline },
                ]}
              >
                <Text
                  style={[
                    styles.sectionLabel,
                    {
                      color:
                        label === "Overdue"
                          ? theme.colors.error
                          : theme.colors.onSurfaceVariant,
                    },
                  ]}
                >
                  {label}
                </Text>
                <Text
                  style={[
                    styles.sectionCount,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  {groupTasks.length}
                </Text>
              </View>
              {groupTasks.map((task) => (
                <TaskListItem key={task.taskId} task={task} />
              ))}
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        color="#fff"
        onPress={() => setShowAdd(true)}
      />

      <AddSheet
        visible={showAdd}
        mode="task"
        onClose={() => setShowAdd(false)}
      />

      {/* ChatSheet last — renders on top of everything in this screen's z-order */}
      <ChatSheet ref={chatSheetRef} />
    </SafeAreaView>
  );
}

function EmptyState({ theme, onOpenChat }) {
  return (
    <View style={styles.emptyState}>
      <MaterialCommunityIcons
        name="check-circle-outline"
        size={64}
        color={theme.colors.onSurfaceVariant}
      />
      <Text
        style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}
      >
        No tasks yet. Tap + to add one!
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appBarTitle: { fontWeight: "700", fontSize: 22 },
  searchbar: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 0,
  },
  chipsScroll: { flexGrow: 0, flexShrink: 0, marginBottom: 8 },
  chipsContent: { paddingHorizontal: 16, gap: 8, alignItems: "center" },
  chip: { borderRadius: 20 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  sectionCount: { fontSize: 13 },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 14, textAlign: "center", paddingHorizontal: 32 },
  emptySubtext: {
    fontSize: 12,
    textAlign: "center",
    paddingHorizontal: 32,
    opacity: 0.6,
  },
  fab: { position: "absolute", right: 16, bottom: 92 },
});
