import { afterEach, expect, it, vi } from "vitest";
import { fillMissing, priceQueue, syncPrices } from "../dashboard/priceSync";
import { Platforms } from "../enums/platforms";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const rows = Array.from({ length: 270 }, (_, i) => ({
  title: "Game " + i,
  claimedAt: "2025-01-01",
  libraryId: "steam:" + i,
  platform: Platforms.Steam,
  link: "https://store.steampowered.com/app/" + i + "/",
}));

it("checks 270 games once, retrying a rate limit and continuing past a failure", async () => {
  vi.useFakeTimers();
  const fetcher = vi
    .fn(async (url: string) => {
      const id = new URL(url).searchParams.get("appids")!;
      if (id === "10") return new Response(null, { status: 500 });
      return Response.json({
        [id]: {
          success: true,
          data: { price_overview: { initial: 1999, currency: "USD" } },
        },
      });
    })
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  vi.stubGlobal("fetch", fetcher);
  const save = vi.fn();
  const run = syncPrices(
    priceQueue([...rows, rows[0]], {}),
    new AbortController().signal,
    save,
    vi.fn(),
  );
  await vi.runAllTimersAsync();
  await run;
  expect(fetcher).toHaveBeenCalledTimes(271);
  expect(save).toHaveBeenCalledTimes(269);
  expect(save).toHaveBeenLastCalledWith(["steam:269"], {
    price: { amount: 19.99, currency: "USD" },
  });
});

it("pauses after one result, keeps manual prices and resumes with remaining IDs", async () => {
  const ctl = new AbortController();
  vi.stubGlobal("fetch", async () =>
    Response.json({
      0: { success: true, data: { genres: [{ description: "RPG" }] } },
    }),
  );
  let catalog = {};
  const price = { amount: 9, currency: "USD" };
  await syncPrices(
    priceQueue(rows, {}),
    ctl.signal,
    (keys, result) => {
      catalog = fillMissing({ "steam:0": { price } }, keys, result);
      ctl.abort();
    },
    vi.fn(),
  );
  expect(catalog).toMatchObject({ "steam:0": { price, genres: ["RPG"] } });
  expect(priceQueue(rows, catalog).size).toBe(269);
});
