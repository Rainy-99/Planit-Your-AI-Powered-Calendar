// components/common/MonthYearPicker.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetBackdrop,
} from '@gorhom/bottom-sheet';
import { useTheme } from 'react-native-paper';
import PickerColumn from './PickerColumn';

const MONTHS = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December',
];
const YEARS = Array.from({ length: 16 }, (_, i) => 2020 + i);

export default function MonthYearPicker({ sheetRef, initialMonth, initialYear, onConfirm, onClose }) {
  const theme = useTheme();
  const snapPoints = useMemo(() => [320], []);

  const yearIdx = useMemo(() => {
    const i = YEARS.indexOf(initialYear);
    return i !== -1 ? i : 6;
  }, [initialYear]);

  const [selMonth, setSelMonth] = useState(initialMonth);
  const [selYearIdx, setSelYearIdx] = useState(yearIdx);

  useEffect(() => { setSelMonth(initialMonth); }, [initialMonth]);
  useEffect(() => { setSelYearIdx(yearIdx); }, [yearIdx]);

  const renderBackdrop = useCallback(
    (props) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.4}
      />
    ),
    [],
  );

  function handleConfirm() {
    onConfirm(selMonth, YEARS[selYearIdx]);
    sheetRef.current?.dismiss();
  }

  function handleCancel() {
    sheetRef.current?.dismiss();
  }

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: theme.colors.surface }}
      handleIndicatorStyle={{ backgroundColor: theme.colors.outline, width: 36 }}
      enablePanDownToClose
      onDismiss={onClose}
    >
      <BottomSheetView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.headerSide}>
            <Text style={[styles.headerBtn, { color: theme.colors.onSurfaceVariant }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>Select Month</Text>
          <TouchableOpacity onPress={handleConfirm} style={[styles.headerSide, styles.headerRight]}>
            <Text style={[styles.headerBtn, styles.confirmBtn, { color: theme.colors.primary }]}>Confirm</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.pickerRow}>
          <PickerColumn
            items={MONTHS}
            selectedIndex={selMonth}
            onSelect={setSelMonth}
            theme={theme}
          />
          <View style={styles.divider} />
          <PickerColumn
            items={YEARS}
            selectedIndex={selYearIdx}
            onSelect={setSelYearIdx}
            theme={theme}
          />
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingBottom: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    marginBottom: 4,
  },
  headerSide: { width: 72 },
  headerRight: { alignItems: 'flex-end' },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  headerBtn: { fontSize: 16 },
  confirmBtn: { fontWeight: '600' },
  pickerRow: { flexDirection: 'row' },
  divider: {
    width: 1,
    alignSelf: 'center',
    height: 60,
    backgroundColor: 'rgba(128,128,128,0.2)',
    marginHorizontal: 4,
  },
});
