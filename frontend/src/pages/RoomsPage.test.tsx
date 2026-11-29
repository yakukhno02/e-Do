import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { roomsApi } from '../api/rooms.api';
import { RoomsPage } from './RoomsPage';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../api/rooms.api', () => ({
  roomsApi: {
    getRoomsList: vi.fn().mockResolvedValue([]),
    createRoom: vi.fn(),
    joinRoom: vi.fn(),
  },
}));

describe('RoomsPage', () => {
  it('opens Create Room modal, creates room and navigates to /rooms/:id (FR-22, FR-23)', async () => {
    const user = userEvent.setup();
    vi.mocked(roomsApi.createRoom).mockResolvedValue({
      id: 'room-abc',
      code: 'K7M3P9',
      name: 'KPI Study',
      creatorId: 'u1',
      status: 'WAITING',
      pomodoroDuration: 30,
      breakDuration: 5,
      currentSessionStart: null,
      serverTime: new Date().toISOString(),
      version: 0,
      participants: [],
    });

    render(
      <MemoryRouter>
        <RoomsPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Створити кімнату/i }));
    const nameInput = screen.getByPlaceholderText(/Спринт рев'ю або Командний фокус/i);
    expect(nameInput).toBeInTheDocument();

    await user.type(nameInput, 'KPI Study');
    await user.click(screen.getByRole('button', { name: /Створити та увійти/i }));

    await waitFor(() => {
      expect(roomsApi.createRoom).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/rooms/room-abc');
    });
  });

  it('shows validation error when joining with invalid code length (NFR-12)', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RoomsPage />
      </MemoryRouter>
    );

    const codeInput = screen.getByPlaceholderText(/A7X9K2/i);
    await user.type(codeInput, 'ABC');
    await user.click(screen.getByRole('button', { name: /Приєднатися до кімнати/i }));

    expect(screen.getByText(/Код кімнати повинен містити рівно 6 символів/i)).toBeInTheDocument();
    expect(roomsApi.joinRoom).not.toHaveBeenCalled();
  });
});
