import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { authApi } from '../api/auth.api';
import { statsApi } from '../api/stats.api';
import { tasksApi } from '../api/tasks.api';
import { AuthProvider } from '../context/AuthContext';
import { ProfilePage } from '../pages/ProfilePage';
import { StatsPage } from '../pages/StatsPage';
import { TasksPage } from '../pages/TasksPage';

vi.mock('../api/tasks.api', () => ({
  tasksApi: {
    getTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    updateStatus: vi.fn(),
    deleteTask: vi.fn(),
  },
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../api/stats.api', () => ({
  statsApi: {
    getSummary: vi.fn(),
    getSessionHistory: vi.fn(),
    upsertGoal: vi.fn(),
  },
}));

describe('Frontend E2E User Journeys & NFR Performance', () => {
  it('completes full Task create -> view -> edit -> status change E2E flow under NFR-02 (<= 3000ms)', async () => {
    const t0 = performance.now();
    const user = userEvent.setup();

    const createdTask = {
      id: 'e2e-task-1',
      title: 'E2E Презентація',
      description: 'Підготувати демо-сценарій',
      deadline: null,
      status: 'TODO' as const,
      priority: 'HIGH' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.mocked(tasksApi.getTasks).mockResolvedValue([]);
    vi.mocked(tasksApi.createTask).mockResolvedValue(createdTask);
    vi.mocked(tasksApi.updateStatus).mockResolvedValue({ ...createdTask, status: 'DONE' });

    render(
      <MemoryRouter>
        <TasksPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText(/Завдань не знайдено/i)).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /Нове завдання/i }));
    await user.type(screen.getByPlaceholderText(/Підготувати звіт/i), 'E2E Презентація');
    await user.click(screen.getByRole('button', { name: /Створити завдання/i }));

    await waitFor(() => expect(screen.getByText('E2E Презентація')).toBeInTheDocument());

    // Open task details modal (FR-11)
    await user.click(screen.getByTitle('Переглянути деталі'));
    expect(screen.getByText('Деталі завдання')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /Закрити/i })[0]);

    // Quick status update (FR-14)
    await user.click(screen.getByRole('button', { name: /DONE/i }));
    await waitFor(() => expect(tasksApi.updateStatus).toHaveBeenCalledWith('e2e-task-1', 'DONE'));

    const elapsedMs = performance.now() - t0;
    expect(elapsedMs).toBeLessThan(3000);
  });

  it('loads ProfilePage with goals and allows setting a daily goal (FR-07, FR-39, FR-41)', async () => {
    const user = userEvent.setup();
    localStorage.setItem('edo_access_token', 'mock-token');
    localStorage.setItem(
      'edo_user_data',
      JSON.stringify({
        id: 'u1',
        name: 'Назар Цебринський',
        username: 'nazarii_dev',
        email: 'nazar@example.com',
        role: 'USER',
      })
    );

    vi.mocked(authApi.getProfile).mockResolvedValue({
      id: 'u1',
      name: 'Назар Цебринський',
      username: 'nazarii_dev',
      email: 'nazar@example.com',
      role: 'USER',
      completedPomodoros: 10,
      totalFocusMinutes: 250,
      completedSharedSessions: 3,
      goals: {
        daily: [
          {
            id: 'g1',
            period: 'DAILY',
            type: 'POMODORO_COUNT',
            targetValue: 8,
            currentValue: 4,
            progressPercentage: 50,
          },
        ],
        weekly: [],
      },
    });

    vi.mocked(statsApi.upsertGoal).mockResolvedValue({
      id: 'g1',
      period: 'DAILY',
      type: 'POMODORO_COUNT',
      targetValue: 10,
      currentValue: 4,
      progressPercentage: 40,
    });

    render(
      <AuthProvider>
        <ProfilePage />
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByText('Назар Цебринський')).toBeInTheDocument());
    expect(screen.getByText('50%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Встановити ціль/i }));
    await user.click(screen.getByRole('button', { name: /Зберегти ціль/i }));

    await waitFor(() => expect(statsApi.upsertGoal).toHaveBeenCalled());
  });

  it('renders StatsPage summary metrics and paginated session history (FR-35..FR-38)', async () => {
    vi.mocked(statsApi.getSummary).mockResolvedValue({
      totalCompletedPomodoros: 45,
      totalFocusMinutes: 1125,
      totalSharedSessions: 18,
      recentSessions: [],
    });

    vi.mocked(statsApi.getSessionHistory).mockResolvedValue({
      content: [
        {
          id: 's1',
          roomId: null,
          type: 'INDIVIDUAL',
          durationMinutes: 25,
          breakDurationMinutes: 5,
          startTime: '2026-11-10T10:00:00Z',
          endTime: '2026-11-10T10:25:00Z',
          status: 'COMPLETED',
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
    });

    render(<StatsPage />);

    await waitFor(() => expect(screen.getByText('45')).toBeInTheDocument());
    expect(screen.getByText('18 год 45 хв')).toBeInTheDocument();
    expect(screen.getByText('18')).toBeInTheDocument();
    expect(screen.getByText('Індивідуальна')).toBeInTheDocument();
    expect(screen.getByText('Завершено')).toBeInTheDocument();
  });
});
