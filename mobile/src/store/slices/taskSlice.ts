import { PayloadAction, createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { normaliseApiError } from '../../api/client';
import { tasksApi } from '../../api/tasksApi';
import { Task, TaskFilters, TaskInput } from '../../types';
import { sortTasksBySmartUrgency } from '../../utils/taskUrgency';
import { logout } from './authSlice';

export const defaultFilters: TaskFilters = {
  status: 'all',
  priority: 'all',
  category: 'all',
  search: '',
  sort: 'smart',
};

export interface TaskState {
  tasks: Task[];
  /** Full-screen loading — only for the very first load of a list. */
  loading: boolean;
  /** Pull-to-refresh, which keeps the current list on screen. */
  refreshing: boolean;
  /** True while a create/update/delete request is in flight; disables submit buttons. */
  mutating: boolean;
  error: string | null;
  filters: TaskFilters;
  /** Ids currently being toggled, so each row can show its own spinner. */
  togglingIds: string[];
}

const initialState: TaskState = {
  tasks: [],
  loading: false,
  refreshing: false,
  mutating: false,
  error: null,
  filters: defaultFilters,
  togglingIds: [],
};

/** Keeps the local list in the order the server would have returned. */
const resort = (state: TaskState) => {
  if (state.filters.sort === 'smart') {
    state.tasks = sortTasksBySmartUrgency(state.tasks);
  }
};

const upsert = (state: TaskState, task: Task) => {
  const index = state.tasks.findIndex((item) => item.id === task.id);
  if (index === -1) {
    state.tasks.unshift(task);
  } else {
    state.tasks[index] = task;
  }
};

export const fetchTasks = createAsyncThunk<
  Task[],
  { refreshing?: boolean } | undefined,
  { state: { tasks: TaskState }; rejectValue: string }
>('tasks/fetchTasks', async (_arg, { getState, rejectWithValue }) => {
  try {
    // Filters live in the store, so no caller has to pass them around.
    return await tasksApi.list(getState().tasks.filters);
  } catch (error) {
    return rejectWithValue(normaliseApiError(error).message);
  }
});

export const fetchTaskById = createAsyncThunk<Task, string, { rejectValue: string }>(
  'tasks/fetchTaskById',
  async (id, { rejectWithValue }) => {
    try {
      return await tasksApi.getById(id);
    } catch (error) {
      return rejectWithValue(normaliseApiError(error).message);
    }
  },
);

export const createTask = createAsyncThunk<Task, TaskInput, { rejectValue: string }>(
  'tasks/createTask',
  async (input, { rejectWithValue }) => {
    try {
      return await tasksApi.create(input);
    } catch (error) {
      return rejectWithValue(normaliseApiError(error).message);
    }
  },
);

export const updateTask = createAsyncThunk<
  Task,
  { id: string; input: Partial<TaskInput> },
  { rejectValue: string }
>('tasks/updateTask', async ({ id, input }, { rejectWithValue }) => {
  try {
    return await tasksApi.update(id, input);
  } catch (error) {
    return rejectWithValue(normaliseApiError(error).message);
  }
});

export const deleteTask = createAsyncThunk<string, string, { rejectValue: string }>(
  'tasks/deleteTask',
  async (id, { rejectWithValue }) => {
    try {
      await tasksApi.remove(id);
      return id;
    } catch (error) {
      return rejectWithValue(normaliseApiError(error).message);
    }
  },
);

/**
 * Optimistic completion toggle.
 *
 * The row flips the instant it is tapped (see the `pending` reducer), the
 * request follows, and the `rejected` reducer puts the task back exactly as it
 * was. Only this one action is optimistic: it is a single boolean flip that is
 * trivially reversible, so the UI can be immediate without the state ever
 * disagreeing with the server for long. Create/update/delete wait for the
 * server, where correctness matters more than a few hundred milliseconds.
 */
export const toggleTaskCompletion = createAsyncThunk<
  Task,
  string,
  { state: { tasks: TaskState }; rejectValue: { id: string; message: string; previous?: Task } }
>('tasks/toggleTaskCompletion', async (id, { getState, rejectWithValue }) => {
  const previous = getState().tasks.tasks.find((task) => task.id === id);
  try {
    return await tasksApi.toggleComplete(id);
  } catch (error) {
    return rejectWithValue({ id, message: normaliseApiError(error).message, previous });
  }
});

const taskSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    setFilters(state, action: PayloadAction<Partial<TaskFilters>>) {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters(state) {
      state.filters = defaultFilters;
    },
    setSearch(state, action: PayloadAction<string>) {
      state.filters.search = action.payload;
    },
    clearTaskError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state, action) => {
        // Pull-to-refresh keeps the list visible; a cold load shows the spinner.
        if (action.meta.arg?.refreshing) {
          state.refreshing = true;
        } else {
          state.loading = true;
        }
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.loading = false;
        state.refreshing = false;
        state.tasks = action.payload;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.loading = false;
        state.refreshing = false;
        state.error = action.payload ?? 'Unable to load your tasks.';
      });

    builder.addCase(fetchTaskById.fulfilled, (state, action) => {
      upsert(state, action.payload);
    });

    builder
      .addCase(createTask.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.mutating = false;
        upsert(state, action.payload);
        resort(state);
      })
      .addCase(createTask.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload ?? 'Unable to create the task.';
      });

    builder
      .addCase(updateTask.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(updateTask.fulfilled, (state, action) => {
        state.mutating = false;
        upsert(state, action.payload);
        resort(state);
      })
      .addCase(updateTask.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload ?? 'Unable to update the task.';
      });

    builder
      .addCase(deleteTask.pending, (state) => {
        state.mutating = true;
        state.error = null;
      })
      .addCase(deleteTask.fulfilled, (state, action) => {
        state.mutating = false;
        state.tasks = state.tasks.filter((task) => task.id !== action.payload);
      })
      .addCase(deleteTask.rejected, (state, action) => {
        state.mutating = false;
        state.error = action.payload ?? 'Unable to delete the task.';
      });

    builder
      .addCase(toggleTaskCompletion.pending, (state, action) => {
        const id = action.meta.arg;
        state.togglingIds.push(id);

        const task = state.tasks.find((item) => item.id === id);
        if (!task) {
          return;
        }

        // Apply the expected result immediately.
        const nowCompleted = task.status !== 'completed';
        task.status = nowCompleted ? 'completed' : 'pending';
        task.completedAt = nowCompleted ? new Date().toISOString() : undefined;
      })
      .addCase(toggleTaskCompletion.fulfilled, (state, action) => {
        state.togglingIds = state.togglingIds.filter((id) => id !== action.payload.id);
        // Replace the guess with the authoritative server document.
        upsert(state, action.payload);
        resort(state);
      })
      .addCase(toggleTaskCompletion.rejected, (state, action) => {
        const failed = action.payload;
        state.togglingIds = state.togglingIds.filter((id) => id !== action.meta.arg);

        // Roll back to the exact task we captured before the request.
        if (failed?.previous) {
          upsert(state, failed.previous);
        }
        state.error = failed?.message ?? 'Unable to update the task.';
      });

    // Logging out must not leave the previous user's tasks in memory.
    builder.addCase(logout.fulfilled, () => initialState);
  },
});

export const { setFilters, resetFilters, setSearch, clearTaskError } = taskSlice.actions;
export default taskSlice.reducer;
