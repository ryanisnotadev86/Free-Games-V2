import { expect, it } from "vitest";
import {
  epicOrders,
  legendary,
  mergeLibrary,
  storeDate,
} from "../dashboard/library";
import { activity, addedThisMonth, acquisitionDate } from "../dashboard/stats";
import { readLicenses, readPurchases } from "../dashboard/storeSync";

const at = "2025-12-20T14:00:00";
const now = new Date(at);
const file = {
  at,
  rows: legendary([{ app_title: "Game", app_name: "id" }], at),
};

it("ignores legacy import timestamps and preserves local claims", () => {
  const legacy = file.rows[0];
  expect(acquisitionDate(legacy)).toBeUndefined();
  expect(addedThisMonth(file.rows, now)).toBe(0);
  expect(activity(file.rows, 1, now)[0].count).toBe(0);
  expect(addedThisMonth([{ ...legacy, libraryId: undefined }], now)).toBe(1);
});

it("matches the original Epic order across syncs and file imports", () => {
  const orders = epicOrders(
    {
      orders: ["2025-12-10", "2024-12-10"].map((createdAt) => ({
        createdAt,
        items: [{ description: "Game" }],
        total: { amount: 10 },
      })),
    },
    at,
  );
  const rows = mergeLibrary([], null, { at, rows: orders.rows }, file);
  expect(addedThisMonth(rows, now)).toBe(0);
  expect(acquisitionDate(rows[0])?.getFullYear()).toBe(2024);
  expect(addedThisMonth([orders.rows[0]], now)).toBe(1);
});

it("reads Steam license and transaction calendar dates without shifting days", () => {
  const dates = new Map<string, string>();
  readLicenses(
    "<table><tr><td>1 Dec, 2024</td><td>Game</td><td>Retail</td></tr></table>",
    new Map(),
    dates,
  );
  readPurchases(
    '<div class="wallet_table_row"><div class="wht_date">Nov 30, 2024</div><div class="wht_items">Game</div><div class="wht_type">Purchase</div><div class="wht_total">$10</div></div>',
    new Map(),
    dates,
  );
  expect(dates.get("game")).toBe("2024-11-30T00:00:00");
  expect(storeDate("1 Dec, 2024")).toBe("2024-12-01T00:00:00");
  expect(storeDate("Feb 30, 2024")).toBeUndefined();
  expect(storeDate("unknown")).toBeUndefined();
});
