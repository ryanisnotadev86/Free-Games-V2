import {it, expect} from 'vitest';
import {activity, median} from '../dashboard/stats';
import {Platforms} from '../enums/platforms';

it('groups additions by local calendar day across a year boundary', () => {
  const rows = [29,30,31,31].map(date => ({
    platform: Platforms.Steam, title: 'Example', claimedAt: new Date(2025,11,date,23,59).toISOString(),
  }));
  expect(activity(rows, 3, new Date(2026,0,1)).map(day=>day.count)).toEqual([1,2,0]);
});

it('distinguishes missing times from zero and handles even samples', () => {
  expect(median([])).toBeNull();
  expect(median([0])).toBe(0);
  expect(median([90,20,30,10])).toBe(25);
});
