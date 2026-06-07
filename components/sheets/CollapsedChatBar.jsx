import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export const CHAT_BAR_HEIGHT = 52;

export function CollapsedChatBar({ onPress }) {
  const theme = useTheme();
  return (
    <TouchableOpacity
      style={[
        styles.bar,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outline,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <MaterialCommunityIcons name="plus" size={20} color={theme.colors.onSurfaceVariant} />
      <Text style={[styles.barPlaceholder, { color: theme.colors.onSurfaceVariant }]}>
        Chat to Agent
      </Text>
      <View style={[styles.barSendBtn, { backgroundColor: theme.colors.primary }]}>
        <MaterialCommunityIcons name="arrow-up" size={18} color="#fff" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: CHAT_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  barPlaceholder: { flex: 1, fontSize: 15 },
  barSendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
