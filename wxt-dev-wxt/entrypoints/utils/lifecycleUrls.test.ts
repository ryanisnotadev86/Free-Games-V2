import { describe, it, expect } from 'vitest';
import { todayUtc } from './lifecycleUrls';

describe('todayUtc', () => {
  it('uses the UTC date', () => {
    expect(todayUtc(new Date('2026-12-04T23:30:00-05:00'))).toBe('2026-12-05');
  });
});
