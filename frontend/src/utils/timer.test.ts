import { describe, expect, it } from 'vitest';
import { calculateClockSkew, formatMinutesAndSeconds } from './timer';

describe('timer utilities', () => {
  describe('formatMinutesAndSeconds', () => {
    it('formats zero and negative values as 00:00', () => {
      expect(formatMinutesAndSeconds(0)).toBe('00:00');
      expect(formatMinutesAndSeconds(-15)).toBe('00:00');
    });

    it('formats seconds below one minute with zero padding', () => {
      expect(formatMinutesAndSeconds(5)).toBe('00:05');
      expect(formatMinutesAndSeconds(59)).toBe('00:59');
    });

    it('formats 25 minutes and arbitrary durations properly', () => {
      expect(formatMinutesAndSeconds(1500)).toBe('25:00');
      expect(formatMinutesAndSeconds(125.9)).toBe('02:05');
    });
  });

  describe('calculateClockSkew', () => {
    it('computes clock skew using midpoint latency formula', () => {
      const t0 = 1_700_000_000_000;
      const t1 = 1_700_000_000_200; // midpoint = 1_700_000_000_100
      const serverTimeIso = new Date(1_700_000_001_600).toISOString(); // +1500ms ahead of midpoint

      expect(calculateClockSkew(t0, t1, serverTimeIso)).toBe(1500);
    });

    it('returns 0 when serverTimeIso is invalid', () => {
      expect(calculateClockSkew(1000, 1100, 'invalid-date')).toBe(0);
    });
  });
});
