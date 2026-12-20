# Free Games V2 performance baseline

Modified 2026-12-20 from spin311/epic-free-games-claim 75e32ba (4.3.3), GPL-3.0.

## Store discovery

Seven runs per configuration on Windows with Node 24.16.0. Times in milliseconds measure runFreeGamesChecks, excluding test startup.

| Configuration | Samples (ms) | Median |
| --- | --- | ---: |
| Upstream | 572, 553, 539, 542, 541, 548, 544 | 544 |
| Overlap Steam, GOG and IndieGala with Epic | 225, 214, 214, 215, 214, 210, 221 | 214 |
| Also overlap GOG homepage and giveaway status | 145, 108, 106, 109, 108, 105, 108 | 108 |

The final median fell by 436 ms (80.1%). The fixture has five 100 ms reads, empty listings, no Epic extras, no Prime Gaming, and no checkout tabs. The test uses fake browser storage and checks the request list and fallback behavior. These measurements do not predict live checkout speed.

## Reproduce in PowerShell

From wxt-dev-wxt after npm ci, run the following commands.

~~~powershell
$env:STORE_BENCH = '1'
npm.cmd test -- storePerformance -t 'checks four empty stores'
Remove-Item Env:STORE_BENCH
~~~

For the upstream comparison, copy entrypoints/tests/storePerformance.test.ts and entrypoints/utils/prefetch.ts into the same paths in a clean checkout of 75e32ba. Run only the named benchmark above. The helper is unused by the upstream worker. Normal test mode also checks concurrency without a timing threshold.

## Behavior and limits

- Only read requests overlap. Existing tab handling, claim progress, retries and list-only checks stay ordered. A slow Epic checkout can still delay when later results appear.
- The cache lasts one run. Successful snapshots older than 60 seconds from request start are fetched again before use. Long runs can therefore cost extra requests. Early errors reach the existing per-store handler.
- Steam discovery remains active for listing when auto-claim is off. GOG requires its toggle and access. IndieGala requires host access.
- Prime Gaming, the wheel and the popup are unchanged. No new permissions or telemetry.

Next measure listing time and checkout time separately in a browser. Compare the same enabled stores and login state, and record slow runs separately from the median. Avoid running two auto-claim extensions on the same account.
