import { EpicSignInRequired, transactions } from "./epicSession";
import { useState } from "react";
import { getStorageItem, setStorageItem } from "../hooks/useStorage";
import { ACCESS_GROUP_ORIGINS } from "../utils/optionalAccess";
import { keys, legendary, type Snapshot } from "./library";
import { syncEpic, syncSteam } from "./storeSync";

export type Sources = {
  steam: Snapshot | null;
  epic: Snapshot | null;
  file: Snapshot | null;
};
export function SyncPanel({ sources }: { sources: Sources }) {
  const [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  const [needsEpic, setNeedsEpic] = useState(false);
  async function sync(source: keyof Sources, file?: File) {
    setNeedsEpic(false);
    setBusy(true);
    setStatus("Starting…");
    try {
      let next: Snapshot;
      if (file) {
        if (file.size > 100 * 1024 * 1024)
          throw Error("Choose a library JSON file under 100 MB.");
        const at = new Date().toISOString();
        next = {
          at,
          rows: legendary(
            JSON.parse((await file.text()).replace(/^\uFEFF/, "")),
            at,
          ),
        };
      } else {
        const origins = [
          ...ACCESS_GROUP_ORIGINS[
            source === "steam" ? "steamApi" : "epicOrders"
          ],
        ];
        if (!(await browser.permissions.request({ origins })))
          throw Error("Store permission declined.");
        next = await (source === "steam" ? syncSteam : syncEpic)(setStatus);
      }
      const previous = await getStorageItem<Snapshot>(keys[source]);
      const dates = new Map(
        previous?.rows.map((r) => [r.libraryId, r.claimedAt]),
      );
      for (const row of next.rows)
        row.claimedAt = dates.get(row.libraryId) ?? row.claimedAt;
      if (
        previous &&
        next.rows.length < previous.rows.length &&
        !confirm(
          "Replace " +
            previous.rows.length +
            " previous entries with " +
            next.rows.length +
            " from this account? Claim history stays intact.",
        )
      ) {
        setStatus("Previous snapshot kept.");
        return;
      }
      await setStorageItem(keys[source], next);
      setStatus("Saved " + next.rows.length + " entries locally.");
    } catch (e) {
      setNeedsEpic(e instanceof EpicSignInRequired);
      setStatus(
        e instanceof SyntaxError
          ? "Unexpected data. Check your login or export format."
          : e instanceof Error
            ? e.message
            : "Sync failed. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="sync">
      <h2>Sync library</h2>
      <p>
        Use your signed-in browser accounts. Each sync replaces that source
        locally. Keep this tab open until it finishes.
      </p>
      <div className="syncbuttons">
        <button disabled={busy} onClick={() => sync("steam")}>
          Sync Steam
        </button>
        <button disabled={busy} onClick={() => sync("epic")}>
          Sync Epic orders
        </button>
        <label>
          Import Epic library
          <input
            aria-label="Import Epic library"
            disabled={busy}
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (file) void sync("file", file);
            }}
          />
        </label>
      </div>
      <div role="status">{status}</div>
      {needsEpic && (
        <div className="syncbuttons">
          <a href={transactions} target="_blank" rel="noreferrer">
            Open Epic transactions ↗
          </a>
          <button disabled={busy} onClick={() => sync("epic")}>
            Retry Epic sync
          </button>
        </div>
      )}
      {(["steam", "epic", "file"] as const).map((key) => {
        const s = sources[key];
        return (
          s && (
            <p key={key}>
              {
                { steam: "Steam", epic: "Epic orders", file: "Epic library" }[
                  key
                ]
              }{" "}
              · {s.rows.length} entries · {new Date(s.at).toLocaleString()}{" "}
              {s.warning}
            </p>
          )
        );
      })}
      <details>
        <summary>Coverage and sign-in</summary>
        <p>
          <a
            href="https://store.steampowered.com/account/"
            target="_blank"
            rel="noreferrer"
          >
            Steam account
          </a>{" "}
          · Reads owned app IDs, licenses and purchase history. Public catalog
          requests send app IDs to Steam. Exact title matches only.
        </p>
        <p>
          <a href={transactions} target="_blank" rel="noreferrer">
            Epic transactions
          </a>{" "}
          · Order history can include extras and miss redeemed keys. For a
          launcher-based list, import a Legendary export made with{" "}
          <code>legendary list-games --json</code>. The file determines the Epic
          list and matching orders supply acquisition labels. Reimport to
          refresh ownership.
        </p>
        <p>
          Use one account per store. Unknown covers missing evidence, gifts,
          ambiguous purchases and keys. Edit a game to correct its label.
          Acquisition details stay in this browser.
        </p>
      </details>
    </section>
  );
}
