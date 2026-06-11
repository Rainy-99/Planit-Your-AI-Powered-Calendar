// store/detailSheetStore.js
// Zustand slice: controls which event / task detail sheet is open.
// Any component calls openEvent(id, occurrence?) or openTask(id) to trigger the sheet.
import { create } from 'zustand';

export const useDetailSheetStore = create((set) => ({
  event: { visible: false, eventId: null, occurrence: null },
  task:  { visible: false, taskId: null },

  openEvent: (eventId, occurrence = null) =>
    set({ event: { visible: true, eventId, occurrence } }),
  closeEvent: () =>
    set({ event: { visible: false, eventId: null, occurrence: null } }),

  openTask: (taskId) =>
    set({ task: { visible: true, taskId } }),
  closeTask: () =>
    set({ task: { visible: false, taskId: null } }),
}));
