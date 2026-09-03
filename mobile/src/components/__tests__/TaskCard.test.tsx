import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import type { Task } from '../../types';
import { TaskCard } from '../TaskCard';

/**
 * TaskCard is the one component the whole app leans on, and it encodes real
 * logic (overdue detection, completed styling, tag overflow), so it is worth a
 * focused render test. Navigation and the store are not involved — the card is
 * driven purely by props.
 */

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'task-1',
  title: 'Prepare sprint review',
  description: 'Collect metrics and demo the new flow',
  priority: 'high',
  status: 'pending',
  tags: [],
  category: 'Work',
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
  ...overrides,
});

const hoursFromNow = (n: number) => new Date(Date.now() + n * 3600_000).toISOString();

const noop = () => {};

describe('TaskCard', () => {
  it('shows the title, description, priority and category', () => {
    render(<TaskCard task={makeTask()} onPress={noop} onToggleComplete={noop} />);

    expect(screen.getByText('Prepare sprint review')).toBeTruthy();
    expect(screen.getByText('Collect metrics and demo the new flow')).toBeTruthy();
    expect(screen.getByText('High')).toBeTruthy();
    expect(screen.getByText('Work')).toBeTruthy();
  });

  it('marks a pending task past its deadline as OVERDUE', () => {
    render(
      <TaskCard
        task={makeTask({ deadline: hoursFromNow(-3) })}
        onPress={noop}
        onToggleComplete={noop}
      />,
    );

    expect(screen.getByText('OVERDUE')).toBeTruthy();
  });

  it('does not mark a completed task as overdue, however late it was', () => {
    render(
      <TaskCard
        task={makeTask({ status: 'completed', deadline: hoursFromNow(-72) })}
        onPress={noop}
        onToggleComplete={noop}
      />,
    );

    expect(screen.queryByText('OVERDUE')).toBeNull();
  });

  it('strikes through the title of a completed task', () => {
    render(
      <TaskCard task={makeTask({ status: 'completed' })} onPress={noop} onToggleComplete={noop} />,
    );

    const title = screen.getByText('Prepare sprint review');
    expect(title.props.style.flat()).toEqual(
      expect.arrayContaining([expect.objectContaining({ textDecorationLine: 'line-through' })]),
    );
  });

  it('renders the first two tags and collapses the rest', () => {
    render(
      <TaskCard
        task={makeTask({ tags: ['meeting', 'review', 'q4', 'team'] })}
        onPress={noop}
        onToggleComplete={noop}
      />,
    );

    expect(screen.getByText('#meeting')).toBeTruthy();
    expect(screen.getByText('#review')).toBeTruthy();
    expect(screen.queryByText('#q4')).toBeNull();
    expect(screen.getByText('+2')).toBeTruthy();
  });

  it('calls onPress with the task when the card is tapped', () => {
    const onPress = jest.fn();
    const task = makeTask();
    render(<TaskCard task={task} onPress={onPress} onToggleComplete={noop} />);

    fireEvent.press(screen.getByLabelText(/Prepare sprint review, High priority/));

    expect(onPress).toHaveBeenCalledWith(task);
  });

  it('calls onToggleComplete when the checkbox is tapped', () => {
    const onToggleComplete = jest.fn();
    const task = makeTask();
    render(<TaskCard task={task} onPress={noop} onToggleComplete={onToggleComplete} />);

    fireEvent.press(screen.getByLabelText('Mark as completed'));

    expect(onToggleComplete).toHaveBeenCalledWith(task);
  });

  it('offers to reopen a completed task instead of completing it', () => {
    render(
      <TaskCard task={makeTask({ status: 'completed' })} onPress={noop} onToggleComplete={noop} />,
    );

    expect(screen.getByLabelText('Mark as pending')).toBeTruthy();
  });

  it('disables the checkbox while a toggle is in flight', () => {
    const onToggleComplete = jest.fn();
    render(
      <TaskCard task={makeTask()} onPress={noop} onToggleComplete={onToggleComplete} toggling />,
    );

    fireEvent.press(screen.getByLabelText('Mark as completed'));

    expect(onToggleComplete).not.toHaveBeenCalled();
  });

  it('only shows a delete affordance when a handler is supplied', () => {
    const { rerender } = render(
      <TaskCard task={makeTask()} onPress={noop} onToggleComplete={noop} />,
    );
    expect(screen.queryByLabelText(/^Delete /)).toBeNull();

    const onDelete = jest.fn();
    rerender(
      <TaskCard task={makeTask()} onPress={noop} onToggleComplete={noop} onDelete={onDelete} />,
    );
    fireEvent.press(screen.getByLabelText('Delete Prepare sprint review'));

    expect(onDelete).toHaveBeenCalled();
  });
});
