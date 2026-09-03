import { TaskPriority, TaskStatus } from './schemas/task.schema';

/**
 * Minimal shape the urgency calculation needs. Accepting this instead of a
 * Mongoose document keeps the algorithm pure and trivially unit-testable.
 */
export interface UrgencyInput {
  status: TaskStatus;
  priority: TaskPriority;
  deadline?: Date | string | null;
  scheduledAt?: Date | string | null;
  completedAt?: Date | string | null;
  createdAt: Date | string;
}

const HOUR = 60 * 60 * 1000;

/** Base weight contributed by the priority the user picked. */
export const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  urgent: 40,
  high: 30,
  medium: 20,
  low: 10,
};

/** A missed deadline is the single strongest signal, so it outweighs any priority. */
const OVERDUE_BASE = 100;
/** Extra weight for how badly a task is overdue, capped so ancient tasks cannot dominate forever. */
const OVERDUE_MAX_EXTRA = 30;
const OVERDUE_RAMP_HOURS = 72;

/** A deadline inside this window starts pulling the task upward. */
const DEADLINE_HORIZON_HOURS = 168; // one week
const DEADLINE_MAX = 60;

/** A scheduled start time inside this window adds a smaller nudge. */
const SCHEDULE_HORIZON_HOURS = 48;
const SCHEDULE_MAX = 20;
/** Scheduled time already passed but not yet due — should have been started. */
const SCHEDULE_STARTED = 15;

/** Tasks that have been sitting around slowly float up. Small, only a tie-breaker. */
const STALENESS_MAX = 5;
const STALENESS_RAMP_HOURS = 24 * 14;

/** Completed tasks always sort below every pending task. */
const COMPLETED_BASE = -100;
const COMPLETED_RECENCY_MAX = 10;

const toTime = (value?: Date | string | null): number | null => {
  if (!value) return null;
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
};

/** Clamps `value` into [0, max]. */
const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);

/**
 * Scores how urgently a task needs attention. Higher means "do this sooner".
 *
 * The score is a plain sum of independent, bounded components, which keeps it
 * predictable and easy to explain to a user:
 *
 *   completion  completed tasks get a large negative base, so they always fall
 *               below pending work; among themselves the most recently finished
 *               come first.
 *   overdue     a passed deadline adds 100, plus up to 30 more scaled by how
 *               long it has been overdue (saturating at 72h). This alone beats
 *               the largest possible priority + deadline combination, so overdue
 *               work is never buried.
 *   deadline    an upcoming deadline ramps linearly from 0 at one week out to 60
 *               at the moment it is due.
 *   priority    urgent 40 / high 30 / medium 20 / low 10.
 *   scheduled   an approaching scheduled start ramps 0 → 20 over 48h; once the
 *               scheduled time has passed it contributes a flat 15.
 *   staleness   up to 5 points accrued over two weeks, purely to break ties
 *               between otherwise identical tasks.
 *
 * The function is pure and deterministic: the same task and the same `now`
 * always produce the same number.
 */
export function calculateTaskUrgency(task: UrgencyInput, now: Date = new Date()): number {
  const nowMs = now.getTime();

  if (task.status === 'completed') {
    const completedMs = toTime(task.completedAt) ?? toTime(task.createdAt) ?? nowMs;
    const hoursSince = (nowMs - completedMs) / HOUR;
    // Recently completed → closer to 0 → ranked above older completed tasks.
    return COMPLETED_BASE + clamp(COMPLETED_RECENCY_MAX - hoursSince / 24, COMPLETED_RECENCY_MAX);
  }

  let score = PRIORITY_WEIGHT[task.priority] ?? PRIORITY_WEIGHT.medium;

  const deadlineMs = toTime(task.deadline);
  if (deadlineMs !== null) {
    const hoursLeft = (deadlineMs - nowMs) / HOUR;
    if (hoursLeft <= 0) {
      const hoursLate = Math.abs(hoursLeft);
      score +=
        OVERDUE_BASE +
        clamp((hoursLate / OVERDUE_RAMP_HOURS) * OVERDUE_MAX_EXTRA, OVERDUE_MAX_EXTRA);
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

  // Rounded to 4 decimals so scores stay stable and readable in tests/logs.
  return Math.round(score * 10000) / 10000;
}

/** True when a pending task's deadline has already passed. */
export function isOverdue(
  task: Pick<UrgencyInput, 'status' | 'deadline'>,
  now: Date = new Date(),
): boolean {
  if (task.status === 'completed') return false;
  const deadlineMs = toTime(task.deadline);
  return deadlineMs !== null && deadlineMs < now.getTime();
}
