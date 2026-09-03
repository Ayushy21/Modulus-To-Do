import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { API_BASE_URL } from '../../constants/config';
import { AppButton, ConfirmDialog } from '../../components';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import { logout } from '../../store/slices/authSlice';
import { colors, fontSize, fontWeight, radius, shadow, spacing } from '../../theme';
import { formatDate } from '../../utils/date';
import { calculateTaskStats } from '../../utils/taskStats';

/** One figure in the statistics grid. */
const StatRow: React.FC<{
  icon: string;
  label: string;
  value: string | number;
  accent: string;
}> = ({ icon, label, value, accent }) => (
  <View style={styles.statRow}>
    <View style={[styles.statIcon, { backgroundColor: `${accent}1A` }]}>
      <Icon name={icon} size={17} color={accent} />
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
);

export const ProfileScreen: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const tasks = useAppSelector((state) => state.tasks.tasks);
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  // Same derivation as the dashboard — one helper, no duplicated arithmetic.
  const stats = useMemo(() => calculateTaskStats(tasks), [tasks]);

  const displayName = user?.name?.trim() || 'Your account';
  const initials = (user?.name || user?.email || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.screenTitle}>Profile</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials || '?'}</Text>
          </View>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          {user?.createdAt ? (
            <View style={styles.memberSince}>
              <Icon name="calendar-check-outline" size={13} color={colors.textSecondary} />
              <Text style={styles.memberSinceText}>Member since {formatDate(user.createdAt)}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Task statistics</Text>
          <StatRow
            icon="format-list-checks"
            label="Total tasks"
            value={stats.total}
            accent={colors.primary}
          />
          <StatRow
            icon="progress-clock"
            label="Pending"
            value={stats.pending}
            accent={colors.info}
          />
          <StatRow
            icon="check-circle-outline"
            label="Completed"
            value={stats.completed}
            accent={colors.success}
          />
          <StatRow
            icon="clock-alert-outline"
            label="Overdue"
            value={stats.overdue}
            accent={colors.danger}
          />
          <StatRow
            icon="check-decagram-outline"
            label="Completed this week"
            value={stats.completedThisWeek}
            accent={colors.success}
          />
          <StatRow
            icon="percent-outline"
            label="Completion rate"
            value={`${stats.completionRate}%`}
            accent={colors.primary}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>About</Text>
          <View style={styles.aboutRow}>
            <Icon name="palette-outline" size={17} color={colors.textMuted} />
            <Text style={styles.aboutLabel}>Theme</Text>
            <Text style={styles.aboutValue}>Light</Text>
          </View>
          <View style={styles.aboutRow}>
            <Icon name="server-network-outline" size={17} color={colors.textMuted} />
            <Text style={styles.aboutLabel}>API</Text>
            <Text style={styles.aboutValue} numberOfLines={1}>
              {API_BASE_URL}
            </Text>
          </View>
        </View>

        <AppButton
          label="Log Out"
          icon="logout"
          variant="danger"
          onPress={() => setConfirmingLogout(true)}
          style={styles.logout}
        />
      </ScrollView>

      <ConfirmDialog
        visible={confirmingLogout}
        title="Log out?"
        message="You will need to log in again to see your tasks."
        confirmLabel="Log Out"
        destructive
        onConfirm={() => {
          setConfirmingLogout(false);
          // Clears the token and resets both slices; the navigator does the rest.
          dispatch(logout());
        }}
        onCancel={() => setConfirmingLogout(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl + spacing.lg,
  },
  screenTitle: {
    fontSize: fontSize.display - 6,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    ...shadow.sm,
  },
  avatar: {
    width: 78,
    height: 78,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: {
    color: colors.textInverse,
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
  },
  name: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  email: {
    marginTop: 2,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  memberSince: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  memberSinceText: {
    marginLeft: spacing.xs,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.sm,
  },
  cardHeading: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  statLabel: {
    flex: 1,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  statValue: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  aboutLabel: {
    flex: 1,
    marginLeft: spacing.sm + 2,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  aboutValue: {
    flexShrink: 1,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    maxWidth: '55%',
    textAlign: 'right',
  },
  logout: {
    marginTop: spacing.xs,
  },
});
