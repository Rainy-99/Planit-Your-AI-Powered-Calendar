// store/taskStore.js
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import {
  fsAddTask, fsUpdateTask, fsDeleteTask, fsSubscribeTasks,
} from '../services/firebase';
import {
  scheduleTaskNotification, cancelNotification,
  scheduleOverdueNotification, cancelOverdueNotification, notifId,
} from '../services/notifications';

function isOfflineError(err) {
  return err?.code === 'unavailable' || /unavailable|network|offline/i.test(err?.message || '');
}

export const useTaskStore = create(
  persist(
    (set, get) => {
      let unsubFirestore = null;
      return {
      tasks: [],
      userId: null,
      isLoggedIn: false,
      errorMsg: null,

      clearErrorMsg: () => set({ errorMsg: null }),

      startSync: (uid) => {
        if (unsubFirestore) unsubFirestore();
        unsubFirestore = fsSubscribeTasks(uid, (tasks) => {
          set({ tasks, userId: uid, isLoggedIn: true });
        });
      },

      stopSync: (guestId) => {
        if (unsubFirestore) { unsubFirestore(); unsubFirestore = null; }
        set({ userId: guestId, isLoggedIn: false });
      },

      setUserId: (userId, isLoggedIn = false) => set({ userId, isLoggedIn }),
      setTasks: (tasks) => set({ tasks }),

      addTask: async (taskData) => {
        if (!taskData.title?.trim()) throw new Error('[addTask] title is required');
        if (!taskData.deadline)      throw new Error('[addTask] deadline is required');
        const { userId, isLoggedIn } = get();
        const now = dayjs().toISOString();
        const localId = uuidv4();

        const task = {
          taskId: localId,
          userId: userId || localId,
          localId: isLoggedIn ? null : localId,
          title: taskData.title,
          deadline: taskData.deadline,
          isCompleted: false,
          completedAt: null,
          alert: taskData.alert || 'none',
          note: taskData.note || '',
          createdAt: now,
          updatedAt: now,
          createdBy: taskData.createdBy || 'user',
        };

        if (isLoggedIn) {
          try {
            await fsAddTask(userId, { ...task, localId: null });
          } catch (err) {
            if (isOfflineError(err)) {
              set((state) => ({
                tasks: [...state.tasks, task],
                errorMsg: 'Saved offline, will sync when reconnected.',
              }));
            } else {
              set({ errorMsg: 'Something went wrong. Please try again.' });
              throw err;
            }
          }
        } else {
          set((state) => ({ tasks: [...state.tasks, task] }));
        }

        await scheduleTaskNotification(task);
        await scheduleOverdueNotification(task);
      },

      updateTask: async (taskId, updates) => {
        const { userId, isLoggedIn, tasks } = get();
        const now = dayjs().toISOString();
        const updated = { ...updates, updatedAt: now };

        if (isLoggedIn) {
          try {
            await fsUpdateTask(userId, taskId, updated);
          } catch (err) {
            if (isOfflineError(err)) {
              set((state) => ({
                tasks: state.tasks.map((t) =>
                  t.taskId === taskId ? { ...t, ...updated } : t
                ),
                errorMsg: 'Saved offline, will sync when reconnected.',
              }));
            } else {
              set({ errorMsg: 'Something went wrong. Please try again.' });
              throw err;
            }
          }
        } else {
          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.taskId === taskId ? { ...t, ...updated } : t
            ),
          }));
        }

        const task = tasks.find((t) => t.taskId === taskId);
        if (task) {
          await cancelNotification(notifId.task(taskId));
          await cancelOverdueNotification(taskId);
          const merged = { ...task, ...updated };
          await scheduleTaskNotification(merged);
          if (!merged.isCompleted) {
            await scheduleOverdueNotification(merged);
          }
        }
      },

      toggleComplete: async (taskId) => {
        const { tasks } = get();
        const task = tasks.find((t) => t.taskId === taskId);
        if (!task) return;
        const now = dayjs().toISOString();
        const isCompleted = !task.isCompleted;
        await get().updateTask(taskId, {
          isCompleted,
          completedAt: isCompleted ? now : null,
        });
      },

      deleteTask: async (taskId) => {
        const { userId, isLoggedIn } = get();
        await cancelNotification(notifId.task(taskId));
        await cancelOverdueNotification(taskId);

        if (isLoggedIn) {
          try {
            await fsDeleteTask(userId, taskId);
          } catch (err) {
            if (isOfflineError(err)) {
              set((state) => ({
                tasks: state.tasks.filter((t) => t.taskId !== taskId),
                errorMsg: 'Saved offline, will sync when reconnected.',
              }));
            } else {
              set({ errorMsg: 'Something went wrong. Please try again.' });
              throw err;
            }
          }
        } else {
          set((state) => ({
            tasks: state.tasks.filter((t) => t.taskId !== taskId),
          }));
        }
      },
      };
    },
    {
      name: 'tasks',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
