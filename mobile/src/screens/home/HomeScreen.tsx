import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  EmptyState,
  ErrorBanner,
  LoadingBlock,
  SectionHeader,
  StatCard,
  TaskCard,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import type { AppStackParamList, MainTabParamList } from '../../navigation/types';
import {
  clearTaskError,
  fetchTasks,
  setFilters,
  toggleTaskCompletion,
} from '../../store/slices/taskSlice';
import { colors, fontSize, fontWeight, radius, shadow, spacing } from '../../theme';
import type { Task } from '../../types';
import { formatLongDate, greetingForNow } from '../../utils/date';
import { calculateTaskStats } from '../../utils/taskStats';
import { isTaskOverdue, sortTasksBySmartUrgency } from '../../utils/taskUrgency';
import { useRefreshOnFocus } from '../../hooks/useRefreshOnFocus';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<AppStackParamList>
>;

/** How many tasks each dashboard section previews before "See all". */
const PREVIEW_COUNT = 3;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { tasks, loading, refreshing, error, togglingIds } = useAppSelector((state) => state.tasks);
  const [greeting] = useState(() => greetingForNow());

  // The dashboard always summarises everything, so it clears filters first.
  const load = useCallback(
    (isRefresh = false) => {
      dispatch(setFilters({ status: 'all', priority: 'all', category: 'all', search: '' }));
      dispatch(fetchTasks({ refreshing: isRefresh }));
    },
    [dispatch],
  );

  useRefreshOnFocus(load);

  /*
   * Every figure below is derived from the task list currently in the store —
   * nothing is stored or estimated separately, so the cards cannot disagree
   * with what the Tasks screen shows.
   */
  const stats = useMemo(() => calculateTaskStats(tasks), [tasks]);

  const upcoming = useMemo(
    () =>
      sortTasksBySmartUrgency(
        tasks.filter((task) => task.status === 'pending' && task.deadline && !isTaskOverdue(task)),
      ).slice(0, PREVIEW_COUNT),
    [tasks],
  );

  const highPriority = useMemo(
    () =>
      sortTasksBySmartUrgency(
        tasks.filter(
          (task) =>
            task.status === 'pending' && (task.priority === 'urgent' || task.priority === 'high'),
        ),
      ).slice(0, PREVIEW_COUNT),
    [tasks],
  );

  const openTask = useCallback(
    (task: Task) => navigation.navigate('TaskDetail', { taskId: task.id }),
    [navigation],
  );

  const toggle = useCallback((task: Task) => dispatch(toggleTaskCompletion(task.id)), [dispatch]);

  const goToTasks = (focusFilter: 'all' | 'pending' | 'completed' | 'overdue') =>
    navigation.navigate('Tabs', { screen: 'Tasks', params: { focusFilter } });

  const initials = (user?.name || user?.email || '?').trim().charAt(0).toUpperCase();

  if (loading && tasks.length === 0) {
    return (
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <LoadingBlock message="Loading your dashboard…" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>
              {greeting}
              {user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </Text>
            <Text style={styles.date}>{formatLongDate()}</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        </View>

        <ErrorBanner message={error} onDismiss={() => dispatch(clearTaskError())} />

        {/* Progress summary */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View>
              <Text style={styles.progressTitle}>Your progress</Text>
              <Text style={styles.progressSubtitle}>
                {stats.completed} / {stats.total} completed
              </Text>
            </View>
            <Text style={styles.progressPercent}>{stats.completionRate}%</Text>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${stats.completionRate}%` }]} />
          </View>

          <View style={styles.progressFooter}>
            <View style={styles.progressChip}>
              <Icon name="calendar-today" size={13} color={colors.textSecondary} />
              <Text style={styles.progressChipText}>{stats.dueToday} due today</Text>
            </View>
            <View style={styles.progressChip}>
              <Icon name="timer-sand" size={13} color={colors.textSecondary} />
              <Text style={styles.progressChipText}>{stats.dueSoon} due in 48h</Text>
            </View>
            <View style={styles.progressChip}>
              <Icon name="check-decagram-outline" size={13} color={colors.textSecondary} />
              <Text style={styles.progressChipText}>{stats.completedThisWeek} done this week</Text>
            </View>
          </View>
        </View>

        {/* Summary cards */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Total"
            value={stats.total}
            icon="format-list-checks"
            accent={colors.primary}
            accentBackground={colors.primaryLight}
            onPress={() => goToTasks('all')}
          />
          <View style={styles.gridGap} />
          <StatCard
            label="Pending"
            value={stats.pending}
            icon="progress-clock"
            accent={colors.info}
            accentBackground={colors.infoLight}
            onPress={() => goToTasks('pending')}
          />
        </View>

        <View style={[styles.statsGrid, styles.statsGridSecondRow]}>
          <StatCard
            label="Completed"
            value={stats.completed}
            icon="check-circle-outline"
            accent={colors.success}
            accentBackground={colors.successLight}
            onPress={() => goToTasks('completed')}
          />
          <View style={styles.gridGap} />
          <StatCard
            label="Overdue"
            value={stats.overdue}
            icon="clock-alert-outline"
            accent={colors.danger}
            accentBackground={colors.dangerLight}
            onPress={() => goToTasks('overdue')}
          />
        </View>

        {tasks.length === 0 ? (
          <EmptyState
            icon="clipboard-text-outline"
            title="No tasks yet"
            message="Create your first task to get started."
            actionLabel="Add a task"
            onAction={() => navigation.navigate('CreateTask')}
          />
        ) : (
          <>
            <SectionHeader
              title="Upcoming"
              icon="calendar-arrow-right"
              actionLabel={upcoming.length ? 'See all' : undefined}
              onAction={upcoming.length ? () => goToTasks('pending') : undefined}
            />
            {upcoming.length ? (
              upcoming.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onPress={openTask}
                  onToggleComplete={toggle}
                  toggling={togglingIds.includes(task.id)}
                />
              ))
            ) : (
              <Text style={styles.sectionEmpty}>Nothing scheduled with a deadline yet.</Text>
            )}

            <SectionHeader
              title="High priority"
              icon="flash-outline"
              actionLabel={highPriority.length ? 'See all' : undefined}
              onAction={highPriority.length ? () => goToTasks('pending') : undefined}
            />
            {highPriority.length ? (
              highPriority.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onPress={openTask}
                  onToggleComplete={toggle}
                  toggling={togglingIds.includes(task.id)}
                />
              ))
            ) : (
              <Text style={styles.sectionEmpty}>No urgent or high-priority work outstanding.</Text>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl + spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
    marginBottom: spacing.lg,
  },
  headerText: {
    flex: 1,
  },
  greeting: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  date: {
    marginTop: 2,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.md,
  },
  avatarText: {
    color: colors.textInverse,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  progressCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.sm,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  progressTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
  },
  progressSubtitle: {
    marginTop: 2,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  progressPercent: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    color: colors.primary,
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    marginTop: spacing.sm + 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  progressFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.sm + 2,
  },
  progressChip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.md,
    marginTop: spacing.xs,
  },
  progressChipText: {
    marginLeft: spacing.xs,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
  statsGrid: {
    flexDirection: 'row',
  },
  statsGridSecondRow: {
    marginTop: spacing.sm + 4,
  },
  gridGap: {
    width: spacing.sm + 4,
  },
  sectionEmpty: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    paddingVertical: spacing.sm,
  },
});
