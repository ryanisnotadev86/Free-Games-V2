import type { ClaimRecord } from "../utils/claimHistory";
import type { ListPrice } from "../types/freeGame";
import { Platforms } from "../enums/platforms";

export type Details = {
  price?: ListPrice;
  genres?: string[];
  free?: boolean;
  acquisition?: ClaimRecord["acquisition"];
  fetched?: number;
};
export type Catalog = Record<string, Details>;
export const catalogKey = (row: ClaimRecord) =>
  row.libraryId ??
  JSON.stringify([row.platform, row.store, row.link, row.title, row.claimedAt]);
export function details(row: ClaimRecord, catalog: Catalog) {
  const saved = catalog[catalogKey(row)];
  const acquisition =
    saved?.acquisition ??
    (saved?.free === true
      ? "Free"
      : saved?.free === false
        ? "Unknown"
        : row.confirmedFree
          ? "Free"
          : (row.acquisition ?? "Unknown"));
  return {
    acquisition,
    price: saved?.price ?? row.listPrice,
    genres: saved?.genres ?? [],
    free: acquisition === "Free",
  };
}

export function money(price: ListPrice) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: price.currency,
    currencyDisplay: "code",
    maximumFractionDigits: 4,
    minimumFractionDigits: 2,
  }).format(price.amount);
}

export function totals(rows: ClaimRecord[], catalog: Catalog) {
  const values = new Map<string, number>();
  const savings = new Map<string, number>();
  const genres = new Map<string, number>();
  let priced = 0,
    saved = 0,
    freeCount = 0,
    tagged = 0;
  for (const row of rows) {
    const { price, genres: tags, free } = details(row, catalog);
    if (free) freeCount++;
    if (
      price &&
      Number.isFinite(price.amount) &&
      price.amount > 0 &&
      /^[A-Z]{3}$/.test(price.currency)
    ) {
      const { currency, amount } = price;
      values.set(currency, (values.get(currency) ?? 0) + amount);
      priced++;
      if (free) {
        savings.set(currency, (savings.get(currency) ?? 0) + amount);
        saved++;
      }
    }
    if (tags.length) tagged++;
    for (const genre of new Set(tags))
      genres.set(genre, (genres.get(genre) ?? 0) + 1);
  }
  return {
    values,
    savings,
    priced,
    saved,
    freeCount,
    tagged,
    genres: [...genres].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  };
}

export function steamId(row: ClaimRecord) {
  return row.platform === Platforms.Steam
    ? row.link?.match(
        /^https:\/\/store\.steampowered\.com\/app\/(\d+)(?:[/?#]|$)/,
      )?.[1]
    : undefined;
}

export function readSteam(data: unknown): Details {
  const item = data as {
    price_overview?: { initial?: number; currency?: string };
    genres?: { description?: string }[];
  };
  const { initial, currency } = item?.price_overview ?? {};
  const price =
    initial &&
    Number.isSafeInteger(initial) &&
    initial > 0 &&
    currency &&
    /^[A-Z]{3}$/.test(currency)
      ? { amount: initial / 100, currency }
      : undefined;
  const genres = Array.isArray(item?.genres)
    ? item.genres.flatMap((g) =>
        typeof g?.description === "string" && g.description.trim()
          ? [g.description.trim()]
          : [],
      )
    : [];
  return { ...(price && { price }), ...(genres.length && { genres }) };
}
