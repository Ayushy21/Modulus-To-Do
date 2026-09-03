import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing } from '../theme';

interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: string;
  /** Optional trailing count, e.g. the number of tasks a filter would show. */
  count?: number;
  /** Overrides the accent for priority chips so each level keeps its colour. */
  accentColor?: string;
}

/** Selectable pill used by the filter, sort and category rows. */
export const FilterChip: React.FC<FilterChipProps> = ({
  label,
  selected,
  onPress,
  icon,
  count,
  accentColor = colors.primary,
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected }}
    accessibilityLabel={label}
    android_ripple={{ color: 'rgba(17,24,39,0.08)', borderless: false }}
    style={({ pressed }) => [
      styles.chip,
      selected && { backgroundColor: accentColor, borderColor: accentColor },
      pressed && styles.pressed,
    ]}>
    <View style={styles.content}>
      {icon ? (
        <Icon
          name={icon}
          size={14}
          color={selected ? colors.textInverse : colors.textSecondary}
          style={styles.icon}
        />
      ) : null}
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
      {typeof count === 'number' ? (
        <View style={[styles.countBadge, selected && styles.countBadgeSelected]}>
          <Text style={[styles.countText, selected && styles.countTextSelected]}>{count}</Text>
        </View>
      ) : null}
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    // Keeps the chip comfortably tappable without making the row too tall.
    paddingVertical: 9,
    marginRight: spacing.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: spacing.xs + 2,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
  },
  labelSelected: {
    color: colors.textInverse,
  },
  countBadge: {
    marginLeft: spacing.xs + 2,
    minWidth: 20,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
  },
  countBadgeSelected: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  countText: {
    fontSize: 11,
    fontWeight: fontWeight.bold,
    color: colors.textSecondary,
  },
  countTextSelected: {
    color: colors.textInverse,
  },
});
