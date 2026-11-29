import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TaskItem } from '../../types/api';
import { TaskCard } from './TaskCard';

const sampleTask: TaskItem = {
  id: 'task-1',
  title: 'Написати модульні тести',
  description: 'Покрити компоненти фронтенду через Vitest',
  deadline: new Date(Date.now() + 86400_000 * 2).toISOString(),
  status: 'TODO',
  priority: 'HIGH',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('TaskCard component', () => {
  it('renders task title, description, status and priority badges', () => {
    render(<TaskCard task={sampleTask} onStatusChange={vi.fn()} />);

    expect(screen.getByText('Написати модульні тести')).toBeInTheDocument();
    expect(screen.getByText('Покрити компоненти фронтенду через Vitest')).toBeInTheDocument();
    expect(screen.getByText('До виконання')).toBeInTheDocument();
    expect(screen.getByText('Високий')).toBeInTheDocument();
  });

  it('triggers onStatusChange when quick status button is clicked (FR-14)', async () => {
    const user = userEvent.setup();
    const onStatusChange = vi.fn().mockResolvedValue(undefined);

    render(<TaskCard task={sampleTask} onStatusChange={onStatusChange} />);

    await user.click(screen.getByRole('button', { name: /IN PROGRESS/i }));
    expect(onStatusChange).toHaveBeenCalledWith('task-1', 'IN_PROGRESS');
  });

  it('triggers onView, onEdit, and onDelete callbacks', async () => {
    const user = userEvent.setup();
    const onView = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn().mockResolvedValue(undefined);

    render(
      <TaskCard
        task={sampleTask}
        onStatusChange={vi.fn()}
        onView={onView}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    await user.click(screen.getByTitle('Переглянути деталі'));
    expect(onView).toHaveBeenCalledWith(sampleTask);

    await user.click(screen.getByTitle('Редагувати завдання'));
    expect(onEdit).toHaveBeenCalledWith(sampleTask);

    await user.click(screen.getByTitle('Видалити завдання'));
    expect(onDelete).toHaveBeenCalledWith('task-1');
  });
});
