# Install Free Games V2

1. Download the [latest release](https://github.com/ryanisnotadev86/Free-Games-V2/releases/latest). Extract the browser ZIP into a permanent directory. The GitHub source archive requires a [local build](../README.md#build-from-source).
2. Disable the original Free Game Claimer in your browser to avoid duplicate claims. The extension stores are separate.
3. Open chrome://extensions or edge://extensions and enable Developer mode. Choose **Load unpacked** and select the extracted directory containing manifest.json (dist/chrome-mv3 for a source build). For Firefox select **This Firefox → Load Temporary Add-on** at about:debugging and select manifest.json in the extracted Firefox directory (dist/firefox-mv2 for a source build). Temporary add-ons must be reloaded after restart.
4. Pin **Free Games V2**. On the local setup page, open **Settings** and choose **List only** before the first automatic claim if desired. Sign in to the stores directly.
5. Select **Open dashboard → Library**. To update an unpacked build, replace the extracted files in the same directory and click Reload on its extension card. Keep the same browser profile and path to retain local data. The popup and dashboard footer display the installed version and build ID. Select either to read **What’s new**. Reloading alone does not download new code.

![Local setup page](setup-preview.png)

## Sync

![Library with synthetic sample data](library-preview.png)

- **Sync Steam** requests Steam API access for public catalog lookups. The extension reads your owned app IDs, licenses and purchase history at the Steam store. Catalog lookups send app IDs to Steam. Complimentary licenses and single-item positive purchases are matched by exact normalized title. Non-game app types are skipped and unresolved IDs are flagged.
- **Sync Epic orders** requests access to accounts.epicgames.com to read order pages. Zero-total purchases count as free. Positive single-item orders count as purchased. Mixed paid carts are ambiguous. Order data is not a current entitlement list.
- **Import Epic library** accepts a local file produced by [Legendary](https://github.com/legendary-gl/legendary) using `legendary list-games --json > epic.json` in a UTF-8 shell. Use the same account as Epic orders. Only import the game list, never an authentication file. The file replaces the Epic order list for ownership and matches orders by normalized title. Re-export and reimport after changes.
- Each source replaces its prior snapshot. Use a single account per store in a browser profile. Local giveaway records remain alongside synced entries. Dates indicate first observation in this installation. Unknown covers unverified origins, such as retail keys and gifts. Use **Edit** for corrections. List prices are estimates, independent of paid or free classification.

## Privacy

Synchronization is initiated manually. Store lookups go directly to each store. Optional News feeds contact selected publishers or FeedBurner for IGN, without cookies or collection details. The extension saves selected game fields, acquisition labels and sync timestamps in local browser storage. It does not save payment details, raw orders or session credentials. Diagnostics are local. Removing the extension clears its local data. The GitHub build has no external uninstall redirect.

[Source and credits](../README.md#credits)

## Epic sign-in troubleshooting

If Epic rejects the dashboard request with a 401, open [Epic transactions](https://accounts.epicgames.com/account/transactions/purchases) in the same browser window. Sign in and wait for your orders to appear. Leave that page open and choose **Retry Epic sync** in Library. The extension can then request the order pages from that tab. If sign-in expires during pagination, retry from the beginning. Failed syncs keep your saved snapshot.

## Free claim safeguards

Epic automation requires the recognized English free-game summary, a zero item price with currency, and a single Add to library action. It rechecks before clicking. Unrecognized translations, missing prices, conflicting totals or signs of wallet spending can cause a skip. Steam submits only matching package IDs to its free-license endpoint and blocks redirects. A redirect may require checking ownership manually.

Store pages and prices can change. These checks cannot guarantee the final server-side result. Disable automatic claiming if you want to review every transaction yourself.
