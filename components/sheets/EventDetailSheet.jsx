// components/sheets/EventDetailSheet.jsx
// Global bottom sheet for event details.
// Triggered via useDetailSheetStore().openEvent(eventId, occurrence?).
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Modal, Pressable,
} from 'react-native';
import {
  useTheme, IconButton, Button, Dialog, Portal, Paragraph,
} from 'react-native-paper';
import dayjs from 'dayjs';
import { repeatLabel } from '../../lib/repeatUtils';
import { useEventStore } from '../../store/eventStore';
import { EventColors } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';
import { useDetailSheetStore } from '../../store/detailSheetStore';
import AddSheet from './AddSheet';

export default function EventDetailSheet() {
  const theme   = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const modeKey  = darkMode ? 'dark' : 'light';

  const { event: sheetState, closeEvent } = useDetailSheetStore();
  const { visible, eventId, occurrence }  = sheetState;

  const event = useEventStore((s) => s.events.find((e) => e.eventId === eventId));
  const { deleteEvent, updateEvent, excludeRepeatDate } = useEventStore();

  const [showEdit, setShowEdit]           = useState(false);
  const [showDelete, setShowDelete]       = useState(false);
  const [showRepeatMenu, setShowRepeatMenu] = useState(false);

  // Reset local state when the sheet closes so it's clean on next open
  useEffect(() => {
    if (!visible) setShowEdit(false);
  }, [visible]);

  // Derived
  const color    = event ? EventColors[event.color]?.[modeKey] : null;
  const isRepeat = !!(event?.repeat?.frequency && event.repeat.frequency !== 'none');
  const occurrenceDate =
    occurrence ?? (event ? dayjs(event.startTime).toISOString().slice(0, 10) : null);

  // ── Delete handlers ────────────────────────────────────────────────────────

  function handleDeletePress() {
    if (isRepeat) showRecurringDeleteMenu();
    else setShowDelete(true);
  }

  function showRecurringDeleteMenu() {
    setShowRepeatMenu(true);
  }

  async function handleDeleteAll() {
    await deleteEvent(event.eventId);
    setShowRepeatMenu(false);
    closeEvent();
  }

  async function handleDeleteOnlyThis() {
    await excludeRepeatDate(event.eventId, occurrenceDate);
    setShowRepeatMenu(false);
    closeEvent();
  }

  async function handleDeleteThisAndFuture() {
    const endDate = dayjs(occurrenceDate).subtract(1, 'day').endOf('day').toISOString();
    await updateEvent(event.eventId, {
      repeat: { ...event.repeat, endCondition: 'date', endDate },
    });
    setShowRepeatMenu(false);
    closeEvent();
  }

  async function handleDeleteSingle() {
    await deleteEvent(event.eventId);
    setShowDelete(false);
    closeEvent();
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      {visible && (
        <Modal
          visible={!showEdit}
          transparent
          animationType="slide"
          onRequestClose={closeEvent}
        >
          <Portal.Host>
          <Pressable style={styles.backdrop} onPress={closeEvent} />
          <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
            {/* Handle pill */}
            <View style={[styles.handle, { backgroundColor: theme.colors.onSurfaceVariant }]} />

            {/* Header */}
            <View style={styles.header}>
              <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
                Event Detail
              </Text>
              <View style={styles.headerActions}>
                {event && (
                  <IconButton
                    icon="pencil"
                    size={20}
                    iconColor={theme.colors.primary}
                    onPress={() => setShowEdit(true)}
                    style={styles.actionBtn}
                  />
                )}
                <IconButton
                  icon="close"
                  size={20}
                  iconColor={theme.colors.onSurfaceVariant}
                  onPress={closeEvent}
                  style={styles.actionBtn}
                />
              </View>
            </View>

            {!event ? (
              <Text style={[styles.notFound, { color: theme.colors.onSurfaceVariant }]}>
                Event not found.
              </Text>
            ) : (
              <>
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.body}
                >
                  {/* Color banner */}
                  <View
                    style={[
                      styles.colorBanner,
                      {
                        backgroundColor: color?.bg || theme.colors.primaryContainer,
                        borderLeftColor: color?.primary || theme.colors.primary,
                      },
                    ]}
                  >
                    <Text style={[styles.eventTitle, { color: color?.primary || theme.colors.primary }]}>
                      {event.title}
                    </Text>
                    {event.location ? (
                      <Text style={[styles.eventSub, { color: color?.primary }]}>
                        📍 {event.location}
                      </Text>
                    ) : null}
                  </View>

                  <DetailRow
                    label="Start"
                    value={dayjs(event.startTime).format('ddd, MMM D, YYYY · h:mm A')}
                    theme={theme}
                  />
                  <DetailRow
                    label="End"
                    value={dayjs(event.endTime).format('ddd, MMM D, YYYY · h:mm A')}
                    theme={theme}
                  />
                  <DetailRow
                    label="Repeat"
                    value={repeatLabel(event.repeat)}
                    theme={theme}
                  />
                  <DetailRow
                    label="Alert"
                    value={event.alert === 'none' ? 'None' : event.alert}
                    theme={theme}
                  />
                  {event.note ? (
                    <DetailRow label="Note" value={event.note} theme={theme} />
                  ) : null}
                  <DetailRow
                    label="Created by"
                    value={event.createdBy}
                    theme={theme}
                  />
                </ScrollView>

                {/* Delete area */}
                <View style={[styles.deleteArea, { borderTopColor: theme.colors.outline }]}>
                  <Button
                    mode="outlined"
                    buttonColor="transparent"
                    textColor={theme.colors.error}
                    onPress={handleDeletePress}
                    style={styles.deleteBtn}
                  >
                    Delete Event
                  </Button>
                </View>
              </>
            )}
          </View>
          <Portal>
            <Dialog
              visible={showDelete}
              onDismiss={() => setShowDelete(false)}
              style={{ borderRadius: 28 }}
            >
              <Dialog.Title>Delete Event?</Dialog.Title>
              <Dialog.Content>
                <Paragraph>This event will be permanently removed.</Paragraph>
              </Dialog.Content>
              <Dialog.Actions>
                <Button onPress={() => setShowDelete(false)}>Cancel</Button>
                <Button onPress={handleDeleteSingle} textColor={theme.colors.error}>
                  Delete
                </Button>
              </Dialog.Actions>
            </Dialog>
          </Portal>

          <Portal>
            <Dialog
              visible={showRepeatMenu}
              onDismiss={() => setShowRepeatMenu(false)}
              style={{ borderRadius: 28 }}
            >
              <Dialog.Title>Delete Recurring Event</Dialog.Title>
              <Dialog.Content>
                <Paragraph>Which events would you like to delete?</Paragraph>
              </Dialog.Content>
              <Dialog.Actions style={styles.repeatActions}>
                <Button onPress={handleDeleteOnlyThis} style={styles.repeatActionBtn}>
                  Only This Event
                </Button>
                <Button onPress={handleDeleteThisAndFuture} style={styles.repeatActionBtn}>
                  This and Future Events
                </Button>
                <Button
                  onPress={handleDeleteAll}
                  textColor={theme.colors.error}
                  style={styles.repeatActionBtn}
                >
                  All Events
                </Button>
                <Button onPress={() => setShowRepeatMenu(false)} style={styles.repeatActionBtn}>
                  Cancel
                </Button>
              </Dialog.Actions>
            </Dialog>
          </Portal>
          </Portal.Host>
        </Modal>
      )}

      {event && (
        <AddSheet
          visible={showEdit}
          mode="event"
          prefillData={event}
          onClose={() => setShowEdit(false)}
          onSaved={() => setShowEdit(false)}
        />
      )}
    </>
  );
}

