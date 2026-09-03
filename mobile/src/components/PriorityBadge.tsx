import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing } from '../theme';
import { TaskPriority } from '../types';

/**
 * Visual treatment per priority.
 *
 * Each level carries a distinct icon and a written label as well as a colour,
 * so the ranking is still readable to someone who cannot distinguish the hues.
 */
export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; color: string; background: string; icon: string }
> = {
  urgent: {
    label: 'Urgent',
    color: colors.priorityUrgent,
    background: colors.priorityUrgentBg,
    icon: 'alert-octagon',
  },
  high: {
    label: 'High',
    color: colors.priorityHigh,
    background: colors.priorityHighBg,
    icon: 'chevron-double-up',
  },
  medium: {
    label: 'Medium',
    color: colors.priorityMedium,
    background: colors.priorityMediumBg,
    icon: 'equal',
  },
  low: {
    label: 'Low',
    color: colors.priorityLow,
    background: colors.priorityLowBg,
    icon: 'chevron-down',
  },
};

interface PriorityBadgeProps {
  priority: TaskPriority;
  compact?: boolean;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, compact = false }) => {
  const meta = PRIORITY_META[priority];

  return (
    <View
      style={[styles.badge, { backgroundColor: meta.background }, compact && styles.compact]}
      accessibilityLabel={`${meta.label} priority`}>
      <Icon name={meta.icon} size={compact ? 12 : 14} color={meta.color} />
      <Text style={[styles.text, { color: meta.color }, compact && styles.textCompact]}>
        {meta.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  compact: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
  },
  text: {
    marginLeft: 4,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.3,
  },
  textCompact: {
    fontSize: 10,
  },
});
