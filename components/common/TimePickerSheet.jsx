// components/common/TimePickerSheet.jsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import PickerColumn from './PickerColumn';

const HOURS   = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

export default function TimePickerSheet({ visible, value, onConfirm, onClose }) {
  const theme = useTheme();
  const [selHour,   setSelHour]   = useState(0);
  const [selMinute, setSelMinute] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const d = dayjs(value);
    setSelHour(d.hour());
    setSelMinute(d.minute());
  }, [visible, value]);

  function handleConfirm() {
    const date = dayjs(value).hour(selHour).minute(selMinute).second(0).toDate();
    onConfirm(date);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
        <View style={[styles.handle, { backgroundColor: theme.colors.outline }]} />
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerSide}>
            <Text style={[styles.headerBtn, { color: theme.colors.onSurfaceVariant }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>Select Time</Text>
          <TouchableOpacity onPress={handleConfirm} style={[styles.headerSide, styles.headerRight]}>
            <Text style={[styles.headerBtn, styles.confirmBtn, { color: theme.colors.primary }]}>Confirm</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.pickerRow}>
          <PickerColumn items={HOURS}   selectedIndex={selHour}   onSelect={setSelHour}   theme={theme} />
          <View style={styles.divider} />
          <PickerColumn items={MINUTES} selectedIndex={selMinute} onSelect={setSelMinute} theme={theme} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)' },
  sheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingBottom: 16,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: 'center', marginTop: 12, marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  headerSide: { width: 72 },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  headerBtn: { fontSize: 16 },
  confirmBtn: { fontWeight: '600' },
  pickerRow: { flexDirection: 'row', paddingHorizontal: 16 },
  divider: {
    width: 1,
    alignSelf: 'center',
    height: 60,
    backgroundColor: 'rgba(128,128,128,0.2)',
    marginHorizontal: 4,
  },
});
