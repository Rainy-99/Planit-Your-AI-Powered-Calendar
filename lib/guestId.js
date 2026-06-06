// lib/guestId.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

const GUEST_ID_KEY = 'guestId';

export async function getOrCreateGuestId() {
  try {
    const existing = await AsyncStorage.getItem(GUEST_ID_KEY);
    if (existing) return existing;
    const id = uuidv4();
    await AsyncStorage.setItem(GUEST_ID_KEY, id);
    return id;
  } catch (e) {
    // Fallback if AsyncStorage fails
    return uuidv4();
  }
}
