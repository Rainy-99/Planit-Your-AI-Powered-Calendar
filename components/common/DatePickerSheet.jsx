// components/common/DatePickerSheet.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import PickerColumn from './PickerColumn';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const YEARS  = Array.from({ length: 16 }, (_, i) => 2020 + i);

export default function DatePickerSheet({ visible, value, onConfirm, onClose }) {
  const theme = useTheme();
  const [selMonth,   setSelMonth]   = useState(0);
  const [selDay,     setSelDay]     = useState(0);
  const [selYearIdx, setSelYearIdx] = useState(6);

  useEffect(() => {
    if (!visible) return;
    const d  = dayjs(value);
    const yi = YEARS.indexOf(d.year());
    setSelMonth(d.month());
    setSelYearIdx(yi !== -1 ? yi : 6);
    setSelDay(d.date() - 1);
  }, [visible, value]);

  const daysInMonth = useMemo(() =>
    dayjs(`${YEARS[selYearIdx]}-${String(selMonth + 1).padStart(2, '0')}-01`).daysInMonth(),
    [selMonth, selYearIdx],
  );

  const DAYS = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => String(i + 1)),
    [daysInMonth],
  );

  function handleMonthChange(idx) {
    setSelMonth(idx);
    const days = dayjs(`${YEARS[selYearIdx]}-${String(idx + 1).padStart(2, '0')}-01`).daysInMonth();
    setSelDay(prev => Math.min(prev, days - 1));
  }

  function handleYearIdxChange(idx) {
    setSelYearIdx(idx);
    const days = dayjs(`${YEARS[idx]}-${String(selMonth + 1).padStart(2, '0')}-01`).daysInMonth();
    setSelDay(prev => Math.min(prev, days - 1));
  }

  function handleConfirm() {
    const date = dayjs(value)
      .year(YEARS[selYearIdx])
      .month(selMonth)
      .date(selDay + 1)
      .toDate();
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
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>Select Date</Text>
          <TouchableOpacity onPress={handleConfirm} style={[styles.headerSide, styles.headerRight]}>
            <Text style={[styles.headerBtn, styles.confirmBtn, { color: theme.colors.primary }]}>Confirm</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.pickerRow}>
          <PickerColumn
            items={MONTHS}
            selectedIndex={selMonth}
            onSelect={handleMonthChange}
            theme={theme}
          />
          <View style={styles.divider} />
          <PickerColumn
            items={DAYS}
            selectedIndex={selDay}
            onSelect={setSelDay}
            theme={theme}
          />
          <View style={styles.divider} />
          <PickerColumn
            items={YEARS}
            selectedIndex={selYearIdx}
            onSelect={handleYearIdxChange}
            theme={theme}
          />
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
