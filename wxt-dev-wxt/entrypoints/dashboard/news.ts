import type { Publisher } from "./publishers";
import type { ClaimRecord } from "../utils/claimHistory";
import { details, type Catalog } from "./collection";

export type Story = {
  title: string;
  url: string;
  date: number;
  keywords: string;
  source: string;
};
export type Feed = { updated: number; stories: Story[] };
export const ttl = 30 * 60_000;

function plain(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(
      /&(?:amp|quot|apos|nbsp|#39|#8217|#8211);/gi,
      (entity) =>
        ({
          "&amp;": "&",
          "&quot;": '"',
          "&apos;": "'",
          "&nbsp;": " ",
          "&#39;": "'",
          "&#8217;": "'",
          "&#8211;": "-",
        })[entity] ?? " ",
    )
    .replace(/\s+/g, " ")
    .trim();
}

// Never render publisher markup or load tracking images. Only keep a short keyword window.
export function parseFeed(xml: string, source: Publisher): Story[] {
  if (!xml || xml.length > 3000000 || /<!DOCTYPE|<!ENTITY/i.test(xml))
    throw Error("Invalid feed");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw Error("Unreadable feed");
  const results: Story[] = [];
  const urls = new Set<string>();
  for (const item of doc.querySelectorAll("item")) {
    const field = (name: string) =>
      item.querySelector(name)?.textContent?.trim() ?? "";
    const title = plain(field("title")).slice(0, 300);
    if (!title || !field("link")) continue;
    let link: URL;
    try {
      link = new URL(field("link"));
    } catch {
      continue;
    }
    if (
      link.protocol !== "https:" ||
      link.username ||
      link.password ||
      link.port ||
      !(
        link.hostname === source.domain ||
        link.hostname.endsWith("." + source.domain)
      )
    )
      continue;
    link.hash = "";
    for (const key of [...link.searchParams.keys()])
      if (/^utm_|^(fbclid|gclid)$/i.test(key)) link.searchParams.delete(key);
    if (link.href.length > 1200 || urls.has(link.href)) continue;
    urls.add(link.href);
    const tags = Array.from(
      item.querySelectorAll("category"),
      (el) => el.textContent,
    ).join(" ");
    const keywords = normalize(
      tags.slice(0, 300) +
        " " +
        plain(field("description").slice(0, 2000)).slice(0, 350),
    );
    results.push({
      title,
      url: link.href,
      date: Date.parse(field("pubDate")) || 0,
      source: source.name,
      keywords,
    });
    if (results.length === 35) break;
  }
  if (!results.length) throw Error("No stories found");
  return results;
}

export async function loadFeed(
  source: Publisher,
  signal: AbortSignal,
): Promise<Feed> {
  const response = await fetch(source.url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    signal,
  });
  if (!response.ok || Number(response.headers.get("Content-Length")) > 3000000)
    throw Error("Feed unavailable");
  return {
    updated: Date.now(),
    stories: parseFeed(await response.text(), source),
  };
}

const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const aliases: Record<string, string[]> = {
  rpg: ["role playing", "jrpg", "rpgs", "crpg", "arpg", "jrpgs", "action rpg"],
  "role playing": ["rpg", "jrpg", "rpgs", "crpg", "arpg"],
  action: ["action adventure", "hack and slash", "beat em up", "soulslike"],
  adventure: ["point and click", "narrative adventure", "action adventure"],
  strategy: [
    "tactical",
    "tactics",
    "rts",
    "turn based",
    "4x",
    "grand strategy",
    "tower defense",
  ],
  simulation: ["sim", "simulator", "sims", "city builder", "management sim"],
  shooter: ["fps", "first person shooter", "third person shooter", "shooters"],
  fps: ["first person shooter", "shooter"],
  "massively multiplayer": ["mmo", "mmorpg", "mmos"],
  racing: ["racer", "motorsport", "driving sim"],
  indie: ["indies", "independent game"],
  horror: ["survival horror", "horror games"],
  platformer: ["platformers", "platforming", "metroidvania"],
  puzzle: ["puzzles", "puzzler"],
  sports: ["football", "soccer", "basketball", "baseball"],
};

export function interests(rows: ClaimRecord[], catalog: Catalog) {
  const counts = new Map<string, { name: string; count: number }>();
  const titles = new Map<string, string[]>();
  for (const row of rows) {
    const title = normalize(row.title);
    if (title.length >= 5 && !title.startsWith("steam app ")) {
      const word = title.split(" ")[0];
      const group = titles.get(word) ?? [];
      group.push(title);
      titles.set(word, group);
    }
    for (const genre of new Set(details(row, catalog).genres)) {
      const key = normalize(genre);
      if (!key) continue;
      const old = counts.get(key);
      counts.set(key, {
        name: old?.name ?? genre,
        count: (old?.count ?? 0) + 1,
      });
    }
  }
  const genres = Array.from(counts, ([key, d]) => ({
    ...d,
    terms: [key, ...(Object.hasOwn(aliases, key) ? aliases[key] : [])],
  })).sort((a, b) => b.count - a.count);
  return { genres, titles };
}

export function rankStories(
  stories: Story[],
  profile: ReturnType<typeof interests>,
  now: number,
) {
  const seen = new Set<string>();
  return [...stories]
    .sort((a, b) => b.date - a.date)
    .flatMap((story) => {
      const headline = normalize(story.title);
      if (!headline || seen.has(headline)) return [];
      seen.add(headline);
      const title = " " + headline + " ";
      const text = title + story.keywords + " ";
      const owned = headline
        .split(" ")
        .some((word) =>
          profile.titles
            .get(word)
            ?.some((game) => title.includes(" " + game + " ")),
        );
      const matches = profile.genres.filter((g) =>
        g.terms.some((term) => text.includes(" " + term + " ")),
      );
      const age = Math.max(0, now - story.date) / 86400000;
      const score =
        (owned ? 10 : 0) +
        matches
          .slice(0, 3)
          .reduce(
            (sum, g) => sum + 1 + (3 * g.count) / profile.genres[0].count,
            0,
          ) +
        3 / (1 + age);
      return [{ ...story, owned, matches: matches.map((g) => g.name), score }];
    })
    .sort((a, b) => b.score - a.score || b.date - a.date);
}
