import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import { SplashScreen } from '../screens/auth/SplashScreen';
import { CreateTaskScreen } from '../screens/tasks/CreateTaskScreen';
import { EditTaskScreen } from '../screens/tasks/EditTaskScreen';
import { TaskDetailScreen } from '../screens/tasks/TaskDetailScreen';
import { restoreSession } from '../store/slices/authSlice';
import { colors, fontSize, fontWeight } from '../theme';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';
import type { AppStackParamList } from './types';

const Stack = createNativeStackNavigator<AppStackParamList>();

const AppNavigator: React.FC = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: colors.surface },
      headerTitleStyle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
      headerTintColor: colors.textPrimary,
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.background },
    }}>
    <Stack.Screen name="Tabs" component={MainTabNavigator} options={{ headerShown: false }} />
    <Stack.Screen
      name="TaskDetail"
      component={TaskDetailScreen}
      options={{ title: 'Task Details' }}
    />
    <Stack.Screen name="CreateTask" component={CreateTaskScreen} options={{ title: 'New Task' }} />
    <Stack.Screen name="EditTask" component={EditTaskScreen} options={{ title: 'Edit Task' }} />
  </Stack.Navigator>
);

/**
 * Decides which world the user is in.
 *
 *   not initialised  → Splash (session restoration is still running)
 *   no user          → Auth stack
 *   user             → App stack
 *
 * Because the choice is derived from Redux rather than from imperative
 * navigation calls, login, logout and a 401-driven session expiry all switch
 * stacks the same way, and no screen ever has to navigate on auth changes.
 */
export const RootNavigator: React.FC = () => {
  const dispatch = useAppDispatch();
  const { user, initialized } = useAppSelector((state) => state.auth);

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  if (!initialized) {
    return <SplashScreen />;
  }

  return <NavigationContainer>{user ? <AppNavigator /> : <AuthNavigator />}</NavigationContainer>;
};
