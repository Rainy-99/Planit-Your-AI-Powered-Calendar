import React, { useEffect } from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor,
  useDerivedValue,
} from 'react-native-reanimated';
import { useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PILL_WIDTH = 64;
const PILL_HEIGHT = 32;

function TabItem({ index, activeIndex, options, isFocused, onPress, onLongPress, theme, label }) {
  const colorAnim = useDerivedValue(() => {
    const dist = Math.abs(activeIndex.value - index);
    return Math.max(0, 1 - dist);
  });

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      colorAnim.value,
      [0, 1],
      [theme.colors.onSurfaceVariant, theme.colors.primary]
    ),
  }));

  const iconColor = isFocused ? theme.colors.primary : theme.colors.onSurfaceVariant;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tabItem}
      hitSlop={{ top: 12, bottom: 12, left: 20, right: 20 }}
      accessibilityRole="button"
      accessibilityState={{ selected: isFocused }}
    >
      <View style={styles.iconWrap}>
        {options.tabBarIcon?.({ color: iconColor, size: 24, focused: isFocused })}
      </View>
      <Animated.Text style={[styles.label, labelStyle]}>{label}</Animated.Text>
    </Pressable>
  );
}

export function TabBar({ state, descriptors, navigation }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const tabCount = state.routes.length;
  const tabWidth = windowWidth / tabCount;

  const activeIndex = useSharedValue(state.index);

  useEffect(() => {
    activeIndex.value = withSpring(state.index, {
      damping: 18,
      stiffness: 200,
      mass: 0.8,
    });
  }, [state.index]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: activeIndex.value * tabWidth + (tabWidth - PILL_WIDTH) / 2 },
    ],
  }));

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outline,
          paddingBottom: 2 + insets.bottom,
        },
      ]}
    >
      <Animated.View
        style={[styles.pill, { backgroundColor: theme.colors.primaryContainer }, pillStyle]}
      />

      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const isFocused = state.index === index;
        const label = options.title ?? route.name;

        return (
          <TabItem
            key={route.key}
            index={index}
            activeIndex={activeIndex}
            options={options}
            isFocused={isFocused}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            onLongPress={() =>
              navigation.emit({ type: 'tabLongPress', target: route.key })
            }
            label={label}
            theme={theme}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    minHeight: 48,
  },
  iconWrap: {
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    position: 'absolute',
    top: 6,
    left: 0,
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 14,
  },
});
