// app/task/[id].jsx
// @deprecated — detail is now shown via TaskDetailSheet (components/sheets/TaskDetailSheet.jsx).
// This page is kept as a fallback and must not be deleted until the sheet is fully validated.
import React, { useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, IconButton, Button, Checkbox, Dialog, Portal, Paragraph, Chip } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { useTaskStore } from '../../store/taskStore';
import { Semantic } from '../../constants/colors';

export default function TaskDetailPage() {
  const { id } = useLocalSearchParams();
  const theme   = useTheme();
  const router  = useRouter();
  const { tasks, toggleComplete, deleteTask } = useTaskStore();
  const task = tasks.find((t) => t.taskId === id);

  const scaleAnim  = useRef(new Animated.Value(1)).current;
  const bgAnim     = useRef(new Animated.Value(task?.isCompleted ? 1 : 0)).current;
  const [showDelete, setShowDelete] = React.useState(false);

  if (!task) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <IconButton icon="arrow-left" onPress={() => router.back()} />
        <Text style={[styles.notFound, { color: theme.colors.onSurface }]}>Task not found.</Text>
      </SafeAreaView>
    );
  }

  const isOverdue = !task.isCompleted && dayjs(task.deadline).isBefore(dayjs());
  const overdueDays = dayjs().diff(dayjs(task.deadline), 'day');

  async function handleCheck() {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.8, duration: 80, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1.0, duration: 120, useNativeDriver: true }),
    ]).start();
    Animated.timing(bgAnim, {
      toValue: task.isCompleted ? 0 : 1,
      duration: 300, useNativeDriver: false,
    }).start();
    await toggleComplete(task.taskId);
  }

  async function handleDelete() {
    await deleteTask(task.taskId);
    setShowDelete(false);
    router.back();
  }

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.colors.surface, theme.colors.surfaceVariant],
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
        <IconButton icon="arrow-left" onPress={() => router.back()} iconColor={theme.colors.onSurface} />
        <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>Task Detail</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {/* Title card with checkbox */}
        <Animated.View style={[styles.titleCard, { backgroundColor: bgColor, borderColor: theme.colors.outline }]}>
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <Checkbox
              status={task.isCompleted ? 'checked' : 'unchecked'}
              onPress={handleCheck}
              color={theme.colors.primary}
            />
          </Animated.View>
          <View style={{ flex: 1 }}>
            <Text style={[
              styles.taskTitle,
              task.isCompleted
                ? { color: Semantic.taskCompletedLight, textDecorationLine: 'line-through' }
                : { color: theme.colors.onSurface },
            ]}>
              {task.title}
            </Text>
            {isOverdue && !task.isCompleted && (
              <Chip compact style={{ backgroundColor: theme.colors.errorContainer, marginTop: 6, alignSelf: 'flex-start' }}
                    textStyle={{ color: theme.colors.error, fontSize: 11 }}>
                Overdue {overdueDays > 0 ? `${overdueDays} day${overdueDays > 1 ? 's' : ''}` : ''}
              </Chip>
            )}
          </View>
        </Animated.View>

        {/* Details */}
        <DetailRow label="Deadline" value={dayjs(task.deadline).format('ddd, MMM D, YYYY · h:mm A')} theme={theme} isOverdue={isOverdue && !task.isCompleted} />
        <DetailRow label="Alert"    value={task.alert === 'none' ? 'None' : task.alert} theme={theme} />
        {task.note ? <DetailRow label="Note" value={task.note} theme={theme} /> : null}
        {task.isCompleted && task.completedAt && (
          <DetailRow label="Completed" value={dayjs(task.completedAt).format('MMM D, YYYY · h:mm A')} theme={theme} />
        )}
        <DetailRow label="Created by" value={task.createdBy} theme={theme} />
      </ScrollView>

      {/* Mark complete CTA */}
      <View style={[styles.footer, { borderTopColor: theme.colors.outline }]}>
        <Button
          mode="contained"
          onPress={handleCheck}
          style={styles.completeBtn}
          buttonColor={task.isCompleted ? theme.colors.surfaceVariant : theme.colors.primary}
          textColor={task.isCompleted ? theme.colors.onSurfaceVariant : '#fff'}
        >
          {task.isCompleted ? 'Mark as Incomplete' : 'Mark as Complete'}
        </Button>
        <Button mode="text" textColor={theme.colors.error} onPress={() => setShowDelete(true)}>
          Delete Task
        </Button>
      </View>

      <Portal>
        <Dialog visible={showDelete} onDismiss={() => setShowDelete(false)} style={{ borderRadius: 28 }}>
          <Dialog.Title>Delete Task?</Dialog.Title>
          <Dialog.Content><Paragraph>This task will be permanently removed.</Paragraph></Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowDelete(false)}>Cancel</Button>
            <Button onPress={handleDelete} textColor={theme.colors.error}>Delete</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

function DetailRow({ label, value, theme, isOverdue }) {
  return (
    <View style={[styles.detailRow, { borderBottomColor: theme.colors.outline }]}>
      <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: isOverdue ? theme.colors.error : theme.colors.onSurface }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600' },
  body: { padding: 16 },
  titleCard: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, padding: 4, marginBottom: 16 },
  taskTitle: { fontSize: 18, fontWeight: '600', paddingTop: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  detailLabel: { fontSize: 14 },
  detailValue: { fontSize: 14, fontWeight: '500', maxWidth: '60%', textAlign: 'right' },
  footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  completeBtn: { borderRadius: 12 },
  notFound: { textAlign: 'center', marginTop: 40 },
});
