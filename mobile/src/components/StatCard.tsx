import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, shadow, spacing } from '../theme';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: string;
  accent: string;
  accentBackground: string;
  onPress?: () => void;
  /** Small line under the value, e.g. "3 due today". */
  caption?: string;
}

/** Dashboard summary tile. Tappable when it maps to a filtered task view. */
export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  accent,
  accentBackground,
  onPress,
  caption,
}) => {
  const content = (
    <>
      <View style={[styles.iconWrap, { backgroundColor: accentBackground }]}>
        <Icon name={icon} size={18} color={accent} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </>
  );

  if (!onPress) {
    return <View style={styles.card}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      android_ripple={{ color: 'rgba(17,24,39,0.06)' }}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    minHeight: 112,
    ...shadow.sm,
  },
  pressed: {
    opacity: 0.9,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  value: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    lineHeight: 30,
  },
  label: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  caption: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
});
