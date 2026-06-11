// components/common/SwipeableRow.jsx
//
// Swipe LEFT to reveal the action slot on the RIGHT side of the row.
// Spring-back is unconditional: onFinalize always returns the row to x=0.
// If the row actually unmounts (e.g. after a real delete), cancelAnimation in
// the cleanup effect stops the in-flight spring before it touches dead nodes.
import React, { useRef, useCallback, useMemo, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  interpolate,
  Extrapolation,
  cancelAnimation,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const ACTIVATE_THRESHOLD = 60;
const CONFIRM_THRESHOLD  = 120;
const ACTION_WIDTH       = 80;
const MAX_DRAG           = 150;

const SPRING_CONFIG = { damping: 20, stiffness: 200, mass: 0.5 };

export default function SwipeableRow({
  onSwipeLeft,
  swipeLeftColor,
  swipeLeftIcon = 'trash-can-outline',
  style,
  children,
}) {
  const onSwipeLeftRef = useRef(onSwipeLeft);
  onSwipeLeftRef.current = onSwipeLeft;

  const canSwipeLeft = onSwipeLeft != null;

  const translateX = useSharedValue(0);

  useEffect(() => {
    return () => cancelAnimation(translateX);
  }, [translateX]);

  const fireLeft = useCallback(() => {
    onSwipeLeftRef.current?.();
  }, []);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-10, 10])
        .failOffsetY([-15, 15])
        .onUpdate((e) => {
          'worklet';
          const lo = canSwipeLeft ? -MAX_DRAG : 0;
          translateX.value = Math.max(lo, Math.min(0, e.translationX));
        })
        .onEnd((e) => {
          'worklet';
          if (e.translationX < -CONFIRM_THRESHOLD && canSwipeLeft) {
            runOnJS(fireLeft)();
          }
        })
        .onFinalize(() => {
          'worklet';
          // Unconditional spring-back. If the component unmounts before this
          // animation completes, the useEffect cleanup calls cancelAnimation.
          translateX.value = withSpring(0, SPRING_CONFIG);
        }),
    [canSwipeLeft, fireLeft],
  );

  const itemStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const swipeLeftSlotStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-ACTIVATE_THRESHOLD, 0],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  return (
    <View style={[styles.container, style]}>
      {canSwipeLeft && (
        <Animated.View
          style={[
            styles.rightSlot,
            { backgroundColor: swipeLeftColor },
            swipeLeftSlotStyle,
          ]}
        >
          <MaterialCommunityIcons name={swipeLeftIcon} size={24} color="#fff" />
        </Animated.View>
      )}

      <GestureDetector gesture={panGesture}>
        <Animated.View style={itemStyle}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'relative' },
  rightSlot: {
    position: 'absolute',
    right: 0, top: 0, bottom: 0,
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
});
