import { Task, TaskPriority } from '../types';

/**
 * Client-side mirror of the backend's smart-ranking algorithm
 * (`backend/src/tasks/task-urgency.ts`).
 *
 * The server is the authority — it returns the list already ordered. This copy
 * exists so the app can keep the order correct *without a round trip* after a
 * local change: completing a task, editing a deadline, or an optimistic toggle
 * would otherwise leave the row visibly out of place until the next fetch.
 *
 * The two implementations use identical constants and must stay in step; the
 * unit tests in `taskUrgency.test.ts` pin the behaviour that matters.
 */

const HOUR = 60 * 60 * 1000;

export const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 40,
  high: 30,
  medium: 20,
  low: 10,
};

const OVERDUE_BASE = 100;
const OVERDUE_MAX_EXTRA = 30;
const OVERDUE_RAMP_HOURS = 72;

const DEADLINE_HORIZON_HOURS = 168; // one week
const DEADLINE_MAX = 60;

const SCHEDULE_HORIZON_HOURS = 48;
const SCHEDULE_MAX = 20;
const SCHEDULE_STARTED = 15;

const STALENESS_MAX = 5;
const STALENESS_RAMP_HOURS = 24 * 14;

const COMPLETED_BASE = -100;
const COMPLETED_RECENCY_MAX = 10;

/** Everything the score depends on — deliberately narrower than `Task`. */
export interface UrgencyInput {
  status: Task['status'];
  priority: TaskPriority;
  deadline?: string | Date | null;
  scheduledAt?: string | Date | null;
  completedAt?: string | Date | null;
  createdAt: string | Date;
}

const toTime = (value?: string | Date | null): number | null => {
  if (!value) {
    return null;
  }
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);

/**
 * Scores how urgently a task needs attention; higher means "sooner".
 *
 *   completed   large negative base, so finished work always sinks to the
 *               bottom, most-recently-finished first
 *   overdue     +100, plus up to +30 for how late it is (capped at 72h). This
 *               outranks any combination of priority and upcoming deadline
 *   deadline    ramps 0 → 60 as the due date closes in over one week
 *   priority    urgent 40 / high 30 / medium 20 / low 10
 *   scheduled   ramps 0 → 20 over 48h; a passed scheduled time adds a flat 15
 *   staleness   up to 5 over two weeks, only ever a tie-breaker
 */
export function calculateTaskUrgency(task: UrgencyInput, now: Date = new Date()): number {
  const nowMs = now.getTime();

  if (task.status === 'completed') {
    const completedMs = toTime(task.completedAt) ?? toTime(task.createdAt) ?? nowMs;
    const hoursSince = (nowMs - completedMs) / HOUR;
    return COMPLETED_BASE + clamp(COMPLETED_RECENCY_MAX - hoursSince / 24, COMPLETED_RECENCY_MAX);
  }

  let score = PRIORITY_WEIGHT[task.priority] ?? PRIORITY_WEIGHT.medium;

  const deadlineMs = toTime(task.deadline);
  if (deadlineMs !== null) {
    const hoursLeft = (deadlineMs - nowMs) / HOUR;
    if (hoursLeft <= 0) {
      score +=
        OVERDUE_BASE +
        clamp((Math.abs(hoursLeft) / OVERDUE_RAMP_HOURS) * OVERDUE_MAX_EXTRA, OVERDUE_MAX_EXTRA);
    } else {
      score += clamp((1 - hoursLeft / DEADLINE_HORIZON_HOURS) * DEADLINE_MAX, DEADLINE_MAX);
    }
  }

  const scheduledMs = toTime(task.scheduledAt);
  if (scheduledMs !== null) {
    const hoursUntil = (scheduledMs - nowMs) / HOUR;
    score +=
      hoursUntil <= 0
        ? SCHEDULE_STARTED
        : clamp((1 - hoursUntil / SCHEDULE_HORIZON_HOURS) * SCHEDULE_MAX, SCHEDULE_MAX);
  }

  const createdMs = toTime(task.createdAt);
  if (createdMs !== null) {
    const ageHours = (nowMs - createdMs) / HOUR;
    score += clamp((ageHours / STALENESS_RAMP_HOURS) * STALENESS_MAX, STALENESS_MAX);
  }

  return Math.round(score * 10000) / 10000;
}

/** True when a pending task's deadline has already passed. */
export function isTaskOverdue(
  task: Pick<UrgencyInput, 'status' | 'deadline'>,
  now: Date = new Date(),
): boolean {
  if (task.status === 'completed') {
    return false;
  }
  const deadlineMs = toTime(task.deadline);
  return deadlineMs !== null && deadlineMs < now.getTime();
}

/**
 * Re-sorts a list the same way the server does. Used after local mutations so
 * the list stays coherent between fetches.
 */
export function sortTasksBySmartUrgency(tasks: Task[], now: Date = new Date()): Task[] {
  return [...tasks]
    .map((task) => ({ task, score: calculateTaskUrgency(task, now) }))
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }

      // Identical scores: earlier deadline first, undated last.
      const aDeadline = toTime(a.task.deadline);
      const bDeadline = toTime(b.task.deadline);
      if (aDeadline !== bDeadline) {
        if (aDeadline === null) {
          return 1;
        }
        if (bDeadline === null) {
          return -1;
        }
        return aDeadline - bDeadline;
      }

      const aCreated = toTime(a.task.createdAt) ?? 0;
      const bCreated = toTime(b.task.createdAt) ?? 0;
      return bCreated - aCreated || a.task.id.localeCompare(b.task.id);
    })
    .map((entry) => entry.task);
}
