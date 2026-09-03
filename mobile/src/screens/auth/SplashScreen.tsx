import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, spacing } from '../../theme';

/**
 * Shown while `restoreSession` decides whether the stored token is still valid.
 * It is intentionally static — no navigation happens from here; the root
 * navigator swaps stacks as soon as auth state is initialised.
 */
export const SplashScreen: React.FC = () => (
  <View style={styles.container}>
    <View style={styles.logo}>
      <Icon name="check-all" size={46} color={colors.textInverse} />
    </View>
    <Text style={styles.title}>Modulus Tasks</Text>
    <Text style={styles.subtitle}>Plan smarter. Finish sooner.</Text>
    <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: radius.xl + 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  spinner: {
    marginTop: spacing.xl,
  },
});
