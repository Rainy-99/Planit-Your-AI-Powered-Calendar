// components/sheets/AddSheet.jsx
import React, { useState, useEffect, useRef } from "react";
import {
  Animated,
  View,
  Text,
  ScrollView,
  Modal,
  Pressable,
  Keyboard,
  useWindowDimensions,
  StyleSheet,
  Platform,
  TouchableOpacity,
  TextInput as RNTextInput,
} from "react-native";
import { useTheme, Switch, Snackbar, RadioButton } from "react-native-paper";
import dayjs from "dayjs";
import DatePickerSheet from "../common/DatePickerSheet";
import TimePickerSheet from "../common/TimePickerSheet";
import { useEventStore } from "../../store/eventStore";
import { useTaskStore } from "../../store/taskStore";
import { EventColors } from "../../constants/colors";
import { DEFAULT_REPEAT } from "../../types/event";
import { useSettingsStore } from "../../store/settingsStore";

const COLORS = ["purple", "red", "green", "blue"];

const EVENT_ALERT_OPTIONS = [
  { label: "None", value: "none" },
  { label: "5 min before", value: "5min" },
  { label: "30 min before", value: "30min" },
  { label: "1 hour before", value: "1hour" },
];
const TASK_ALERT_OPTIONS = [
  { label: "None", value: "none" },
  { label: "1 day before", value: "1day" },
  { label: "1 hour before", value: "1hour" },
  { label: "30 min before", value: "30min" },
];

const ALERT_LABEL = {
  none: "None",
  "5min": "5 min before",
  "30min": "30 min before",
  "1hour": "1 hour before",
  "1day": "1 day before",
};

