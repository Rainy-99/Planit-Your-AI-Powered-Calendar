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
  scheduleEventNotification, cancelNotification,
} from '../services/notifications';

let unsubFirestore = null;

export const useEventStore = create(
  persist(
    (set, get) => ({
      events: [],
      userId: null,
      isLoggedIn: false,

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
          // Firestore write; onSnapshot will update the store
          await fsAddEvent(userId, { ...event, localId: null });
        } else {
          set((state) => ({ events: [...state.events, event] }));
        }

        // Schedule notification
        await scheduleEventNotification(event);
      },

      // ── Update ───────────────────────────────────────────────────────
      updateEvent: async (eventId, updates) => {
        const { userId, isLoggedIn, events } = get();
        const now = dayjs().toISOString();
        const updated = { ...updates, updatedAt: now };

        if (isLoggedIn) {
          await fsUpdateEvent(userId, eventId, updated);
        } else {
          set((state) => ({
            events: state.events.map((e) =>
              e.eventId === eventId ? { ...e, ...updated } : e
            ),
          }));
        }

        // Re-schedule notification
        const evt = events.find((e) => e.eventId === eventId);
        if (evt) {
          await cancelNotification(`event_${eventId}`);
          await scheduleEventNotification({ ...evt, ...updated });
        }
      },

      // ── Delete ───────────────────────────────────────────────────────
      deleteEvent: async (eventId) => {
        const { userId, isLoggedIn } = get();
        await cancelNotification(`event_${eventId}`);

        if (isLoggedIn) {
          await fsDeleteEvent(userId, eventId);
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
    }),
    {
      name: 'events',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
