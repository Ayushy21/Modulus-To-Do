import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, spacing } from '../theme';
import { AppInput, AppInputProps } from './AppInput';

/**
 * AppInput preconfigured for passwords, with a show/hide toggle.
 *
 * autoCorrect and autoCapitalize are switched off so the keyboard never
 * silently mangles a typed password.
 */
export const PasswordInput = forwardRef<TextInput, AppInputProps>((props, ref) => {
  const [visible, setVisible] = useState(false);

  return (
    <AppInput
      ref={ref}
      leftIcon="lock-outline"
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="off"
      textContentType="password"
      rightAccessory={
        <Pressable
          onPress={() => setVisible((current) => !current)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          style={styles.toggle}>
          <Icon
            name={visible ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={colors.textMuted}
          />
        </Pressable>
      }
      {...props}
    />
  );
});

PasswordInput.displayName = 'PasswordInput';

const styles = StyleSheet.create({
  toggle: {
    paddingLeft: spacing.sm,
    paddingVertical: spacing.sm,
  },
});
