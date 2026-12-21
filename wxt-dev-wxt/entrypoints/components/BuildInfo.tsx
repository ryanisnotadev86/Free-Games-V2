import { browser } from "wxt/browser";

export function BuildInfo() {
  return (
    <a
      className="build-info"
      href="/whats-new.html"
      target="_blank"
      rel="noopener"
    >
      v{browser.runtime.getManifest().version} · {import.meta.env.VITE_FG_BUILD}{" "}
      · What’s new
    </a>
  );
}
