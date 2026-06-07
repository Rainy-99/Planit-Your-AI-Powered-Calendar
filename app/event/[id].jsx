// app/event/[id].jsx
import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, IconButton, Button, Divider, Dialog, Portal, Paragraph } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { useEventStore } from '../../store/eventStore';
import { EventColors } from '../../constants/colors';
import { useSettingsStore } from '../../store/settingsStore';
import AddSheet from '../../components/sheets/AddSheet';

export default function EventDetailPage() {
  const { id } = useLocalSearchParams();
  const theme   = useTheme();
  const router  = useRouter();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const modeKey  = darkMode ? 'dark' : 'light';

  const event = useEventStore((s) => s.events.find((e) => e.eventId === id));
  const { deleteEvent } = useEventStore();

  const [showEdit, setShowEdit]   = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  if (!event) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <IconButton icon="arrow-left" onPress={() => router.back()} />
        <Text style={[styles.notFound, { color: theme.colors.onSurface }]}>Event not found.</Text>
      </SafeAreaView>
    );
  }

  const color = EventColors[event.color]?.[modeKey];

  async function handleDelete() {
    await deleteEvent(event.eventId);
    setShowDelete(false);
    router.back();
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.colors.outline }]}>
        <IconButton icon="arrow-left" onPress={() => router.back()} iconColor={theme.colors.onSurface} />
        <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]} numberOfLines={1}>
          Event Detail
        </Text>
        <IconButton icon="pencil" onPress={() => setShowEdit(true)} iconColor={theme.colors.primary} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {/* Color banner */}
        <View style={[styles.colorBanner, { backgroundColor: color?.bg || theme.colors.primaryContainer, borderLeftColor: color?.primary || theme.colors.primary }]}>
          <Text style={[styles.eventTitle, { color: color?.primary || theme.colors.primary }]}>{event.title}</Text>
          {event.location ? (
            <Text style={[styles.eventSub, { color: color?.primary }]}>📍 {event.location}</Text>
          ) : null}
        </View>

        <DetailRow icon="clock-outline" label="Start" value={dayjs(event.startTime).format('ddd, MMM D, YYYY · h:mm A')} theme={theme} />
        <DetailRow icon="clock-check-outline" label="End" value={dayjs(event.endTime).format('ddd, MMM D, YYYY · h:mm A')} theme={theme} />
        {event.repeat?.frequency !== 'none' && (
          <DetailRow icon="repeat" label="Repeat" value={event.repeat.frequency} theme={theme} />
        )}
        <DetailRow icon="bell-outline" label="Alert" value={event.alert === 'none' ? 'None' : event.alert} theme={theme} />
        {event.note ? <DetailRow icon="note-outline" label="Note" value={event.note} theme={theme} /> : null}
        <DetailRow icon="calendar-account" label="Created by" value={event.createdBy} theme={theme} />
      </ScrollView>

      {/* Delete */}
      <View style={[styles.deleteArea, { borderTopColor: theme.colors.outline }]}>
        <Button mode="outlined" buttonColor="transparent" textColor={theme.colors.error} onPress={() => setShowDelete(true)} style={styles.deleteBtn}>
          Delete Event
        </Button>
      </View>

      {/* Edit sheet */}
      <AddSheet visible={showEdit} mode="event" prefillData={event} onClose={() => setShowEdit(false)} onSaved={() => setShowEdit(false)} />

      {/* Delete dialog */}
      <Portal>
        <Dialog visible={showDelete} onDismiss={() => setShowDelete(false)} style={{ borderRadius: 28 }}>
          <Dialog.Title>Delete Event?</Dialog.Title>
          <Dialog.Content><Paragraph>This event will be permanently removed.</Paragraph></Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowDelete(false)}>Cancel</Button>
            <Button onPress={handleDelete} textColor={theme.colors.error}>Delete</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

function DetailRow({ icon, label, value, theme }) {
  return (
    <View style={[styles.detailRow, { borderBottomColor: theme.colors.outline }]}>
      <Text style={[styles.detailLabel, { color: theme.colors.onSurfaceVariant }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: theme.colors.onSurface }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600' },
  body: { padding: 16, gap: 0 },
  colorBanner: { borderLeftWidth: 5, borderRadius: 10, padding: 16, marginBottom: 16 },
  eventTitle: { fontSize: 20, fontWeight: '700' },
  eventSub: { fontSize: 13, marginTop: 4 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  detailLabel: { fontSize: 14 },
  detailValue: { fontSize: 14, fontWeight: '500', maxWidth: '60%', textAlign: 'right' },
  deleteArea: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
  deleteBtn: { borderColor: 'transparent' },
  notFound: { textAlign: 'center', marginTop: 40 },
});
