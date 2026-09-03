export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TaskStatus = 'pending' | 'completed';

export interface Task {
  id: string;
  title: string;
  description?: string;
  /** ISO 8601 string — the API always serialises dates this way. */
  scheduledAt?: string;
  deadline?: string;
  priority: TaskPriority;
  status: TaskStatus;
  category?: string;
  tags: string[];
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthPayload {
  user: User;
  accessToken: string;
}

/** Every endpoint responds with this envelope; see the backend TransformInterceptor. */
export interface ApiEnvelope<T> {
  data: T;
  message: string;
}

/** Shape of the JSON body the backend's exception filter returns on failure. */
export interface ApiErrorBody {
  statusCode: number;
  message: string;
  errors?: string[];
  path?: string;
  timestamp?: string;
}

export type TaskSort = 'smart' | 'deadline' | 'scheduled' | 'priority' | 'newest' | 'oldest';

/** `statusFilter` widens the API's status field with the UI-only "overdue" option. */
export type StatusFilter = 'all' | 'pending' | 'completed' | 'overdue';

export interface TaskFilters {
  status: StatusFilter;
  priority: TaskPriority | 'all';
  category: string | 'all';
  search: string;
  sort: TaskSort;
}

/** Payload accepted by create and (partially) by update. */
export interface TaskInput {
  title: string;
  description?: string;
  scheduledAt?: string;
  deadline?: string;
  priority: TaskPriority;
  category?: string;
  tags: string[];
}

export interface TaskStats {
  total: number;
  pending: number;
  completed: number;
  overdue: number;
  dueToday: number;
  dueSoon: number;
  completedThisWeek: number;
  completionRate: number;
}
