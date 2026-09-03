import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  FilterChip,
  LoadingBlock,
  PRIORITY_META,
  SearchBar,
  TaskCard,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import type { AppStackParamList, MainTabParamList } from '../../navigation/types';
import {
  clearTaskError,
  deleteTask,
  fetchTasks,
  resetFilters,
  setFilters,
  toggleTaskCompletion,
} from '../../store/slices/taskSlice';
import { colors, fontSize, fontWeight, radius, shadow, spacing } from '../../theme';
import type { StatusFilter, Task, TaskPriority, TaskSort } from '../../types';
import { collectCategories } from '../../utils/taskStats';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Tasks'>,
  NativeStackScreenProps<AppStackParamList>
>;

const STATUS_OPTIONS: { value: StatusFilter; label: string; icon: string }[] = [
  { value: 'all', label: 'All', icon: 'format-list-bulleted' },
  { value: 'pending', label: 'Pending', icon: 'progress-clock' },
  { value: 'completed', label: 'Completed', icon: 'check-circle-outline' },
  { value: 'overdue', label: 'Overdue', icon: 'clock-alert-outline' },
];

const PRIORITY_OPTIONS: (TaskPriority | 'all')[] = ['all', 'low', 'medium', 'high', 'urgent'];

const SORT_OPTIONS: { value: TaskSort; label: string; icon: string }[] = [
  { value: 'smart', label: 'Smart', icon: 'auto-fix' },
  { value: 'deadline', label: 'Deadline', icon: 'flag-outline' },
  { value: 'scheduled', label: 'Scheduled', icon: 'calendar-clock' },
  { value: 'priority', label: 'Priority', icon: 'sort-variant' },
  { value: 'newest', label: 'Newest', icon: 'arrow-down' },
  { value: 'oldest', label: 'Oldest', icon: 'arrow-up' },
];

