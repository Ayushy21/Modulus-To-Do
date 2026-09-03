import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet } from 'react-native';

import { ErrorBanner, ScreenContainer, TaskForm } from '../../components';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import type { AppStackParamList } from '../../navigation/types';
import { clearTaskError, createTask } from '../../store/slices/taskSlice';
import { colors } from '../../theme';
import type { TaskInput } from '../../types';

type Props = NativeStackScreenProps<AppStackParamList, 'CreateTask'>;

export const CreateTaskScreen: React.FC<Props> = ({ navigation }) => {
  const dispatch = useAppDispatch();
  const { mutating, error } = useAppSelector((state) => state.tasks);

  /*
   * Creation is not optimistic: the screen waits for the server so the new task
   * arrives with its real id and timestamps. Only on a fulfilled result does it
   * pop back, which means a failure leaves the user on the form with their
   * input intact and the error visible.
   */
  const handleSubmit = async (values: TaskInput) => {
    const result = await dispatch(createTask(values));
    if (createTask.fulfilled.match(result)) {
      navigation.goBack();
    }
  };

  return (
    <ScreenContainer edges={['bottom']} backgroundColor={colors.background} style={styles.screen}>
      <ErrorBanner message={error} onDismiss={() => dispatch(clearTaskError())} />
      <TaskForm
        onSubmit={handleSubmit}
        submitLabel="Create Task"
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
