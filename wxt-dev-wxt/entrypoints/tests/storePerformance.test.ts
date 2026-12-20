// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { prefetch } from '../utils/prefetch';
import { background } from '../background';
import { fakeBrowser } from 'wxt/testing';
import { setStorageItem } from '../hooks/useStorage';
import { GOG_HOMEPAGE_URL, GOG_STATUS_URL } from '../utils/gogGiveaway';
import { STEAM_GAMES_URL } from '../utils/steamGames';
import { EPIC_API_URL } from '../utils/epicGames';
import { INDIEGALA_FREEBIES_URL } from '../utils/indieGalaGiveaway';

it('checks four empty stores without extra requests or tabs', async () => {
  fakeBrowser.reset();
  await setStorageItem('gogCheck', true);
  await setStorageItem('epicCheck', true);
  await setStorageItem('steamCheck', true);
  await setStorageItem('primeGamingCheck', false);
  await setStorageItem('indieGalaCheck', true);
  const fixtures = new Map([
    [EPIC_API_URL, '{"data":{"Catalog":{"searchStore":{"elements":[]}}}}'],
    [STEAM_GAMES_URL, '<div id="search_result_container"></div>'],
    [GOG_HOMEPAGE_URL, '<script id="gogcom-store-state" type="application/json">{"sections.gog/v1/pages/2f?locale=en-US":{"status":200,"body":{"sections":[]}}}</script>'],
    [GOG_STATUS_URL, '{}'],
    [INDIEGALA_FREEBIES_URL, '<html></html>'],
  ]);
  const runner = Object.create(background);
  runner.readGrantedAccess = async () => ({ has: () => true });
  runner.loadEpicExtras = async () => ({ games: [], failures: [] });
  runner.recordStoreFailure = vi.fn();
  runner.openTabAndSendActionToContent = vi.fn();
  const samples = [];
  const benchmark = process.env.STORE_BENCH === '1';
  for (let i = 0; i < (benchmark ? 7 : 1); i++) {
    const requests: string[] = [];
    let inFlight = 0;
    let peak = 0;
    runner.fetchStore = async (url: string) => {
      requests.push(url);
      peak = Math.max(peak, ++inFlight);
      await new Promise(resolve => setTimeout(resolve, benchmark ? 100 : 1));
      inFlight--;
      return new Response(fixtures.get(url));
    };
    const start = performance.now();
    await runner.runFreeGamesChecks();
    samples.push(Math.round(performance.now() - start));
    if (!benchmark) expect(peak).toBe(5);
    expect(requests.sort()).toEqual([...fixtures.keys()].sort());
    expect(runner.recordStoreFailure).not.toHaveBeenCalled();
    expect(runner.openTabAndSendActionToContent).not.toHaveBeenCalled();
  }
  if (benchmark) process.stdout.write(JSON.stringify(samples) + '\n');
}, 15000);


it('refreshes a stale snapshot after a long checkout', async () => {
  const load = vi.fn().mockResolvedValueOnce('old').mockResolvedValueOnce('fresh');
  const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
  try {
    const read = prefetch(load);
    now.mockReturnValue(62000);
    expect(await read()).toBe('fresh');
  } finally {
    now.mockRestore();
  }
});

it('keeps an early rejection for the normal store failure handler', async () => {
  const failure = new Error('offline');
  const read = prefetch(async () => { throw failure; });
  await new Promise(resolve => setTimeout(resolve, 1));
  await expect(read()).rejects.toBe(failure);
});

it('skips optional hosts without access', async () => {
  const runner = Object.create(background);
  runner.fetchStore = vi.fn(async () => new Response('search'));
  const discovery = runner.discoverStores(false, false);
  expect(await discovery.steam()).toBe('search');
  expect(runner.fetchStore).toHaveBeenCalledTimes(1);
  expect(discovery.gog).toBeUndefined();
  expect(discovery.indie).toBeUndefined();
});