export const TasksScreen: React.FC<Props> = ({ navigation, route }) => {
  const dispatch = useAppDispatch();
  const { tasks, loading, refreshing, error, filters, mutating, togglingIds } = useAppSelector(
    (state) => state.tasks,
  );

  // Local text state keeps typing responsive; the debounced copy drives the query.
  const [searchDraft, setSearchDraft] = useState(filters.search);
  const debouncedSearch = useDebouncedValue(searchDraft, 350);
  const [showSort, setShowSort] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);

  const focusFilter = route.params?.focusFilter;

  /** Applying a filter always re-queries, so the server does the work. */
  const applyAndFetch = useCallback(
    (patch: Parameters<typeof setFilters>[0]) => {
      dispatch(setFilters(patch));
      dispatch(fetchTasks());
    },
    [dispatch],
  );

  // A stat card on the dashboard can deep-link into a pre-filtered list.
  useEffect(() => {
    if (focusFilter) {
      applyAndFetch({ status: focusFilter });
      navigation.setParams({ focusFilter: undefined });
    }
  }, [focusFilter, applyAndFetch, navigation]);

  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      applyAndFetch({ search: debouncedSearch });
    }
  }, [debouncedSearch, filters.search, applyAndFetch]);

  useEffect(() => {
    dispatch(fetchTasks());
  }, [dispatch]);

  const categories = useMemo(() => collectCategories(tasks), [tasks]);

  const openTask = useCallback(
    (task: Task) => navigation.navigate('TaskDetail', { taskId: task.id }),
    [navigation],
  );

  const toggle = useCallback((task: Task) => dispatch(toggleTaskCompletion(task.id)), [dispatch]);

  const confirmDelete = useCallback((task: Task) => setPendingDelete(task), []);

  const performDelete = async () => {
    if (!pendingDelete) {
      return;
    }
    await dispatch(deleteTask(pendingDelete.id));
    setPendingDelete(null);
  };

  const filtersAreActive =
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.search.trim().length > 0;

  const clearAll = () => {
    setSearchDraft('');
    dispatch(resetFilters());
    dispatch(fetchTasks());
  };

  const activeSort = SORT_OPTIONS.find((option) => option.value === filters.sort);

  const renderEmpty = () => {
    if (loading) {
      return null;
    }

    // The wording depends on *why* the list is empty — no data vs no matches.
    return filtersAreActive ? (
      <EmptyState
        icon="filter-remove-outline"
        title="No matching tasks"
        message="Try changing your search or filters."
        actionLabel="Clear filters"
        onAction={clearAll}
      />
    ) : (
      <EmptyState
        icon="clipboard-text-outline"
        title="No tasks yet"
        message="Create your first task to get started."
        actionLabel="Add a task"
        onAction={() => navigation.navigate('CreateTask')}
      />
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Tasks</Text>
          <Text style={styles.count}>
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
          </Text>
        </View>

        <SearchBar value={searchDraft} onChangeText={setSearchDraft} />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}>
          {STATUS_OPTIONS.map((option) => (
            <FilterChip
              key={option.value}
              label={option.label}
              icon={option.icon}
              selected={filters.status === option.value}
              accentColor={option.value === 'overdue' ? colors.danger : colors.primary}
              onPress={() => applyAndFetch({ status: option.value })}
            />
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}>
          {PRIORITY_OPTIONS.map((option) => (
            <FilterChip
              key={option}
              label={option === 'all' ? 'Any priority' : PRIORITY_META[option].label}
              icon={option === 'all' ? 'tune-variant' : PRIORITY_META[option].icon}
              selected={filters.priority === option}
              accentColor={option === 'all' ? colors.primary : PRIORITY_META[option].color}
              onPress={() => applyAndFetch({ priority: option })}
            />
          ))}
        </ScrollView>

        {categories.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipScroll}>
            <FilterChip
              label="All categories"
              icon="folder-multiple-outline"
              selected={filters.category === 'all'}
              onPress={() => applyAndFetch({ category: 'all' })}
            />
            {categories.map((category) => (
              <FilterChip
                key={category}
                label={category}
                icon="folder-outline"
                selected={filters.category === category}
                onPress={() => applyAndFetch({ category })}
              />
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.toolbar}>
          <Pressable
            onPress={() => setShowSort((value) => !value)}
            style={styles.sortButton}
            accessibilityRole="button"
            accessibilityLabel={`Sort by ${activeSort?.label ?? 'Smart'}`}>
            <Icon name={activeSort?.icon ?? 'auto-fix'} size={16} color={colors.primary} />
            <Text style={styles.sortText}>Sort: {activeSort?.label ?? 'Smart'}</Text>
            <Icon
              name={showSort ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={colors.primary}
            />
          </Pressable>

          {filtersAreActive ? (
            <Pressable onPress={clearAll} hitSlop={10} accessibilityRole="button">
              <Text style={styles.clearText}>Clear filters</Text>
            </Pressable>
          ) : null}
        </View>

        {showSort ? (
          <View style={styles.sortPanel}>
            {SORT_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => {
                  applyAndFetch({ sort: option.value });
                  setShowSort(false);
                }}
                style={styles.sortOption}
                accessibilityRole="button"
                accessibilityState={{ selected: filters.sort === option.value }}>
                <Icon
                  name={option.icon}
                  size={17}
                  color={filters.sort === option.value ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.sortOptionText,
                    filters.sort === option.value && styles.sortOptionTextActive,
                  ]}>
                  {option.label}
                </Text>
                {filters.sort === option.value ? (
                  <Icon name="check" size={17} color={colors.primary} />
                ) : null}
              </Pressable>
            ))}
            <Text style={styles.sortHint}>
              Smart ranks by overdue status, deadline, priority and scheduled time.
            </Text>
          </View>
        ) : null}
      </View>

      <ErrorBanner message={error} onDismiss={() => dispatch(clearTaskError())} />

      {loading && tasks.length === 0 ? (
        <LoadingBlock message="Loading tasks…" />
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(task) => task.id}
          renderItem={({ item }) => (
            <TaskCard
              task={item}
              onPress={openTask}
              onToggleComplete={toggle}
              onDelete={confirmDelete}
              toggling={togglingIds.includes(item.id)}
            />
          )}
          contentContainerStyle={[styles.listContent, tasks.length === 0 && styles.listEmpty]}
          ListEmptyComponent={renderEmpty}
          refreshing={refreshing}
          onRefresh={() => dispatch(fetchTasks({ refreshing: true }))}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          removeClippedSubviews
        />
      )}

      <ConfirmDialog
        visible={pendingDelete !== null}
        title="Delete task?"
        message={`“${pendingDelete?.title ?? ''}” will be permanently deleted.`}
        confirmLabel="Delete"
        destructive
        loading={mutating}
        onConfirm={performDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 4,
  },
  title: {
    fontSize: fontSize.display - 6,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
  },
  count: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  chipScroll: {
    paddingVertical: spacing.sm,
    paddingRight: spacing.md,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  sortText: {
    marginHorizontal: spacing.xs + 2,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.primary,
  },
  clearText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.danger,
  },
  sortPanel: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.xs,
    marginBottom: spacing.sm,
    ...shadow.md,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.sm,
  },
  sortOptionText: {
    flex: 1,
    marginLeft: spacing.sm + 2,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  sortOptionTextActive: {
    color: colors.primary,
    fontWeight: fontWeight.semibold,
  },
  sortHint: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    paddingHorizontal: spacing.sm + 2,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs,
    lineHeight: 16,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl + spacing.lg,
  },
  listEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
});
