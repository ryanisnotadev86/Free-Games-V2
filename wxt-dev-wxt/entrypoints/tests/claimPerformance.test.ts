// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing';
import { background } from '../background';
import { getStorageItem } from '../hooks/useStorage';
import { CLAIM_TIMINGS_KEY, ClaimTiming } from '../utils/claimTiming';
import { Platforms } from '../enums/platforms';

it.each([true, false])('measures an Epic claim with browser events enabled: %s', async events => {
  fakeBrowser.reset();
  vi.useFakeTimers();
  try {
    const tabs = fakeBrowser.tabs;
    const runner = Object.create(background);
    const game = { platform: Platforms.Epic, link: 'https://store.epicgames.com/en-US/p/example', title: 'Example', img: '' };
    const updated = vi.spyOn(tabs.onUpdated, 'addListener');
    const removed = vi.spyOn(tabs.onRemoved, 'addListener');
    const offUpdated = vi.spyOn(tabs.onUpdated, 'removeListener');
    const offRemoved = vi.spyOn(tabs.onRemoved, 'removeListener');
    let loaded = false;
    let open = true;
    let duration = 0;
    vi.spyOn(tabs, 'create').mockImplementation(async () => {
      setTimeout(() => {
        loaded = true;
        if (events) updated.mock.calls.at(-1)?.[0](42, {status:'complete'}, {id:42, url:game.link, status:'complete'} as never);
      }, 425);
      return {id:42} as never;
    });
    vi.spyOn(tabs, 'get').mockImplementation(async () => {
      if (!open) throw new Error('closed');
      return {id:42, url:game.link, status: loaded ? 'complete' : 'loading'} as never;
    });
    const send = vi.spyOn(tabs, 'sendMessage').mockImplementation(async () => {
      setTimeout(() => {
        removed.mock.calls.at(-1)?.[0](99, {windowId:1, isWindowClosing:false});
      }, 10);
      setTimeout(() => {
        open = false;
        if (events) removed.mock.calls.at(-1)?.[0](42, {windowId:1, isWindowClosing:false});
      }, duration);
    });
    const samples = [];
    for (duration of [250, 750, 1250, 1750, 2250, 2750, 4250]) {
      loaded = false;
      open = true;
      const start = Date.now();
      const done = runner.claimGames([game], undefined, {pickedByUser:true}).then(() => Date.now() - start);
      await vi.runAllTimersAsync();
      samples.push(await done);
      expect(open).toBe(false);
    }
    expect(send).toHaveBeenCalledTimes(7);
    expect(samples).toEqual(events
      ? [675, 1175, 1675, 2175, 2675, 3175, 4675]
      : [3500, 3500, 3500, 3500, 3500, 3500, 6500]);
    expect(offUpdated.mock.calls).toEqual(updated.mock.calls);
    expect(offRemoved.mock.calls).toEqual(removed.mock.calls);
    expect(runner.claimTimings.size).toBe(0);
    const rows = await getStorageItem<Array<{marks: Record<string, number>}>>(CLAIM_TIMINGS_KEY);
    expect(rows).toHaveLength(7);
    expect(rows?.[0].marks).toEqual({created:0, loaded:events ? 425 : 500, dispatched:events ? 425 : 500});
  } finally {
    vi.useRealTimers();
    vi.restoreAllMocks();
  }
});

it('retains only 100 timing records and keeps the first checkout timestamp', async () => {
  fakeBrowser.reset();
  vi.useFakeTimers();
  try {
    const saves = [];
    for (let i = 0; i < 101; i++) {
      const timing = new ClaimTiming(Platforms.Epic, i);
      vi.advanceTimersByTime(5);
      timing.mark('checkout');
      vi.advanceTimersByTime(10);
      timing.mark('checkout');
      timing.mark('confirmed');
      saves.push(timing.save());
    }
    await Promise.all(saves);
    const rows = await getStorageItem<unknown[]>(CLAIM_TIMINGS_KEY);
    expect(rows).toHaveLength(100);
    expect(rows?.[0]).toEqual({
      at: expect.any(Number), platform: Platforms.Epic, spacingMs: 1,
      elapsedMs: 15, marks: { checkout: 5, confirmed: 15 },
    });
  } finally {
    vi.useRealTimers();
  }
});
