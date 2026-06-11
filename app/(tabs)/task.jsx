// app/(tabs)/task.jsx
import React, { useState, useMemo } from "react";
import { View, Text, SectionList, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme, FAB, Chip, Searchbar, Snackbar } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { useTaskStore } from "../../store/taskStore";
import TaskListItem from "../../components/tasks/TaskListItem";
import AddSheet from "../../components/sheets/AddSheet";
import ChatBottomSheet from "../../components/sheets/ChatBottomSheet";

const FILTERS = ["All", "To-Do", "Completed", "Overdue"];

export default function TaskScreen() {
  const theme = useTheme();
  const tasks = useTaskStore((s) => s.tasks);
  const errorMsg = useTaskStore((s) => s.errorMsg);
  const clearErrorMsg = useTaskStore((s) => s.clearErrorMsg);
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

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.pageTitle, { color: theme.colors.onSurface }]}>Task</Text>
        <TouchableOpacity
          onPress={toggleSearch}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialCommunityIcons
            name={searchVisible ? "close" : "magnify"}
            size={24}
            color={theme.colors.onSurface}
          />
        </TouchableOpacity>
      </View>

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
      <SectionList
        style={{ flex: 1 }}
        sections={grouped.map(({ label, tasks: groupTasks }) => ({
          title: label,
          data: groupTasks,
        }))}
        keyExtractor={(task) => task.taskId}
        renderItem={({ item }) => <TaskListItem task={item} />}
        renderSectionHeader={({ section }) => (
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
                    section.title === "Overdue"
                      ? theme.colors.error
                      : theme.colors.onSurfaceVariant,
                },
              ]}
            >
              {section.title}
            </Text>
            <Text
              style={[styles.sectionCount, { color: theme.colors.onSurfaceVariant }]}
            >
              {section.data.length}
            </Text>
          </View>
        )}
        ListEmptyComponent={<EmptyState theme={theme} />}
        ListFooterComponent={<View style={{ height: 100 }} />}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
      />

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

      <Snackbar
        visible={!!errorMsg}
        onDismiss={clearErrorMsg}
        duration={3500}
      >
        {errorMsg}
      </Snackbar>

      {/* Persistent chat sheet — always visible at snap 0 (input bar only) */}
      <ChatBottomSheet />
    </SafeAreaView>
  );
}

function EmptyState({ theme }) {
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  pageTitle: { fontSize: 28, fontWeight: "800" },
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
  fab: { position: "absolute", right: 16, bottom: 88 }, // 72dp sheet peek + 16dp gap
});
