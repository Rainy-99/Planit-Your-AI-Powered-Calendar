// components/tasks/TaskListItem.jsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  interpolateColor,
} from 'react-native-reanimated';
import { useTheme, Checkbox } from 'react-native-paper';
import dayjs from 'dayjs';
import { useRouter } from 'expo-router';
import { useTaskStore } from '../../store/taskStore';
import { Semantic } from '../../constants/colors';

export default function TaskListItem({ task }) {
  const theme   = useTheme();
  const router  = useRouter();
  const { toggleComplete } = useTaskStore();

  const checkboxScale  = useSharedValue(1);
  const strikeProgress = useSharedValue(task.isCompleted ? 1 : 0);
  const bgProgress     = useSharedValue(task.isCompleted ? 1 : 0);
  const badgeOpacity   = useSharedValue(task.isCompleted ? 0 : 1);

  const isOverdue = !task.isCompleted && dayjs(task.deadline).isBefore(dayjs(), 'minute');
  const overdueDays = dayjs().diff(dayjs(task.deadline), 'day');

  // Capture theme colors as primitives so worklets can safely close over them
  const surfaceColor        = theme.colors.surface;
  const surfaceVariantColor = theme.colors.surfaceVariant;
  const onSurfaceColor      = theme.colors.onSurface;
  const completedColor      = Semantic.taskCompletedLight;

  async function handleCheck() {
    // 1. Checkbox bounce
    checkboxScale.value = withSequence(
      withTiming(0.8, { duration: 80 }),
      withTiming(1.0, { duration: 120 }),
    );

    if (!task.isCompleted) {
      strikeProgress.value = withTiming(1, { duration: 300 }); // 2. Strikethrough expand
      bgProgress.value     = withTiming(1, { duration: 300 }); // 3. Card bg fade
      badgeOpacity.value   = withTiming(0, { duration: 200 }); // 4. Overdue badge fade out
    } else {
      strikeProgress.value = withTiming(0, { duration: 200 });
      bgProgress.value     = withTiming(0, { duration: 200 });
      badgeOpacity.value   = withTiming(1, { duration: 150 });
    }

    await toggleComplete(task.taskId);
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
    <Animated.View style={[styles.container, cardStyle, { borderColor: theme.colors.outline }]}>
      <Animated.View style={checkboxStyle}>
        <Checkbox
          status={task.isCompleted ? 'checked' : 'unchecked'}
          onPress={handleCheck}
          color={theme.colors.primary}
          uncheckedColor={theme.colors.onSurfaceVariant}
        />
      </Animated.View>

      <TouchableOpacity style={styles.content} onPress={() => router.push(`/task/${task.taskId}`)}>
        <View style={styles.titleRow}>
          <View style={styles.titleWrapper}>
            <Animated.Text numberOfLines={1} style={[styles.title, titleStyle]}>
              {task.title}
            </Animated.Text>
            <Animated.View
              style={[
                styles.strikeOverlay,
                { backgroundColor: Semantic.taskCompletedLight },
                strikeStyle,
              ]}
            />
          </View>
        </View>

        <View style={styles.meta}>
          <Text style={[styles.deadline, { color: isOverdue ? Semantic.overdueLight : theme.colors.onSurfaceVariant }]}>
            {dayjs(task.deadline).format('MMM D, h:mm A')}
          </Text>
          {isOverdue && !task.isCompleted && (
            <Animated.View style={[styles.overdueBadge, { backgroundColor: theme.colors.errorContainer }, badgeStyle]}>
              <Text style={[styles.overdueBadgeText, { color: theme.colors.error }]}>
                Overdue {overdueDays > 0 ? `${overdueDays}d` : ''}
              </Text>
            </Animated.View>
          )}
        </View>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push(`/task/${task.taskId}`)}>
        <Text style={[styles.chevron, { color: theme.colors.onSurfaceVariant }]}>›</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 12, marginHorizontal: 16, marginBottom: 8,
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
});
