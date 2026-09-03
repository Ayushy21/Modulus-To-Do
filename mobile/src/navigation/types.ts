import type { NavigatorScreenParams } from '@react-navigation/native';

import type { Task } from '../types';

/** Unauthenticated stack. */
export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

/** Bottom tabs shown once authenticated. */
export type MainTabParamList = {
  Home: undefined;
  Tasks: { focusFilter?: 'all' | 'pending' | 'completed' | 'overdue' } | undefined;
  Profile: undefined;
};

/**
 * Root stack for signed-in users: the tabs plus the screens that should cover
 * them full-screen (details, create, edit).
 *
 * EditTask carries the whole task so the form can prefill instantly without a
 * second fetch; TaskDetail takes only an id and reads from the store.
 */
export type AppStackParamList = {
  Tabs: NavigatorScreenParams<MainTabParamList>;
  TaskDetail: { taskId: string };
  CreateTask: undefined;
  EditTask: { task: Task };
};
