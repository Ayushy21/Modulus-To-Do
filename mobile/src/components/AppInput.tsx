import React, { forwardRef, useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing } from '../theme';

export interface AppInputProps extends TextInputProps {
  label?: string;
  /** Validation message; its presence also switches the field to the error style. */
  error?: string;
  hint?: string;
  leftIcon?: string;
  /** Rendered inside the field on the right — used by PasswordInput's eye toggle. */
  rightAccessory?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Labelled text field with focus and error states.
 *
 * The error is rendered directly beneath the input it belongs to, which is what
 * keeps validation feedback next to the offending field.
 */
export const AppInput = forwardRef<TextInput, AppInputProps>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightAccessory,
      containerStyle,
      style,
      onFocus,
      onBlur,
      ...rest
    },
    ref,
  ) => {
    const [focused, setFocused] = useState(false);
    const hasError = Boolean(error);

    return (
      <View style={[styles.container, containerStyle]}>
        {label ? <Text style={styles.label}>{label}</Text> : null}

        <View
          style={[
            styles.field,
            focused && styles.fieldFocused,
            hasError && styles.fieldError,
            rest.multiline && styles.fieldMultiline,
          ]}>
          {leftIcon ? (
            <Icon
              name={leftIcon}
              size={20}
              color={hasError ? colors.danger : focused ? colors.primary : colors.textMuted}
              style={styles.leftIcon}
            />
          ) : null}

          <TextInput
            ref={ref}
            style={[styles.input, rest.multiline && styles.inputMultiline, style]}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            accessibilityLabel={label}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            {...rest}
          />

          {rightAccessory}
        </View>

        {hasError ? (
          <View style={styles.messageRow}>
            <Icon name="alert-circle-outline" size={14} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : hint ? (
          <Text style={styles.hintText}>{hint}</Text>
        ) : null}
      </View>
    );
  },
);

AppInput.displayName = 'AppInput';

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.textSecondary,
    marginBottom: spacing.xs + 2,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
    minHeight: 110,
  },
  fieldFocused: {
    borderColor: colors.primary,
  },
  fieldError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },
  leftIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: fontSize.md,
    color: colors.textPrimary,
    paddingVertical: spacing.sm,
  },
  inputMultiline: {
    textAlignVertical: 'top',
    minHeight: 92,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs + 2,
  },
  errorText: {
    marginLeft: spacing.xs,
    color: colors.danger,
    fontSize: fontSize.sm,
    flex: 1,
  },
  hintText: {
    marginTop: spacing.xs + 2,
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
});
