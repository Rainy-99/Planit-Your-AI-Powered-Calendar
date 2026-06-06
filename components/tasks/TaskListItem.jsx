// components/tasks/TaskListItem.jsx
import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useTheme, Checkbox } from 'react-native-paper';
import dayjs from 'dayjs';
import { useRouter } from 'expo-router';
import { useTaskStore } from '../../store/taskStore';
import { Semantic } from '../../constants/colors';

export default function TaskListItem({ task }) {
  const theme   = useTheme();
  const router  = useRouter();
  const { toggleComplete } = useTaskStore();

  const scaleAnim  = useRef(new Animated.Value(1)).current;
  const strikeAnim = useRef(new Animated.Value(0)).current;
  const bgAnim     = useRef(new Animated.Value(task.isCompleted ? 1 : 0)).current;
  const badgeAnim  = useRef(new Animated.Value(task.isCompleted ? 0 : 1)).current;

  const isOverdue = !task.isCompleted && dayjs(task.deadline).isBefore(dayjs(), 'minute');
  const overdueDays = dayjs().diff(dayjs(task.deadline), 'day');

  async function handleCheck() {
    // Micro-animation sequence
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.8, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1.0, duration: 120, useNativeDriver: true }),
    ]).start();

    if (!task.isCompleted) {
      Animated.parallel([
        Animated.timing(strikeAnim, { toValue: 1, duration: 300, useNativeDriver: false }),
        Animated.timing(bgAnim,     { toValue: 1, duration: 300, useNativeDriver: false }),
        Animated.timing(badgeAnim,  { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(strikeAnim, { toValue: 0, duration: 200, useNativeDriver: false }),
        Animated.timing(bgAnim,     { toValue: 0, duration: 200, useNativeDriver: false }),
        Animated.timing(badgeAnim,  { toValue: 1, duration: 150, useNativeDriver: true }),
      ]).start();
    }

    await toggleComplete(task.taskId);
  }

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.colors.surface, theme.colors.surfaceVariant],
  });

  return (
    <Animated.View style={[styles.container, { backgroundColor: bgColor, borderColor: theme.colors.outline }]}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Checkbox
          status={task.isCompleted ? 'checked' : 'unchecked'}
          onPress={handleCheck}
          color={theme.colors.primary}
          uncheckedColor={theme.colors.onSurfaceVariant}
        />
      </Animated.View>

      <TouchableOpacity style={styles.content} onPress={() => router.push(`/task/${task.taskId}`)}>
        <View style={styles.titleRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              task.isCompleted
                ? { color: Semantic.taskCompletedLight, textDecorationLine: 'line-through' }
                : { color: theme.colors.onSurface },
            ]}
          >
            {task.title}
          </Text>
        </View>

        <View style={styles.meta}>
          <Text style={[styles.deadline, { color: isOverdue ? Semantic.overdueLight : theme.colors.onSurfaceVariant }]}>
            {dayjs(task.deadline).format('MMM D, h:mm A')}
          </Text>
          {isOverdue && !task.isCompleted && (
            <Animated.View style={[styles.overdueBadge, { backgroundColor: theme.colors.errorContainer, opacity: badgeAnim }]}>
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
  title: { fontSize: 15, fontWeight: '500', flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  deadline: { fontSize: 12 },
  overdueBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  overdueBadgeText: { fontSize: 11, fontWeight: '600' },
  chevron: { fontSize: 20, paddingLeft: 4 },
});
