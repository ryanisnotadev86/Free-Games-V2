import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronRight, RefreshCw, Rss, Star } from "lucide-react";
import { useStorage, getStorageItem } from "../hooks/useStorage";
import { feedOrigin, publishers, type Publisher } from "./publishers";
import { interests, loadFeed, rankStories, ttl, type Feed } from "./news";
import type { ClaimRecord } from "../utils/claimHistory";
import type { Catalog } from "./collection";
import "./news.css";

const cacheKey = "gamingFeedCache";
type Cache = Record<string, Feed>;
type Props = { history: ClaimRecord[]; catalog: Catalog; preview: boolean };

export function News({ history, catalog, preview }: Props) {
  const [favorites, saveFavorites] = useStorage<string[]>(
    "gamingPublishers",
    [],
  );
  const [cache, saveCache] = useStorage<Cache>(cacheKey, {});
  const [site, setSite] = useState("");
  const [topic, setTopic] = useState("");
  const [latest, setLatest] = useState(false);
  const [limit, setLimit] = useState(15);
  const [problem, setProblem] = useState("");
  const [failures, setFailures] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const lastRefresh = useRef(0);
  const [pending, setPending] = useState(false);
  const selected = useMemo(
    () => publishers.filter((p) => favorites.includes(p.name)),
    [favorites],
  );
  const profile = interests(history, catalog);
  const filtered = selected.filter((p) => preview || !site || p.name === site);
  const all = filtered.flatMap((p) => cache[p.name]?.stories ?? []);
  const ranked = rankStories(all, profile, Date.now()).filter(
    (s) => preview || !topic || s.matches.includes(topic),
  );
  if (!preview && latest) ranked.sort((a, b) => b.date - a.date);
  const timestamps = filtered.flatMap((p) =>
    cache[p.name] ? [cache[p.name].updated] : [],
  );
  const last = timestamps.length ? new Date(Math.max(...timestamps)) : null;

  async function toggle(p: Publisher) {
    setPending(true);
    setProblem("");
    const origins = [feedOrigin(p)];
    try {
      if (favorites.includes(p.name)) {
        saveFavorites((old) => old.filter((name) => name !== p.name));
        saveCache((old) => {
          const next = { ...old };
          delete next[p.name];
          return next;
        });
        if (site === p.name) setSite("");
        await browser.permissions.remove({ origins });
      } else if (await browser.permissions.request({ origins })) {
        saveFavorites((old) => [...new Set([...old, p.name])]);
      } else setProblem("Site access is required to read " + p.name + ".");
    } catch {
      setProblem("Check browser site permissions for " + p.name + ".");
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    let stopped = false;
    const active = new Set<AbortController>();
    async function update(force: boolean) {
      if (!selected.length) {
        setBusy(false);
        setFailures([]);
        return;
      }
      setBusy(true);
      const cached = await getStorageItem<Cache>(cacheKey).catch(() => null);
      if (stopped) return;
      const failed: string[] = [];
      await Promise.all(
        selected.map(async (source) => {
          const controller = new AbortController();
          active.add(controller);
          const timeout = setTimeout(() => controller.abort(), 12000);
          try {
            if (
              !(await browser.permissions.contains({
                origins: [feedOrigin(source)],
              }))
            )
              throw Error();
            if (
              !force &&
              Date.now() - (cached?.[source.name]?.updated ?? 0) < ttl
            )
              return;
            const feed = await loadFeed(source, controller.signal);
            if (!stopped) saveCache((old) => ({ ...old, [source.name]: feed }));
          } catch {
            failed.push(source.name);
          } finally {
            clearTimeout(timeout);
            active.delete(controller);
          }
        }),
      );
      if (!stopped) {
        setBusy(false);
        setFailures(failed);
      }
    }
    void update(refresh !== lastRefresh.current);
    lastRefresh.current = refresh;
    const id = setInterval(() => {
      if (!document.hidden) void update(false);
    }, ttl);
    return () => {
      stopped = true;
      clearInterval(id);
      active.forEach((controller) => controller.abort());
    };
  }, [selected, refresh, saveCache]);

  const feed = (
    <div className="headlines">
      {ranked.slice(0, preview ? 3 : limit).map((s) => {
        const source = publishers.find((p) => p.name === s.source);
        return (
          <a
            className="story"
            key={s.url}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <div className="byline">
              <b style={{ color: source?.color }}>{s.source}</b>
              {s.date > 0 && (
                <time title={new Date(s.date).toLocaleString()}>
                  {new Date(s.date).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </time>
              )}
            </div>
            <div>
              <h3>{s.title}</h3>
              <div className="reasons">
                {s.owned && <span>Library match</span>}
                {s.matches.slice(0, 3).map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </div>
            <ArrowUpRight size={17} />
          </a>
        );
      })}
    </div>
  );
  if (preview)
    return (
      <section className="newsPreview">
        <div className="line">
          <h2>Gaming news</h2>
          <a href="#news">
            {favorites.length ? "View feed" : "Choose sites"}
            <ChevronRight size={16} />
          </a>
        </div>
        {ranked.length ? (
          feed
        ) : (
          <p>
            {busy
              ? "Checking your sites…"
              : favorites.length
                ? "Open News to check your feeds."
                : "Pick your favorite gaming sites for stories about your games and genres."}
          </p>
        )}
      </section>
    );

  return (
    <div className="newsLayout">
      <section className="sources">
        <h2>
          <Star size={18} /> Favorite sites
        </h2>
        <p>
          Select a site to allow its RSS feed. Matching happens on this device.
        </p>
        {publishers.map((p) => (
          <button
            type="button"
            key={p.name}
            aria-pressed={favorites.includes(p.name)}
            disabled={pending}
            onClick={() => toggle(p)}
          >
            <span style={{ background: p.color }} />
            {p.name}
            <Star
              size={16}
              fill={favorites.includes(p.name) ? "currentColor" : "none"}
            />
          </button>
        ))}
        <p>
          IGN uses FeedBurner. Unselect a site to remove its feed and access.
        </p>
        {problem && <p role="alert">{problem}</p>}
      </section>
      <section className="newsFeed">
        <div className="line">
          <h2>
            <Rss size={19} /> Your feed
          </h2>
          <button
            disabled={!favorites.length || busy}
            onClick={() => setRefresh((n) => n + 1)}
          >
            <RefreshCw size={15} />
            {busy ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        <p>
          {profile.genres.length
            ? "Ranked using your games and " +
              profile.genres.length +
              " collection genres."
            : "Matches game titles first. Add genres in Library to improve recommendations."}{" "}
          {last && "Last update " + last.toLocaleString()}
        </p>
        {!!favorites.length && (
          <div className="newsControls">
            <button aria-pressed={!latest} onClick={() => setLatest(false)}>
              For you
            </button>
            <button aria-pressed={latest} onClick={() => setLatest(true)}>
              Latest
            </button>
            <select
              aria-label="Publisher"
              value={site}
              onChange={(e) => {
                setSite(e.target.value);
                setLimit(15);
              }}
            >
              <option value="">All sites</option>
              {selected.map((p) => (
                <option key={p.name}>{p.name}</option>
              ))}
            </select>
            <select
              aria-label="News genre"
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                setLimit(15);
              }}
            >
              <option value="">All genres</option>
              {profile.genres.map((g) => (
                <option key={g.name}>{g.name}</option>
              ))}
            </select>
          </div>
        )}
        {!!failures.length && (
          <p role="alert">
            Could not refresh {failures.join(", ")}. Showing saved headlines
            where available. Check site access or retry later.
          </p>
        )}
        {ranked.length ? (
          feed
        ) : (
          <div className="empty">
            <Rss size={32} />
            {!favorites.length
              ? "Choose your first favorite site to start reading."
              : busy
                ? "Loading headlines…"
                : "No matching stories. Try another genre or site."}
          </div>
        )}
        {ranked.length > limit && (
          <button onClick={() => setLimit((n) => n + 15)}>More stories</button>
        )}
      </section>
    </div>
  );
}
