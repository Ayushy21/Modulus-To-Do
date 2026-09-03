import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { AppButton, AppInput, ErrorBanner, PasswordInput, ScreenContainer } from '../../components';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import type { AuthStackParamList } from '../../navigation/types';
import { clearAuthError, login } from '../../store/slices/authSlice';
import { colors, fontSize, fontWeight, radius, spacing } from '../../theme';
import { LoginFormValues, loginSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const dispatch = useAppDispatch();
  const { loading, error } = useAppSelector((state) => state.auth);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  // A stale error from a previous attempt should not greet the user on arrival.
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  /*
   * No navigation call here on success. The root navigator watches the auth
   * state, so a successful login swaps the whole stack automatically — which
   * also means there is no way to press "back" into the login screen.
   */
  const onSubmit = handleSubmit((values) => {
    dispatch(login({ email: values.email.trim().toLowerCase(), password: values.password }));
  });

  return (
    <ScreenContainer scrollable backgroundColor={colors.surface}>
      <View style={styles.header}>
        <View style={styles.logo}>
          <Icon name="check-all" size={32} color={colors.textInverse} />
        </View>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Log in to pick up where you left off.</Text>
      </View>

      <ErrorBanner message={error} onDismiss={() => dispatch(clearAuthError())} />

      <Controller
        control={control}
        name="email"
        render={({ field: { value, onChange, onBlur } }) => (
          <AppInput
            label="Email"
            placeholder="you@example.com"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.email?.message}
            leftIcon="email-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            returnKeyType="next"
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field: { value, onChange, onBlur } }) => (
          <PasswordInput
            label="Password"
            placeholder="Your password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.password?.message}
            returnKeyType="go"
            onSubmitEditing={onSubmit}
          />
        )}
      />

      <AppButton
        label="Log In"
        onPress={onSubmit}
        loading={loading}
        icon="login"
        style={styles.submit}
        testID="login-submit"
      />

      <View style={styles.footer}>
        <Text style={styles.footerText}>New here?</Text>
        <Pressable
          onPress={() => {
            dispatch(clearAuthError());
            navigation.navigate('Register');
          }}
          hitSlop={10}
          accessibilityRole="link">
          <Text style={styles.footerLink}>Create an account</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.display - 4,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  submit: {
    marginTop: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  footerText: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  footerLink: {
    marginLeft: spacing.xs + 2,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
});
