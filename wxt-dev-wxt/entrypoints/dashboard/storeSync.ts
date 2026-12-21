import {
  EpicSignInRequired,
  findTransactionsTab,
  fetchFromTab,
} from "./epicSession";
import { parse } from "node-html-parser";
import { Platforms } from "../enums/platforms";
import {
  STEAM_USERDATA_URL,
  parseSteamOwnedApps,
} from "../utils/steamOwnership";
import type { ClaimRecord } from "../utils/claimHistory";
import {
  epicOrders,
  earliest,
  storeDate,
  titleKey,
  combine,
  type Acquisition,
  type Snapshot,
} from "./library";

type Update = (status: string) => void;
const pause = () => new Promise((resolve) => setTimeout(resolve, 300));
async function request(url: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
    ...init,
  });
  if (!response.ok)
    throw Error(
      "Store returned " + response.status + ". Sign in and retry later.",
    );
  return response;
}

export async function syncEpic(update: Update): Promise<Snapshot> {
  const at = new Date().toISOString(),
    rows: ClaimRecord[] = [],
    seen = new Set<string>();
  let token = "";
  let tabId: number | undefined;
  do {
    if (seen.has(token) || seen.size >= 1000)
      throw Error("Incomplete Epic pagination. Previous snapshot kept.");
    seen.add(token);
    update("Epic order history · page " + seen.size);
    const url = new URL(
      "https://accounts.epicgames.com/account/v2/payment/ajaxGetOrderHistory?count=10&sortDir=DESC&sortBy=DATE&locale=en-US",
    );
    if (token) url.searchParams.set("nextPageToken", token);
    let data: unknown;
    if (tabId === undefined) {
      const response = await fetch(url.href, {
        credentials: "include",
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
        redirect: "manual",
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
      });
      if (
        response.status === 401 ||
        response.type === "opaqueredirect" ||
        response.status === 403 ||
        response.headers.get("content-type")?.includes("text/html")
      ) {
        // Do not mix two sessions if authorization changes during pagination.
        if (token) throw new EpicSignInRequired();
        tabId = await findTransactionsTab();
        if (tabId === undefined) throw new EpicSignInRequired();
        update("Reading orders from your Epic transactions tab…");
      } else if (!response.ok) {
        throw Error(
          "Epic returned " +
            response.status +
            ". Retry later. Previous library kept.",
        );
      } else data = await response.json();
    }
    if (tabId !== undefined) data = await fetchFromTab(tabId, token);
    const page = epicOrders(data, at);
    rows.push(...page.rows);
    token = page.token;
    if (token) await pause();
  } while (token);
  if (!rows.length)
    throw Error(
      "No Epic purchases found. Check your login. Previous data kept.",
    );
  const unique = new Map<string, ClaimRecord>();
  for (const r of rows) {
    const key = r.libraryId!;
    unique.set(key, {
      ...r,
      acquiredAt: earliest(unique.get(key)?.acquiredAt, r.acquiredAt),
      acquisition: combine(unique.get(key)?.acquisition, r.acquisition!),
    });
  }
  return { at, rows: [...unique.values()] };
}

