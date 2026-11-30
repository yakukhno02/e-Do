import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { pomodoroApi } from '../api/pomodoro.api';
import { tasksApi } from '../api/tasks.api';
import { PomodoroPage } from './PomodoroPage';

vi.mock('../api/pomodoro.api', () => ({
  pomodoroApi: {
    start: vi.fn(),
    complete: vi.fn(),
    cancel: vi.fn(),
  },
}));

vi.mock('../api/tasks.api', () => ({
  tasksApi: {
    getTasks: vi.fn().mockResolvedValue([]),
  },
}));

describe('PomodoroPage', () => {
  it('renders default 25:00 timer and mode controls', async () => {
    render(<PomodoroPage />);

    expect(screen.getByText('25:00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Старт/i })).toBeInTheDocument();
    await waitFor(() => expect(tasksApi.getTasks).toHaveBeenCalled());
  });

  it('starts a focus session and transitions to pause/cancel controls (FR-17, FR-18, FR-20)', async () => {
    const user = userEvent.setup();
    vi.mocked(pomodoroApi.start).mockResolvedValue({
      sessionId: 'sess-123',
      type: 'INDIVIDUAL',
      durationMinutes: 25,
      breakDurationMinutes: 5,
      startTime: new Date().toISOString(),
      status: 'IN_PROGRESS',
    });
    vi.mocked(pomodoroApi.cancel).mockResolvedValue({
      sessionId: 'sess-123',
      status: 'CANCELLED',
      endTime: new Date().toISOString(),
      earnedFocusMinutes: 0,
    });

    render(<PomodoroPage />);

    await user.click(screen.getByRole('button', { name: /Старт/i }));

    await waitFor(() => {
      expect(pomodoroApi.start).toHaveBeenCalledWith({
        durationMinutes: 25,
        breakDurationMinutes: 5,
      });
    });

    expect(screen.getByRole('button', { name: /Пауза/i })).toBeInTheDocument();

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(screen.getByRole('button', { name: /Скасувати/i }));
    await waitFor(() => {
      expect(pomodoroApi.cancel).toHaveBeenCalledWith('sess-123');
    });
  });

  it('switches preset duration when clicking 45 хв preset (FR-16)', async () => {
    const user = userEvent.setup();
    render(<PomodoroPage />);

    await user.click(screen.getByRole('button', { name: '45 хв' }));
    expect(screen.getByText('45:00')).toBeInTheDocument();
  });

  it('preserves remaining time when pausing and displays Resume button', async () => {
    const user = userEvent.setup();
    vi.mocked(pomodoroApi.start).mockResolvedValue({
      sessionId: 'sess-pause',
      type: 'INDIVIDUAL',
      durationMinutes: 25,
      breakDurationMinutes: 5,
      startTime: new Date(Date.now() - 10_000).toISOString(),
      status: 'IN_PROGRESS',
    });

    render(<PomodoroPage />);
    await user.click(screen.getByRole('button', { name: /Старт/i }));

    await waitFor(() => expect(screen.getByRole('button', { name: /Пауза/i })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Пауза/i }));

    expect(screen.getByRole('button', { name: /Продовжити/i })).toBeInTheDocument();
    expect(screen.queryByText('25:00')).not.toBeInTheDocument();
  });
});
