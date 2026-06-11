// store/eventStore.js
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import { DEFAULT_REPEAT } from '../types/event';
import {
  fsAddEvent, fsUpdateEvent, fsDeleteEvent, fsSubscribeEvents,
} from '../services/firebase';
import {
  scheduleEventNotification, cancelNotification, notifId,
} from '../services/notifications';

function isOfflineError(err) {
  return err?.code === 'unavailable' || /unavailable|network|offline/i.test(err?.message || '');
}

export const useEventStore = create(
  persist(
    (set, get) => {
      let unsubFirestore = null;
      return {
      events: [],
      userId: null,
      isLoggedIn: false,
      errorMsg: null,

      clearErrorMsg: () => set({ errorMsg: null }),

      // ── Hydrate from Firestore (call after login) ────────────────────
      startSync: (uid) => {
        if (unsubFirestore) unsubFirestore();
        unsubFirestore = fsSubscribeEvents(uid, (events) => {
          set({ events, userId: uid, isLoggedIn: true });
        });
      },

      // ── Stop sync (call on logout) ───────────────────────────────────
      stopSync: (guestId) => {
        if (unsubFirestore) { unsubFirestore(); unsubFirestore = null; }
        set({ userId: guestId, isLoggedIn: false });
      },

      // ── setUserId ───────────────────────────────────────────────────
      setUserId: (userId, isLoggedIn = false) => set({ userId, isLoggedIn }),

      // ── setEvents (bulk replace, e.g. after merge) ──────────────────
      setEvents: (events) => set({ events }),

      // ── Add ─────────────────────────────────────────────────────────
      addEvent: async (eventData) => {
        if (!eventData.title?.trim()) throw new Error('[addEvent] title is required');
        if (!eventData.startTime)     throw new Error('[addEvent] startTime is required');
        if (!eventData.endTime)       throw new Error('[addEvent] endTime is required');
        const { userId, isLoggedIn } = get();
        const now = dayjs().toISOString();
        const localId = uuidv4();

        const event = {
          eventId: localId,
          userId: userId || localId,
          localId: isLoggedIn ? null : localId,
          title: eventData.title,
          color: eventData.color || 'blue',
          isAllDay: eventData.isAllDay || false,
          startTime: eventData.startTime,
          endTime: eventData.endTime,
          location: eventData.location || '',
          repeat: eventData.repeat || DEFAULT_REPEAT,
          alert: eventData.alert || 'none',
          note: eventData.note || '',
          createdAt: now,
          updatedAt: now,
          createdBy: eventData.createdBy || 'user',
        };

        if (isLoggedIn) {
          try {
            await fsAddEvent(userId, { ...event, localId: null });
          } catch (err) {
            if (isOfflineError(err)) {
              set((state) => ({
                events: [...state.events, event],
                errorMsg: 'Saved offline, will sync when reconnected.',
              }));
            } else {
              set({ errorMsg: 'Something went wrong. Please try again.' });
              throw err;
            }
          }
        } else {
          set((state) => ({ events: [...state.events, event] }));
        }

        await scheduleEventNotification(event);
      },

      // ── Update ───────────────────────────────────────────────────────
      updateEvent: async (eventId, updates) => {
        const { userId, isLoggedIn, events } = get();
        const now = dayjs().toISOString();
        const updated = { ...updates, updatedAt: now };

        if (isLoggedIn) {
          try {
            await fsUpdateEvent(userId, eventId, updated);
          } catch (err) {
            if (isOfflineError(err)) {
              set((state) => ({
                events: state.events.map((e) =>
                  e.eventId === eventId ? { ...e, ...updated } : e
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
            events: state.events.map((e) =>
              e.eventId === eventId ? { ...e, ...updated } : e
            ),
          }));
        }

        const evt = events.find((e) => e.eventId === eventId);
        if (evt) {
          await cancelNotification(notifId.event(eventId));
          await scheduleEventNotification({ ...evt, ...updated });
        }
      },

      // ── Delete ───────────────────────────────────────────────────────
      deleteEvent: async (eventId) => {
        const { userId, isLoggedIn } = get();
        await cancelNotification(notifId.event(eventId));

        if (isLoggedIn) {
          try {
            await fsDeleteEvent(userId, eventId);
          } catch (err) {
            if (isOfflineError(err)) {
              set((state) => ({
                events: state.events.filter((e) => e.eventId !== eventId),
                errorMsg: 'Saved offline, will sync when reconnected.',
              }));
            } else {
              set({ errorMsg: 'Something went wrong. Please try again.' });
              throw err;
            }
          }
        } else {
          set((state) => ({
            events: state.events.filter((e) => e.eventId !== eventId),
          }));
        }
      },

      // ── Exclude single repeat occurrence ─────────────────────────────
      excludeRepeatDate: async (eventId, dateISO) => {
        const { events } = get();
        const evt = events.find((e) => e.eventId === eventId);
        if (!evt) return;
        const excludeDates = [...(evt.repeat.excludeDates || []), dateISO];
        await get().updateEvent(eventId, {
          repeat: { ...evt.repeat, excludeDates },
        });
      },
      };
    },
    {
      name: 'events',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
