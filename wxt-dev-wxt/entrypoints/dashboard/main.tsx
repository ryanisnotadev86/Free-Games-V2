import { usePriceSync } from "./priceSync";
import { BuildInfo } from "../components/BuildInfo";
import { News } from "./NewsPanel";
import { useUpcoming, upcomingFirst } from "../hooks/useUpcoming";
import { Countdown } from "../components/Countdown";
import { SyncPanel } from "./SyncPanel";
import { keys, mergeLibrary, type Snapshot } from "./library";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  Newspaper,
  Gamepad2,
  LayoutGrid,
  Library,
  ChartNoAxesCombined,
  Settings,
  Gift,
  CalendarDays,
  Trophy,
  ArrowUpRight,
  RefreshCw,
  Check,
  ChevronRight,
  Clock3,
  Boxes,
  Search,
  PackageOpen,
} from "lucide-react";
import { Collection, Editor } from "./CollectionPanel";
import { catalogKey, details, money, type Catalog } from "./collection";
import { useStorage, useStorageValue } from "../hooks/useStorage";
import { useCurrentGames } from "../hooks/useCurrentGames";
import { useCardClaims } from "../hooks/useCardClaims";
import {
  CLAIM_HISTORY_KEY,
  readClaimHistory,
  type ClaimRecord,
} from "../utils/claimHistory";
import { CLAIM_TIMINGS_KEY, type ClaimSample } from "../utils/claimTiming";
import { LIST_ONLY_KEY } from "../utils/listOnly";
import { LAST_CHECK_AT_KEY, gameKey } from "../utils/newGames";
import { CLAIM_PROGRESS_KEY, readClaimProgress } from "../utils/claimProgress";
import { parseGameDate } from "../utils/gameDates";
import { Platforms } from "../enums/platforms";
import { LOGIN_STATE_KEYS } from "../utils/loginState";
import type { FreeGame } from "../types/freeGame";
import { readCounter } from "../utils/helpers";
import { exportCsv } from "../components/ClaimedList";
import { Landscape } from "./Landscape";
import { activity, median, acquisitionDate, addedThisMonth } from "./stats";
import "./style.css";

const nav = {
  Overview: LayoutGrid,
  Offers: Gift,
  Library,
  News: Newspaper,
  Reports: ChartNoAxesCombined,
  Settings,
};
const stores = Object.values(Platforms);
const colors = ["#58c4ff", "#a38aff", "#ee91de", "#ffae73", "#4cd8b4"];
const day = (date: Date) =>
  date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
const time = (ms?: number | null) =>
  ms == null ? "—" : (ms / 1000).toFixed(2) + " s";
const safe = (url?: string) => (url?.startsWith("https://") ? url : undefined);
const route = () =>
  Object.keys(nav).find(
    (p) => p.toLowerCase() === location.hash.slice(1).split("/")[0],
  ) ?? "Overview";

