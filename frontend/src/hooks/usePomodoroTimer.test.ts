import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePomodoroTimer } from './usePomodoroTimer';

describe('usePomodoroTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-10T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows full pomodoro duration when room is WAITING', () => {
    const { result } = renderHook(() =>
      usePomodoroTimer({
        status: 'WAITING',
        pomodoroDuration: 25,
        breakDuration: 5,
        currentSessionStart: null,
        clockSkew: 0,
      })
    );

    expect(result.current.secondsLeft).toBe(1500);
    expect(result.current.formattedTime).toBe('25:00');
  });

  it('calculates remaining seconds accurately during ACTIVE session with clock skew (NFR-03)', () => {
    // Session started 60s ago according to server; client clock is 2000ms behind server
    const startIso = '2026-11-10T11:59:02.000Z'; // 58s before 12:00:00
    const { result } = renderHook(() =>
      usePomodoroTimer({
        status: 'ACTIVE',
        pomodoroDuration: 25,
        breakDuration: 5,
        currentSessionStart: startIso,
        clockSkew: 2000, // adjustedNow = 12:00:02 => elapsed = 60s
      })
    );

    expect(result.current.secondsLeft).toBe(1440);
    expect(result.current.formattedTime).toBe('24:00');

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.secondsLeft).toBe(1439);
    expect(result.current.formattedTime).toBe('23:59');
  });

  it('uses breakDuration during BREAK status and clamps at 00:00', () => {
    const startIso = '2026-11-10T11:55:00.000Z'; // 5 minutes ago
    const { result } = renderHook(() =>
      usePomodoroTimer({
        status: 'BREAK',
        pomodoroDuration: 25,
        breakDuration: 5,
        currentSessionStart: startIso,
        clockSkew: 0,
      })
    );

    expect(result.current.secondsLeft).toBe(0);
    expect(result.current.formattedTime).toBe('00:00');
  });
});
