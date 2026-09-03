import type { Task, TaskPriority } from '../../types';
import {
  PRIORITY_WEIGHT,
  calculateTaskUrgency,
  isTaskOverdue,
  sortTasksBySmartUrgency,
} from '../taskUrgency';

const NOW = new Date('2026-09-02T12:00:00.000Z');
const hours = (n: number) => new Date(NOW.getTime() + n * 60 * 60 * 1000).toISOString();

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: overrides.id ?? 'task-1',
  title: 'Task',
  priority: 'medium',
  status: 'pending',
  tags: [],
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  ...overrides,
});

describe('calculateTaskUrgency', () => {
  it('uses the priority weight alone when no dates are set', () => {
    expect(calculateTaskUrgency(makeTask({ priority: 'urgent' }), NOW)).toBe(
      PRIORITY_WEIGHT.urgent,
    );
    expect(calculateTaskUrgency(makeTask({ priority: 'low' }), NOW)).toBe(PRIORITY_WEIGHT.low);
  });

  it('orders the four priorities correctly', () => {
    const order: TaskPriority[] = ['urgent', 'high', 'medium', 'low'];
    const scores = order.map((priority) => calculateTaskUrgency(makeTask({ priority }), NOW));
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it('sinks completed tasks below any pending task', () => {
    const completed = calculateTaskUrgency(
      makeTask({
        status: 'completed',
        priority: 'urgent',
        deadline: hours(-50),
        completedAt: hours(-1),
      }),
      NOW,
    );
    const pending = calculateTaskUrgency(makeTask({ priority: 'low' }), NOW);
    expect(completed).toBeLessThan(pending);
  });

  it('ranks an overdue low-priority task above an urgent one due next week', () => {
    const overdue = calculateTaskUrgency(makeTask({ priority: 'low', deadline: hours(-3) }), NOW);
    const urgentLater = calculateTaskUrgency(
      makeTask({ priority: 'urgent', deadline: hours(24 * 6) }),
      NOW,
    );
    expect(overdue).toBeGreaterThan(urgentLater);
  });

  it('raises the score as the deadline approaches', () => {
    const week = calculateTaskUrgency(makeTask({ deadline: hours(160) }), NOW);
    const day = calculateTaskUrgency(makeTask({ deadline: hours(20) }), NOW);
    const hour = calculateTaskUrgency(makeTask({ deadline: hours(1) }), NOW);
    expect(day).toBeGreaterThan(week);
    expect(hour).toBeGreaterThan(day);
  });

  it('adds weight for a scheduled time that is near or already passed', () => {
    const none = calculateTaskUrgency(makeTask(), NOW);
    expect(calculateTaskUrgency(makeTask({ scheduledAt: hours(1) }), NOW)).toBeGreaterThan(none);
    expect(calculateTaskUrgency(makeTask({ scheduledAt: hours(-1) }), NOW)).toBeGreaterThan(none);
  });

  it('is deterministic', () => {
    const task = makeTask({ priority: 'high', deadline: hours(9), scheduledAt: hours(2) });
    expect(calculateTaskUrgency(task, NOW)).toBe(calculateTaskUrgency(task, NOW));
  });

  it('matches the documented weights for a known example', () => {
    // Urgent (40) + deadline exactly at the horizon (0) + nothing else.
    expect(calculateTaskUrgency(makeTask({ priority: 'urgent', deadline: hours(168) }), NOW)).toBe(
      40,
    );
  });
});

describe('isTaskOverdue', () => {
  it('is true only for a pending task past its deadline', () => {
    expect(isTaskOverdue(makeTask({ deadline: hours(-1) }), NOW)).toBe(true);
    expect(isTaskOverdue(makeTask({ deadline: hours(1) }), NOW)).toBe(false);
    expect(isTaskOverdue(makeTask({ status: 'completed', deadline: hours(-1) }), NOW)).toBe(false);
    expect(isTaskOverdue(makeTask(), NOW)).toBe(false);
  });
});

describe('sortTasksBySmartUrgency', () => {
  it('puts overdue first, then pending, then completed', () => {
    const tasks = [
      makeTask({ id: 'completed', status: 'completed', completedAt: hours(-2) }),
      makeTask({ id: 'pending' }),
      makeTask({ id: 'overdue', deadline: hours(-5) }),
    ];

    expect(sortTasksBySmartUrgency(tasks, NOW).map((task) => task.id)).toEqual([
      'overdue',
      'pending',
      'completed',
    ]);
  });

  it('does not mutate the array it is given', () => {
    const tasks = [makeTask({ id: 'a' }), makeTask({ id: 'b', deadline: hours(-1) })];
    const snapshot = [...tasks];

    sortTasksBySmartUrgency(tasks, NOW);

    expect(tasks).toEqual(snapshot);
  });

  it('breaks ties by earlier deadline, leaving undated tasks last', () => {
    const tasks = [
      makeTask({ id: 'none' }),
      makeTask({ id: 'later', deadline: hours(160) }),
      makeTask({ id: 'sooner', deadline: hours(150) }),
    ];

    const ordered = sortTasksBySmartUrgency(tasks, NOW).map((task) => task.id);
    expect(ordered.indexOf('sooner')).toBeLessThan(ordered.indexOf('later'));
    expect(ordered[ordered.length - 1]).toBe('none');
  });
});
