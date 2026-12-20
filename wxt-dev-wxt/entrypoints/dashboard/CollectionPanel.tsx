import { useState } from "react";
import type { ClaimRecord } from "../utils/claimHistory";
import {
  catalogKey,
  details,
  money,
  readSteam,
  steamId,
  totals,
  type Catalog,
  type Details,
} from "./collection";
import { BadgeDollarSign, PiggyBank, Tags } from "lucide-react";

type Props = {
  rows: ClaimRecord[];
  catalog: Catalog;
  change: (fn: (old: Catalog) => Catalog) => void;
};

function Amounts({ values }: { values: Map<string, number> }) {
  return values.size ? (
    [...values].map(([currency, amount]) => (
      <strong key={currency}>{money({ currency, amount })}</strong>
    ))
  ) : (
    <strong>—</strong>
  );
}

export function Collection({ rows, catalog, change }: Props) {
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");
  const [expanded, toggle] = useState(false);
  const stats = totals(rows, catalog);
  const queue = rows.filter((row) => {
    const id = steamId(row);
    const saved = catalog[catalogKey(row)];
    return id && !saved?.fetched && (!saved?.genres?.length || !saved?.price);
  });
  async function lookup() {
    setLoading(true);
    let count = 0,
      skipped = 0;
    const batch = queue.slice(0, 20);
    for (const row of batch) {
      const key = catalogKey(row),
        id = steamId(row);
      setNote(
        "Looking up " + (count + skipped + 1) + " of " + batch.length + "…",
      );
      try {
        const response = await fetch(
          "https://store.steampowered.com/api/appdetails?appids=" +
            id +
            "&l=english&filters=price_overview,genres",
          { credentials: "omit", signal: AbortSignal.timeout(8000) },
        );
        if (!response.ok) throw Error();
        const item = (await response.json())[id!];
        const result = readSteam(item?.data);
        if (!item?.success || (!result.price && !result.genres)) {
          skipped++;
          if (count + skipped < batch.length)
            await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
        change((old) => ({
          ...old,
          [key]: {
            ...old[key],
            price: old[key]?.price ?? result.price,
            genres: old[key]?.genres?.length ? old[key].genres : result.genres,
            fetched: Date.now(),
          },
        }));
        count++;
      } catch {
        setNote(
          "Updated " +
            count +
            ". Steam details unavailable for " +
            row.title +
            ". Try again later or edit in Library.",
        );
        setLoading(false);
        return;
      }
      if (count + skipped < batch.length)
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    setNote(
      "Updated " +
        count +
        " Steam games." +
        (skipped
          ? " Missing details for " + skipped + ". Edit those in Library."
          : ""),
    );
    setLoading(false);
  }
  return (
    <section className="collection">
      <div className="valuation">
        <div>
          <h2>
            <BadgeDollarSign />
            Collection value
          </h2>
          <Amounts values={stats.values} />
          <small>
            {stats.priced} of {rows.length} recorded games priced
          </small>
        </div>
        <div>
          <h2>
            <PiggyBank />
            Estimated savings
          </h2>
          <Amounts values={stats.savings} />
          <small>
            {stats.saved} of {stats.freeCount} free games priced
          </small>
        </div>
      </div>
      <div className="genres">
        <div className="line">
          <h2>
            <Tags />
            Genres
          </h2>
          <small>
            {stats.tagged} of {rows.length} tagged
          </small>
        </div>
        {stats.tagged ? (
          stats.genres
            .slice(0, expanded ? undefined : 4)
            .map(([name, count]) => (
              <div className="genre" key={name}>
                <span>{name}</span>
                <meter
                  aria-label={name}
                  min={0}
                  max={stats.tagged}
                  value={count}
                />
                <b>{count}</b>
                <small>{Math.round((count / stats.tagged) * 100)}%</small>
              </div>
            ))
        ) : (
          <p>Tag games in your Library to see your favorite genres.</p>
        )}
        {stats.genres.length > 4 && (
          <button onClick={() => toggle(!expanded)}>
            {expanded ? "Show less" : "All " + stats.genres.length + " genres"}
          </button>
        )}
      </div>
      <div className="method">
        <p>
          Value uses known list prices per recorded copy. Savings cover only games labeled Free.
          Prices are snapshots. Games can have multiple genres.
        </p>
        <a href="#library">Edit library details</a>
        {!!queue.length && (
          <button
            disabled={loading}
            title="Requests public details by app ID from Steam"
            onClick={lookup}
          >
            Fetch Steam details ({Math.min(queue.length, 20)})
          </button>
        )}
        <small role="status">{note}</small>
      </div>
    </section>
  );
}

export function Editor({
  row,
  catalog,
  save,
  close,
}: {
  row: ClaimRecord;
  catalog: Catalog;
  save: (d: Details) => void;
  close: () => void;
}) {
  const d = details(row, catalog);
  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={close}
      aria-label="Edit game details"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          const amount = Number(fields.get("amount"));
          const currency = String(fields.get("currency")).toUpperCase();
          const genres = [
            ...new Set(
              String(fields.get("genres"))
                .split(",")
                .map((g) => g.trim())
                .filter(Boolean),
            ),
          ];
          save({
            ...(amount > 0 && { price: { amount, currency } }),
            genres,
            acquisition: fields.get(
              "acquisition",
            ) as ClaimRecord["acquisition"],
          });
        }}
      >
        <h2>{row.title}</h2>
        <label>
          List price
          <input
            name="amount"
            type="number"
            min="0.0001"
            max="99999999"
            step="0.0001"
            placeholder="Unknown"
            defaultValue={d.price?.amount}
          />
        </label>
        <label>
          Currency code
          <input
            name="currency"
            required
            pattern="[a-zA-Z]{3}"
            maxLength={3}
            defaultValue={d.price?.currency ?? "USD"}
          />
        </label>
        <label>
          Genres, separated by commas
          <input
            name="genres"
            maxLength={250}
            placeholder="Adventure, Strategy"
            defaultValue={d.genres.join(", ")}
          />
        </label>
        <label>
          Acquisition
          <select name="acquisition" defaultValue={d.acquisition}>
            <option>Unknown</option>
            <option>Purchased</option>
            <option>Free</option>
          </select>
        </label>
        <p>
          Saved in this browser. Blank prices use the original store price when
          available.
        </p>
        <div className="line">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">Save details</button>
        </div>
      </form>
    </dialog>
  );
}
