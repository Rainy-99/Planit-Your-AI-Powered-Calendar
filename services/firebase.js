// services/firebase.js
import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import Constants from 'expo-constants';

const firebaseConfig = {
  apiKey:            Constants.expoConfig?.extra?.FIREBASE_API_KEY ?? '',
  authDomain:        Constants.expoConfig?.extra?.FIREBASE_AUTH_DOMAIN ?? '',
  projectId:         Constants.expoConfig?.extra?.FIREBASE_PROJECT_ID ?? '',
  storageBucket:     Constants.expoConfig?.extra?.FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: Constants.expoConfig?.extra?.FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId:             Constants.expoConfig?.extra?.FIREBASE_APP_ID ?? '',
};

if (__DEV__ && !firebaseConfig.apiKey) {
  console.warn('[Planit] Firebase config missing. Check app.config.js extra fields.');
}

let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// initializeAuth with persistence; getAuth(app) as Fast Refresh fallback only
let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage),
  });
} catch {
  // Auth already initialized (Fast Refresh). Retrieve the existing instance.
  auth = getAuth(app);
}

export { auth };

// Use persistent local cache for offline support (React Native compatible)
let db;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache(),
  });
} catch {
  db = getFirestore(app);
}

export { db };

// ── Collection name constants ──────────────────────────────────────────
export const COL = {
  USERS:    'users',
  EVENTS:   'events',
  TASKS:    'tasks',
  SETTINGS: 'settings',
  PROFILE:  'profile',
};

// ── Paths ──────────────────────────────────────────────────────────────
const eventsCol   = (uid) => collection(db, COL.USERS, uid, COL.EVENTS);
const tasksCol    = (uid) => collection(db, COL.USERS, uid, COL.TASKS);
const settingsDoc = (uid) => doc(db, COL.USERS, uid, COL.SETTINGS, COL.PROFILE);

// ── Events ─────────────────────────────────────────────────────────────
export async function fsAddEvent(uid, event) {
  const ref = doc(eventsCol(uid));
  const data = { ...event, eventId: ref.id, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  await setDoc(ref, data);
  return ref.id;
}

export async function fsUpdateEvent(uid, eventId, updates) {
  await updateDoc(doc(eventsCol(uid), eventId), { ...updates, updatedAt: serverTimestamp() });
}

export async function fsDeleteEvent(uid, eventId) {
  await deleteDoc(doc(eventsCol(uid), eventId));
}

export function fsSubscribeEvents(uid, onData, onError) {
  return onSnapshot(
    eventsCol(uid),
    (snap) => {
      const events = snap.docs.map((d) => ({ ...d.data(), eventId: d.id }));
      onData(events);
    },
    (err) => {
      if (__DEV__) console.warn('[fsSubscribeEvents]', err);
      onError?.(err);
    },
  );
}

// ── Tasks ──────────────────────────────────────────────────────────────
export async function fsAddTask(uid, task) {
  const ref = doc(tasksCol(uid));
  const data = { ...task, taskId: ref.id, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
  await setDoc(ref, data);
  return ref.id;
}

export async function fsUpdateTask(uid, taskId, updates) {
  await updateDoc(doc(tasksCol(uid), taskId), { ...updates, updatedAt: serverTimestamp() });
}

export async function fsDeleteTask(uid, taskId) {
  await deleteDoc(doc(tasksCol(uid), taskId));
}

export function fsSubscribeTasks(uid, onData, onError) {
  return onSnapshot(
    tasksCol(uid),
    (snap) => {
      const tasks = snap.docs.map((d) => ({ ...d.data(), taskId: d.id }));
      onData(tasks);
    },
    (err) => {
      if (__DEV__) console.warn('[fsSubscribeTasks]', err);
      onError?.(err);
    },
  );
}

// ── Settings ───────────────────────────────────────────────────────────
export async function fsGetSettings(uid) {
  const snap = await getDocs(collection(db, COL.USERS, uid, COL.SETTINGS));
  const profile = snap.docs.find((d) => d.id === COL.PROFILE);
  return profile ? profile.data() : null;
}

export async function fsUpdateSettings(uid, settings) {
  await setDoc(settingsDoc(uid), settings, { merge: true });
}

// ── Fetch all for merge ────────────────────────────────────────────────
export async function fsFetchAll(uid) {
  const [esnap, tsnap] = await Promise.all([
    getDocs(eventsCol(uid)),
    getDocs(tasksCol(uid)),
  ]);
  return {
    events: esnap.docs.map((d) => ({ ...d.data(), eventId: d.id })),
    tasks:  tsnap.docs.map((d) => ({ ...d.data(), taskId: d.id })),
  };
}
