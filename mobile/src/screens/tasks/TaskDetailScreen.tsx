import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppButton,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingBlock,
  PriorityBadge,
  StatusBadge,
  TagChip,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import type { AppStackParamList } from '../../navigation/types';
import {
  clearTaskError,
  deleteTask,
  fetchTaskById,
  toggleTaskCompletion,
} from '../../store/slices/taskSlice';
import { colors, fontSize, fontWeight, radius, shadow, spacing } from '../../theme';
import { formatDateTime, formatRelative } from '../../utils/date';
import { isTaskOverdue } from '../../utils/taskUrgency';

type Props = NativeStackScreenProps<AppStackParamList, 'TaskDetail'>;

/** One labelled row in the details card. */
const DetailRow: React.FC<{
  icon: string;
  label: string;
  value: string;
  accent?: string;
}> = ({ icon, label, value, accent }) => (
  <View style={styles.detailRow}>
    <View style={styles.detailIcon}>
      <Icon name={icon} size={18} color={accent ?? colors.textMuted} />
    </View>
    <View style={styles.detailText}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, accent ? { color: accent } : null]}>{value}</Text>
    </View>
  </View>
);

export const TaskDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const dispatch = useAppDispatch();
  const { taskId } = route.params;

  const { tasks, error, mutating, togglingIds } = useAppSelector((state) => state.tasks);
  // Read from the store so an edit or a toggle elsewhere reflects here instantly.
  const task = useMemo(() => tasks.find((item) => item.id === taskId), [tasks, taskId]);

  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Refresh in the background: the store copy renders immediately, and this
  // covers arriving via a stale list or a task changed on another device.
  useEffect(() => {
    dispatch(fetchTaskById(taskId));
  }, [dispatch, taskId]);

  if (!task) {
    return (
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        {error ? (
          <EmptyState
            icon="alert-circle-outline"
            title="Task unavailable"
            message={error}
            actionLabel="Go back"
            onAction={() => navigation.goBack()}
          />
        ) : (
          <LoadingBlock message="Loading task…" />
        )}
      </SafeAreaView>
    );
  }

  const completed = task.status === 'completed';
  const overdue = isTaskOverdue(task);

  const performDelete = async () => {
    const result = await dispatch(deleteTask(task.id));
    setConfirmingDelete(false);
    if (deleteTask.fulfilled.match(result)) {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ErrorBanner message={error} onDismiss={() => dispatch(clearTaskError())} />

        <View style={styles.card}>
          <View style={styles.badgeRow}>
            <StatusBadge status={task.status} overdue={overdue} />
            <View style={styles.badgeGap} />
            <PriorityBadge priority={task.priority} />
          </View>

          <Text style={[styles.title, completed && styles.titleCompleted]}>{task.title}</Text>

          {task.description ? (
            <Text style={styles.description}>{task.description}</Text>
          ) : (
            <Text style={styles.noDescription}>No description added.</Text>
          )}

          {task.tags.length > 0 ? (
            <View style={styles.tagRow}>
              {task.tags.map((tag) => (
                <TagChip key={tag} label={tag} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeading}>Details</Text>

          <DetailRow
            icon="calendar-clock"
            label="Scheduled"
            value={task.scheduledAt ? formatDateTime(task.scheduledAt) : 'Not scheduled'}
          />
          <DetailRow
            icon="flag-outline"
            label="Due"
            value={
              task.deadline
                ? `${formatDateTime(task.deadline)}${
                    completed ? '' : ` · ${formatRelative(task.deadline)}`
                  }`
                : 'No deadline'
            }
            accent={overdue ? colors.danger : undefined}
          />
          <DetailRow
            icon="folder-outline"
            label="Category"
            value={task.category || 'Uncategorised'}
          />
          <DetailRow icon="clock-outline" label="Created" value={formatDateTime(task.createdAt)} />
          {completed && task.completedAt ? (
            <DetailRow
              icon="check-circle-outline"
              label="Completed"
              value={formatDateTime(task.completedAt)}
              accent={colors.success}
            />
          ) : null}
        </View>

        <View style={styles.actions}>
          <AppButton
            label={completed ? 'Reopen Task' : 'Mark as Completed'}
            icon={completed ? 'undo-variant' : 'check-circle-outline'}
            onPress={() => dispatch(toggleTaskCompletion(task.id))}
            loading={togglingIds.includes(task.id)}
            variant={completed ? 'secondary' : 'primary'}
          />
          <AppButton
            label="Edit Task"
            icon="pencil-outline"
            variant="secondary"
            onPress={() => navigation.navigate('EditTask', { task })}
            style={styles.actionSpacing}
          />
          <AppButton
            label="Delete Task"
            icon="trash-can-outline"
            variant="danger"
            onPress={() => setConfirmingDelete(true)}
            style={styles.actionSpacing}
          />
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmingDelete}
        title="Delete task?"
        message="This task will be permanently deleted."
        confirmLabel="Delete"
        destructive
        loading={mutating}
        onConfirm={performDelete}
        onCancel={() => setConfirmingDelete(false)}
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
    paddingBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm + 4,
  },
  badgeGap: {
    width: spacing.sm,
  },
  title: {
    fontSize: fontSize.xxl - 2,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    lineHeight: 32,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  description: {
    marginTop: spacing.sm + 2,
    fontSize: fontSize.md,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  noDescription: {
    marginTop: spacing.sm + 2,
    fontSize: fontSize.md,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
  },
  cardHeading: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm + 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: fontWeight.semibold,
  },
  detailValue: {
    marginTop: 1,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  actions: {
    marginTop: spacing.xs,
  },
  actionSpacing: {
    marginTop: spacing.sm + 2,
  },
});
