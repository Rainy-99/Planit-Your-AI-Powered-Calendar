// components/sheets/AddSheet.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, Modal, Pressable,
  StyleSheet, Platform, TouchableOpacity,
} from 'react-native';
import {
  useTheme, TextInput, Switch, Button, IconButton,
  SegmentedButtons, Chip,
} from 'react-native-paper';
import dayjs from 'dayjs';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useEventStore } from '../../store/eventStore';
import { useTaskStore } from '../../store/taskStore';
import { EventColors } from '../../constants/colors';
import { DEFAULT_REPEAT } from '../../types/event';
import { useSettingsStore } from '../../store/settingsStore';

const COLORS = ['blue', 'green', 'red', 'purple'];
const EVENT_ALERTS = [
  { label: 'None', value: 'none' },
  { label: '5 min', value: '5min' },
  { label: '30 min', value: '30min' },
  { label: '1 hour', value: '1hour' },
];
const TASK_ALERTS = [
  { label: 'None', value: 'none' },
  { label: '30 min', value: '30min' },
  { label: '1 hour', value: '1hour' },
  { label: '1 day', value: '1day' },
];

export default function AddSheet({ visible, mode = 'event', prefillDate, prefillData, onClose, onSaved }) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const modeKey = darkMode ? 'dark' : 'light';
  const isEdit = !!prefillData?.eventId || !!prefillData?.taskId;

  // ── Event state ───────────────────────────────────────────────────
  const [title, setTitle]       = useState('');
  const [color, setColor]       = useState('blue');
  const [isAllDay, setIsAllDay] = useState(false);
  const [startTime, setStart]   = useState(dayjs().toDate());
  const [endTime, setEnd]       = useState(dayjs().add(1, 'hour').toDate());
  const [location, setLocation] = useState('');
  const [alert, setAlert]       = useState('none');
  const [note, setNote]         = useState('');
  const [deadline, setDeadline] = useState(dayjs().add(1, 'day').toDate());

  // Date picker state
  const [showPicker, setShowPicker] = useState(null); // 'start'|'end'|'deadline'|null
  const [pickerMode, setPickerMode] = useState('date');

  const { addEvent, updateEvent } = useEventStore();
  const { addTask, updateTask }   = useTaskStore();

  useEffect(() => {
    if (visible) {
      if (prefillData) {
        setTitle(prefillData.title || '');
        setColor(prefillData.color || 'blue');
        setIsAllDay(prefillData.isAllDay || false);
        setStart(prefillData.startTime ? new Date(prefillData.startTime) : dayjs().toDate());
        setEnd(prefillData.endTime   ? new Date(prefillData.endTime)   : dayjs().add(1, 'hour').toDate());
        setLocation(prefillData.location || '');
        setAlert(prefillData.alert || 'none');
        setNote(prefillData.note || '');
        setDeadline(prefillData.deadline ? new Date(prefillData.deadline) : dayjs().add(1, 'day').toDate());
      } else if (prefillDate) {
        const d = dayjs(prefillDate);
        setStart(d.hour(10).minute(0).toDate());
        setEnd(d.hour(11).minute(0).toDate());
        setDeadline(d.hour(23).minute(59).toDate());
      }
    }
  }, [visible, prefillData, prefillDate]);

  async function handleSave() {
    if (!title.trim()) return;

    if (mode === 'event') {
      const payload = {
        title: title.trim(), color, isAllDay,
        startTime: dayjs(startTime).toISOString(),
        endTime: dayjs(endTime).toISOString(),
        location, alert, note,
        repeat: prefillData?.repeat || DEFAULT_REPEAT,
      };
      if (isEdit) await updateEvent(prefillData.eventId, payload);
      else        await addEvent(payload);
    } else {
      const payload = {
        title: title.trim(),
        deadline: dayjs(deadline).toISOString(),
        alert, note,
      };
      if (isEdit) await updateTask(prefillData.taskId, payload);
      else        await addTask(payload);
    }
    onSaved?.();
    onClose();
  }

  const colorEntry = EventColors[color]?.[modeKey];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
        {/* Handle */}
        <View style={[styles.handle, { backgroundColor: theme.colors.onSurfaceVariant }]} />

        {/* Header */}
        <View style={styles.header}>
          <Button mode="text" onPress={onClose} textColor={theme.colors.primary}>Cancel</Button>
          <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
            {isEdit ? 'Edit' : 'New'} {mode === 'event' ? 'Event' : 'Task'}
          </Text>
          <Button mode="text" onPress={handleSave} textColor={theme.colors.primary}>
            {isEdit ? 'Save' : 'Add'}
          </Button>
        </View>

        <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
          {/* Title */}
          <TextInput
            mode="outlined"
            label="Title"
            value={title}
            onChangeText={setTitle}
            style={styles.input}
            outlineColor={theme.colors.outline}
            activeOutlineColor={theme.colors.primary}
          />

          {mode === 'event' && (
            <>
              {/* Color picker */}
              <View style={styles.row}>
                <Text style={[styles.label, { color: theme.colors.onSurfaceVariant }]}>Color</Text>
                <View style={styles.colorRow}>
                  {COLORS.map((c) => {
                    const col = EventColors[c]?.[modeKey];
                    return (
                      <TouchableOpacity
                        key={c}
                        style={[styles.colorDot, { backgroundColor: col?.primary }, color === c && styles.colorSelected]}
                        onPress={() => setColor(c)}
                      />
                    );
                  })}
                </View>
              </View>

              {/* All day */}
              <View style={styles.row}>
                <Text style={[styles.label, { color: theme.colors.onSurface }]}>All-day</Text>
                <Switch value={isAllDay} onValueChange={setIsAllDay} color={theme.colors.primary} />
              </View>

              {/* Start */}
              <TouchableOpacity style={styles.row} onPress={() => { setShowPicker('start'); setPickerMode('date'); }}>
                <Text style={[styles.label, { color: theme.colors.onSurface }]}>Starts</Text>
                <Text style={[styles.value, { color: theme.colors.primary }]}>
                  {dayjs(startTime).format(isAllDay ? 'MMM D, YYYY' : 'MMM D, YYYY  h:mm A')}
                </Text>
              </TouchableOpacity>

              {/* End */}
              {!isAllDay && (
                <TouchableOpacity style={styles.row} onPress={() => { setShowPicker('end'); setPickerMode('date'); }}>
                  <Text style={[styles.label, { color: theme.colors.onSurface }]}>Ends</Text>
                  <Text style={[styles.value, { color: theme.colors.primary }]}>
                    {dayjs(endTime).format('MMM D, YYYY  h:mm A')}
                  </Text>
                </TouchableOpacity>
              )}

              {/* Location */}
              <TextInput
                mode="outlined"
                label="Location"
                value={location}
                onChangeText={setLocation}
                style={styles.input}
                outlineColor={theme.colors.outline}
                activeOutlineColor={theme.colors.primary}
              />
            </>
          )}

          {mode === 'task' && (
            <TouchableOpacity style={styles.row} onPress={() => { setShowPicker('deadline'); setPickerMode('date'); }}>
              <Text style={[styles.label, { color: theme.colors.onSurface }]}>Deadline</Text>
              <Text style={[styles.value, { color: theme.colors.primary }]}>
                {dayjs(deadline).format('MMM D, YYYY  h:mm A')}
              </Text>
            </TouchableOpacity>
          )}

          {/* Alert */}
          <View style={styles.row}>
            <Text style={[styles.label, { color: theme.colors.onSurface }]}>Alert</Text>
            <View style={styles.chipRow}>
              {(mode === 'event' ? EVENT_ALERTS : TASK_ALERTS).map((a) => (
                <Chip
                  key={a.value}
                  selected={alert === a.value}
                  onPress={() => setAlert(a.value)}
                  style={styles.chip}
                  compact
                >
                  {a.label}
                </Chip>
              ))}
            </View>
          </View>

          {/* Note */}
          <TextInput
            mode="outlined"
            label="Note"
            value={note}
            onChangeText={setNote}
            multiline
            numberOfLines={3}
            style={styles.input}
            outlineColor={theme.colors.outline}
            activeOutlineColor={theme.colors.primary}
          />
        </ScrollView>

        {/* Date/Time Picker */}
        {showPicker && (
          <DateTimePicker
            value={showPicker === 'start' ? startTime : showPicker === 'end' ? endTime : deadline}
            mode={pickerMode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(e, date) => {
              if (!date) { setShowPicker(null); return; }
              if (showPicker === 'start') setStart(date);
              else if (showPicker === 'end') setEnd(date);
              else setDeadline(date);

              if (pickerMode === 'date' && !isAllDay) {
                setPickerMode('time');
              } else {
                setShowPicker(null);
                setPickerMode('date');
              }
            }}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)' },
  sheet: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingTop: 12, paddingBottom: 40,
    maxHeight: '90%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 4 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 8 },
  headerTitle: { fontSize: 16, fontWeight: '600' },
  body: { paddingHorizontal: 16 },
  input: { marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(0,0,0,0.08)' },
  label: { fontSize: 15 },
  value: { fontSize: 14 },
  colorRow: { flexDirection: 'row', gap: 10 },
  colorDot: { width: 26, height: 26, borderRadius: 13 },
  colorSelected: { borderWidth: 3, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3 },
  chipRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { height: 30 },
});
