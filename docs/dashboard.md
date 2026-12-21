# Free Games V2 dashboard

Modified December 20, 2026. This fork adds an English dashboard to Free Game Claimer. Open the popup and choose **Open dashboard**. The same background worker, list-only mode and store rules apply. Library sync asks for optional store access. Disable the original before using automatic claims in the fork.

![Overview with synthetic data and fallback artwork](dashboard-preview.png)

The screenshots use synthetic local records with networking disabled. [Mobile preview](dashboard-mobile.png).

- Confirmed claims uses this installation’s counter. It cannot import the original extension’s storage.
- Library combines [synced store snapshots](install.md#sync) with up to 2,000 local giveaway records. Store snapshots have no 2,000-game cap. Dates indicate when the extension recorded each entry. CSV export includes the entire filtered selection.
- Reports shows library additions by local calendar day and up to 100 local timing samples. See [performance notes](../PERFORMANCE.md).
- Settings embeds the existing extension controls. Check now is list-only. Claim now starts a real run on enabled stores.

## Collection insights

![Overview with sample collection data](collection-preview.png)

On Overview or Reports, choose **Sync all Steam prices** to request public list prices and genres for all eligible Steam games. Keep the dashboard tab open. Pause and restart to pick up remaining games. Partial results are cached for 24 hours. Existing values are preserved. The requests omit credentials. The dashboard stores results locally. Epic giveaway records capture original prices when the feed supplies a positive amount, currency and precision. Use **Library → Edit** for missing values, genres and games you previously got free.

Collection value sums known list prices by currency for each recorded copy. Estimated savings uses the Free subset from claims, store evidence and manual corrections. Neither figure includes subscription costs or implies that you would have paid retail. Earlier records lack free-claim provenance. Genre percentages use games with at least one tag as the denominator and may add up to more than 100%.

## Personalized news

![News with fictional example headlines](news-preview.png)

Preview uses fictional headlines and sample preferences.

Select **News** and star any of IGN, PC Gamer, GameSpot, Rock Paper Shotgun, Eurogamer, PCGamesN, Destructoid, Gematsu or Nintendo Life. No sources are enabled by default. Each source requests optional permission for its feed host. IGN uses FeedBurner. Unstar a source to remove its cached stories and revoke its feed permission.

**For you** favors matches on game names in headlines, frequent genres in your collection, and recent stories. This is keyword matching, so a series name or a similar title can also match. **Latest** orders stories by publication date. Filter by site or genre, or open a headline to read the full article on the publisher's site. The Overview shows three recommendations.

To improve personalization, update genres via **Library → Edit** or **Sync all Steam prices** on Overview. Without genre data the feed still uses game names and recency.

The dashboard fetches RSS without credentials, stores up to 35 stories per source locally and checks for updates every 30 minutes while Overview or News is visible. Refresh checks immediately. A failed feed keeps its last successful results. No library data or genre selections are sent to feed providers.
