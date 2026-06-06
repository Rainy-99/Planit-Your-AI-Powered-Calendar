// services/auth.js
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from 'firebase/auth';
import { db, fsFetchAll, fsAddEvent, fsAddTask, fsUpdateSettings } from './firebase';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { useEventStore } from '../store/eventStore';
import { useTaskStore } from '../store/taskStore';
import { useSettingsStore } from '../store/settingsStore';

const auth = getAuth();

export { auth };

// ── Strategy C: localId Dedup Merge ───────────────────────────────────
async function mergeLocalToFirestore(uid) {
  const eventStore   = useEventStore.getState();
  const taskStore    = useTaskStore.getState();
  const localEvents  = eventStore.events;
  const localTasks   = taskStore.tasks;

  const { events: remoteEvents, tasks: remoteTasks } = await fsFetchAll(uid);
  const remoteLocalIds = new Set([
    ...remoteEvents.map((e) => e.localId).filter(Boolean),
    ...remoteTasks.map((t)  => t.localId).filter(Boolean),
  ]);

  // Upload local items not already in Firestore (by localId)
  for (const evt of localEvents) {
    if (!evt.localId || !remoteLocalIds.has(evt.localId)) {
      const { eventId: _id, ...rest } = evt;
      await fsAddEvent(uid, { ...rest, userId: uid });
    }
  }
  for (const task of localTasks) {
    if (!task.localId || !remoteLocalIds.has(task.localId)) {
      const { taskId: _id, ...rest } = task;
      await fsAddTask(uid, { ...rest, userId: uid });
    }
  }
}

// ── Sign In ─────────────────────────────────────────────────────────────
export async function signIn(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await mergeLocalToFirestore(cred.user.uid);
  return cred.user;
}

// ── Register ────────────────────────────────────────────────────────────
export async function register(email, password, displayName) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await mergeLocalToFirestore(cred.user.uid);
  return cred.user;
}

// ── Sign Out ────────────────────────────────────────────────────────────
export async function signOut() {
  await fbSignOut(auth);
  // Stores clear their Firestore listeners in settingsStore
}

// ── Password Reset ──────────────────────────────────────────────────────
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

// ── Auth State Observer ─────────────────────────────────────────────────
export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}