function Art({ game }: { game: ClaimRecord | FreeGame }) {
  const [failed, setFailed] = useState(false);
  const seed = Array.from(game.title).reduce((n, c) => n + c.charCodeAt(0), 0);
  return (
    <div className="art">
      {(!safe(game.img) || failed) && (
        <svg
          viewBox="0 0 200 96"
          aria-hidden="true"
          style={{ filter: "hue-rotate(" + (seed % 360) + "deg)" }}
          shapeRendering="crispEdges"
        >
          <path fill="#493589" d="M0 0H200V96H0z" />
          <path fill="#a05db7" d="M0 32H200V96H0z" />
          <path fill="#ff947e" d="M0 48H200V96H0z" />
          <circle cx={40 + (seed % 120)} cy="44" r="26" fill="#ffdf88" />
          {Array.from({ length: 25 }, (_, i) => (
            <rect
              key={i}
              x={(seed + i * 39) % 200}
              y={(i * i) % 30}
              width="1"
              height="1"
              fill="white"
            />
          ))}
          {[0, 1].map((layer) => (
            <g key={layer} fill={layer ? "#131233" : "#432569"}>
              {Array.from({ length: 23 }, (_, i) => {
                const y =
                  36 +
                  layer * 23 +
                  Math.round(18 * Math.sin(seed + i * 0.31 + layer)) +
                  ((i * seed) % 11);
                return (
                  <g key={i}>
                    <rect x={i * 9} y={y} width="10" height="80" />
                    <rect x={i * 9 + 3} y={y - 4} width="4" height="6" />
                    <path
                      fill="#eea281"
                      d={
                        "M" +
                        (i * 9 + 2) +
                        " " +
                        (y + 3) +
                        "h2v2h-2zm4 4h2v2h-2z"
                      }
                    />
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      )}
      {!failed && safe(game.img) && (
        <img
          loading="lazy"
          alt=""
          referrerPolicy="no-referrer"
          src={game.img}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

function Offer({
  game,
  allow,
  busy,
}: {
  game: FreeGame;
  allow: boolean;
  busy: boolean;
}) {
  const [state, set] = useState("");
  const date = parseGameDate(game.future ? game.startDate : game.endDate);
  const status = game.claimed
    ? "In library"
    : game.unavailable
      ? "Unavailable"
      : game.future
        ? "Upcoming"
        : "Free now";
  async function claim() {
    set("Requested");
    try {
      await browser.runtime.sendMessage({
        target: "background",
        action: "claimListedGame",
        data: { platform: game.platform, link: game.link },
      });
    } catch {
      set("Retry");
    }
  }
  return (
    <article>
      <Art game={game} />
      <div className="details">
        <small>
          {game.platform} {game.mobilePlatform}
        </small>
        <h3>
          <a href={safe(game.link)} target="_blank" rel="noopener noreferrer">
            {game.title} <ArrowUpRight size={14} />
          </a>
        </h3>
        <div className="line">
          <span className={game.claimed ? "mint" : ""}>
            {game.claimed && <Check size={14} />} {status}
          </span>
          {date && (
            <span title={date.toLocaleString()}>
              {game.future ? "Starts" : "Ends"} {day(date)}
            </span>
          )}
        </div>
        {game.future && (
          <Countdown start={game.startDate} prefix="Starts in " />
        )}
        {allow && !game.unavailable && (
          <button disabled={busy || state === "Requested"} onClick={claim}>
            {state || "Claim game"}
          </button>
        )}
      </div>
    </article>
  );
}

function Store({
  name,
  count,
  index,
}: {
  name: Platforms;
  count: number;
  index: number;
}) {
  const login = useStorageValue<boolean>(LOGIN_STATE_KEYS[name]);
  return (
    <div className="store">
      <i style={{ background: colors[index] }} />
      {name}
      <small>
        {login == null ? "Unchecked" : login ? "Signed in" : "Signed out"}
      </small>
      <strong>{count}</strong>
    </div>
  );
}

function Insights({ history }: { history: ClaimRecord[] }) {
  const [days, setDays] = useState(14);
  const series = activity(history, days);
  const peak = Math.max(1, ...series.map((b) => b.count));
  const counts = stores.map(
    (name) => history.filter((r) => r.platform === name).length,
  );
  return (
    <div className="split">
      <section>
        <div className="line">
          <h2>Library activity</h2>
          <select
            aria-label="Activity period"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            {[7, 14, 30].map((n) => (
              <option key={n} value={n}>
                Last {n} days
              </option>
            ))}
          </select>
        </div>
        <p>
          {series.reduce((n, b) => n + b.count, 0)} games acquired · Unknown
          dates excluded
        </p>
        <div className="chart">
          {series.map(({ date, count }) => (
            <div
              key={date.getTime()}
              title={day(date) + " · " + count + " claims"}
              style={{ height: Math.max(2, (count / peak) * 90) + "%" }}
            >
              {count || ""}
            </div>
          ))}
        </div>
        <div className="line">
          <small>{day(series[0].date)}</small>
          <small>Today</small>
        </div>
      </section>
      <section>
        <h2>Library by store</h2>
        <div className="distribution">
          {counts.map((count, i) => (
            <div key={i} style={{ flexGrow: count, background: colors[i] }} />
          ))}
        </div>
        {stores.map((name, i) => (
          <Store key={name} name={name} index={i} count={counts[i]} />
        ))}
      </section>
    </div>
  );
}

function Reports() {
  const samples = useStorageValue<ClaimSample[]>(CLAIM_TIMINGS_KEY) ?? [];
  const durations = samples.flatMap(({ marks: m }) =>
    m.checkout != null && m.confirmed != null && m.confirmed >= m.checkout
      ? [m.confirmed - m.checkout]
      : [],
  );
  return (
    <section className="scroll">
      <h2>Claim performance</h2>
      <p>
        {samples.length} recent attempts · Median checkout to confirmation{" "}
        {time(median(durations))} ({durations.length} measured)
      </p>
      {samples.length ? (
        <table>
          <thead>
            <tr>
              {[
                "Attempt",
                "Store",
                "Spacing",
                "Created",
                "Loaded",
                "Dispatched",
                "Checkout",
                "Confirmed",
                "Elapsed",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...samples]
              .reverse()
              .map(({ at, platform, spacingMs, marks: m, elapsedMs }, i) => (
                <tr key={i}>
                  <td>{new Date(at).toLocaleString()}</td>
                  <td>{platform}</td>
                  {[
                    spacingMs,
                    m.created,
                    m.loaded,
                    m.dispatched,
                    m.checkout,
                    m.confirmed,
                    elapsedMs,
                  ].map((v, j) => (
                    <td key={j}>{time(v)}</td>
                  ))}
                  {m.timeout != null && <td>Timed out</td>}
                </tr>
              ))}
          </tbody>
        </table>
      ) : (
        <Empty text="Timings appear after your first claim attempt in this extension." />
      )}
      <p>
        Stages show time since opening the tab. Spacing comes before it. Only
        Epic waits for tab closure. A dash means no measurement.
      </p>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="empty">
      <PackageOpen size={30} />
      {text}
    </div>
  );
}

function Dashboard() {
  const [page, setPage] = useState(route);
  const [filter, setFilter] = useState(() =>
    location.hash === "#offers/upcoming" ? "Upcoming" : "All",
  );
  const [acquisition, setAcquisition] = useState("");
  const [store, setStore] = useState("");
  const [limit, setLimit] = useState(40);
  const [query, setQuery] = useState("");
  useEffect(() => setLimit(40), [page, store, query, acquisition]);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const change = () => {
      setPage(route());
      setQuery("");
      setStore("");
      setAcquisition("");
      setFilter(location.hash === "#offers/upcoming" ? "Upcoming" : "All");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => {
      window.removeEventListener("hashchange", change);
      clearInterval(interval);
    };
  }, []);
  const current = useCurrentGames();
  const future = useUpcoming();
  const claims = readClaimHistory(useStorageValue(CLAIM_HISTORY_KEY));
  const steam = useStorageValue<Snapshot>(keys.steam);
  const epic = useStorageValue<Snapshot>(keys.epic);
  const file = useStorageValue<Snapshot>(keys.file);
  const history = mergeLibrary(claims, steam, epic, file);
  const [catalog, change] = useStorage<Catalog>("collectionDetails", {});
  const sync = usePriceSync(history, catalog, change);
  const [editing, edit] = useState<ClaimRecord | null>(null);
  const confirmed = readCounter(useStorageValue("counter"));
  const busy = !!useStorageValue<boolean>("isClaiming");
  const progress = readClaimProgress(useStorageValue(CLAIM_PROGRESS_KEY));
  const last = parseGameDate(
    useStorageValue<string>(LAST_CHECK_AT_KEY) ?? undefined,
  );
  const listOnly = useStorageValue<boolean>(LIST_ONLY_KEY);
  const canClaim = useCardClaims();
  const home = page === "Overview";
  const promote = upcomingFirst(current, future);
  const offers = promote ? [...future, ...current] : [...current, ...future];
  const matches = (g: ClaimRecord | FreeGame) =>
    (!store || store === g.platform) &&
    g.title.toLowerCase().includes(query.trim().toLowerCase());
  const shown = offers
    .filter(matches)
    .filter(
      (g) =>
        filter === "All" ||
        (filter === "Upcoming"
          ? g.future
          : filter === "In library"
            ? g.claimed
            : !g.claimed && !g.future && !g.unavailable),
    );
  const groups = ["Purchased", "Free", "Unknown"];
  const counts = groups.map(
    (group) =>
      history.filter((row) => details(row, catalog).acquisition === group)
        .length,
  );
  const records = history.filter(
    (row) =>
      matches(row) &&
      (!acquisition || details(row, catalog).acquisition === acquisition),
  );
  const month = addedThisMonth(history, now);
  const metrics = [
    {
      label: "Confirmed claims",
      value: confirmed,
      icon: Trophy,
      color: "#bdadff",
      link: "library",
    },
    {
      label: "Added this month",
      value: month,
      icon: CalendarDays,
      color: "#65dacf",
      link: "reports",
    },
    {
      label: "Current offers",
      value: current.length,
      icon: Gift,
      color: "#ffb680",
      link: "offers",
    },
    {
      label: "Upcoming",
      value: future.length,
      icon: Clock3,
      color: "#84bdff",
      link: "offers/upcoming",
    },
  ];
  async function run() {
    setError(false);
    try {
      await browser.runtime.sendMessage({
        action: "claim",
        target: "background",
      });
    } catch {
      setError(true);
    }
  }
  return (
    <>
      <header>
        <div className="wrap">
          <a className="brand" href="#overview">
            <Gamepad2 size={30} />
            Free Games <b>V2</b>
          </a>
          <nav>
            {Object.entries(nav).map(([label, Icon]) => (
              <a
                aria-current={page === label ? "page" : undefined}
                key={label}
                href={"#" + label.toLowerCase()}
              >
                <Icon size={17} />
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main className="wrap">
        <div className={home ? "hero" : "title"}>
          {home && <Landscape />}
          <div className="intro">
            {home && (
              <strong className="eyebrow">
                <Boxes size={16} /> COLLECTION OVERVIEW
              </strong>
            )}
            <h1>{home ? "Your game hub" : page}</h1>
            {page !== "Settings" && page !== "News" && (
              <div className="actions">
                <button className="primary" onClick={run} disabled={busy}>
                  <RefreshCw size={16} />
                  {busy
                    ? progress
                      ? "Claiming " + progress.current + " of " + progress.total
                      : "Checking…"
                    : listOnly
                      ? "Check now"
                      : "Claim now"}
                </button>
                <span>
                  {error
                    ? "Could not start. Reload and retry."
                    : last
                      ? "Last checked " +
                        last.toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })
                      : "No store checks yet"}
                </span>
              </div>
            )}
          </div>
        </div>
        {home && (
          <div className="metrics">
            {metrics.map(({ label, value, icon: Icon, color, link }) => (
              <a key={label} href={"#" + link}>
                <i style={{ color, background: color + "18" }}>
                  <Icon size={22} />
                </i>
                <div>
                  <small>{label}</small>
                  <strong>{value}</strong>
                  {link === "offers/upcoming" && (
                    <Countdown start={future[0]?.startDate} prefix="Next in " />
                  )}
                </div>
              </a>
            ))}
          </div>
        )}
        {(home || page === "Library" || page === "Reports") && (
          <div className="ownership">
            <a href="#library">{history.length} in collection</a>
            {groups.map((group, i) => (
              <span key={group}>
                {group} <b>{counts[i]}</b>
              </span>
            ))}
            {page !== "Library" && <a href="#library">Sync library →</a>}
          </div>
        )}
        {page === "Library" && <SyncPanel sources={{ steam, epic, file }} />}
        {(home || page === "Reports") && (
          <Collection rows={history} catalog={catalog} sync={sync} />
        )}
        {editing && (
          <Editor
            row={editing}
            catalog={catalog}
            close={() => edit(null)}
            save={(data) => {
              const key = catalogKey(editing);
              change((old) => ({
                ...old,
                [key]: { ...data, fetched: old[key]?.fetched },
              }));
              edit(null);
            }}
          />
        )}
        {(page === "Offers" || page === "Library") && (
          <div className="filters">
            <label>
              <Search size={16} />
              <input
                type="search"
                value={query}
                placeholder="Search games"
                aria-label="Search games"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <select
              aria-label="Store"
              value={store}
              onChange={(e) => setStore(e.target.value)}
            >
              <option value="">All stores</option>
              {stores.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            {page === "Library" && (
              <select
                aria-label="Acquisition"
                value={acquisition}
                onChange={(e) => setAcquisition(e.target.value)}
              >
                <option value="">All acquisitions</option>
                {groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            )}
            {page === "Library" && (
              <button
                disabled={!records.length}
                onClick={() =>
                  exportCsv(
                    records.map((row) => ({
                      ...row,
                      acquisition: details(row, catalog).acquisition,
                    })),
                  )
                }
              >
                Export CSV
              </button>
            )}
            {page === "Offers" && (
              <select
                aria-label="Offer status"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {["All", "Free now", "Upcoming", "In library"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
          </div>
        )}
        {(home || page === "Offers") && (
          <>
            {home && promote && (
              <div className="shelf">
                <div className="line">
                  <h2>Coming next</h2>
                  <a href="#offers/upcoming">
                    View all <ChevronRight size={16} />
                  </a>
                </div>
                <div className="grid">
                  {future.slice(0, 4).map((g) => (
                    <Offer
                      key={gameKey(g)}
                      game={g}
                      allow={false}
                      busy={busy}
                    />
                  ))}
                </div>
              </div>
            )}
            {(!home || !promote || current.length > 0) && (
              <div className="shelf">
                <div className="line">
                  <h2>{home ? "Current giveaways" : "All giveaways"}</h2>
                  {home && (
                    <a href="#offers">
                      View all <ChevronRight size={16} />
                    </a>
                  )}
                </div>
                {(home ? current : shown).length ? (
                  <div className="grid">
                    {(home ? current.slice(0, 4) : shown).map((g) => (
                      <Offer
                        key={gameKey(g)}
                        game={g}
                        allow={canClaim(g)}
                        busy={busy}
                      />
                    ))}
                  </div>
                ) : (
                  <Empty
                    text={
                      home
                        ? "No current offers listed. Check your stores or browse upcoming offers."
                        : "No matching offers."
                    }
                  />
                )}
              </div>
            )}
          </>
        )}
        {(home || page === "Reports") && <Insights history={history} />}
        {(home || page === "News") && (
          <News history={history} catalog={catalog} preview={home} />
        )}
        {page === "Reports" && <Reports />}
        {page === "Library" && (
          <section>
            <h2>Recorded games · {records.length}</h2>
            <p>
              Dates show when each entry was first recorded here. Store
              snapshots are combined with local giveaway history.
            </p>
            {records.length ? (
              records.slice(0, limit).map((r) => {
                const d = details(r, catalog);
                return (
                  <div className="record" key={catalogKey(r)}>
                    <Art game={r} />
                    <div>
                      <a
                        href={safe(r.link)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {r.title}
                      </a>
                      <small>
                        {r.platform} {r.store} ·{" "}
                        {r.source ?? "Giveaway history"}
                      </small>
                    </div>
                    <small>
                      <b className="acquisition">{d.acquisition}</b>
                      {" · "}
                      {d.price ? money(d.price) : "Price unknown"} ·{" "}
                      {d.genres.join(", ") || "Untagged"}
                    </small>
                    <small>
                      {acquisitionDate(r)?.toLocaleDateString() ??
                        "Date unknown"}
                    </small>
                    <button onClick={() => edit(r)}>Edit</button>
                  </div>
                );
              })
            ) : (
              <Empty text="No matching games yet." />
            )}
            {records.length > limit && (
              <button onClick={() => setLimit(limit + 40)}>Show more</button>
            )}
          </section>
        )}
        {page === "Settings" && (
          <iframe title="Store and claim settings" src="/popup.html?settings" />
        )}
        <footer className="credit">
          <a href="/setup.html">Setup &amp; credits</a> · Free Games V2 is an
          independent fork of{" "}
          <a href="https://github.com/spin311/epic-free-games-claim">
            Free Game Claimer
          </a>{" "}
          · GPL-3.0
          <BuildInfo />
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Dashboard />);
