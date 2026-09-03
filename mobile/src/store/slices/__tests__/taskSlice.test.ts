import type { Task } from '../../../types';
import taskReducer, {
  createTask,
  defaultFilters,
  deleteTask,
  fetchTasks,
  resetFilters,
  setFilters,
  toggleTaskCompletion,
  updateTask,
  clearTaskError,
} from '../taskSlice';
import { logout } from '../authSlice';

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  title: 'Task',
  priority: 'medium',
  status: 'pending',
  tags: [],
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
  ...overrides,
});

const initialState = taskReducer(undefined, { type: '@@INIT' });

describe('taskSlice — initial state', () => {
  it('starts empty with smart sorting and no filters', () => {
    expect(initialState.tasks).toEqual([]);
    expect(initialState.filters).toEqual(defaultFilters);
    expect(initialState.filters.sort).toBe('smart');
  });
});

describe('taskSlice — filters', () => {
  it('merges a partial filter change', () => {
    const state = taskReducer(initialState, setFilters({ status: 'completed' }));

    expect(state.filters.status).toBe('completed');
    expect(state.filters.priority).toBe('all');
  });

  it('restores every default on reset', () => {
    const filtered = taskReducer(
      initialState,
      setFilters({ status: 'overdue', priority: 'urgent', search: 'meeting' }),
    );

    expect(taskReducer(filtered, resetFilters()).filters).toEqual(defaultFilters);
  });
});

describe('taskSlice — fetching', () => {
  it('shows the full-screen loader on a cold load', () => {
    const state = taskReducer(initialState, fetchTasks.pending('id', undefined));

    expect(state.loading).toBe(true);
    expect(state.refreshing).toBe(false);
  });

  it('shows the refresh indicator instead when pulling to refresh', () => {
    const state = taskReducer(initialState, fetchTasks.pending('id', { refreshing: true }));

    expect(state.refreshing).toBe(true);
    expect(state.loading).toBe(false);
  });

  it('replaces the list on success', () => {
    const tasks = [makeTask({ id: 'a' }), makeTask({ id: 'b' })];
    const state = taskReducer(initialState, fetchTasks.fulfilled(tasks, 'id', undefined));

    expect(state.tasks).toEqual(tasks);
    expect(state.loading).toBe(false);
  });

  it('records a readable error on failure', () => {
    const action = {
      ...fetchTasks.rejected(null, 'id', undefined),
      payload: 'Cannot reach the server.',
    };
    const state = taskReducer(initialState, action);

    expect(state.error).toBe('Cannot reach the server.');
    expect(state.loading).toBe(false);
  });

  it('clears the error on demand', () => {
    const withError = { ...initialState, error: 'boom' };
    expect(taskReducer(withError, clearTaskError()).error).toBeNull();
  });
});

describe('taskSlice — create and update', () => {
  it('adds a created task to the list', () => {
    const task = makeTask({ id: 'new' });
    const state = taskReducer(initialState, createTask.fulfilled(task, 'id', { ...task }));

    expect(state.tasks.map((item) => item.id)).toContain('new');
    expect(state.mutating).toBe(false);
  });

  it('replaces an existing task on update rather than duplicating it', () => {
    const seeded = { ...initialState, tasks: [makeTask({ title: 'Old' })] };
    const updated = makeTask({ title: 'New' });

    const state = taskReducer(
      seeded,
      updateTask.fulfilled(updated, 'id', { id: 'task-1', input: { title: 'New' } }),
    );

    expect(state.tasks).toHaveLength(1);
    expect(state.tasks[0].title).toBe('New');
  });

  it('blocks duplicate submits while a mutation is in flight', () => {
    const state = taskReducer(
      initialState,
      createTask.pending('id', { title: 'x', priority: 'low', tags: [] }),
    );

    expect(state.mutating).toBe(true);
  });
});

describe('taskSlice — delete', () => {
  it('removes only the deleted task', () => {
    const seeded = { ...initialState, tasks: [makeTask({ id: 'a' }), makeTask({ id: 'b' })] };
    const state = taskReducer(seeded, deleteTask.fulfilled('a', 'id', 'a'));

    expect(state.tasks.map((task) => task.id)).toEqual(['b']);
  });

  it('leaves the list untouched when deletion fails', () => {
    const seeded = { ...initialState, tasks: [makeTask({ id: 'a' })] };
    const action = { ...deleteTask.rejected(null, 'id', 'a'), payload: 'Task not found' };

    const state = taskReducer(seeded, action);

    expect(state.tasks).toHaveLength(1);
    expect(state.error).toBe('Task not found');
  });
});

describe('taskSlice — optimistic completion toggle', () => {
  it('flips the task immediately when the request starts', () => {
    const seeded = { ...initialState, tasks: [makeTask({ status: 'pending' })] };
    const state = taskReducer(seeded, toggleTaskCompletion.pending('id', 'task-1'));

    expect(state.tasks[0].status).toBe('completed');
    expect(state.tasks[0].completedAt).toEqual(expect.any(String));
    expect(state.togglingIds).toContain('task-1');
  });

  it('reopens a completed task immediately and clears the timestamp', () => {
    const seeded = {
      ...initialState,
      tasks: [makeTask({ status: 'completed', completedAt: '2026-09-01T10:00:00.000Z' })],
    };
    const state = taskReducer(seeded, toggleTaskCompletion.pending('id', 'task-1'));

    expect(state.tasks[0].status).toBe('pending');
    expect(state.tasks[0].completedAt).toBeUndefined();
  });

  it('replaces the optimistic guess with the server document', () => {
    const optimistic = taskReducer(
      { ...initialState, tasks: [makeTask()] },
      toggleTaskCompletion.pending('id', 'task-1'),
    );
    const fromServer = makeTask({
      status: 'completed',
      completedAt: '2026-09-02T09:00:00.000Z',
      updatedAt: '2026-09-02T09:00:00.000Z',
    });

    const state = taskReducer(
      optimistic,
      toggleTaskCompletion.fulfilled(fromServer, 'id', 'task-1'),
    );

    expect(state.tasks[0]).toEqual(fromServer);
    expect(state.togglingIds).toHaveLength(0);
  });

  it('rolls back to the previous task when the request fails', () => {
    const original = makeTask({ status: 'pending' });
    const optimistic = taskReducer(
      { ...initialState, tasks: [original] },
      toggleTaskCompletion.pending('id', 'task-1'),
    );

    // Sanity check: the optimistic update really did happen.
    expect(optimistic.tasks[0].status).toBe('completed');

    const action = {
      ...toggleTaskCompletion.rejected(null, 'id', 'task-1'),
      payload: { id: 'task-1', message: 'Network error', previous: original },
    };
    const state = taskReducer(optimistic, action);

    expect(state.tasks[0]).toEqual(original);
    expect(state.error).toBe('Network error');
    expect(state.togglingIds).toHaveLength(0);
  });
});

describe('taskSlice — logout', () => {
  it('discards the previous user’s tasks entirely', () => {
    const seeded = {
      ...initialState,
      tasks: [makeTask()],
      filters: { ...defaultFilters, status: 'completed' as const },
    };

    const state = taskReducer(seeded, logout.fulfilled(undefined, 'id', undefined));

    expect(state.tasks).toEqual([]);
    expect(state.filters).toEqual(defaultFilters);
  });
});
