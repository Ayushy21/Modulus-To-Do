import { Task, TaskStats } from '../types';
import { MS_IN_DAY, endOfDay, isSameDay, toDate } from './date';
import { isTaskOverdue } from './taskUrgency';

/** A deadline inside this window counts as "due soon" on the dashboard. */
const DUE_SOON_HOURS = 48;

/**
 * Derives every dashboard number from the real task list.
 *
 * Nothing here is estimated or cached: the counts are recomputed from the tasks
 * currently in the store, so they cannot drift away from what the user sees in
 * the list.
 */
export const calculateTaskStats = (tasks: Task[], now: Date = new Date()): TaskStats => {
  const dueSoonCutoff = now.getTime() + DUE_SOON_HOURS * 60 * 60 * 1000;
  const todayEnd = endOfDay(now).getTime();
  const weekAgo = now.getTime() - 7 * MS_IN_DAY;

  let pending = 0;
  let completed = 0;
  let overdue = 0;
  let dueToday = 0;
  let dueSoon = 0;
  let completedThisWeek = 0;

  for (const task of tasks) {
    if (task.status === 'completed') {
      completed += 1;
      const completedAt = toDate(task.completedAt);
      if (completedAt && completedAt.getTime() >= weekAgo) {
        completedThisWeek += 1;
      }
      continue;
    }

    pending += 1;

    const deadline = toDate(task.deadline);
    if (!deadline) {
      continue;
    }

    if (isTaskOverdue(task, now)) {
      overdue += 1;
      continue;
    }

    // "Due today" and "due soon" only describe work that is still ahead.
    if (isSameDay(deadline, now) && deadline.getTime() <= todayEnd) {
      dueToday += 1;
    }
    if (deadline.getTime() <= dueSoonCutoff) {
      dueSoon += 1;
    }
  }

  const total = tasks.length;

  return {
    total,
    pending,
    completed,
    overdue,
    dueToday,
    dueSoon,
    completedThisWeek,
    // Guard against 0/0 producing NaN on an empty list.
    completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
};

/** Distinct categories present in the user's own tasks, for the filter row. */
export const collectCategories = (tasks: Task[]): string[] => {
  const seen = new Map<string, string>();
  for (const task of tasks) {
    const category = task.category?.trim();
    if (!category) {
      continue;
    }
    const key = category.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, category);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
};
