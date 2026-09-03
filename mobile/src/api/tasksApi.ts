import { ApiEnvelope, Task, TaskFilters, TaskInput } from '../types';
import { apiClient } from './client';

/**
 * Translates the UI filter state into API query parameters.
 *
 * `status: 'overdue'` is a UI-level concept: on the wire it becomes
 * `overdue=true`, which the backend expands to "pending and past deadline".
 * `'all'` values and empty strings are omitted entirely so the URL stays clean.
 */
const buildQuery = (filters: Partial<TaskFilters>): Record<string, string> => {
  const params: Record<string, string> = {};

  if (filters.status === 'overdue') {
    params.overdue = 'true';
  } else if (filters.status && filters.status !== 'all') {
    params.status = filters.status;
  }

  if (filters.priority && filters.priority !== 'all') {
    params.priority = filters.priority;
  }
  if (filters.category && filters.category !== 'all') {
    params.category = filters.category;
  }

  const search = filters.search?.trim();
  if (search) {
    params.search = search;
  }
  if (filters.sort) {
    params.sort = filters.sort;
  }

  return params;
};

/** Fields the API accepts. Empty optional values are sent as undefined, i.e. omitted. */
const toRequestBody = (input: Partial<TaskInput>) => ({
  title: input.title,
  description: input.description?.trim() || undefined,
  scheduledAt: input.scheduledAt || undefined,
  deadline: input.deadline || undefined,
  priority: input.priority,
  category: input.category?.trim() || undefined,
  tags: input.tags,
});

export const tasksApi = {
  async list(filters: Partial<TaskFilters> = {}): Promise<Task[]> {
    const { data } = await apiClient.get<ApiEnvelope<Task[]>>('/tasks', {
      params: buildQuery(filters),
    });
    return data.data;
  },

  async getById(id: string): Promise<Task> {
    const { data } = await apiClient.get<ApiEnvelope<Task>>(`/tasks/${id}`);
    return data.data;
  },

  async create(input: TaskInput): Promise<Task> {
    const { data } = await apiClient.post<ApiEnvelope<Task>>('/tasks', toRequestBody(input));
    return data.data;
  },

  async update(id: string, input: Partial<TaskInput>): Promise<Task> {
    const { data } = await apiClient.patch<ApiEnvelope<Task>>(`/tasks/${id}`, toRequestBody(input));
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete<ApiEnvelope<{ id: string }>>(`/tasks/${id}`);
  },

  async toggleComplete(id: string): Promise<Task> {
    const { data } = await apiClient.patch<ApiEnvelope<Task>>(`/tasks/${id}/toggle-complete`);
    return data.data;
  },
};

export { buildQuery as buildTaskQuery };