type Dates = Map<string, string>;
function recordDate(dates: Dates, key: string, text?: string) {
  const date = storeDate(text);
  if (key && date) dates.set(key, earliest(dates.get(key), date)!);
}
type Evidence = Map<string, Acquisition>;
export function readLicenses(
  html: string,
  evidence: Evidence,
  dates: Dates = new Map(),
) {
  for (const row of parse(html).querySelectorAll("tr")) {
    const cells = row.querySelectorAll("td");
    if (cells.length !== 3) continue;
    cells[1]
      .querySelectorAll(".free_license_remove_link, a[href*=RemoveFreeLicense]")
      .forEach((n) => n.remove());
    const key = titleKey(cells[1].text);
    recordDate(dates, key, cells[0].text);
    if (key && /^complimentary$/i.test(cells[2].text.trim()))
      evidence.set(key, combine(evidence.get(key), "Free"));
  }
}
export function readPurchases(
  html: string,
  evidence: Evidence,
  dates: Dates = new Map(),
) {
  for (const row of parse(html).querySelectorAll(".wallet_table_row")) {
    const kind = row.querySelector(".wht_type")?.text.trim() ?? "";
    const total = row.querySelector(".wht_total")?.text.trim() ?? "";
    const items = row.querySelector(".wht_items");
    if (
      !items ||
      !/^purchase\b/i.test(kind) ||
      /gift|refund|revers|pending|failed/i.test(row.text) ||
      !/[1-9]/.test(total) ||
      /[-−]/.test(total)
    )
      continue;
    // Never allocate a cart total to individual games.
    if (items.querySelectorAll("div").length > 1 || items.querySelector("br"))
      continue;
    const key = titleKey(items.text);
    recordDate(dates, key, row.querySelector(".wht_date")?.text);
    if (key) evidence.set(key, combine(evidence.get(key), "Purchased"));
  }
}
async function steamHistory(evidence: Evidence, update: Update, dates: Dates) {
  const html = await (
    await request("https://store.steampowered.com/account/history/?l=english")
  ).text();
  if (!html.includes("wallet_table_row")) throw Error("No purchase data");
  readPurchases(html, evidence, dates);
  let cursor = JSON.parse(
    html.match(/g_historyCursor\s*=\s*(\{[^;]+?\})\s*;/)?.[1] ?? "null",
  );
  if (!cursor && /id=["']load_more_button/.test(html))
    throw Error("Missing pagination");
  const session = html.match(/g_sessionID\s*=\s*["']([^"']+)["']/)?.[1];
  const seen = new Set<string>();
  while (cursor) {
    const key = JSON.stringify(cursor);
    if (!session || seen.has(key) || seen.size >= 500)
      throw Error("Incomplete transaction history");
    seen.add(key);
    update("Steam purchase history · page " + (seen.size + 1));
    await pause();
    const body = new URLSearchParams({ sessionid: session });
    for (const [name, value] of Object.entries(cursor))
      body.set("cursor[" + name + "]", String(value));
    const page = await (
      await request(
        "https://store.steampowered.com/account/AjaxLoadMoreHistory/?l=english",
        { method: "POST", body, redirect: "error" },
      )
    ).json();
    if (typeof page.html !== "string") throw Error("Missing purchase data");
    readPurchases(page.html, evidence, dates);
    cursor = page.cursor;
  }
}

export async function syncSteam(update: Update): Promise<Snapshot> {
  update("Reading Steam ownership…");
  const at = new Date().toISOString();
  const owned = parseSteamOwnedApps(
    await (await request(STEAM_USERDATA_URL)).json(),
  );
  if (
    !owned?.size ||
    [...owned].some((id) => !Number.isSafeInteger(id) || id <= 0)
  )
    throw Error("No owned apps returned. Sign in to Steam and retry.");
  const ids = [...owned],
    rows: ClaimRecord[] = [],
    evidence: Evidence = new Map();
  const dates: Dates = new Map();
  const notes: string[] = [];
  try {
    const html = await (
      await request(
        "https://store.steampowered.com/account/licenses/?l=english",
      )
    ).text();
    if (!html.includes("license_date_col")) throw Error();
    readLicenses(html, evidence, dates);
  } catch {
    notes.push("Steam licenses unavailable.");
  }
  try {
    await steamHistory(evidence, update, dates);
  } catch {
    notes.push("Purchase history incomplete.");
  }
  let unresolved = 0;
  for (let start = 0; start < ids.length; start += 40) {
    const batch = ids.slice(start, start + 40);
    update(
      "Steam catalog · " +
        Math.min(start + 40, ids.length) +
        " / " +
        ids.length,
    );
    const input = {
      ids: batch.map((appid) => ({ appid })),
      context: { language: "english", country_code: "US" },
      data_request: { include_basic_info: true },
    };
    const response = await request(
      "https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=" +
        encodeURIComponent(JSON.stringify(input)),
      { credentials: "omit" },
    );
    const items = (await response.json())?.response?.store_items;
    if (!Array.isArray(items) || !items.length)
      throw Error("Steam catalog unavailable. Previous snapshot kept.");
    for (const id of batch) {
      const item = items.find((v: { appid: number }) => v?.appid === id);
      const known =
        item?.success === 1 &&
        typeof item?.name === "string" &&
        item.name.trim();
      if (known && item.type !== 0) continue;
      if (!known) unresolved++;
      const title = known ? item.name.trim() : "Steam app " + id;
      rows.push({
        title,
        platform: Platforms.Steam,
        acquiredAt: known ? dates.get(titleKey(title)) : undefined,
        claimedAt: at,
        libraryId: "steam:" + id,
        link: "https://store.steampowered.com/app/" + id + "/",
        source: known ? "Steam ownership" : "Unresolved Steam app",
        acquisition: evidence.get(titleKey(title)) ?? "Unknown",
      });
    }
    if (start + 40 < ids.length) await pause();
  }
  if (!rows.length || unresolved === rows.length)
    throw Error("No games resolved. Previous data kept.");
  if (unresolved)
    notes.push(unresolved + " unresolved apps may include non-games.");
  return { at, rows, warning: notes.join(" ") };
}
