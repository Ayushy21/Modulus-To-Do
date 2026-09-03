import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, fontWeight, radius, shadow, spacing } from '../theme';

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
}

/**
 * Blocking spinner for operations the user must not interrupt (saving a task,
 * deleting). Rendered in a Modal so it also covers the header and tab bar.
 */
export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ visible, message }) => (
  <Modal
    transparent
    visible={visible}
    animationType="fade"
    statusBarTranslucent
    onRequestClose={() => {}}>
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <ActivityIndicator size="large" color={colors.primary} />
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
    </View>
  </Modal>
);

/** Inline centred spinner for a first page load. */
export const LoadingBlock: React.FC<{ message?: string }> = ({ message }) => (
  <View style={styles.block}>
    <ActivityIndicator size="large" color={colors.primary} />
    {message ? <Text style={styles.blockMessage}>{message}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    minWidth: 160,
    ...shadow.lg,
  },
  message: {
    marginTop: spacing.sm + 4,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  block: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  blockMessage: {
    marginTop: spacing.sm + 4,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
});
