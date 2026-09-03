import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing } from '../theme';

interface TagChipProps {
  label: string;
  /** When provided the chip shows a remove affordance (used inside the task form). */
  onRemove?: () => void;
}

/** Displays a tag as `#label`; the stored value never includes the hash. */
export const TagChip: React.FC<TagChipProps> = ({ label, onRemove }) => (
  <View style={styles.chip}>
    <Text style={styles.text}>#{label}</Text>
    {onRemove ? (
      <Pressable
        onPress={onRemove}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={`Remove tag ${label}`}
        style={styles.remove}>
        <Icon name="close-circle" size={15} color={colors.primary} />
      </Pressable>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    marginRight: spacing.xs + 2,
    marginBottom: spacing.xs,
  },
  text: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.primaryDark,
  },
  remove: {
    marginLeft: spacing.xs,
  },
});
