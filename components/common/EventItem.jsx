// components/common/EventItem.jsx
// Self-contained swipeable event row.
// Swipe right → onEdit(event)
// Swipe left  → opens DeleteActionSheet (isOccurring controls which variant)
import React, { useState } from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import dayjs from 'dayjs';
import { useEventStore } from '../../store/eventStore';
import { useSettingsStore } from '../../store/settingsStore';
import { EventColors } from '../../constants/colors';
import SwipeableRow from './SwipeableRow';
import DeleteActionSheet from './DeleteActionSheet';

export default function EventItem({
  event,
  // The calendar date this occurrence is displayed on.
  // Auto-derived from event._repeatOccurrence or event.startTime if omitted.
  occurrenceDate,
  // Whether to show the recurring delete options (Only This / This & Future / All).
  // Auto-derived from event.repeat.frequency if omitted.
  isOccurring: propIsOccurring,
  onEdit,      // (event) => void  — called on swipe-right
  onPress,     // (event) => void  — called on tap
  onDeleted,   // () => void       — called after any delete completes
  style,
}) {
  const theme    = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const modeKey  = darkMode ? 'dark' : 'light';

  const { deleteEvent, updateEvent, excludeRepeatDate } = useEventStore();

  const [showDelete, setShowDelete] = useState(false);

  const color = EventColors[event?.color]?.[modeKey];

  // For expanded repeat occurrences, _repeatOccurrence is the canonical date.
  const occDate =
    occurrenceDate ??
    event?._repeatOccurrence ??
    dayjs(event?.startTime).format('YYYY-MM-DD');

  // isOccurring controls which action sheet variant is shown:
  //   true  → recurring: "Only This Event / This & Future / All Events / Cancel"
  //   false → normal:    "Delete / Cancel"
  const isOccurring =
    propIsOccurring ??
    !!(event?.repeat?.frequency && event.repeat.frequency !== 'none');

  // ── Delete handlers ──────────────────────────────────────────────────────

  async function handleDeleteSingle() {
    setShowDelete(false);
    await deleteEvent(event.eventId);
    onDeleted?.();
  }

  async function handleDeleteOccurrence() {
    setShowDelete(false);
    await excludeRepeatDate(event.eventId, occDate);
    onDeleted?.();
  }

  async function handleDeleteThisAndFuture() {
    setShowDelete(false);
    const endDate = dayjs(occDate).subtract(1, 'day').endOf('day').toISOString();
    await updateEvent(event.eventId, {
      repeat: { ...event.repeat, endCondition: 'date', endDate },
    });
    onDeleted?.();
  }

  async function handleDeleteAll() {
    setShowDelete(false);
    await deleteEvent(event.eventId);
    onDeleted?.();
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      <SwipeableRow
        onSwipeLeft={() => setShowDelete(true)}
        swipeLeftColor={theme.colors.error}
        style={style}
      >
        <TouchableOpacity
          style={[
            styles.item,
            {
              backgroundColor: color?.bg || theme.colors.primaryContainer,
              borderLeftColor: color?.primary || theme.colors.primary,
            },
          ]}
          onPress={() => onPress?.(event)}
          activeOpacity={0.75}
        >
          <Text
            numberOfLines={1}
            style={[styles.title, { color: color?.primary || theme.colors.primary }]}
          >
            {event?.title}
          </Text>
          <Text style={[styles.sub, { color: color?.primary || theme.colors.primary }]}>
            {event?.isAllDay
              ? 'All day'
              : `${dayjs(event?.startTime).format('h:mm A')} – ${dayjs(event?.endTime).format('h:mm A')}`}
          </Text>
        </TouchableOpacity>
      </SwipeableRow>

      {/* Rendered outside SwipeableRow so the action sheet stacks above the row */}
      <DeleteActionSheet
        visible={showDelete}
        isRepeat={isOccurring}
        onDeleteSingle={handleDeleteSingle}
        onDeleteOccurrence={handleDeleteOccurrence}
        onDeleteThisAndFuture={handleDeleteThisAndFuture}
        onDeleteAll={handleDeleteAll}
        onCancel={() => setShowDelete(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  item: {
    borderLeftWidth: 4,
    borderRadius: 8,
    padding: 12,
  },
  title: { fontSize: 14, fontWeight: '600' },
  sub:   { fontSize: 12, marginTop: 2 },
});
