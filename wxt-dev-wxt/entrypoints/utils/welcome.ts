import { setStorageItem } from "@/entrypoints/hooks/useStorage.ts";

// Opened once, in the tab a fresh install gets: welcome=1 tells the page to show its welcome mode.
export const WELCOME_URL = "/setup.html?welcome=1#setup";
// The same section without the welcome flag, for the popup card's "How it works" link.
export const SETUP_URL = "/setup.html#setup";
export const WELCOME_PENDING_KEY = "welcomePending";

export async function markWelcomeDone(): Promise<void> {
  await setStorageItem(WELCOME_PENDING_KEY, false);
}