const FREQ_OPTIONS = [
  { label: "Does not repeat", value: "none" },
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Yearly", value: "yearly" },
];
const FREQ_LABEL = {
  none: "Does not repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};
const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const END_OPTIONS = [
  { label: "No end", value: "none" },
  { label: "On date", value: "date" },
  { label: "After N occurrences", value: "count" },
];

export default function AddSheet({
  visible,
  mode = "event",
  prefillDate,
  prefillData,
  onClose,
  onSaved,
}) {
  const theme = useTheme();
  const darkMode = useSettingsStore((s) => s.darkMode);
  const modeKey = darkMode ? "dark" : "light";
  const isEdit = !!prefillData?.eventId || !!prefillData?.taskId;
  const { height: screenH } = useWindowDimensions();
  const kbOffset = useRef(new Animated.Value(0)).current;
  const titleRef = useRef(null);

  const [title, setTitle] = useState("");
  const [color, setColor] = useState("purple");
  const [isAllDay, setIsAllDay] = useState(false);
  const [startTime, setStart] = useState(dayjs().toDate());
  const [endTime, setEnd] = useState(dayjs().add(1, "hour").toDate());
  const [location, setLocation] = useState("");
  const [alert, setAlert] = useState("none");
  const [note, setNote] = useState("");
  const [deadline, setDeadline] = useState(dayjs().add(1, "day").toDate());
  const [repeat, setRepeat] = useState(DEFAULT_REPEAT);

  const [datePickerField, setDatePickerField] = useState(null);
  const [timePickerField, setTimePickerField] = useState(null);
  const [showAlertPicker, setShowAlertPicker] = useState(false);
  const [showRepeatPicker, setShowRepeatPicker] = useState(false);

  // Repeat sub-state (mirrors repeat object while picker is open)
  const [rFreq, setRFreq] = useState("none");
  const [rInterval, setRInterval] = useState(1);
  const [rIntervalText, setRIntervalText] = useState("1");
  const [rWeekDays, setRWeekDays] = useState([]);
  const [rEndCond, setREndCond] = useState("none");
  const [rEndDate, setREndDate] = useState(dayjs().add(3, "month").toDate());
  const [rEndCount, setREndCount] = useState(10);
  const [rEndCountText, setREndCountText] = useState("10");

  const [snackMsg, setSnackMsg] = useState("");
  const [snackVisible, setSnackVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const { addEvent, updateEvent } = useEventStore();
  const { addTask, updateTask } = useTaskStore();

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvent, (e) => {
      Animated.timing(kbOffset, {
        toValue: e.endCoordinates.height,
        duration: e.duration ?? 250,
        useNativeDriver: false,
      }).start();
    });
    const hide = Keyboard.addListener(hideEvent, (e) => {
      Animated.timing(kbOffset, {
        toValue: 0,
        duration: e.duration ?? 200,
        useNativeDriver: false,
      }).start();
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      kbOffset.setValue(0);
      return;
    }
    const t = setTimeout(() => titleRef.current?.focus(), 50);
    if (prefillData) {
      const allDay = prefillData.isAllDay || false;
      setTitle(prefillData.title || "");
      setColor(prefillData.color || "purple");
      setIsAllDay(allDay);
      setStart(
        prefillData.startTime
          ? new Date(prefillData.startTime)
          : dayjs().toDate(),
      );
      setEnd(
        prefillData.endTime
          ? new Date(prefillData.endTime)
          : dayjs().add(1, "hour").toDate(),
      );
      setLocation(prefillData.location || "");
      setAlert(prefillData.alert || "none");
      setNote(prefillData.note || "");
      setDeadline(
        prefillData.deadline
          ? new Date(prefillData.deadline)
          : dayjs().add(1, "day").toDate(),
      );
      const r = prefillData.repeat || DEFAULT_REPEAT;
      setRepeat(r);
      setRFreq(r.frequency);
      setRInterval(r.interval || 1);
      setRIntervalText(String(r.interval || 1));
      setRWeekDays(r.weekDays || []);
      setREndCond(r.endCondition || "none");
      if (r.endDate) setREndDate(new Date(r.endDate));
      if (r.endCount) setREndCount(r.endCount);
      setREndCountText(String(r.endCount || 10));
    } else if (prefillDate) {
      const d = dayjs(prefillDate);
      setStart(d.hour(10).minute(0).toDate());
      setEnd(d.hour(11).minute(0).toDate());
      setDeadline(d.hour(23).minute(59).toDate());
      setRepeat(DEFAULT_REPEAT);
      setRFreq("none");
      setRInterval(1);
      setRIntervalText("1");
      setREndCount(10);
      setREndCountText("10");
    } else {
      setTitle("");
      setColor("purple");
      setIsAllDay(false);
      setStart(dayjs().toDate());
      setEnd(dayjs().add(1, "hour").toDate());
      setLocation("");
      setAlert("none");
      setNote("");
      setDeadline(dayjs().add(1, "day").toDate());
      setRepeat(DEFAULT_REPEAT);
      setRFreq("none");
      setRInterval(1);
      setRIntervalText("1");
      setREndCount(10);
      setREndCountText("10");
    }
    return () => clearTimeout(t);
  }, [visible, prefillData, prefillDate]);

  async function handleSave() {
    if (!title.trim() || saving) return;
    if (
      mode === "event" &&
      !isAllDay &&
      dayjs(endTime).isBefore(dayjs(startTime))
    ) {
      setSnackMsg("End time must be after start time");
      setSnackVisible(true);
      return;
    }
    if (
      repeat.endCondition === "count" &&
      (!repeat.endCount || repeat.endCount < 1)
    ) {
      setSnackMsg("Please enter a valid number of occurrences.");
      setSnackVisible(true);
      return;
    }
    setSaving(true);
    try {
      if (mode === "event") {
        const startISO = isAllDay
          ? dayjs(startTime).startOf("day").toISOString()
          : dayjs(startTime).toISOString();
        const endISO = isAllDay
          ? dayjs(endTime).endOf("day").toISOString()
          : dayjs(endTime).toISOString();
        const payload = {
          title: title.trim(),
          color,
          isAllDay,
          startTime: startISO,
          endTime: endISO,
          location,
          alert,
          note,
          repeat,
        };
        if (isEdit) await updateEvent(prefillData.eventId, payload);
        else await addEvent(payload);
      } else {
        const payload = {
          title: title.trim(),
          deadline: dayjs(deadline).toISOString(),
          alert,
          note,
        };
        if (isEdit) await updateTask(prefillData.taskId, payload);
        else await addTask(payload);
      }
      onSaved?.();
      onClose();
    } catch {
      setSnackMsg("Failed to save. Please try again.");
      setSnackVisible(true);
    } finally {
      setSaving(false);
    }
  }

  function handleDateConfirm(date) {
    if (datePickerField === "start") setStart(date);
    else if (datePickerField === "end") setEnd(date);
    else if (datePickerField === "deadline") setDeadline(date);
    else if (datePickerField === "repeatEnd") setREndDate(date);
    setDatePickerField(null);
  }

  function handleTimeConfirm(date) {
    if (timePickerField === "start") setStart(date);
    else if (timePickerField === "end") setEnd(date);
    else if (timePickerField === "deadline") setDeadline(date);
    setTimePickerField(null);
  }

  function handleRepeatSave() {
    const built = {
      frequency: rFreq,
      interval: rFreq === "none" ? 1 : parseInt(rInterval) || 1,
      weekDays: rFreq === "weekly" ? rWeekDays : [],
      monthDay: rFreq === "monthly" ? dayjs(startTime).date() : null,
      endCondition: rFreq === "none" ? "none" : rEndCond,
      endDate:
        rFreq !== "none" && rEndCond === "date"
          ? dayjs(rEndDate).toISOString()
          : null,
      endCount:
        rFreq !== "none" && rEndCond === "count"
          ? parseInt(rEndCount) || 10
          : null,
      excludeDates: repeat.excludeDates || [],
    };
    setRepeat(built);
    setShowRepeatPicker(false);
  }

  function handleRIntervalBlur() {
    const parsed = parseInt(rIntervalText) || 0;
    if (parsed < 1 || rIntervalText.trim() === "") {
      setRInterval(1);
      setRIntervalText("1");
    } else {
      setRInterval(parsed);
      setRIntervalText(String(parsed));
    }
  }

  function handleREndCountBlur() {
    const parsed = parseInt(rEndCountText) || 0;
    if (parsed < 1 || rEndCountText.trim() === "") {
      setREndCount(1);
      setREndCountText("1");
    } else {
      setREndCount(parsed);
      setREndCountText(String(parsed));
    }
  }

  function toggleWeekDay(idx) {
    setRWeekDays((prev) =>
      prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx],
    );
  }

  const alertOptions =
    mode === "event" ? EVENT_ALERT_OPTIONS : TASK_ALERT_OPTIONS;
  const repeatLabel = FREQ_LABEL[repeat.frequency] || "Does not repeat";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: theme.colors.surface,
            marginBottom: kbOffset,
            maxHeight: kbOffset.interpolate({
              inputRange: [0, screenH * 0.92],
              outputRange: [screenH * 0.92, 0],
              extrapolate: "clamp",
            }),
          },
          mode === "event" && {
            height: kbOffset.interpolate({
              inputRange: [0, screenH * 0.1, screenH * 0.92],
              outputRange: [screenH * 0.82, screenH * 0.82, screenH * 0.1],
              extrapolate: "clamp",
            }),
          },
        ]}
      >
        <View
          style={[
            styles.handle,
            { backgroundColor: theme.colors.onSurfaceVariant },
          ]}
        />

        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Text style={[styles.cancelBtn, { color: theme.colors.primary }]}>
              Cancel
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            style={[
              styles.saveBtn,
              {
                backgroundColor: saving
                  ? theme.colors.surfaceVariant
                  : theme.colors.primary,
              },
            ]}
          >
            <Text
              style={[
                styles.saveBtnText,
                saving && { color: theme.colors.onSurfaceVariant },
              ]}
            >
              {saving ? "Saving…" : "Save"}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={[styles.body, mode === "event" && { flex: 1 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Title */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.colors.surfaceVariant },
            ]}
          >
            <RNTextInput
              ref={titleRef}
              placeholder="Add title..."
              placeholderTextColor={theme.colors.onSurfaceVariant}
              value={title}
              onChangeText={setTitle}
              style={[styles.titleInput, { color: theme.colors.onSurface }]}
            />
          </View>

          {mode === "event" && (
            <>
              {/* Color */}
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <View style={styles.cardRow}>
                  <Text
                    style={[
                      styles.cardLabel,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                  >
                    Color
                  </Text>
                  <View style={styles.colorRow}>
                    {COLORS.map((c) => {
                      const col = EventColors[c]?.[modeKey];
                      return (
                        <TouchableOpacity
                          key={c}
                          onPress={() => setColor(c)}
                          style={[
                            styles.colorDot,
                            { backgroundColor: col?.primary },
                            color === c && styles.colorDotSelected,
                          ]}
                        />
                      );
                    })}
                  </View>
                </View>
              </View>

              {/* All-day */}
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <View style={styles.cardRow}>
                  <Text
                    style={[
                      styles.cardLabel,
                      { color: theme.colors.onSurface },
                    ]}
                  >
                    All-day
                  </Text>
                  <Switch
                    value={isAllDay}
                    onValueChange={setIsAllDay}
                    color={theme.colors.primary}
                  />
                </View>
              </View>

              {/* Starts */}
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <View style={styles.cardRow}>
                  <Text
                    style={[
                      styles.cardLabel,
                      { color: theme.colors.onSurface },
                    ]}
                  >
                    Starts
                  </Text>
                  <View style={styles.pillRow}>
                    <TouchableOpacity
                      onPress={() => setDatePickerField("start")}
                      style={[
                        styles.pill,
                        { backgroundColor: theme.colors.primary },
                      ]}
                    >
                      <Text style={styles.pillText}>
                        {dayjs(startTime).format("MMM D, YYYY")}
                      </Text>
                    </TouchableOpacity>
                    {!isAllDay && (
                      <TouchableOpacity
                        onPress={() => setTimePickerField("start")}
                        style={[
                          styles.pill,
                          { backgroundColor: theme.colors.primary },
                        ]}
                      >
                        <Text style={styles.pillText}>
                          {dayjs(startTime).format("h:mm A")}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>

              {/* Ends — date always shown; time hidden when all-day */}
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <View style={styles.cardRow}>
                  <Text
                    style={[
                      styles.cardLabel,
                      { color: theme.colors.onSurface },
                    ]}
                  >
                    Ends
                  </Text>
                  <View style={styles.pillRow}>
                    <TouchableOpacity
                      onPress={() => setDatePickerField("end")}
                      style={[
                        styles.pill,
                        { backgroundColor: theme.colors.primary },
                      ]}
                    >
                      <Text style={styles.pillText}>
                        {dayjs(endTime).format("MMM D, YYYY")}
                      </Text>
                    </TouchableOpacity>
                    {!isAllDay && (
                      <TouchableOpacity
                        onPress={() => setTimePickerField("end")}
                        style={[
                          styles.pill,
                          { backgroundColor: theme.colors.primary },
                        ]}
                      >
                        <Text style={styles.pillText}>
                          {dayjs(endTime).format("h:mm A")}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>

              {/* Repeat */}
              <TouchableOpacity
                style={[
                  styles.card,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
                onPress={() => setShowRepeatPicker(true)}
                activeOpacity={0.7}
              >
                <View style={styles.cardRow}>
                  <Text
                    style={[
                      styles.cardLabel,
                      { color: theme.colors.onSurface },
                    ]}
                  >
                    Repeat
                  </Text>
                  <Text
                    style={[
                      styles.cardValue,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                  >
                    {repeatLabel}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Location */}
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <View style={styles.cardRow}>
                  <Text
                    style={[
                      styles.cardLabel,
                      { color: theme.colors.onSurface },
                    ]}
                  >
                    Location
                  </Text>
                  <RNTextInput
                    placeholder="Add location..."
                    placeholderTextColor={theme.colors.onSurfaceVariant}
                    value={location}
                    onChangeText={setLocation}
                    style={[
                      styles.inlineInput,
                      { color: theme.colors.onSurface },
                    ]}
                  />
                </View>
              </View>
            </>
          )}

          {mode === "task" && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.colors.surfaceVariant },
              ]}
            >
              <View style={styles.cardRow}>
                <Text
                  style={[styles.cardLabel, { color: theme.colors.onSurface }]}
                >
                  Deadline
                </Text>
                <View style={styles.pillRow}>
                  <TouchableOpacity
                    onPress={() => setDatePickerField("deadline")}
                    style={[
                      styles.pill,
                      { backgroundColor: theme.colors.primary },
                    ]}
                  >
                    <Text style={styles.pillText}>
                      {dayjs(deadline).format("MMM D, YYYY")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setTimePickerField("deadline")}
                    style={[
                      styles.pill,
                      { backgroundColor: theme.colors.primary },
                    ]}
                  >
                    <Text style={styles.pillText}>
                      {dayjs(deadline).format("h:mm A")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Alert — tappable */}
          <TouchableOpacity
            style={[
              styles.card,
              { backgroundColor: theme.colors.surfaceVariant },
            ]}
            onPress={() => setShowAlertPicker(true)}
            activeOpacity={0.7}
          >
            <View style={styles.cardRow}>
              <Text
                style={[styles.cardLabel, { color: theme.colors.onSurface }]}
              >
                Alert
              </Text>
              <Text
                style={[
                  styles.cardValue,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                {ALERT_LABEL[alert] || "None"}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Note */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.colors.surfaceVariant },
            ]}
          >
            <View style={styles.cardRow}>
              <Text
                style={[styles.cardLabel, { color: theme.colors.onSurface }]}
              >
                Note
              </Text>
              <RNTextInput
                placeholder="Add note..."
                placeholderTextColor={theme.colors.onSurfaceVariant}
                value={note}
                onChangeText={setNote}
                multiline
                style={[styles.inlineInput, { color: theme.colors.onSurface }]}
              />
            </View>
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>
      </Animated.View>

      {/* Alert picker modal */}
      <Modal
        visible={showAlertPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAlertPicker(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setShowAlertPicker(false)}
        />
        <View
          style={[
            styles.pickerSheet,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <Text style={[styles.pickerTitle, { color: theme.colors.onSurface }]}>
            Alert
          </Text>
          <RadioButton.Group
            onValueChange={(val) => {
              setAlert(val);
              setShowAlertPicker(false);
            }}
            value={alert}
          >
            {alertOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={styles.radioRow}
                onPress={() => {
                  setAlert(opt.value);
                  setShowAlertPicker(false);
                }}
              >
                <RadioButton value={opt.value} color={theme.colors.primary} />
                <Text
                  style={[styles.radioLabel, { color: theme.colors.onSurface }]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </RadioButton.Group>
        </View>
      </Modal>

      {/* Repeat picker modal */}
      <Modal
        visible={showRepeatPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRepeatPicker(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setShowRepeatPicker(false)}
        />
        <View
          style={[
            styles.repeatSheet,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <View style={styles.repeatHeader}>
            <TouchableOpacity onPress={() => setShowRepeatPicker(false)}>
              <Text style={[styles.cancelBtn, { color: theme.colors.primary }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <Text
              style={[styles.repeatTitle, { color: theme.colors.onSurface }]}
            >
              Repeat
            </Text>
            <TouchableOpacity onPress={handleRepeatSave}>
              <Text
                style={[
                  styles.cancelBtn,
                  { color: theme.colors.primary, fontWeight: "700" },
                ]}
              >
                Done
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.repeatBody}
            showsVerticalScrollIndicator={false}
          >
            {/* Frequency */}
            <Text
              style={[
                styles.repeatSectionLabel,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              Frequency
            </Text>
            <View
              style={[
                styles.card,
                { backgroundColor: theme.colors.surfaceVariant },
              ]}
            >
              <RadioButton.Group onValueChange={setRFreq} value={rFreq}>
                {FREQ_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={styles.radioRow}
                    onPress={() => setRFreq(opt.value)}
                  >
                    <RadioButton
                      value={opt.value}
                      color={theme.colors.primary}
                    />
                    <Text
                      style={[
                        styles.radioLabel,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </RadioButton.Group>
            </View>

            {/* Interval (for daily/weekly/monthly) */}
            {rFreq !== "none" && rFreq !== "yearly" && (
              <>
                <Text
                  style={[
                    styles.repeatSectionLabel,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  Every
                </Text>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.colors.surfaceVariant },
                  ]}
                >
                  <View style={styles.cardRow}>
                    <Text
                      style={[
                        styles.cardLabel,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      {rFreq === "daily"
                        ? "Days"
                        : rFreq === "weekly"
                          ? "Weeks"
                          : "Months"}
                    </Text>
                    <RNTextInput
                      keyboardType="number-pad"
                      value={rIntervalText}
                      onChangeText={setRIntervalText}
                      onBlur={handleRIntervalBlur}
                      style={[
                        styles.intervalInput,
                        {
                          color: theme.colors.onSurface,
                          borderColor: theme.colors.outline,
                        },
                      ]}
                    />
                  </View>
                </View>
              </>
            )}

            {/* Week days (only for weekly) */}
            {rFreq === "weekly" && (
              <>
                <Text
                  style={[
                    styles.repeatSectionLabel,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  On
                </Text>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: theme.colors.surfaceVariant,
                      paddingVertical: 12,
                    },
                  ]}
                >
                  <View style={styles.weekDayRow}>
                    {WEEK_DAYS.map((day, idx) => (
                      <TouchableOpacity
                        key={day}
                        onPress={() => toggleWeekDay(idx)}
                        style={[
                          styles.weekDayChip,
                          rWeekDays.includes(idx)
                            ? { backgroundColor: theme.colors.primary }
                            : {
                                backgroundColor: theme.colors.background,
                                borderWidth: 1,
                                borderColor: theme.colors.outline,
                              },
                        ]}
                      >
                        <Text
                          style={[
                            styles.weekDayText,
                            {
                              color: rWeekDays.includes(idx)
                                ? "#fff"
                                : theme.colors.onSurface,
                            },
                          ]}
                        >
                          {day}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            )}

            {/* End condition */}
            {rFreq !== "none" && (
              <>
                <Text
                  style={[
                    styles.repeatSectionLabel,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  End
                </Text>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.colors.surfaceVariant },
                  ]}
                >
                  <RadioButton.Group
                    onValueChange={setREndCond}
                    value={rEndCond}
                  >
                    {END_OPTIONS.map((opt) => (
                      <TouchableOpacity
                        key={opt.value}
                        style={styles.radioRow}
                        onPress={() => setREndCond(opt.value)}
                      >
                        <RadioButton
                          value={opt.value}
                          color={theme.colors.primary}
                        />
                        <Text
                          style={[
                            styles.radioLabel,
                            { color: theme.colors.onSurface },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </RadioButton.Group>
                </View>

                {rEndCond === "date" && (
                  <TouchableOpacity
                    style={[
                      styles.card,
                      { backgroundColor: theme.colors.surfaceVariant },
                    ]}
                    onPress={() => setDatePickerField("repeatEnd")}
                    activeOpacity={0.7}
                  >
                    <View style={styles.cardRow}>
                      <Text
                        style={[
                          styles.cardLabel,
                          { color: theme.colors.onSurface },
                        ]}
                      >
                        End Date
                      </Text>
                      <Text
                        style={[
                          styles.cardValue,
                          { color: theme.colors.primary },
                        ]}
                      >
                        {dayjs(rEndDate).format("MMM D, YYYY")}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}

                {rEndCond === "count" && (
                  <View
                    style={[
                      styles.card,
                      { backgroundColor: theme.colors.surfaceVariant },
                    ]}
                  >
                    <View style={styles.cardRow}>
                      <Text
                        style={[
                          styles.cardLabel,
                          { color: theme.colors.onSurface },
                        ]}
                      >
                        Occurrences
                      </Text>
                      <RNTextInput
                        keyboardType="number-pad"
                        value={rEndCountText}
                        onChangeText={setREndCountText}
                        onBlur={handleREndCountBlur}
                        style={[
                          styles.intervalInput,
                          {
                            color: theme.colors.onSurface,
                            borderColor: theme.colors.outline,
                          },
                        ]}
                      />
                    </View>
                  </View>
                )}
              </>
            )}

            <View style={{ height: 32 }} />
          </ScrollView>
        </View>
      </Modal>

      <Snackbar
        visible={snackVisible}
        onDismiss={() => setSnackVisible(false)}
        duration={3000}
      >
        {snackMsg}
      </Snackbar>

      <DatePickerSheet
        visible={datePickerField !== null}
        value={
          datePickerField === "start"
            ? startTime
            : datePickerField === "end"
              ? endTime
              : datePickerField === "repeatEnd"
                ? rEndDate
                : deadline
        }
        onConfirm={handleDateConfirm}
        onClose={() => setDatePickerField(null)}
      />
      <TimePickerSheet
        visible={timePickerField !== null}
        value={
          timePickerField === "start"
            ? startTime
            : timePickerField === "end"
              ? endTime
              : deadline
        }
        onConfirm={handleTimeConfirm}
        onClose={() => setTimePickerField(null)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.32)" },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingBottom: 0,
    maxHeight: "92%",
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  cancelBtn: { fontSize: 16 },
  saveBtn: { paddingHorizontal: 24, paddingVertical: 8, borderRadius: 20 },
  saveBtnText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  body: { paddingHorizontal: 16 },
  card: { borderRadius: 12, marginBottom: 10, paddingHorizontal: 16 },
  titleInput: { fontSize: 17, paddingVertical: 16, fontWeight: "400" },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    minHeight: 52,
  },
  cardLabel: { fontSize: 15 },
  cardValue: { fontSize: 15 },
  inlineInput: { flex: 1, textAlign: "right", fontSize: 15 },
  colorRow: { flexDirection: "row", gap: 12 },
  colorDot: { width: 28, height: 28, borderRadius: 14 },
  colorDotSelected: {
    borderWidth: 2.5,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  pillRow: { flexDirection: "row", gap: 8 },
  pill: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  pillText: { color: "#fff", fontSize: 13, fontWeight: "500" },
  // Alert / picker
  pickerSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 16,
    paddingBottom: 40,
    paddingHorizontal: 8,
  },
  pickerTitle: {
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 8,
  },
  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  radioLabel: { fontSize: 15, marginLeft: 4 },
  // Repeat picker
  repeatSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "90%",
    paddingTop: 12,
  },
  repeatHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  repeatTitle: { fontSize: 17, fontWeight: "600" },
  repeatBody: { paddingHorizontal: 16 },
  repeatSectionLabel: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.1,
    paddingLeft: 4,
    marginBottom: 4,
    marginTop: 8,
  },
  weekDayRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 4,
  },
  weekDayChip: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  weekDayText: { fontSize: 12, fontWeight: "600" },
  intervalInput: {
    width: 56,
    textAlign: "center",
    fontSize: 15,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
});
