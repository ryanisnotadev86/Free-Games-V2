import { browser } from "wxt/browser";

export const transactions =
  "https://accounts.epicgames.com/account/transactions/purchases";
export class EpicSignInRequired extends Error {
  constructor() {
    super(
      "Epic needs an account session. Open Epic transactions in this browser, sign in if asked, and wait until you see your orders. Leave that tab open and retry here. Your previous library is unchanged.",
    );
  }
}

// Self-contained for scripting.executeScript. Never read cookies or inject into a login page.
export async function readEpicPage(token: string) {
  if (
    location.origin !== "https://accounts.epicgames.com" ||
    !/^\/account\/transactions(?:\/purchases)?\/?$/.test(location.pathname)
  )
    return null;
  const url = new URL(
    "/account/v2/payment/ajaxGetOrderHistory?count=10&sortDir=DESC&sortBy=DATE&locale=en-US",
    location.origin,
  );
  if (token) url.searchParams.set("nextPageToken", token);
  const response = await fetch(url.href, {
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    headers: {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
  });
  return {
    status: response.status,
    data: response.ok ? await response.json() : null,
  };
}

export async function findTransactionsTab() {
  const tabs = await browser.tabs.query({
    currentWindow: true,
    url: "https://accounts.epicgames.com/account/transactions*",
  });
  return tabs.find(
    (tab) =>
      tab.url &&
      /^\/account\/transactions(?:\/purchases)?\/?$/.test(
        new URL(tab.url).pathname,
      ) &&
      tab.status === "complete",
  )?.id;
}
export async function fetchFromTab(tabId: number, token: string) {
  const result = await browser.scripting
    .executeScript({ target: { tabId }, func: readEpicPage, args: [token] })
    .catch(() => null);
  const page = result?.[0]?.result;
  if (!page || page.status === 401 || page.status === 403)
    throw new EpicSignInRequired();
  if (page.status !== 200)
    throw Error(
      "Epic returned " + page.status + ". Retry later. Previous library kept.",
    );
  return page.data;
}
