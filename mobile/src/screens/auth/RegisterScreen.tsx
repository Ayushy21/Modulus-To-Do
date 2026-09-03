import { zodResolver } from '@hookform/resolvers/zod';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { AppButton, AppInput, ErrorBanner, PasswordInput, ScreenContainer } from '../../components';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import type { AuthStackParamList } from '../../navigation/types';
import { clearAuthError, register as registerUser } from '../../store/slices/authSlice';
import { colors, fontSize, fontWeight, radius, spacing } from '../../theme';
import { RegisterFormValues, registerSchema } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const dispatch = useAppDispatch();
  const { loading, error } = useAppSelector((state) => state.auth);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const onSubmit = handleSubmit((values) => {
    dispatch(
      registerUser({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      }),
    );
  });

  /*
   * A duplicate email comes back as a 409 whose message the backend already
   * words for humans ("An account with this email already exists"), so it is
   * shown in the banner as-is rather than being re-interpreted here.
   */
  return (
    <ScreenContainer scrollable backgroundColor={colors.surface}>
      <View style={styles.header}>
        <View style={styles.logo}>
          <Icon name="account-plus-outline" size={30} color={colors.textInverse} />
        </View>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>A few details and you are ready to go.</Text>
      </View>

      <ErrorBanner message={error} onDismiss={() => dispatch(clearAuthError())} />

      <Controller
        control={control}
        name="name"
        render={({ field: { value, onChange, onBlur } }) => (
          <AppInput
            label="Name"
            placeholder="Your name"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.name?.message}
            leftIcon="account-outline"
            autoCapitalize="words"
            returnKeyType="next"
            maxLength={80}
          />
        )}
      />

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
            placeholder="At least 8 characters"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.password?.message}
            hint="Must include at least one letter and one number"
            returnKeyType="next"
          />
        )}
      />

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { value, onChange, onBlur } }) => (
          <PasswordInput
            label="Confirm password"
            placeholder="Re-enter your password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.confirmPassword?.message}
            returnKeyType="go"
            onSubmitEditing={onSubmit}
          />
        )}
      />

      <AppButton
        label="Create Account"
        onPress={onSubmit}
        loading={loading}
        icon="account-check-outline"
        style={styles.submit}
        testID="register-submit"
      />

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account?</Text>
        <Pressable
          onPress={() => {
            dispatch(clearAuthError());
            navigation.goBack();
          }}
          hitSlop={10}
          accessibilityRole="link">
          <Text style={styles.footerLink}>Log in</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    textAlign: 'center',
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
    marginTop: spacing.lg,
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
