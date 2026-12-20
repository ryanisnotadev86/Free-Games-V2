# Free Games V2 dashboard

Modified December 20, 2026. This fork adds an English dashboard to Free Game Claimer. Open the popup and choose **Open dashboard**. The same background worker, permissions, list-only mode and store rules apply. Disable the original before using automatic claims in the fork.

![Overview with synthetic data and fallback artwork](dashboard-preview.png)

The screenshots use synthetic local records with networking disabled. [Mobile preview](dashboard-mobile.png).

- Confirmed claims uses this installation’s counter. It cannot import the original extension’s storage.
- Library includes up to 2,000 recorded games, including previously owned offers detected by the stores. Dates indicate when the extension recorded each entry. CSV export includes the entire filtered selection.
- Reports shows library additions by local calendar day and up to 100 local timing samples. See [performance notes](../PERFORMANCE.md).
- Settings embeds the existing extension controls. Check now is list-only. Claim now starts a real run on enabled stores.

## Collection insights

![Overview with sample collection data](collection-preview.png)

On Overview or Reports, choose **Fetch Steam details** to request public list prices and genres for up to 20 recorded Steam app IDs at a time. The requests omit credentials. The dashboard stores results locally. Epic giveaway records capture original prices when the feed supplies a positive amount, currency and precision. Use **Library → Edit** for missing values, genres and games you previously got free.

Collection value sums known list prices by currency for each recorded copy. Estimated savings uses the subset with an explicit free claim or manual confirmation. Neither figure includes subscription costs or implies that you would have paid retail. Earlier records lack free-claim provenance. Genre percentages use games with at least one tag as the denominator and may add up to more than 100%.
