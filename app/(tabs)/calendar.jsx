// app/(tabs)/calendar.jsx
import React, { useState, useMemo, useRef, useCallback, useEffect } from "react";
import {
  View, Text, TouchableOpacity, TouchableWithoutFeedback, StyleSheet,
  Animated as RNAnimated, Easing as RNEasing, Dimensions,
} from "react-native";
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, runOnJS, Easing, cancelAnimation,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme, FAB, IconButton, Icon } from "react-native-paper";
import dayjs from "dayjs";
import { useEventStore } from "../../store/eventStore";
import { useTaskStore } from "../../store/taskStore";
import MonthView from "../../components/calendar/MonthView";
import WeekView from "../../components/calendar/WeekView";
import TodayView from "../../components/calendar/TodayView";
import DaySheet from "../../components/sheets/DaySheet";
import AddSheet from "../../components/sheets/AddSheet";
import ChatBottomSheet from "../../components/sheets/ChatBottomSheet";
import MonthYearPicker from "../../components/common/MonthYearPicker";
import { expandRepeatEvents } from "../../lib/repeatUtils";
import { useDetailSheetStore } from "../../store/detailSheetStore";

const VIEWS = ["Month", "Week", "Today"];

export default function CalendarScreen() {
  const theme = useTheme();
  const { openEvent, openTask } = useDetailSheetStore();
  const events = useEventStore((s) => s.events);
  const tasks = useTaskStore((s) => s.tasks);

  const [viewIndex, setViewIndex] = useState(0);
  const [currentDate, setCurrentDate] = useState(dayjs());

  const [daySheetDate, setDaySheetDate] = useState(null);
  const [showDaySheet, setShowDaySheet] = useState(false);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [addSheetDate, setAddSheetDate] = useState(null);
  const [dropdownMounted, setDropdownMounted] = useState(false);
  const [buttonLayout, setButtonLayout] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const screenWidth = Dimensions.get("window").width;

  // ── View dropdown animation (RN built-in Animated) ────────────────────────
  const viewPillRef = useRef(null);
  const dropdownOpacity = useRef(new RNAnimated.Value(0)).current;
  const dropdownTranslateY = useRef(new RNAnimated.Value(-8)).current;

  function openViewMenu() {
    viewPillRef.current.measure((_x, _y, width, height, pageX, pageY) => {
      dropdownOpacity.setValue(0);
      dropdownTranslateY.setValue(-8);
      setButtonLayout({ x: pageX, y: pageY, width, height });
      setDropdownMounted(true);
      RNAnimated.parallel([
        RNAnimated.timing(dropdownOpacity, {
          toValue: 1,
          duration: 180,
          easing: RNEasing.out(RNEasing.ease),
          useNativeDriver: true,
        }),
        RNAnimated.timing(dropdownTranslateY, {
          toValue: 0,
          duration: 180,
          easing: RNEasing.out(RNEasing.ease),
          useNativeDriver: true,
        }),
      ]).start();
    });
  }

  function closeViewMenu() {
    RNAnimated.parallel([
      RNAnimated.timing(dropdownOpacity, {
        toValue: 0,
        duration: 180,
        easing: RNEasing.out(RNEasing.ease),
        useNativeDriver: true,
      }),
      RNAnimated.timing(dropdownTranslateY, {
        toValue: -8,
        duration: 180,
        easing: RNEasing.out(RNEasing.ease),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setDropdownMounted(false);
    });
  }

  // Only recompute when the year/month changes, not on every day navigation in Today view.
  // expandRepeatEvents uses a ±1-month window, so day-level changes within the same
  // month produce identical output.
  const expandKey = `${currentDate.year()}-${currentDate.month()}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const expandedEvents = useMemo(() => expandRepeatEvents(events, currentDate), [events, expandKey]);

  const month = currentDate.month();
  const year = currentDate.year();

  const goBack = useCallback(() => {
    if (viewIndex === 0) setCurrentDate((d) => d.subtract(1, "month"));
    else if (viewIndex === 1) setCurrentDate((d) => d.subtract(1, "week"));
    else setCurrentDate((d) => d.subtract(1, "day"));
  }, [viewIndex]);
  const goForward = useCallback(() => {
    if (viewIndex === 0) setCurrentDate((d) => d.add(1, "month"));
    else if (viewIndex === 1) setCurrentDate((d) => d.add(1, "week"));
    else setCurrentDate((d) => d.add(1, "day"));
  }, [viewIndex]);
  function goToday() {
    setCurrentDate(dayjs());
  }

  // Stable refs so the memoized gesture always calls the latest goBack/goForward
  // without needing to be recreated when viewIndex changes.
  const goBackRef = useRef(goBack);
  const goForwardRef = useRef(goForward);
  goBackRef.current = goBack;
  goForwardRef.current = goForward;
  const fireGoBack = useCallback(() => goBackRef.current(), []);
  const fireGoForward = useCallback(() => goForwardRef.current(), []);

  function handleDatePress(date) {
    setDaySheetDate(date);
    setShowDaySheet(true);
  }

  function handleAddFromFAB() {
    const prefill = viewIndex === 1 ? currentDate.startOf('week') : viewIndex === 2 ? currentDate : null;
    setAddSheetDate(prefill);
    setShowAddSheet(true);
  }

  function handleAddFromDay() {
    setShowDaySheet(false);
    setAddSheetDate(daySheetDate);
    setShowAddSheet(true);
  }

  const weekStart = currentDate.startOf("week");
  const titleText = currentDate.format("YYYY, MMM").toUpperCase();

  // ── Month/year picker ──────────────────────────────────────────────────────
  const appBarRef = useRef(null);

  const pickerRef = useRef(null);
  const [pickerMonth, setPickerMonth] = useState(currentDate.month());
  const [pickerYear, setPickerYear] = useState(currentDate.year());

  const arrowRotation = useSharedValue(0);
  const arrowStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${arrowRotation.value}deg` }],
  }));

  function openPicker() {
    setPickerMonth(currentDate.month());
    setPickerYear(currentDate.year());
    pickerRef.current?.present();
    arrowRotation.value = withTiming(180, { duration: 200 });
  }

  function handlePickerClose() {
    arrowRotation.value = withTiming(0, { duration: 200 });
  }

  function handlePickerConfirm(month, year) {
    setCurrentDate(
      dayjs(`${year}-${String(month + 1).padStart(2, '0')}-01`)
    );
  }

  // ── Swipe-to-navigate ──────────────────────────────────────────────────────
  const translateX = useSharedValue(0);
  const opacity    = useSharedValue(1);

  useEffect(() => {
    return () => {
      cancelAnimation(translateX);
      cancelAnimation(opacity);
    };
  }, [translateX, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity:   opacity.value,
  }));

  const swipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-20, 20])
        // failOffsetY raised to ±30: the original ±10 caused RNGH v2 to fire
        // touchesCancelled on child TouchableOpacity elements for any tap with
        // slight vertical movement (>10 px is common on real devices), making
        // the entire calendar completely untappable.
        .failOffsetY([-30, 30])
        .onEnd((e) => {
          'worklet';
          if (e.translationX < -50) {
            translateX.value = withTiming(-30, { duration: 110, easing: Easing.out(Easing.cubic) });
            opacity.value = withTiming(0, { duration: 110, easing: Easing.out(Easing.cubic) }, () => {
              'worklet';
              // Always fire — removed `if (!done) return` which left opacity/translateX
              // stuck at 0/±30 when animations were interrupted by a rapid second swipe.
              runOnJS(fireGoForward)();
              translateX.value = 30;
              translateX.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) });
              opacity.value    = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
            });
          } else if (e.translationX > 50) {
            translateX.value = withTiming(30, { duration: 110, easing: Easing.out(Easing.cubic) });
            opacity.value = withTiming(0, { duration: 110, easing: Easing.out(Easing.cubic) }, () => {
              'worklet';
              runOnJS(fireGoBack)();
              translateX.value = -30;
              translateX.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) });
              opacity.value    = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
            });
          } else {
            // Sub-threshold swipe: always reset to clean state.
            translateX.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) });
            opacity.value    = withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) });
          }
        })
        .onFinalize((_, success) => {
          'worklet';
          // Only reset on external cancellation (success=false).
          // For a normal end (success=true), onEnd already started the navigation
          // animation — resetting here would immediately cancel it.
          // Since this gesture has no onUpdate that moves translateX/opacity,
          // on cancellation the values are still at their resting state (1/0),
          // so these withTiming calls are no-ops in most cases but guarantee
          // a clean slate if something unusual happened.
          if (!success) {
            opacity.value    = withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) });
            translateX.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) });
          }
        }),
    [fireGoBack, fireGoForward, translateX, opacity],
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      {/* AppBar */}
      <View
        ref={appBarRef}
        style={styles.appBar}
      >
        {/* Left: nav arrows + title */}
        <View style={styles.navCluster}>
          <IconButton
            icon="chevron-left"
            size={22}
            onPress={goBack}
            iconColor={theme.colors.onSurface}
            style={styles.navBtn}
          />
          <TouchableOpacity onPress={openPicker} style={styles.titleBtn}>
            <Text style={[styles.monthTitle, { color: theme.colors.onSurface }]}>
              {titleText}
            </Text>
            <Animated.View style={arrowStyle}>
              <Icon source="chevron-down" size={16} color={theme.colors.onSurfaceVariant} />
            </Animated.View>
          </TouchableOpacity>
          <IconButton
            icon="chevron-right"
            size={22}
            onPress={goForward}
            iconColor={theme.colors.onSurface}
            style={styles.navBtn}
          />
        </View>

        {/* Right: Today button + view pill */}
        <View style={styles.rightCluster}>
          <TouchableOpacity
            onPress={goToday}
            style={[styles.todayBtn, { borderColor: theme.colors.outline }]}
          >
            <Text style={[styles.todayBtnText, { color: theme.colors.primary }]}>
              Today
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            ref={viewPillRef}
            onPress={openViewMenu}
            style={[styles.viewPill, { backgroundColor: theme.colors.surfaceVariant }]}
          >
            <Text style={[styles.viewPillText, { color: theme.colors.onSurface }]}>
              {VIEWS[viewIndex]}
            </Text>
            <Icon source="chevron-down" size={14} color={theme.colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Calendar fills remaining space — swipe left/right to change period */}
      <GestureDetector gesture={swipeGesture}>
        <Animated.View style={[{ flex: 1, paddingBottom: 72 }, animatedStyle]}>
          {viewIndex === 0 && (
            <MonthView
              year={year}
              month={month}
              events={expandedEvents}
              tasks={tasks}
              onDatePress={handleDatePress}
            />
          )}
          {viewIndex === 1 && (
            <WeekView
              weekStart={weekStart}
              events={expandedEvents}
              tasks={tasks}
              onEventPress={(e) => openEvent(e.eventId, e._repeatOccurrence ?? null)}
              onTaskPress={(t) => openTask(t.taskId)}
            />
          )}
          {viewIndex === 2 && (
            <TodayView
              date={currentDate}
              events={expandedEvents}
              tasks={tasks}
              onEventPress={(e) => openEvent(e.eventId, e._repeatOccurrence ?? null)}
              onTaskPress={(t) => openTask(t.taskId)}
            />
          )}
        </Animated.View>
      </GestureDetector>

      {/* FAB sits above the bottom sheet peek */}
      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        color="#fff"
        onPress={handleAddFromFAB}
      />

      <DaySheet
        visible={showDaySheet}
        date={daySheetDate}
        events={expandedEvents}
        tasks={tasks}
        onClose={() => setShowDaySheet(false)}
        onAddPress={handleAddFromDay}
        onEventPress={(e) => {
          setShowDaySheet(false);
          openEvent(e.eventId, e._repeatOccurrence ?? null);
        }}
        onTaskPress={(t) => {
          setShowDaySheet(false);
          openTask(t.taskId);
        }}
      />

      <AddSheet
        visible={showAddSheet}
        mode="event"
        prefillDate={addSheetDate}
        onClose={() => setShowAddSheet(false)}
        onSaved={() => {}}
      />

      {/* Persistent chat sheet — always visible at snap 0 (input bar only) */}
      <ChatBottomSheet />

      <MonthYearPicker
        sheetRef={pickerRef}
        initialMonth={pickerMonth}
        initialYear={pickerYear}
        onConfirm={handlePickerConfirm}
        onClose={handlePickerClose}
      />

      {/* Inline view-switcher dropdown — anchored to button's measured position */}
      {dropdownMounted && (
        <>
          <TouchableWithoutFeedback onPress={closeViewMenu}>
            <View style={styles.dropdownBackdrop} />
          </TouchableWithoutFeedback>
          <RNAnimated.View
            style={[
              styles.viewDropdown,
              {
                top: buttonLayout.y + buttonLayout.height,
                right: screenWidth - buttonLayout.x - buttonLayout.width,
                backgroundColor: theme.colors.surfaceVariant,
                opacity: dropdownOpacity,
                transform: [{ translateY: dropdownTranslateY }],
              },
            ]}
          >
            {VIEWS.map((v, i) => (
              <TouchableOpacity
                key={v}
                style={styles.viewDropdownItem}
                onPress={() => {
                  setViewIndex(i);
                  closeViewMenu();
                }}
              >
                {i === viewIndex ? (
                  <Icon source="check" size={16} color={theme.colors.primary} />
                ) : (
                  <View style={styles.viewDropdownSpacer} />
                )}
                <Text
                  style={[
                    styles.viewDropdownText,
                    { color: i === viewIndex ? theme.colors.primary : theme.colors.onSurface },
                  ]}
                >
                  {v}
                </Text>
              </TouchableOpacity>
            ))}
          </RNAnimated.View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 6,
  },
  navCluster: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  navBtn: { margin: 0 },
  titleBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  monthTitle: { fontSize: 18, fontWeight: "800", letterSpacing: 0.3 },
  rightCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingRight: 8,
  },
  todayBtn: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  todayBtnText: { fontSize: 14, fontWeight: "600" },
  viewPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  viewPillText: { fontSize: 14, fontWeight: "600" },
  dropdownBackdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 99,
  },
  viewDropdown: {
    position: "absolute",
    borderRadius: 14,
    paddingVertical: 4,
    minWidth: 130,
    zIndex: 100,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  viewDropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 10,
  },
  viewDropdownSpacer: { width: 16 },
  viewDropdownText: { fontSize: 16, fontWeight: "500" },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 88,
  },
});
