import React, { useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

export const ROW_H = 44;
export const PICKER_H = ROW_H * 5;

export default function PickerColumn({ items, selectedIndex, onSelect, theme }) {
  const scrollRef = useRef(null);
  const [localIdx, setLocalIdx] = useState(selectedIndex);

  useEffect(() => {
    setLocalIdx(selectedIndex);
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: selectedIndex * ROW_H, animated: false });
    }, 80);
    return () => clearTimeout(t);
  }, [selectedIndex]);

  function handleScrollEnd(e) {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(y / ROW_H)));
    setLocalIdx(idx);
    onSelect(idx);
  }

  return (
    <View style={styles.columnWrapper}>
      <View
        pointerEvents="none"
        style={[styles.highlight, { top: ROW_H * 2, backgroundColor: theme.colors.surfaceVariant }]}
      />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW_H}
        decelerationRate="fast"
        contentContainerStyle={styles.columnContent}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
      >
        {items.map((item, index) => {
          const dist = Math.abs(index - localIdx);
          const opacity = dist === 0 ? 1 : dist === 1 ? 0.6 : 0.4;
          return (
            <TouchableOpacity
              key={String(item)}
              style={styles.row}
              activeOpacity={0.7}
              onPress={() => {
                setLocalIdx(index);
                onSelect(index);
                scrollRef.current?.scrollTo({ y: index * ROW_H, animated: true });
              }}
            >
              <Text
                style={[
                  styles.rowText,
                  {
                    color: theme.colors.onSurface,
                    opacity,
                    fontWeight: dist === 0 ? '700' : '400',
                    transform: [{ scale: dist === 0 ? 1.1 : 1 }],
                  },
                ]}
              >
                {String(item)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  columnWrapper: {
    flex: 1,
    height: PICKER_H,
    position: 'relative',
    overflow: 'hidden',
  },
  highlight: {
    position: 'absolute',
    left: 8,
    right: 8,
    height: ROW_H,
    borderRadius: 10,
  },
  columnContent: {
    paddingTop: ROW_H * 2,
    paddingBottom: ROW_H * 2,
  },
  row: {
    height: ROW_H,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowText: { fontSize: 16 },
});
