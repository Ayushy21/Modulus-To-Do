import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, shadow, spacing } from '../theme';
import { AppButton } from './AppButton';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Renders the confirm button in the danger style — used for deletion. */
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * In-app confirmation dialog.
 *
 * Preferred over `Alert.alert` so the wording and styling match the rest of the
 * app and so the confirm button can show its own loading state while the
 * request runs.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}) => (
  <Modal
    transparent
    visible={visible}
    animationType="fade"
    statusBarTranslucent
    onRequestClose={onCancel}>
    {/* Tapping the backdrop cancels, matching the platform convention. */}
    <Pressable style={styles.backdrop} onPress={loading ? undefined : onCancel}>
      <Pressable style={styles.card} onPress={(event) => event.stopPropagation()}>
        <View style={[styles.iconWrap, destructive && styles.iconWrapDanger]}>
          <Icon
            name={destructive ? 'trash-can-outline' : 'help-circle-outline'}
            size={26}
            color={destructive ? colors.danger : colors.primary}
          />
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>

        <View style={styles.actions}>
          <AppButton
            label={cancelLabel}
            variant="secondary"
            onPress={onCancel}
            disabled={loading}
            style={styles.action}
          />
          <AppButton
            label={confirmLabel}
            variant={destructive ? 'danger' : 'primary'}
            onPress={onConfirm}
            loading={loading}
            style={styles.action}
          />
        </View>
      </Pressable>
    </Pressable>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadow.lg,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  iconWrapDanger: {
    backgroundColor: colors.dangerLight,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  message: {
    marginTop: spacing.sm,
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    marginTop: spacing.lg,
  },
  action: {
    flex: 1,
    marginHorizontal: spacing.xs,
  },
});
