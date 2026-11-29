import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatDeadlineRelative,
  getPriorityLabel,
  getStatusLabel,
} from './formatters';

describe('formatters utilities', () => {
  describe('formatDate', () => {
    it('returns fallback for null/undefined/invalid dates', () => {
      expect(formatDate(null)).toBe('Без терміну');
      expect(formatDate(undefined)).toBe('Без терміну');
      expect(formatDate('not-a-date')).toBe('Невалідна дата');
    });

    it('formats valid ISO date in Ukrainian locale', () => {
      const formatted = formatDate('2026-10-28T14:30:00.000Z');
      expect(formatted).toBeTruthy();
      expect(formatted).not.toBe('Невалідна дата');
    });
  });

  describe('formatDeadlineRelative', () => {
    it('handles missing or invalid deadline', () => {
      expect(formatDeadlineRelative(null)).toEqual({
        text: 'Без дедлайну',
        isOverdue: false,
        isDueSoon: false,
      });
      expect(formatDeadlineRelative('bad')).toEqual({
        text: 'Некоректна дата',
        isOverdue: false,
        isDueSoon: false,
      });
    });

    it('marks past deadlines as overdue', () => {
      const past = new Date(Date.now() - 3600_000).toISOString();
      const res = formatDeadlineRelative(past);
      expect(res.isOverdue).toBe(true);
      expect(res.isDueSoon).toBe(false);
      expect(res.text).toContain('Прострочено');
    });

    it('marks deadlines within 24h as due soon', () => {
      const soon = new Date(Date.now() + 3600_000 * 3).toISOString();
      const res = formatDeadlineRelative(soon);
      expect(res.isOverdue).toBe(false);
      expect(res.isDueSoon).toBe(true);
      expect(res.text).toContain('Сьогодні');
    });

    it('marks distant future deadlines as normal', () => {
      const future = new Date(Date.now() + 86400_000 * 5).toISOString();
      const res = formatDeadlineRelative(future);
      expect(res.isOverdue).toBe(false);
      expect(res.isDueSoon).toBe(false);
    });
  });

  describe('status and priority labels', () => {
    it('maps TaskStatus values to Ukrainian labels', () => {
      expect(getStatusLabel('TODO')).toBe('До виконання');
      expect(getStatusLabel('IN_PROGRESS')).toBe('В процесі');
      expect(getStatusLabel('DONE')).toBe('Виконано');
    });

    it('maps TaskPriority values to Ukrainian labels', () => {
      expect(getPriorityLabel('LOW')).toBe('Низький');
      expect(getPriorityLabel('MEDIUM')).toBe('Середній');
      expect(getPriorityLabel('HIGH')).toBe('Високий');
    });
  });
});
