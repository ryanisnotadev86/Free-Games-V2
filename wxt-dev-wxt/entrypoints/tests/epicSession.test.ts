import { it, expect, vi, afterEach } from "vitest";
import { syncEpic } from "../dashboard/storeSync";
import * as session from "../dashboard/epicSession";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const orders = (title: string, nextPageToken = "") => ({
  orders: [{ items: [{ description: title }], total: { amount: 0 } }],
  nextPageToken,
});
it("offers Epic account sign-in if the dashboard is unauthorized", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 401 }));
  vi.spyOn(session, "findTransactionsTab").mockResolvedValue(undefined);
  await expect(syncEpic(() => {})).rejects.toBeInstanceOf(
    session.EpicSignInRequired,
  );
});
it("keeps every page on the same signed-in transaction tab after a 401", async () => {
  const direct = vi.fn(async () => new Response(null, { status: 401 }));
  vi.stubGlobal("fetch", direct);
  vi.spyOn(session, "findTransactionsTab").mockResolvedValue(72);
  const read = vi
    .spyOn(session, "fetchFromTab")
    .mockResolvedValueOnce(orders("First", "next"))
    .mockResolvedValueOnce(orders("Second"));
  expect((await syncEpic(() => {})).rows.map((r) => r.title)).toEqual([
    "First",
    "Second",
  ]);
  expect(read.mock.calls).toEqual([
    [72, ""],
    [72, "next"],
  ]);
  expect(direct).toHaveBeenCalledTimes(1);
});
it("does not combine accounts or return partial results if a later page needs login", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(orders("First", "next")))
      .mockResolvedValueOnce(new Response(null, { status: 401 })),
  );
  const find = vi.spyOn(session, "findTransactionsTab");
  await expect(syncEpic(() => {})).rejects.toBeInstanceOf(
    session.EpicSignInRequired,
  );
  expect(find).not.toHaveBeenCalled();
});
