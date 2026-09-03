import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors, fontSize, fontWeight, radius, shadow, spacing, touchTarget } from '../theme';
import { Task } from '../types';
import { formatDateTime, formatRelative } from '../utils/date';
import { isTaskOverdue } from '../utils/taskUrgency';
import { PRIORITY_META } from './PriorityBadge';
import { TagChip } from './TagChip';

interface TaskCardProps {
  task: Task;
  onPress: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
  onDelete?: (task: Task) => void;
  /** Shows a spinner in place of the checkbox while the toggle is in flight. */
  toggling?: boolean;
}

/** Only the first two tags are shown inline; the rest collapse into a "+N". */
const MAX_VISIBLE_TAGS = 2;

/**
 * The task row used everywhere a list of tasks appears.
 *
 * Memoised because the tasks screen re-renders the whole FlatList whenever any
 * single task changes; without this every row would re-render on each toggle.
 */
const TaskCardComponent: React.FC<TaskCardProps> = ({
  task,
  onPress,
  onToggleComplete,
  onDelete,
  toggling = false,
}) => {
  const completed = task.status === 'completed';
  const overdue = isTaskOverdue(task);
  const priority = PRIORITY_META[task.priority];
  const extraTags = task.tags.length - MAX_VISIBLE_TAGS;

  return (
    <Pressable
      onPress={() => onPress(task)}
      android_ripple={{ color: 'rgba(17,24,39,0.06)' }}
      accessibilityRole="button"
      accessibilityLabel={`${task.title}, ${priority.label} priority, ${
        completed ? 'completed' : overdue ? 'overdue' : 'pending'
      }`}
      style={({ pressed }) => [
        styles.card,
        completed && styles.cardCompleted,
        pressed && styles.pressed,
      ]}>
      {/* Left edge stripe encodes priority; the badge row repeats it in words. */}
      <View
        style={[
          styles.priorityStripe,
          { backgroundColor: completed ? colors.borderStrong : priority.color },
        ]}
      />

      <View style={styles.body}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => onToggleComplete(task)}
            disabled={toggling}
            hitSlop={10}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: completed, disabled: toggling }}
            accessibilityLabel={completed ? 'Mark as pending' : 'Mark as completed'}
            style={styles.checkbox}>
            {toggling ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Icon
                name={completed ? 'check-circle' : 'checkbox-blank-circle-outline'}
                size={24}
                color={completed ? colors.success : colors.textMuted}
              />
            )}
          </Pressable>

          <View style={styles.titleBlock}>
            <Text numberOfLines={2} style={[styles.title, completed && styles.titleCompleted]}>
              {task.title}
            </Text>
            {task.description ? (
              <Text numberOfLines={1} style={styles.description}>
                {task.description}
              </Text>
            ) : null}
          </View>

          {onDelete ? (
            <Pressable
              onPress={() => onDelete(task)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${task.title}`}
              style={styles.deleteButton}>
              <Icon name="trash-can-outline" size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <View style={[styles.pill, { backgroundColor: priority.background }]}>
            <Icon name={priority.icon} size={12} color={priority.color} />
            <Text style={[styles.pillText, { color: priority.color }]}>{priority.label}</Text>
          </View>

          {overdue ? (
            <View style={[styles.pill, styles.overduePill]}>
              <Icon name="clock-alert-outline" size={12} color={colors.danger} />
              <Text style={[styles.pillText, { color: colors.danger }]}>OVERDUE</Text>
            </View>
          ) : null}

          {task.category ? (
            <View style={[styles.pill, styles.categoryPill]}>
              <Icon name="folder-outline" size={12} color={colors.textSecondary} />
              <Text style={[styles.pillText, { color: colors.textSecondary }]}>
                {task.category}
              </Text>
            </View>
          ) : null}
        </View>

        {(task.scheduledAt || task.deadline) && (
          <View style={styles.datesRow}>
            {task.scheduledAt ? (
              <View style={styles.dateItem}>
                <Icon name="calendar-clock" size={13} color={colors.textMuted} />
                <Text style={styles.dateText}>Scheduled {formatDateTime(task.scheduledAt)}</Text>
              </View>
            ) : null}

            {task.deadline ? (
              <View style={styles.dateItem}>
                <Icon
                  name="flag-outline"
                  size={13}
                  color={overdue ? colors.danger : colors.textMuted}
                />
                <Text style={[styles.dateText, overdue && styles.dateTextOverdue]}>
                  Due {formatDateTime(task.deadline)}
                  {!completed ? ` · ${formatRelative(task.deadline)}` : ''}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {task.tags.length > 0 && (
          <View style={styles.tagRow}>
            {task.tags.slice(0, MAX_VISIBLE_TAGS).map((tag) => (
              <TagChip key={tag} label={tag} />
            ))}
            {extraTags > 0 ? <Text style={styles.moreTags}>+{extraTags}</Text> : null}
          </View>
        )}
      </View>
    </Pressable>
  );
};

/** Re-render only when something this card actually displays has changed. */
export const TaskCard = memo(TaskCardComponent, (prev, next) => {
  return (
    prev.task === next.task &&
    prev.toggling === next.toggling &&
    prev.onPress === next.onPress &&
    prev.onToggleComplete === next.onToggleComplete &&
    prev.onDelete === next.onDelete
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginBottom: spacing.sm + 4,
    overflow: 'hidden',
    ...shadow.sm,
  },
  cardCompleted: {
    backgroundColor: colors.surfaceAlt,
  },
  pressed: {
    opacity: 0.92,
  },
  priorityStripe: {
    width: 5,
  },
  body: {
    flex: 1,
    padding: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginLeft: -spacing.xs,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  description: {
    marginTop: 2,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  deleteButton: {
    width: touchTarget - 12,
    height: touchTarget - 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -spacing.sm,
    marginTop: -spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: spacing.sm + 2,
    marginLeft: 40,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    marginRight: spacing.xs + 2,
    marginBottom: spacing.xs,
  },
  overduePill: {
    backgroundColor: colors.dangerLight,
  },
  categoryPill: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillText: {
    marginLeft: 4,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.3,
  },
  datesRow: {
    marginTop: spacing.xs,
    marginLeft: 40,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  dateText: {
    marginLeft: spacing.xs + 2,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    flexShrink: 1,
  },
  dateTextOverdue: {
    color: colors.danger,
    fontWeight: fontWeight.medium,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginLeft: 40,
  },
  moreTags: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    fontWeight: fontWeight.semibold,
    marginLeft: spacing.xs,
  },
});
