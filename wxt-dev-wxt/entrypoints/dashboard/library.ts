import { Platforms } from "../enums/platforms";
import type { ClaimRecord } from "../utils/claimHistory";
import { steamAppId } from "../utils/steamOwnership";

export type Acquisition = NonNullable<ClaimRecord["acquisition"]>;
export type Snapshot = { at: string; rows: ClaimRecord[]; warning?: string };
export const keys = {
  steam: "steamLibraryV1",
  epic: "epicOrdersV1",
  file: "epicLibraryV1",
};
const clean = (v: unknown) =>
  typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, 300) : "";
export const titleKey = (s: string) =>
  clean(s).replace(/[™®]/g, "").normalize("NFKC").toLowerCase().trim();
export function combine(
  a: Acquisition | undefined,
  b: Acquisition,
): Acquisition {
  return !a ? b : a === b ? a : "Unknown";
}
// Store calendar dates have no timezone. Keep their day in the local calendar.
export function storeDate(value: unknown): string | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    const date = new Date(value < 1e11 ? value * 1000 : value);
    return date.getFullYear() >= 2003 && date <= new Date()
      ? date.toISOString()
      : undefined;
  }
  if (typeof value !== "string") return;
  const text = value.replace(/\s+/g, " ").trim();
  if (/^\d{10}(?:\d{3})?$/.test(text)) return storeDate(Number(text));
  if (/^\d{4}-\d\d-\d\dT/.test(text)) return storeDate(Date.parse(text));
  if (
    !/^(?:\d{4}-\d\d-\d\d|\d{1,2} [a-z]{3,9},? \d{4}|[a-z]{3,9} \d{1,2},? \d{4})$/i.test(
      text,
    )
  )
    return;
  const day = new Date(text + "T00:00:00");
  const date = text.includes("-") ? day : new Date(text);
  if (!(date.getFullYear() >= 2003) || date > new Date()) return;
  const expected = Number(
    text.includes("-") ? text.slice(-2) : text.match(/\d+/)?.[0],
  );
  if (date.getDate() !== expected) return;
  return (
    date.getFullYear() +
    "-" +
    String(date.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(expected).padStart(2, "0") +
    "T00:00:00"
  );
}

export function earliest(a?: string, b?: string) {
  return !a || (b && Date.parse(b) < Date.parse(a)) ? b : a;
}

export function epicOrders(data: unknown, at: string) {
  const page = data as {
    orders?: Array<{
      createdAt?: unknown;
      orderDate?: unknown;
      purchaseDate?: unknown;
      merchantGroup?: string;
      orderType?: string;
      status?: string;
      orderStatus?: string;
      total?: { amount?: unknown };
      items?: Array<{ description?: string; status?: string; type?: string }>;
    }>;
    nextPageToken?: unknown;
  };
  if (!Array.isArray(page?.orders))
    throw Error("Sign in to Epic and retry. No order history returned.");
  const rows: ClaimRecord[] = [];
  for (const order of page.orders) {
    if (order.merchantGroup && order.merchantGroup !== "EGS_MKT") continue;
    if (order.orderType && order.orderType !== "PURCHASE") continue;
    if (
      /refund|cancel|fail|pending|declin|revers/i.test(
        [order.status, order.orderStatus].join(" "),
      )
    )
      continue;
    if (!Array.isArray(order.items))
      throw Error("Unexpected Epic order format.");
    const amount = order.total?.amount;
    const paid =
      typeof amount === "number" && Number.isFinite(amount) && amount >= 0
        ? amount
        : null;
    for (const item of order.items) {
      const title = clean(item.description);
      if (
        !title ||
        /refund|cancel|revers/i.test(item.status ?? "") ||
        /dlc|addon|currency|consumable/i.test(item.type ?? "")
      )
        continue;
      const acquisition =
        paid === null
          ? "Unknown"
          : paid === 0
            ? "Free"
            : order.items.length === 1
              ? "Purchased"
              : "Unknown";
      rows.push({
        title,
        platform: Platforms.Epic,
        claimedAt: at,
        acquisition,
        acquiredAt:
          storeDate(order.createdAt) ??
          storeDate(order.orderDate) ??
          storeDate(order.purchaseDate),
        source: "Epic order",
        libraryId: "epic:" + titleKey(title),
      });
    }
  }
  if (
    page.nextPageToken != null &&
    typeof page.nextPageToken !== "string" &&
    typeof page.nextPageToken !== "number"
  )
    throw Error("Unexpected Epic page token.");
  return { rows, token: String(page.nextPageToken ?? "") };
}

export function legendary(data: unknown, at: string): ClaimRecord[] {
  if (!Array.isArray(data))
    throw Error("Choose a Legendary list-games JSON export.");
  const rows = new Map<string, ClaimRecord>();
  for (const game of data) {
    const title = clean(game?.app_title),
      app = clean(game?.app_name);
    if (!title || !app)
      throw Error("Missing title or app ID in Epic library export.");
    if (game.metadata?.mainGameItem) continue;
    rows.set(app, {
      title,
      platform: Platforms.Epic,
      claimedAt: at,
      source: "Epic library",
      libraryId: "epic:" + titleKey(title),
    });
  }
  if (!rows.size) throw Error("No Epic games in this file.");
  return [...rows.values()];
}

export function identity(r: ClaimRecord) {
  const id = r.platform === Platforms.Steam && r.link && steamAppId(r.link);
  return id
    ? "steam:" + id
    : r.platform === Platforms.Epic
      ? "epic:" + titleKey(r.title)
      : r.libraryId;
}

// Keep claim keys intact so local corrections survive a new snapshot.
export function mergeLibrary(
  claims: ClaimRecord[],
  steam: Snapshot | null,
  orders: Snapshot | null,
  file: Snapshot | null,
) {
  const evidence = new Map<string, ClaimRecord>();
  for (const row of orders?.rows ?? []) {
    const key = identity(row)!;
    evidence.set(key, {
      ...row,
      acquiredAt: earliest(evidence.get(key)?.acquiredAt, row.acquiredAt),
      acquisition: combine(
        evidence.get(key)?.acquisition,
        row.acquisition ?? "Unknown",
      ),
    });
  }
  const epic = file
    ? file.rows.map((row) => {
        const order = evidence.get(identity(row)!);
        return order
          ? {
              ...row,
              acquiredAt: order.acquiredAt,
              acquisition: order.acquisition,
              source: "Epic library + order",
            }
          : row;
      })
    : [...evidence.values()];
  const synced = new Map<string, ClaimRecord>();
  for (const row of [...(steam?.rows ?? []), ...epic])
    synced.set(identity(row)!, row);
  const out = claims.map((row) => {
    const key = identity(row);
    const hit = key && synced.get(key);
    if (!hit) return row;
    synced.delete(key);
    return {
      ...row,
      acquiredAt: hit.acquiredAt ?? row.acquiredAt,
      acquisition: hit.acquisition,
      source: hit.source,
      listPrice: row.listPrice ?? hit.listPrice,
    };
  });
  return [...out, ...synced.values()];
}
