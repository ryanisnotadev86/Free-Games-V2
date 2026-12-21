# Free Games V2

An independent browser extension for finding giveaways and tracking your Steam and Epic Games collection. This GitHub build includes a full-page dashboard, library sync, collection estimates and local performance reports.

[Installation guide](docs/install.md) · [Dashboard guide](docs/dashboard.md) · [Performance measurements](PERFORMANCE.md) · [License](LICENSE)

![Free Games V2 dashboard with sample data](docs/collection-preview.png)

## Get started

[Download the latest GitHub release](https://github.com/ryanisnotadev86/Free-Games-V2/releases/latest). Choose the Chrome ZIP for Chrome or Edge, or the unsigned Firefox ZIP for temporary installation. Extract the ZIP and follow the [installation guide](docs/install.md). The version and build ID in the popup and dashboard footer open **What’s new**.

### Build from source

Use Node.js 22.12+ and npm. [Release process](RELEASING.md).

~~~sh
git clone https://github.com/ryanisnotadev86/Free-Games-V2.git
cd Free-Games-V2/wxt-dev-wxt
npm ci
npm run build
~~~

In Chrome or Edge, enable Developer mode under Extensions and choose **Load unpacked**. Select the **dist/chrome-mv3** directory. For Firefox, run **npm run build:firefox** and temporarily load **dist/firefox-mv2/manifest.json** through about:debugging.

Disable other claimers before enabling this build. The first automatic check is scheduled 30 minutes after installation. Choose **List only** for browsing without automatic claims. Click **Open dashboard** in the popup.

## Personalized news

Open **News** in the dashboard and star a publisher to approve its feed. **For you** ranks stories by game title matches, library genres and freshness. Choose **Latest** for chronological order. [News setup and privacy](docs/dashboard.md#personalized-news).

## Library coverage

Use **Library** to sync Steam or Epic from your signed-in browser. Sync is user-initiated and separate from giveaway checks. Steam resolves owned app IDs in batches. Epic sync uses order history, which can contain extras and omit redeemed games. A Legendary library JSON import can supply the launcher's game list. See the [guide](docs/install.md) for coverage and privacy details.

## Development

From wxt-dev-wxt, run **npm run compile** and **npm test**. Both browser builds include the GPL license. No Chrome Web Store or Firefox Add-ons listing is affiliated with this fork.

## Credits

Based on [Free Game Claimer](https://github.com/spin311/epic-free-games-claim) by spin311 and contributors. Modified December 20, 2026 by the Free Games V2 project. Changes include independent branding, onboarding, store discovery, claim timing, dashboards and library sync. Distributed under [GNU GPL version 3](LICENSE) without warranty. This project is independent of the upstream developers and game stores.
