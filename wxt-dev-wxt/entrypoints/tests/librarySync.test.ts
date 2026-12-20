import { it, expect, vi, afterEach } from "vitest";
import { epicOrders, legendary, mergeLibrary } from "../dashboard/library";
import {
  readLicenses,
  readPurchases,
  syncSteam,
  syncEpic,
} from "../dashboard/storeSync";
import { details, catalogKey } from "../dashboard/collection";
import { Platforms } from "../enums/platforms";
const at = "2026-12-20";
function order(title: string, amount?: number) {
  return {
    merchantGroup: "EGS_MKT",
    orderType: "PURCHASE",
    total: { amount },
    items: [{ description: title }],
  };
}
afterEach(() => vi.unstubAllGlobals());
it("requires evidence and rejects refunds and paid bundle allocation", () => {
  const result = epicOrders(
    {
      orders: [
        order("A", 0),
        order("B", 500),
        order("C"),
        {
          ...order("D", 400),
          items: [{ description: "D" }, { description: "E" }],
        },
        { ...order("F", 500), status: "REFUNDED" },
      ],
    },
    at,
  );
  expect(result.rows.map((r) => r.acquisition)).toEqual([
    "Free",
    "Purchased",
    "Unknown",
    "Unknown",
    "Unknown",
  ]);
});
it("follows Epic pagination and preserves only normalized metadata", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ orders: [order("A", 0)], nextPageToken: "a+b" }),
    )
    .mockResolvedValueOnce(Response.json({ orders: [order("B", 125)] }));
  vi.stubGlobal("fetch", fetch);
  const result = await syncEpic(() => {});
  expect(result.rows).toHaveLength(2);
  expect(fetch.mock.calls[1][0]).toContain("nextPageToken=a%2Bb");
  expect(JSON.stringify(result)).not.toContain("125");
});
it("stops repeated tokens without returning partial data", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ orders: [order("A", 0)], nextPageToken: "repeat" }),
  );
  await expect(syncEpic(() => {})).rejects.toThrow(/pagination/);
});
it("matches library files against orders and retains unknown keys", () => {
  const orders = {
    at,
    rows: epicOrders({ orders: [order("A", 0), order("B", 99)] }, at).rows,
  };
  const file = {
    at,
    rows: legendary(
      [
        { app_title: "A", app_name: "a" },
        { app_title: "Key", app_name: "key" },
      ],
      at,
    ),
  };
  const merged = mergeLibrary([], null, orders, file);
  expect(merged.map((r) => details(r, {}).acquisition)).toEqual([
    "Free",
    "Unknown",
  ]);
  expect(
    details(merged[0], {
      [catalogKey(merged[0])]: { acquisition: "Purchased" },
    }).free,
  ).toBe(false);
  expect(() => legendary([{ token: "bad" }], at)).toThrow();
});
it("keeps local claims distinct across platforms and deduplicates by Steam ID beyond 2000", () => {
  const rows = Array.from({ length: 2300 }, (_, i) => ({
    platform: Platforms.Steam,
    claimedAt: at,
    title: "App " + i,
    link: "https://store.steampowered.com/app/" + (i + 1) + "/",
  }));
  const merged = mergeLibrary(
    [
      { ...rows[0], title: "Old name", confirmedFree: true },
      { ...rows[1], platform: Platforms.Epic },
    ],
    { at, rows },
    null,
    null,
  );
  expect(merged).toHaveLength(2301);
  expect(merged[0].confirmedFree).toBe(true);
});
it("does not mistake a Steam store license or gift for payment", () => {
  const evidence = new Map();
  readLicenses(
    "<table><tr><td>Date</td><td>A</td><td>Steam Store</td></tr><tr><td>Date</td><td>B</td><td>Complimentary</td></tr></table>",
    evidence,
  );
  readPurchases(
    '<div class="wallet_table_row"><div class="wht_items">A</div><div class="wht_type">Gift</div><div class="wht_total">$5</div></div>',
    evidence,
  );
  expect([...evidence]).toEqual([["b", "Free"]]);
});
it("loads Steam ownership, resolves apps and excludes known DLC", async () => {
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("/userdata"))
      return Response.json({ rgOwnedApps: [12, 15, 18] });
    if (url.includes("/licenses"))
      return new Response(
        '<table><tr><td class="license_date_col">Date</td><td>B</td><td>Complimentary</td></tr></table>',
      );
    if (url.includes("/history"))
      return new Response(
        '<div class="wallet_table_row"><div class="wht_items">A</div><div class="wht_type">Purchase</div><div class="wht_total">$5</div></div>',
      );
    return Response.json({
      response: {
        store_items: [
          { name: "A", appid: 12, type: 0, success: 1 },
          { name: "B", appid: 15, type: 0, success: 1 },
          { name: "DLC", appid: 18, type: 4, success: 1 },
        ],
      },
    });
  });
  const result = await syncSteam(() => {});
  expect(result.rows.map((r) => r.acquisition)).toEqual(["Purchased", "Free"]);
});
it("rejects signed out responses", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ rgOwnedApps: [] }));
  await expect(syncSteam(() => {})).rejects.toThrow(/Sign in/);
});
