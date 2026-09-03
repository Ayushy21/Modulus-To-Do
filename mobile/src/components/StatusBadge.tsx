import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing } from '../theme';
import { TaskStatus } from '../types';

interface StatusBadgeProps {
  status: TaskStatus;
  /** Overdue is not a stored status — it is derived, and takes visual precedence. */
  overdue?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, overdue = false }) => {
  const meta = overdue
    ? {
        label: 'OVERDUE',
        color: colors.danger,
        background: colors.dangerLight,
        icon: 'clock-alert-outline',
      }
    : status === 'completed'
    ? {
        label: 'Completed',
        color: colors.success,
        background: colors.successLight,
        icon: 'check-circle',
      }
    : {
        label: 'Pending',
        color: colors.info,
        background: colors.infoLight,
        icon: 'progress-clock',
      };

  return (
    <View
      style={[styles.badge, { backgroundColor: meta.background }]}
      accessibilityLabel={meta.label}>
      <Icon name={meta.icon} size={13} color={meta.color} />
      <Text style={[styles.text, { color: meta.color }]}>{meta.label}</Text>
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
  text: {
    marginLeft: 4,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.4,
  },
});
