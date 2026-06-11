// components/tasks/TaskListItem.jsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  interpolateColor,
} from 'react-native-reanimated';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { useTaskStore } from '../../store/taskStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useDetailSheetStore } from '../../store/detailSheetStore';
import { Semantic } from '../../constants/colors';
import SwipeableRow from '../common/SwipeableRow';
import DeleteActionSheet from '../common/DeleteActionSheet';
import AddSheet from '../sheets/AddSheet';

function TaskListItem({ task }) {
  const theme    = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const { toggleComplete, deleteTask } = useTaskStore();
  const { openTask } = useDetailSheetStore();

  const [showDelete, setShowDelete] = useState(false);

  const checkboxScale  = useSharedValue(1);
  const strikeProgress = useSharedValue(task.isCompleted ? 1 : 0);
  const bgProgress     = useSharedValue(task.isCompleted ? 1 : 0);
  const badgeOpacity   = useSharedValue(task.isCompleted ? 0 : 1);

  const isOverdue   = !task?.isCompleted && !!task?.deadline && dayjs(task.deadline).isBefore(dayjs(), 'minute');
  const overdueDays = task?.deadline ? dayjs().diff(dayjs(task.deadline), 'day') : 0;

  const surfaceColor        = theme.colors.surface;
  const surfaceVariantColor = theme.colors.surfaceVariant;
  const onSurfaceColor      = theme.colors.onSurface;
  const completedColor      = darkMode ? Semantic.taskCompletedDark : Semantic.taskCompletedLight;

  async function handleCheck() {
    checkboxScale.value = withSequence(
      withTiming(0.8, { duration: 80 }),
      withTiming(1.0, { duration: 120 }),
    );
    if (!task?.isCompleted) {
      strikeProgress.value = withTiming(1, { duration: 300 });
      bgProgress.value     = withTiming(1, { duration: 300 });
      badgeOpacity.value   = withTiming(0, { duration: 200 });
    } else {
      strikeProgress.value = withTiming(0, { duration: 200 });
      bgProgress.value     = withTiming(0, { duration: 200 });
      badgeOpacity.value   = withTiming(1, { duration: 150 });
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
    if (task?.taskId) await toggleComplete(task.taskId);
  }

  async function handleDelete() {
    setShowDelete(false);
    if (task?.taskId) await deleteTask(task.taskId);
  }

  const checkboxStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkboxScale.value }],
  }));

  const cardStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(bgProgress.value, [0, 1], [surfaceColor, surfaceVariantColor]),
  }));

  const titleStyle = useAnimatedStyle(() => ({
    color: interpolateColor(bgProgress.value, [0, 1], [onSurfaceColor, completedColor]),
  }));

  const strikeStyle = useAnimatedStyle(() => ({
    width: `${strikeProgress.value * 100}%`,
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
  }));

  return (
    <>
      <SwipeableRow
        onSwipeLeft={() => setShowDelete(true)}
        swipeLeftColor={theme.colors.error}
        style={styles.swipeRow}
      >
        <Animated.View style={[styles.card, cardStyle, { borderColor: theme.colors.outline }]}>
          <TouchableOpacity onPress={handleCheck} style={styles.checkboxHitArea}>
            <Animated.View style={[
              styles.checkbox,
              checkboxStyle,
              task?.isCompleted
                ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                : { backgroundColor: 'transparent', borderColor: theme.colors.onSurfaceVariant },
            ]}>
              {task?.isCompleted && (
                <MaterialCommunityIcons name="check" size={14} color="#fff" />
              )}
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.content} onPress={() => openTask(task?.taskId)}>
            <View style={styles.titleRow}>
              <View style={styles.titleWrapper}>
                <Animated.Text numberOfLines={1} style={[styles.title, titleStyle]}>
                  {task?.title}
                </Animated.Text>
                <Animated.View
                  style={[
                    styles.strikeOverlay,
                    { backgroundColor: completedColor },
                    strikeStyle,
                  ]}
                />
              </View>
            </View>

            <View style={styles.meta}>
              <Text style={[styles.deadline, { color: isOverdue ? Semantic.overdueLight : theme.colors.onSurfaceVariant }]}>
                {task?.deadline ? dayjs(task.deadline).format('MMM D, h:mm A') : ''}
              </Text>
              {isOverdue && !task?.isCompleted && (
                <Animated.View style={[styles.overdueBadge, { backgroundColor: theme.colors.errorContainer }, badgeStyle]}>
                  <Text style={[styles.overdueBadgeText, { color: theme.colors.error }]}>
                    {overdueDays > 0 ? `${overdueDays} ${overdueDays === 1 ? 'day' : 'days'} overdue` : 'Overdue'}
                  </Text>
                </Animated.View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => openTask(task?.taskId)}>
            <Text style={[styles.chevron, { color: theme.colors.onSurfaceVariant }]}>›</Text>
          </TouchableOpacity>
        </Animated.View>
      </SwipeableRow>

      <DeleteActionSheet
        visible={showDelete}
        isRepeat={false}
        onDeleteSingle={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </>
  );
}

export default React.memo(TaskListItem);

const styles = StyleSheet.create({
  swipeRow: { marginHorizontal: 16, marginVertical: 6 },
  card: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 12,
    paddingRight: 12, borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  content: { flex: 1, paddingVertical: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  titleWrapper: { flex: 1, position: 'relative', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '500' },
  strikeOverlay: {
    position: 'absolute',
    height: 1.5,
    top: '50%',
    left: 0,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  deadline: { fontSize: 12 },
  overdueBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  overdueBadgeText: { fontSize: 11, fontWeight: '600' },
  chevron: { fontSize: 20, paddingLeft: 4 },
  checkboxHitArea: { padding: 12 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
