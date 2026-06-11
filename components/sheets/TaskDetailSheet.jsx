// components/sheets/TaskDetailSheet.jsx
// Global bottom sheet for task details.
// Triggered via useDetailSheetStore().openTask(taskId).
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Modal, Pressable, TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withSequence, interpolateColor,
} from 'react-native-reanimated';
import {
  useTheme, IconButton, Button, Dialog, Portal, Paragraph,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { useTaskStore } from '../../store/taskStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useDetailSheetStore } from '../../store/detailSheetStore';
import { Semantic } from '../../constants/colors';
import AddSheet from './AddSheet';

export default function TaskDetailSheet() {
  const theme   = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);

  const { task: sheetState, closeTask } = useDetailSheetStore();
  const { visible, taskId }             = sheetState;

  const { tasks, toggleComplete, deleteTask } = useTaskStore();
  const task = tasks.find((t) => t.taskId === taskId);

  const [showDelete, setShowDelete] = useState(false);
  const [showEdit, setShowEdit]     = useState(false);

  // Reset local state when the sheet closes
  useEffect(() => {
    if (!visible) setShowEdit(false);
  }, [visible]);

  // ── Reanimated shared values (always declared — hooks rules) ───────────────
  const checkboxScale  = useSharedValue(1);
  const strikeProgress = useSharedValue(0);
  const bgProgress     = useSharedValue(0);

  // Capture primitives for worklets
  const surfaceColor        = theme.colors.surface;
  const surfaceVariantColor = theme.colors.surfaceVariant;
  const onSurfaceColor      = theme.colors.onSurface;
  const completedColor      = darkMode ? Semantic.taskCompletedDark : Semantic.taskCompletedLight;

  // Reset animation state whenever the sheet opens / switches tasks
  useEffect(() => {
    if (!visible || !task) return;
    strikeProgress.value = task.isCompleted ? 1 : 0;
    bgProgress.value     = task.isCompleted ? 1 : 0;
    checkboxScale.value  = 1;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, visible]);

  // ── Animation styles ───────────────────────────────────────────────────────

  const checkboxStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkboxScale.value }],
  }));

  const completionCardStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      bgProgress.value, [0, 1], [surfaceColor, surfaceVariantColor],
    ),
  }));

  const titleStyle = useAnimatedStyle(() => ({
    color: interpolateColor(bgProgress.value, [0, 1], [onSurfaceColor, completedColor]),
  }));

  const strikeStyle = useAnimatedStyle(() => ({
    width: `${strikeProgress.value * 100}%`,
  }));

  // ── Handlers ───────────────────────────────────────────────────────────────

  async function handleCheck() {
    if (!task) return;
    checkboxScale.value = withSequence(
      withTiming(0.8, { duration: 80 }),
      withTiming(1.0, { duration: 120 }),
    );
    if (!task.isCompleted) {
      strikeProgress.value = withTiming(1, { duration: 300 });
      bgProgress.value     = withTiming(1, { duration: 300 });
    } else {
      strikeProgress.value = withTiming(0, { duration: 200 });
      bgProgress.value     = withTiming(0, { duration: 200 });
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
    await toggleComplete(task.taskId);
  }

  async function handleDelete() {
    if (!task) return;
    await deleteTask(task.taskId);
    setShowDelete(false);
    closeTask();
  }

  // ── Derived display values (safe to compute after all hooks) ───────────────

  const isOverdue  = !!(task && !task.isCompleted && dayjs(task.deadline).isBefore(dayjs()));
  const overdueDays = task ? dayjs().diff(dayjs(task.deadline), 'day') : 0;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {visible && (
        <Modal
          visible={!showEdit}
          transparent
          animationType="slide"
          onRequestClose={closeTask}
        >
          <Portal.Host>
          <Pressable style={styles.backdrop} onPress={closeTask} />
          <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
            {/* Handle pill */}
            <View style={[styles.handle, { backgroundColor: theme.colors.onSurfaceVariant }]} />

            {/* Header */}
            <View style={styles.header}>
              <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
                Task Detail
              </Text>
              <View style={styles.headerActions}>
                {task && (
                  <IconButton
                    icon="pencil"
                    size={20}
                    iconColor={theme.colors.primary}
                    onPress={() => setShowEdit(true)}
                    style={styles.actionBtn}
                  />
                )}
                <IconButton
                  icon="close"
                  size={20}
                  iconColor={theme.colors.onSurfaceVariant}
                  onPress={closeTask}
                  style={styles.actionBtn}
                />
              </View>
            </View>

            {!task ? (
              <Text style={[styles.notFound, { color: theme.colors.onSurfaceVariant }]}>
                Task not found.
              </Text>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.body}
              >
                {/* ── Completion card ───────────────────────────────────────── */}
                <Animated.View
                  style={[
                    styles.completionCard,
                    completionCardStyle,
                    { borderColor: theme.colors.outline },
                  ]}
                >
                  <TouchableOpacity onPress={handleCheck} style={styles.checkboxHitArea}>
                    <Animated.View
                      style={[
                        styles.checkbox,
                        checkboxStyle,
                        task.isCompleted
                          ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                          : { backgroundColor: 'transparent', borderColor: theme.colors.onSurfaceVariant },
                      ]}
                    >
                      {task.isCompleted && (
                        <MaterialCommunityIcons name="check" size={14} color="#fff" />
                      )}
                    </Animated.View>
                  </TouchableOpacity>

                  <View style={styles.titleWrapper}>
                    <Animated.Text style={[styles.taskTitle, titleStyle]}>
                      {task.title}
                    </Animated.Text>
                    <Animated.View
                      style={[
                        styles.strikeOverlay,
                        { backgroundColor: completedColor },
                        strikeStyle,
                      ]}
                    />
                  </View>
                </Animated.View>

                {/* Overdue badge */}
                {isOverdue && (
                  <View
                    style={[styles.overdueBadge, { backgroundColor: theme.colors.errorContainer }]}
                  >
                    <Text style={[styles.overdueBadgeText, { color: theme.colors.error }]}>
                      Overdue
                      {overdueDays > 0
                        ? ` ${overdueDays} day${overdueDays > 1 ? 's' : ''}`
                        : ''}
                    </Text>
                  </View>
                )}

                <View style={[styles.divider, { backgroundColor: theme.colors.outline }]} />

                {/* ── Detail rows ────────────────────────────────────────────── */}
                <DetailRow
                  label="Deadline"
                  value={dayjs(task.deadline).format('ddd, MMM D, YYYY · h:mm A')}
                  theme={theme}
                  isOverdue={isOverdue}
                />
                <DetailRow
                  label="Alert"
                  value={task.alert === 'none' ? 'None' : task.alert}
                  theme={theme}
                />
                {task.note ? (
                  <DetailRow label="Note" value={task.note} theme={theme} />
                ) : null}
                {task.isCompleted && task.completedAt && (
                  <DetailRow
                    label="Completed"
                    value={dayjs(task.completedAt).format('MMM D, YYYY · h:mm A')}
                    theme={theme}
                  />
                )}
                <DetailRow label="Created by" value={task.createdBy} theme={theme} />

                {/* Delete */}
                <Button
                  mode="outlined"
                  buttonColor="transparent"
                  textColor={theme.colors.error}
                  onPress={() => setShowDelete(true)}
                  style={styles.deleteBtn}
                >
                  Delete Task
                </Button>
              </ScrollView>
            )}
          </View>
          <Portal>
            <Dialog
              visible={showDelete}
              onDismiss={() => setShowDelete(false)}
              style={{ borderRadius: 28 }}
            >
              <Dialog.Title>Delete Task?</Dialog.Title>
              <Dialog.Content>
                <Paragraph>This task will be permanently removed.</Paragraph>
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={() => setShowDelete(false)}>Cancel</Button>
                <Button onPress={handleDelete} textColor={theme.colors.error}>
                  Delete
                </Button>
              </Dialog.Actions>
            </Dialog>
          </Portal>
          </Portal.Host>
        </Modal>
      )}

      {task && (
        <AddSheet
          visible={showEdit}
          mode="task"
          prefillData={task}
          onClose={() => setShowEdit(false)}
          onSaved={() => setShowEdit(false)}
        />
      )}
    </>
  );
}

