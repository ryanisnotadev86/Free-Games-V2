# Free Games V2 dashboard

Modified December 20, 2026. This fork adds an English dashboard to Free Game Claimer. Open the popup and choose **Open dashboard**. The same background worker, permissions, list-only mode and store rules apply. Disable the original before using automatic claims in the fork.

![Overview with synthetic data and fallback artwork](dashboard-preview.png)

The screenshots use synthetic local records with networking disabled. [Mobile preview](dashboard-mobile.png).

- Confirmed claims uses this installation’s counter. It cannot import the original extension’s storage.
- Library includes up to 2,000 recorded games, including previously owned offers detected by the stores. Dates indicate when the extension recorded each entry. CSV export includes the entire filtered selection.
- Reports shows library additions by local calendar day and up to 100 local timing samples. See [performance notes](../PERFORMANCE.md).
- Settings embeds the existing extension controls. Check now is list-only. Claim now starts a real run on enabled stores.
