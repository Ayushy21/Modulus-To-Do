import { PRIORITY_WEIGHT, calculateTaskUrgency, isOverdue } from './task-urgency';
import { TaskPriority, TaskStatus } from './schemas/task.schema';

const NOW = new Date('2026-09-02T12:00:00.000Z');
const hoursFromNow = (hours: number) => new Date(NOW.getTime() + hours * 60 * 60 * 1000);

interface TaskOverrides {
  status?: TaskStatus;
  priority?: TaskPriority;
  deadline?: Date | null;
  scheduledAt?: Date | null;
  completedAt?: Date | null;
  createdAt?: Date;
}

const makeTask = (overrides: TaskOverrides = {}) => ({
  status: 'pending' as TaskStatus,
  priority: 'medium' as TaskPriority,
  // Created "now" by default so the staleness term contributes nothing.
  createdAt: NOW,
  ...overrides,
});

describe('calculateTaskUrgency', () => {
  it('scores a bare task by its priority alone', () => {
    expect(calculateTaskUrgency(makeTask({ priority: 'low' }), NOW)).toBe(PRIORITY_WEIGHT.low);
    expect(calculateTaskUrgency(makeTask({ priority: 'urgent' }), NOW)).toBe(
      PRIORITY_WEIGHT.urgent,
    );
  });

  it('ranks priorities urgent > high > medium > low when nothing else differs', () => {
    const scores = (['urgent', 'high', 'medium', 'low'] as TaskPriority[]).map((priority) =>
      calculateTaskUrgency(makeTask({ priority }), NOW),
    );
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(new Set(scores).size).toBe(4);
  });

  it('places every completed task below every pending task', () => {
    const busiestCompleted = calculateTaskUrgency(
      makeTask({
        status: 'completed',
        priority: 'urgent',
        deadline: hoursFromNow(-100),
        completedAt: NOW,
      }),
      NOW,
    );
    const quietestPending = calculateTaskUrgency(makeTask({ priority: 'low' }), NOW);

    expect(busiestCompleted).toBeLessThan(quietestPending);
  });

  it('ranks a recently completed task above one completed long ago', () => {
    const recent = calculateTaskUrgency(
      makeTask({ status: 'completed', completedAt: hoursFromNow(-1) }),
      NOW,
    );
    const old = calculateTaskUrgency(
      makeTask({ status: 'completed', completedAt: hoursFromNow(-24 * 30) }),
      NOW,
    );
    expect(recent).toBeGreaterThan(old);
  });

  it('lifts an overdue low-priority task above an on-time urgent task', () => {
    const overdueLow = calculateTaskUrgency(
      makeTask({ priority: 'low', deadline: hoursFromNow(-2) }),
      NOW,
    );
    const urgentNextWeek = calculateTaskUrgency(
      makeTask({ priority: 'urgent', deadline: hoursFromNow(24 * 6) }),
      NOW,
    );
    expect(overdueLow).toBeGreaterThan(urgentNextWeek);
  });

  it('increases the score as a deadline gets closer', () => {
    const farAway = calculateTaskUrgency(makeTask({ deadline: hoursFromNow(150) }), NOW);
    const soon = calculateTaskUrgency(makeTask({ deadline: hoursFromNow(6) }), NOW);
    const imminent = calculateTaskUrgency(makeTask({ deadline: hoursFromNow(0.5) }), NOW);

    expect(soon).toBeGreaterThan(farAway);
    expect(imminent).toBeGreaterThan(soon);
  });

  it('ignores a deadline further out than the one-week horizon', () => {
    const noDeadline = calculateTaskUrgency(makeTask(), NOW);
    const distant = calculateTaskUrgency(makeTask({ deadline: hoursFromNow(24 * 30) }), NOW);
    expect(distant).toBe(noDeadline);
  });

  it('caps how much extra weight a very overdue task accumulates', () => {
    const lateByAWeek = calculateTaskUrgency(makeTask({ deadline: hoursFromNow(-24 * 7) }), NOW);
    const lateByAYear = calculateTaskUrgency(makeTask({ deadline: hoursFromNow(-24 * 365) }), NOW);
    expect(lateByAYear).toBe(lateByAWeek);
  });

  it('adds weight for an approaching scheduled time', () => {
    const unscheduled = calculateTaskUrgency(makeTask(), NOW);
    const scheduledSoon = calculateTaskUrgency(makeTask({ scheduledAt: hoursFromNow(2) }), NOW);
    const scheduledPast = calculateTaskUrgency(makeTask({ scheduledAt: hoursFromNow(-2) }), NOW);

    expect(scheduledSoon).toBeGreaterThan(unscheduled);
    expect(scheduledPast).toBeGreaterThan(unscheduled);
  });

  it('gives an older pending task a small nudge over an identical new one', () => {
    const fresh = calculateTaskUrgency(makeTask({ createdAt: NOW }), NOW);
    const stale = calculateTaskUrgency(makeTask({ createdAt: hoursFromNow(-24 * 20) }), NOW);

    expect(stale).toBeGreaterThan(fresh);
    // The nudge must never be large enough to outrank a priority step.
    expect(stale - fresh).toBeLessThan(PRIORITY_WEIGHT.medium - PRIORITY_WEIGHT.low);
  });

  it('is deterministic for the same task and instant', () => {
    const task = makeTask({ priority: 'high', deadline: hoursFromNow(5) });
    expect(calculateTaskUrgency(task, NOW)).toBe(calculateTaskUrgency(task, NOW));
  });

  it('tolerates ISO date strings as well as Date objects', () => {
    const asDate = calculateTaskUrgency(makeTask({ deadline: hoursFromNow(10) }), NOW);
    const asString = calculateTaskUrgency(
      { ...makeTask(), deadline: hoursFromNow(10).toISOString(), createdAt: NOW.toISOString() },
      NOW,
    );
    expect(asString).toBe(asDate);
  });
});

describe('isOverdue', () => {
  it('flags a pending task whose deadline has passed', () => {
    expect(isOverdue({ status: 'pending', deadline: hoursFromNow(-1) }, NOW)).toBe(true);
  });

  it('does not flag a pending task that is still in time', () => {
    expect(isOverdue({ status: 'pending', deadline: hoursFromNow(1) }, NOW)).toBe(false);
  });

  it('never flags a completed task, even a late one', () => {
    expect(isOverdue({ status: 'completed', deadline: hoursFromNow(-100) }, NOW)).toBe(false);
  });

  it('never flags a task without a deadline', () => {
    expect(isOverdue({ status: 'pending' }, NOW)).toBe(false);
  });
});
