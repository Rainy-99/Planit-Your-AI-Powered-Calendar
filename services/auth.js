// services/auth.js
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth, db, fsFetchAll, COL } from './firebase';
import { writeBatch, doc, collection, serverTimestamp } from 'firebase/firestore';
import { useEventStore } from '../store/eventStore';
import { useTaskStore } from '../store/taskStore';

export { auth };

const BATCH_CHUNK = 499;

// ── Strategy C: localId Dedup Merge ───────────────────────────────────
// localEvents/localTasks must be captured by the caller BEFORE the Firebase
// auth call, because onAuthStateChanged fires during auth and triggers
// startSync, which overwrites the Zustand store with the Firestore snapshot.
async function mergeLocalToFirestore(uid, localEvents, localTasks) {
  const { events: remoteEvents, tasks: remoteTasks } = await fsFetchAll(uid);
  const remoteLocalIds = new Set([
    ...remoteEvents.map((e) => e.localId).filter(Boolean),
    ...remoteTasks.map((t) => t.localId).filter(Boolean),
  ]);

  // Only migrate guest items (truthy localId) not already present in Firestore.
  const toAddEvents = localEvents.filter((e) => e.localId && !remoteLocalIds.has(e.localId));
  const toAddTasks  = localTasks.filter((t)  => t.localId && !remoteLocalIds.has(t.localId));

  if (toAddEvents.length === 0 && toAddTasks.length === 0) return;

  let batch = writeBatch(db);
  let opCount = 0;
  const batches = [batch];

  for (const evt of toAddEvents) {
    if (opCount >= BATCH_CHUNK) {
      batch = writeBatch(db);
      batches.push(batch);
      opCount = 0;
    }
    const { eventId: _id, ...rest } = evt;
    const ref = doc(collection(db, COL.USERS, uid, COL.EVENTS));
    batch.set(ref, {
      ...rest,
      localId: null,
      eventId: ref.id,
      userId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    opCount++;
  }

  for (const task of toAddTasks) {
    if (opCount >= BATCH_CHUNK) {
      batch = writeBatch(db);
      batches.push(batch);
      opCount = 0;
    }
    const { taskId: _id, ...rest } = task;
    const ref = doc(collection(db, COL.USERS, uid, COL.TASKS));
    batch.set(ref, {
      ...rest,
      localId: null,
      taskId: ref.id,
      userId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    opCount++;
  }

  await Promise.all(batches.map((b) => b.commit()));
}

// ── Sign In ─────────────────────────────────────────────────────────────
export async function signIn(email, password) {
  // Snapshot local data before the auth call. Firebase fires onAuthStateChanged
  // during signIn, which triggers startSync and overwrites the Zustand store.
  const localEvents = [...useEventStore.getState().events];
  const localTasks  = [...useTaskStore.getState().tasks];
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await mergeLocalToFirestore(cred.user.uid, localEvents, localTasks);
  return cred.user;
}

// ── Register ────────────────────────────────────────────────────────────
export async function register(email, password, displayName) {
  // Same pre-capture pattern as signIn.
  const localEvents = [...useEventStore.getState().events];
  const localTasks  = [...useTaskStore.getState().tasks];
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) await updateProfile(cred.user, { displayName });
  await mergeLocalToFirestore(cred.user.uid, localEvents, localTasks);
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
