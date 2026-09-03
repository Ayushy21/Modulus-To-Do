import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { HomeScreen } from '../screens/home/HomeScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { TasksScreen } from '../screens/tasks/TasksScreen';
import { colors, fontSize, fontWeight, radius, shadow, spacing } from '../theme';
import type { AppStackParamList, MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, { active: string; inactive: string }> = {
  Home: { active: 'view-dashboard', inactive: 'view-dashboard-outline' },
  Tasks: { active: 'format-list-checks', inactive: 'format-list-bulleted' },
  Profile: { active: 'account', inactive: 'account-outline' },
};

/**
 * Tab bar icon, defined at module scope.
 *
 * React Navigation hands `tabBarIcon` a render callback, but returning an
 * inline component from it would give React a brand-new component type on every
 * render. Keeping the component up here means the element type is stable and
 * only its props change.
 */
const TabBarIcon: React.FC<{
  routeName: keyof MainTabParamList;
  color: string;
  focused: boolean;
  size: number;
}> = ({ routeName, color, focused, size }) => (
  <Icon
    name={focused ? ICONS[routeName].active : ICONS[routeName].inactive}
    size={size}
    color={color}
  />
);

/** Builds the per-route icon renderer once, outside the navigator's render. */
const renderTabBarIcon =
  (routeName: keyof MainTabParamList) =>
  ({ color, focused, size }: { color: string; focused: boolean; size: number }) => (
    <TabBarIcon routeName={routeName} color={color} focused={focused} size={size ?? 24} />
  );

/**
 * Floating action button for creating a task.
 *
 * Kept out of the tab bar deliberately: three tabs plus a prominent FAB reads
 * better on Android than four equal tabs, and it stays reachable from both the
 * dashboard and the task list.
 */
const AddTaskFab: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  return (
    <View style={styles.fabWrapper} pointerEvents="box-none">
      <Pressable
        onPress={() => navigation.navigate('CreateTask')}
        accessibilityRole="button"
        accessibilityLabel="Create a new task"
        android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: true }}
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}>
        <Icon name="plus" size={28} color={colors.textInverse} />
      </Pressable>
    </View>
  );
};

export const MainTabNavigator: React.FC = () => (
  <View style={styles.flex}>
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
        tabBarIcon: renderTabBarIcon(route.name),
      })}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="Tasks" component={TasksScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>

    <AddTaskFab />
  </View>
);

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: 64,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs + 2,
  },
  tabItem: {
    // Comfortable Android touch target across the full tab height.
    paddingVertical: 2,
  },
  tabLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  fabWrapper: {
    position: 'absolute',
    right: spacing.md,
    bottom: 64 + spacing.md,
  },
  fab: {
    width: 58,
    height: 58,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.lg,
  },
  fabPressed: {
    opacity: 0.9,
  },
});
