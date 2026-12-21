import { useRef, useState } from "react";
import type { ClaimRecord } from "../utils/claimHistory";
import {
  catalogKey,
  details,
  readSteam,
  steamId,
  type Catalog,
  type Details,
} from "./collection";

export function priceQueue(rows: ClaimRecord[], catalog: Catalog) {
  const queue = new Map<string, string[]>();
  for (const row of rows) {
    const id = steamId(row);
    const key = catalogKey(row);
    const saved = details(row, catalog);
    if (!id || (saved.price && saved.genres.length)) continue;
    if (catalog[key]?.fetched && Date.now() - catalog[key].fetched! < 86400000)
      continue;
    const keys = queue.get(id) ?? [];
    keys.push(key);
    queue.set(id, keys);
  }
  return queue;
}

export function fillMissing(old: Catalog, keys: string[], result: Details) {
  const next = { ...old };
  for (const key of keys) {
    next[key] = {
      ...old[key],
      price: old[key]?.price ?? result.price,
      genres: old[key]?.genres?.length ? old[key].genres : result.genres,
      fetched: Date.now(),
    };
  }
  return next;
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    function done() {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    }
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done);
  });
}

export async function syncPrices(
  queue: Map<string, string[]>,
  signal: AbortSignal,
  save: (keys: string[], result: Details) => void,
  status: (message: string) => void,
) {
  let checked = 0,
    priced = 0,
    failed = 0;
  for (const [id, keys] of queue) {
    if (checked) await wait(1600, signal);
    if (signal.aborted) break;
    status("Checking Steam " + (checked + 1) + " of " + queue.size + "…");
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(
          "https://store.steampowered.com/api/appdetails?appids=" +
            id +
            "&l=english&filters=price_overview,genres",
          {
            credentials: "omit",
            signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
          },
        );
        if (response.status === 429) {
          const retry = response.headers.get("Retry-After");
          const seconds =
            retry && !/^\d+$/.test(retry)
              ? Math.ceil((Date.parse(retry) - Date.now()) / 1000)
              : Number(retry);
          const delay = Math.max(seconds || 0, 60 * (attempt + 1));
          if (attempt === 2 || delay > 3600) {
            status(
              "Steam rate limit reached. Progress saved. Try again later.",
            );
            return;
          }
          status("Steam rate limit. Retrying in " + delay + " seconds…");
          await wait(delay * 1000, signal);
          if (signal.aborted) break;
          continue;
        }
        if (!response.ok) throw Error();
        const item = (await response.json())?.[id];
        if (signal.aborted) break;
        if (!item?.success || !item.data) throw Error();
        const result = readSteam(item.data);
        save(keys, result);
        if (result.price) priced++;
      } catch {
        if (signal.aborted) break;
        failed++;
      }
      checked++;
      break;
    }
    if (signal.aborted) break;
  }
  status(
    (signal.aborted ? "Paused. " : "Finished. ") +
      checked +
      " checked · " +
      priced +
      " with prices · " +
      (checked - priced - failed) +
      " without prices · " +
      failed +
      " failed",
  );
}

export function usePriceSync(
  rows: ClaimRecord[],
  catalog: Catalog,
  change: (fn: (old: Catalog) => Catalog) => void,
) {
  const current = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");
  const queue = priceQueue(rows, catalog);
  async function toggleSync() {
    if (current.current) {
      current.current.abort();
      return;
    }
    current.current = new AbortController();
    setLoading(true);
    try {
      await syncPrices(
        queue,
        current.current.signal,
        (keys, result) => change((old) => fillMissing(old, keys, result)),
        setNote,
      );
    } finally {
      current.current = null;
      setLoading(false);
    }
  }
  return { loading, note, remaining: queue.size, toggleSync };
}
