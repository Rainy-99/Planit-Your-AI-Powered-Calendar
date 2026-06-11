// components/sheets/DaySheet.jsx
import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Modal, Pressable,
} from 'react-native';
import { useTheme, IconButton } from 'react-native-paper';
import dayjs from 'dayjs';
import { Semantic } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';
import { useTaskStore } from '../../store/taskStore';
import SwipeableRow from '../common/SwipeableRow';
import DeleteActionSheet from '../common/DeleteActionSheet';
import EventItem from '../common/EventItem';
import AddSheet from './AddSheet';

export default function DaySheet({ visible, date, events, tasks, onClose, onAddPress, onEventPress, onTaskPress }) {
  const theme    = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);

  const { deleteTask } = useTaskStore();

  const [taskToDelete, setTaskToDelete] = useState(null);
  const [editEvent,    setEditEvent]    = useState(null);

  if (!date) return null;

  const dateStr  = date.format('YYYY-MM-DD');
  const dayEvents = events.filter((e) => dayjs(e.startTime).format('YYYY-MM-DD') === dateStr);
  const dayTasks  = tasks.filter((t)  => dayjs(t.deadline).format('YYYY-MM-DD')  === dateStr);
  const hasItems  = dayEvents.length > 0 || dayTasks.length > 0;

  async function handleDeleteTask() {
    if (!taskToDelete) return;
    await deleteTask(taskToDelete.taskId);
    setTaskToDelete(null);
  }

  return (
    <>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
          <View style={[styles.handle, { backgroundColor: theme.colors.onSurfaceVariant }]} />

          <View style={styles.header}>
            <Text style={[styles.headerDate, { color: theme.colors.onSurface }]}>
              {date.format('ddd, MMM D')}
            </Text>
            <IconButton
              icon="plus"
              size={22}
              iconColor={theme.colors.primary}
              onPress={onAddPress}
              style={styles.addBtn}
            />
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {!hasItems && (
              <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
                No Schedule
              </Text>
            )}

            {/* Events — EventItem owns its own delete sheet and delete store calls */}
            {dayEvents.map((evt) => (
              <EventItem
                key={evt.eventId}
                event={evt}
                onEdit={setEditEvent}
                onPress={onEventPress}
                style={styles.row}
              />
            ))}

            {/* Tasks */}
            {dayTasks.map((task) => (
              <SwipeableRow
                key={task.taskId}
                onSwipeLeft={() => setTaskToDelete(task)}
                swipeLeftColor={theme.colors.error}
                style={styles.row}
              >
                <TouchableOpacity
                  style={[styles.item, {
                    backgroundColor: theme.colors.surfaceVariant,
                    borderLeftColor: task?.isCompleted
                      ? Semantic.taskCompletedLight
                      : Semantic.taskIncompleteLight,
                  }]}
                  onPress={() => onTaskPress(task)}
                >
                  <Text style={[
                    styles.itemTitle,
                    task?.isCompleted
                      ? { color: Semantic.taskCompletedLight, textDecorationLine: 'line-through' }
                      : { color: Semantic.taskIncompleteLight },
                  ]}>
                    {task?.isCompleted ? '' : '☐ '}{task?.title}
                  </Text>
                  <Text style={[styles.itemSub, { color: theme.colors.onSurfaceVariant }]}>
                    Due {task?.deadline ? dayjs(task.deadline).format('h:mm A') : ''}
                  </Text>
                </TouchableOpacity>
              </SwipeableRow>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Task delete sheet */}
      <DeleteActionSheet
        visible={!!taskToDelete}
        isRepeat={false}
        onDeleteSingle={handleDeleteTask}
        onCancel={() => setTaskToDelete(null)}
      />

      {/* Edit sheets */}
      <AddSheet
        visible={!!editEvent}
        mode="event"
        prefillData={editEvent}
        onClose={() => setEditEvent(null)}
        onSaved={() => setEditEvent(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)' },
  sheet: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingTop: 12, paddingBottom: 32,
    maxHeight: '60%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 8 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 8,
  },
  headerDate: { fontSize: 17, fontWeight: '600' },
  addBtn: { margin: 0 },
  list: { paddingHorizontal: 16 },
  emptyText: { textAlign: 'center', paddingVertical: 24, fontSize: 14 },
  row: { marginBottom: 8 },
  item: { borderLeftWidth: 4, borderRadius: 8, padding: 12 },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  itemSub: { fontSize: 12, marginTop: 2 },
});
