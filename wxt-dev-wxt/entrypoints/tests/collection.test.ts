import { expect, it } from "vitest";
import { Platforms } from "../enums/platforms";
import { addClaimRecord, claimRecord } from "../utils/claimHistory";
import { formatEpicFreeGame } from "../utils/epicGames";
import {
  totals,
  catalogKey,
  readSteam,
  steamId,
} from "../dashboard/collection";

const first = {
  title: "Game",
  platform: Platforms.Steam,
  link: "https://store.steampowered.com/app/620/",
  claimedAt: "2026-12-20",
  confirmedFree: true,
};
const owned = { ...first, title: "Owned", confirmedFree: false };
it("separates currency totals, ownership and missing price coverage", () => {
  const rows = [first, owned, { ...owned, title: "Missing" }];
  const stats = totals(rows, {
    [catalogKey(first)]: {
      price: { amount: 12.99, currency: "USD" },
      genres: ["Action", "RPG", "Action"],
    },
    [catalogKey(owned)]: {
      price: { amount: 45, currency: "EUR" },
      genres: ["Action"],
    },
  });
  expect([...stats.values]).toEqual([
    ["USD", 12.99],
    ["EUR", 45],
  ]);
  expect([...stats.savings]).toEqual([["USD", 12.99]]);
  expect(stats.genres).toEqual([
    ["Action", 2],
    ["RPG", 1],
  ]);
  expect(stats.priced).toBe(2);
  expect(stats.tagged).toBe(2);
  expect(totals([first], {}).values.size).toBe(0);
});
it("captures only explicit positive Epic prices and upgrades existing records once", () => {
  const game = formatEpicFreeGame(
    {
      title: "Game",
      price: {
        totalPrice: {
          originalPrice: 1200,
          currencyCode: "JPY",
          currencyInfo: { decimals: 0 },
        },
      },
    },
    false,
  );
  const row = claimRecord({ platform: Platforms.Epic }, game, new Date())!;
  expect(row.listPrice).toEqual({ amount: 1200, currency: "JPY" });
  expect(
    formatEpicFreeGame(
      {
        price: {
          totalPrice: {
            originalPrice: 0,
            currencyCode: "USD",
            currencyInfo: { decimals: 2 },
          },
        },
      },
      false,
    ).listPrice,
  ).toBeUndefined();
  expect(addClaimRecord([row], { ...row, confirmedFree: true })).toEqual([
    { ...row, confirmedFree: true },
  ]);
});
it("uses the Steam list price and only exact store app links", () => {
  expect(steamId(first)).toBe("620");
  expect(
    steamId({ ...first, link: "https://example.org/app/620/" }),
  ).toBeUndefined();
  expect(
    readSteam({
      price_overview: { initial: 999, final: 0, currency: "USD" },
      genres: [{ description: "Adventure" }],
    }),
  ).toEqual({
    price: { amount: 9.99, currency: "USD" },
    genres: ["Adventure"],
  });
  expect(readSteam({})).toEqual({});
});
