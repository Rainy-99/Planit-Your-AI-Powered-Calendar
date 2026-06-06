// app/(tabs)/task.jsx
import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
} from 'react-native';
import { useTheme, FAB, Chip, Searchbar } from 'react-native-paper';
import dayjs from 'dayjs';
import { useTaskStore } from '../../store/taskStore';
import TaskListItem from '../../components/tasks/TaskListItem';
import AddSheet from '../../components/sheets/AddSheet';
import ChatSheet from '../../components/sheets/ChatSheet';

const FILTERS = ['All', 'To-Do', 'Completed', 'Overdue'];

export default function TaskScreen() {
  const theme = useTheme();
  const tasks = useTaskStore((s) => s.tasks);
  const [filter, setFilter]   = useState('All');
  const [search, setSearch]   = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showChat, setShowChat] = useState(false);

  const filtered = useMemo(() => {
    const now = dayjs();
    let list = tasks;

    if (search) list = list.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));

    switch (filter) {
      case 'To-Do':     list = list.filter((t) => !t.isCompleted); break;
      case 'Completed': list = list.filter((t) =>  t.isCompleted); break;
      case 'Overdue':   list = list.filter((t) => !t.isCompleted && dayjs(t.deadline).isBefore(now)); break;
    }
    return list;
  }, [tasks, filter, search]);

  // Group tasks
  const grouped = useMemo(() => {
    const now   = dayjs();
    const today = now.startOf('day');
    const tmrw  = today.add(1, 'day');

    const groups = {};

    for (const task of filtered) {
      const dl = dayjs(task.deadline);
      let label;
      if (task.isCompleted) {
        label = 'Completed';
      } else if (dl.isBefore(today)) {
        label = 'Overdue';
      } else if (dl.isSame(today, 'day')) {
        label = 'Today';
      } else if (dl.isSame(tmrw, 'day')) {
        label = 'Tomorrow';
      } else {
        label = dl.format('MMM D');
      }
      if (!groups[label]) groups[label] = [];
      groups[label].push(task);
    }

    // Sort within groups
    const ORDER = ['Overdue', 'Today', 'Tomorrow'];
    const sortedKeys = Object.keys(groups).sort((a, b) => {
      const ai = ORDER.indexOf(a);
      const bi = ORDER.indexOf(b);
      if (a === 'Completed') return 1;
      if (b === 'Completed') return -1;
      if (ai !== -1 && bi !== -1) return ai - bi;
      if (ai !== -1) return -1;
      if (bi !== -1) return  1;
      return dayjs(a, 'MMM D').diff(dayjs(b, 'MMM D'));
    });

    return sortedKeys.map((key) => ({
      label: key,
      tasks: groups[key].sort((a, b) => {
        if (key === 'Completed') return dayjs(b.completedAt).diff(dayjs(a.completedAt));
        return dayjs(a.deadline).diff(dayjs(b.deadline));
      }),
    }));
  }, [filtered]);

  const isEmpty = grouped.length === 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* AppBar */}
      <View style={[styles.appBar, { borderBottomColor: theme.colors.outline }]}>
        <Text style={[styles.title, { color: theme.colors.onSurface }]}>Task</Text>
      </View>

      {/* Search */}
      <Searchbar
        placeholder="Search tasks..."
        value={search}
        onChangeText={setSearch}
        style={[styles.searchbar, { backgroundColor: theme.colors.surfaceVariant }]}
        inputStyle={{ fontSize: 14 }}
        elevation={0}
      />

      {/* Filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => (
          <Chip
            key={f}
            selected={filter === f}
            onPress={() => setFilter(f)}
            style={styles.chip}
            selectedColor={theme.colors.primary}
            compact
          >
            {f}
          </Chip>
        ))}
      </ScrollView>

      {/* Task list */}
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {isEmpty ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
              No tasks yet. Tap + to add one!
            </Text>
          </View>
        ) : (
          grouped.map(({ label, tasks: groupTasks }) => (
            <View key={label}>
              <View style={[styles.sectionHeader, { borderBottomColor: theme.colors.outline }]}>
                <Text style={[styles.sectionLabel, {
                  color: label === 'Overdue' ? theme.colors.error : theme.colors.onSurfaceVariant,
                }]}>
                  {label}
                </Text>
                <Text style={[styles.sectionCount, { color: theme.colors.onSurfaceVariant }]}>
                  {groupTasks.length}
                </Text>
              </View>
              {groupTasks.map((task) => <TaskListItem key={task.taskId} task={task} />)}
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom chat bar */}
      <View style={[styles.chatBarWrap, { borderTopColor: theme.colors.outline }]}>
        <View
          style={[styles.chatBar, { backgroundColor: theme.colors.surfaceVariant }]}
          onTouchEnd={() => setShowChat(true)}
        >
          <Text style={[styles.chatPlaceholder, { color: theme.colors.onSurfaceVariant }]}>Chat to Agent</Text>
          <View style={[styles.sendIcon, { backgroundColor: theme.colors.primary }]}>
            <Text style={styles.sendArrow}>↑</Text>
          </View>
        </View>
      </View>

      {/* FAB */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        color="#fff"
        onPress={() => setShowAdd(true)}
      />

      <AddSheet visible={showAdd} mode="task" onClose={() => setShowAdd(false)} />
      <ChatSheet visible={showChat} onClose={() => setShowChat(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appBar: { paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 22, fontWeight: '700' },
  searchbar: { marginHorizontal: 16, marginVertical: 8, borderRadius: 12, elevation: 0 },
  chips: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  chip: { borderRadius: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  sectionLabel: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionCount: { fontSize: 13 },
  emptyState: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 15 },
  chatBarWrap: { borderTopWidth: StyleSheet.hairlineWidth, padding: 8, paddingBottom: 4 },
  chatBar: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10 },
  chatPlaceholder: { flex: 1, fontSize: 15 },
  sendIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sendArrow: { color: '#fff', fontSize: 14, fontWeight: '700' },
  fab: { position: 'absolute', right: 16, bottom: 80 },
});
