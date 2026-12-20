import { browser } from "wxt/browser";
import { logError } from "@/entrypoints/utils/activityLog.ts";

export const INSTALLED_ON_KEY = "installedOn";
// Clear any external redirect inherited from earlier installations.

// Best effort: a browser that refuses must not stop install, update or startup. Firefox
// forgets the address on restart, so startup sets it again.
export async function setUninstallPage(): Promise<void> {
  try {
    await browser.runtime.setUninstallURL("");
  } catch (e) {
    console.error("Could not set the uninstall page:", e);
    await logError("setUninstallPage", e).catch(() => {});
  }
}
