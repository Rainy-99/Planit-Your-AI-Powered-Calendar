// components/common/DeleteActionSheet.jsx
// iOS-style action sheet for swipe-to-delete.
// isRepeat=false → Cancel + Delete
// isRepeat=true  → Cancel + Delete This Occurrence + Delete This & Future + Delete All
import React from 'react';
import {
  View, Text, Modal, Pressable, TouchableOpacity, StyleSheet,
} from 'react-native';
import { useTheme } from 'react-native-paper';

export default function DeleteActionSheet({
  visible,
  isRepeat          = false,
  onDeleteSingle,       // non-repeat delete / "Delete All" for repeat
  onDeleteOccurrence,   // repeat only: delete just this date
  onDeleteThisAndFuture,// repeat only: delete from this date onward
  onDeleteAll,          // repeat only: delete every occurrence
  onCancel,
}) {
  const theme = useTheme();

  const bg       = theme.colors.surface;
  const errorCol = theme.colors.error;
  const textCol  = theme.colors.onSurface;
  const divCol   = theme.colors.outlineVariant;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.backdrop} onPress={onCancel} />

      <View style={[styles.sheet, { backgroundColor: bg }]}>
        <View style={[styles.handle, { backgroundColor: theme.colors.onSurfaceVariant }]} />

        {isRepeat ? (
          <>
            <ActionRow label="Delete This Occurrence"       color={errorCol} onPress={onDeleteOccurrence} />
            <View style={[styles.divider, { backgroundColor: divCol }]} />
            <ActionRow label="Delete This and Future Events" color={errorCol} onPress={onDeleteThisAndFuture} />
            <View style={[styles.divider, { backgroundColor: divCol }]} />
            <ActionRow label="Delete All Events"             color={errorCol} onPress={onDeleteAll} />
          </>
        ) : (
          <ActionRow label="Delete" color={errorCol} onPress={onDeleteSingle} />
        )}

        <View style={[styles.gap, { backgroundColor: divCol }]} />
        <ActionRow label="Cancel" color={textCol} onPress={onCancel} />
        <View style={styles.safeBottom} />
      </View>
    </Modal>
  );
}

function ActionRow({ label, color, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.row} activeOpacity={0.6}>
      <Text style={[styles.rowLabel, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)' },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: 'center', marginBottom: 12,
  },
  row: {
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  rowLabel: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 24 },
  gap: { height: 8, marginTop: 8 },
  safeBottom: { height: 24 },
});
