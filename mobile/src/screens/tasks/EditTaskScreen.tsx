import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet } from 'react-native';

import { ErrorBanner, ScreenContainer, TaskForm } from '../../components';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import type { AppStackParamList } from '../../navigation/types';
import { clearTaskError, updateTask } from '../../store/slices/taskSlice';
import { colors } from '../../theme';
import type { TaskInput } from '../../types';

type Props = NativeStackScreenProps<AppStackParamList, 'EditTask'>;

/**
 * Edit reuses `TaskForm` wholesale — the only differences from Create are the
 * seeded values, the button label and the thunk dispatched on submit.
 */
export const EditTaskScreen: React.FC<Props> = ({ navigation, route }) => {
  const dispatch = useAppDispatch();
  const { mutating, error } = useAppSelector((state) => state.tasks);
  const { task } = route.params;

  const handleSubmit = async (values: TaskInput) => {
    const result = await dispatch(updateTask({ id: task.id, input: values }));
    if (updateTask.fulfilled.match(result)) {
      navigation.goBack();
    }
  };

  return (
    <ScreenContainer edges={['bottom']} backgroundColor={colors.background} style={styles.screen}>
      <ErrorBanner message={error} onDismiss={() => dispatch(clearTaskError())} />
      <TaskForm
        initialValues={{
          title: task.title,
          description: task.description,
          priority: task.priority,
          category: task.category,
          tags: task.tags,
          scheduledAt: task.scheduledAt,
          deadline: task.deadline,
        }}
        onSubmit={handleSubmit}
        submitLabel="Save Changes"
        submitting={mutating}
        onCancel={() => navigation.goBack()}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  screen: {
    paddingTop: 8,
  },
});
