import type { Task } from '../../types';
import { collectCategories, calculateTaskStats } from '../taskStats';

const NOW = new Date('2026-09-02T12:00:00.000Z');
const hours = (n: number) => new Date(NOW.getTime() + n * 60 * 60 * 1000).toISOString();
const days = (n: number) => hours(n * 24);

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: overrides.id ?? Math.random().toString(36).slice(2),
  title: 'Task',
  priority: 'medium',
  status: 'pending',
  tags: [],
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  ...overrides,
});

describe('calculateTaskStats', () => {
  it('returns all zeroes for an empty list without dividing by zero', () => {
    expect(calculateTaskStats([], NOW)).toEqual({
      total: 0,
      pending: 0,
      completed: 0,
      overdue: 0,
      dueToday: 0,
      dueSoon: 0,
      completedThisWeek: 0,
      completionRate: 0,
    });
  });

  it('counts pending and completed tasks', () => {
    const stats = calculateTaskStats(
      [makeTask(), makeTask(), makeTask({ status: 'completed', completedAt: hours(-1) })],
      NOW,
    );

    expect(stats.total).toBe(3);
    expect(stats.pending).toBe(2);
    expect(stats.completed).toBe(1);
  });

  it('counts only pending past-deadline tasks as overdue', () => {
    const stats = calculateTaskStats(
      [
        makeTask({ deadline: hours(-2) }),
        makeTask({ deadline: hours(2) }),
        makeTask({ status: 'completed', deadline: hours(-48), completedAt: hours(-1) }),
      ],
      NOW,
    );

    expect(stats.overdue).toBe(1);
  });

  it('counts work due inside 48 hours as due soon, excluding overdue work', () => {
    const stats = calculateTaskStats(
      [
        makeTask({ deadline: hours(6) }),
        makeTask({ deadline: hours(40) }),
        makeTask({ deadline: hours(72) }),
        makeTask({ deadline: hours(-6) }),
      ],
      NOW,
    );

    expect(stats.dueSoon).toBe(2);
    expect(stats.overdue).toBe(1);
  });

  it('counts completions inside the last seven days', () => {
    const stats = calculateTaskStats(
      [
        makeTask({ status: 'completed', completedAt: days(-2) }),
        makeTask({ status: 'completed', completedAt: days(-6) }),
        makeTask({ status: 'completed', completedAt: days(-20) }),
      ],
      NOW,
    );

    expect(stats.completed).toBe(3);
    expect(stats.completedThisWeek).toBe(2);
  });

  it('computes the completion percentage from real counts', () => {
    const tasks = [
      ...Array.from({ length: 8 }, () => makeTask({ status: 'completed', completedAt: hours(-1) })),
      ...Array.from({ length: 4 }, () => makeTask()),
    ];

    const stats = calculateTaskStats(tasks, NOW);

    expect(stats.total).toBe(12);
    expect(stats.completed).toBe(8);
    expect(stats.completionRate).toBe(67);
  });
});

describe('collectCategories', () => {
  it('lists distinct categories alphabetically', () => {
    const categories = collectCategories([
      makeTask({ category: 'Work' }),
      makeTask({ category: 'Personal' }),
      makeTask({ category: 'Work' }),
    ]);

    expect(categories).toEqual(['Personal', 'Work']);
  });

  it('de-duplicates case-insensitively, keeping the first spelling seen', () => {
    expect(
      collectCategories([makeTask({ category: 'Work' }), makeTask({ category: 'work' })]),
    ).toEqual(['Work']);
  });

  it('ignores blank and missing categories', () => {
    expect(collectCategories([makeTask({ category: '   ' }), makeTask()])).toEqual([]);
  });
});
