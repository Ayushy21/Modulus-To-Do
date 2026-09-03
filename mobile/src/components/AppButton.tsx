import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing, touchTarget } from '../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * The app's only button.
 *
 * While `loading` is true the button is also disabled, which is what stops a
 * double tap from firing two register/create requests.
 */
export const AppButton: React.FC<AppButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  loading = false,
  disabled = false,
  icon,
  fullWidth = true,
  style,
  testID,
}) => {
  const isInactive = disabled || loading;
  const palette = VARIANTS[variant];

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: isInactive, busy: loading }}
      accessibilityLabel={label}
      android_ripple={{ color: palette.ripple }}
      style={({ pressed }) => [
        styles.base,
        size === 'md' && styles.sizeMd,
        { backgroundColor: palette.background, borderColor: palette.border },
        fullWidth && styles.fullWidth,
        pressed && !isInactive && styles.pressed,
        isInactive && styles.inactive,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon ? <Icon name={icon} size={18} color={palette.text} style={styles.icon} /> : null}
          <Text style={[styles.label, size === 'md' && styles.labelMd, { color: palette.text }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
};

const VARIANTS: Record<
  ButtonVariant,
  { background: string; text: string; border: string; ripple: string }
> = {
  primary: {
    background: colors.primary,
    text: colors.textInverse,
    border: colors.primary,
    ripple: 'rgba(255,255,255,0.24)',
  },
  secondary: {
    background: colors.surface,
    text: colors.primary,
    border: colors.borderStrong,
    ripple: 'rgba(79,70,229,0.12)',
  },
  ghost: {
    background: 'transparent',
    text: colors.textSecondary,
    border: 'transparent',
    ripple: 'rgba(17,24,39,0.08)',
  },
  danger: {
    background: colors.danger,
    text: colors.textInverse,
    border: colors.danger,
    ripple: 'rgba(255,255,255,0.24)',
  },
};

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget + 4,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    overflow: 'hidden',
  },
  sizeMd: {
    minHeight: touchTarget - 8,
    paddingHorizontal: spacing.md,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  pressed: {
    opacity: 0.88,
  },
  inactive: {
    opacity: 0.55,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: spacing.sm,
  },
  label: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  labelMd: {
    fontSize: fontSize.md,
  },
});
