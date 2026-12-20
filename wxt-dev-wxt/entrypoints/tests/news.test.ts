import { describe, it, expect, vi, afterEach } from "vitest";
import {
  parseFeed,
  rankStories,
  interests,
  loadFeed,
  type Story,
} from "../dashboard/news";
import { publishers, feedOrigin } from "../dashboard/publishers";
import { Platforms } from "../enums/platforms";

const ign = publishers[0];
const now = Date.parse("2026-12-20T12:00:00Z");
function story(title: string, age = 0, keywords = ""): Story {
  return {
    title,
    source: "IGN",
    date: now - age * 86400000,
    keywords,
    url: "https://www.ign.com/articles/" + encodeURIComponent(title),
  };
}
const row = {
  title: "Signal Ridge",
  platform: Platforms.Steam,
  claimedAt: new Date(now).toISOString(),
  libraryId: "one",
};
const profile = interests(
  [row, { ...row, title: "Other Game", libraryId: "two" }],
  { one: { genres: ["RPG", "Strategy"] }, two: { genres: ["RPG"] } },
);
const item = (link: string) =>
  "<item><title>News &amp; updates</title><link>" +
  link +
  "</link><category>Strategy</category><description>&lt;p&gt;New campaign&lt;/p&gt;</description><pubDate>Sun, 20 Dec 2026 12:00:00 GMT</pubDate></item>";
const xml = (items: string) =>
  '<rss version="2.0"><channel>' + items + "</channel></rss>";

describe("News", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("reads RSS text and removes tracking and duplicates", () => {
    const stories = parseFeed(
      xml(
        item("https://www.ign.com/a?utm_medium=rss") +
          item("https://www.ign.com/a"),
      ),
      ign,
    );
    expect(stories).toEqual([
      {
        title: "News & updates",
        url: "https://www.ign.com/a",
        date: now,
        source: "IGN",
        keywords: "strategy new campaign",
      },
    ]);
  });
  it("rejects external hosts, credentials, unsafe protocols and entity declarations", () => {
    for (const url of [
      "https://ign.com.evil.example/a",
      "javascript:alert(1)",
      "http://ign.com",
      "https://user@ign.com/",
    ])
      expect(() => parseFeed(xml(item(url)), ign)).toThrow();
    expect(() =>
      parseFeed("<!DOCTYPE rss>" + xml(item("https://ign.com/")), ign),
    ).toThrow();
  });
  it("keeps catalog requests separate from publisher requests", async () => {
    const request = vi.fn(
      async () => new Response(xml(item("https://www.ign.com/a"))),
    );
    vi.stubGlobal("fetch", request);
    await loadFeed(ign, new AbortController().signal);
    expect(request).toHaveBeenCalledWith(
      ign.url,
      expect.objectContaining({
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
      }),
    );
    expect(new Set(publishers.map(feedOrigin)).size).toBe(9);
  });
  it("ranks title matches and more common collection genres above unrelated news", () => {
    const ranked = rankStories(
      [
        story("Latest trailer"),
        story("New tactical series"),
        story("JRPG reveal"),
        story("Signal Ridge update", 2),
      ],
      profile,
      now,
    );
    expect(ranked.map((s) => s.title)).toEqual([
      "Signal Ridge update",
      "JRPG reveal",
      "New tactical series",
      "Latest trailer",
    ]);
    expect(ranked[0].owned).toBe(true);
    expect(ranked[1].matches).toEqual(["RPG"]);
  });
  it("matches categories on word boundaries and handles missing genre data", () => {
    expect(
      rankStories([story("Attraction", 0, "turn based")], profile, now)[0]
        .matches,
    ).toEqual(["Strategy"]);
    const empty = interests([], {});
    expect(
      rankStories(
        [story("Older", 2), story("NEW"), story("New!", 1)],
        empty,
        now,
      ).map((s) => s.title),
    ).toEqual(["NEW", "Older"]);
  });
});