// ── DetailRow ──────────────────────────────────────────────────────────────────

function DetailRow({ label, value, theme }) {
  return (
    <View style={[styles.detailRow, { borderBottomColor: theme.colors.outline }]}>
      <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>
        {label}
      </Text>
      <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>
        {value}
      </Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.32)' },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingBottom: 32,
    maxHeight: '82%',
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: 'center', marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 4,
    paddingBottom: 4,
  },
  headerTitle: { fontSize: 17, fontWeight: '600', flex: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  actionBtn: { margin: 0 },
  notFound: { textAlign: 'center', marginVertical: 24, paddingHorizontal: 20 },
  body: { paddingHorizontal: 20, paddingBottom: 8 },
  colorBanner: {
    borderLeftWidth: 5,
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
  },
  eventTitle: { fontSize: 20, fontWeight: '700' },
  eventSub: { fontSize: 13, marginTop: 4 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  detailLabel: { fontSize: 14 },
  detailValue: {
    fontSize: 14, fontWeight: '500',
    maxWidth: '60%', textAlign: 'right',
  },
  deleteArea: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
  deleteBtn: { borderColor: 'transparent' },
  repeatActions: {
    flexDirection: 'column', alignItems: 'stretch', paddingHorizontal: 8,
  },
  repeatActionBtn: { alignSelf: 'flex-start' },
});