// ── DetailRow ──────────────────────────────────────────────────────────────────

function DetailRow({ label, value, theme, isOverdue }) {
  return (
    <View style={[styles.detailRow, { borderBottomColor: theme.colors.outline }]}>
      <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>
        {label}
      </Text>
      <Text
        style={[
          styles.detailValue,
          { color: isOverdue ? theme.colors.error : theme.colors.onSurface },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)' },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingBottom: 32,
    maxHeight: '75%',
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: 'center', marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 4,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: '600', flex: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  actionBtn: { margin: 0 },
  notFound: { textAlign: 'center', marginVertical: 24, paddingHorizontal: 20 },
  body: { paddingHorizontal: 20, paddingBottom: 8 },

  // Completion card
  completionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingRight: 12,
    marginBottom: 4,
  },
  checkboxHitArea: { padding: 14 },
  checkbox: {
    width: 22, height: 22,
    borderRadius: 6, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  titleWrapper: {
    flex: 1, position: 'relative', justifyContent: 'center',
  },
  taskTitle: { fontSize: 16, fontWeight: '600', paddingVertical: 4 },
  strikeOverlay: {
    position: 'absolute', height: 1.5, top: '50%', left: 0,
  },

  overdueBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: 10, marginTop: 8,
  },
  overdueBadgeText: { fontSize: 12, fontWeight: '600' },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 12 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  detailLabel: { fontSize: 14 },
  detailValue: { fontSize: 14, fontWeight: '500', maxWidth: '60%', textAlign: 'right' },
  deleteBtn: { marginTop: 16, borderColor: 'transparent' },
});
