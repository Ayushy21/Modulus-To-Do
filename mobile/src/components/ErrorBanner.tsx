import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing } from '../theme';

interface ErrorBannerProps {
  message?: string | null;
  onDismiss?: () => void;
}

/**
 * Inline error strip.
 *
 * Shows the message the API sent (already normalised to plain language by the
 * Axios layer) rather than a raw status code or stack trace.
 */
export const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onDismiss }) => {
  if (!message) {
    return null;
  }

  return (
    <View style={styles.container} accessibilityRole="alert">
      <Icon name="alert-circle-outline" size={18} color={colors.danger} />
      <Text style={styles.message}>{message}</Text>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Dismiss error">
          <Icon name="close" size={16} color={colors.danger} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.md,
  },
  message: {
    flex: 1,
    marginHorizontal: spacing.sm,
    color: colors.danger,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    lineHeight: 18,
  },
});
