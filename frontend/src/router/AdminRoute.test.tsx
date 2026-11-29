import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { useAuth } from '../hooks/useAuth';
import { AdminRoute } from './AdminRoute';

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

describe('AdminRoute security guard (NFR-07, FR-42)', () => {
  it('redirects unauthenticated users to /login', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <div>Admin Secret Panel</div>
              </AdminRoute>
            }
          />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('shows 403 Forbidden screen for USER role', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 'u1',
        name: 'User',
        username: 'user1',
        email: 'u@example.com',
        role: 'USER',
      },
      token: 'jwt-token',
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminRoute>
          <div>Admin Secret Panel</div>
        </AdminRoute>
      </MemoryRouter>
    );

    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.getByText(/Доступ заборонено/i)).toBeInTheDocument();
    expect(screen.queryByText('Admin Secret Panel')).not.toBeInTheDocument();
  });

  it('renders protected content for ADMIN role', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: 'a1',
        name: 'Admin',
        username: 'admin',
        email: 'a@example.com',
        role: 'ADMIN',
      },
      token: 'jwt-token',
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminRoute>
          <div>Admin Secret Panel</div>
        </AdminRoute>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Secret Panel')).toBeInTheDocument();
  });
});
