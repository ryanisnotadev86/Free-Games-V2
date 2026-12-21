# Releasing Free Games V2

The GitHub build ships Chrome/Edge and unsigned Firefox ZIPs. It has its own browser identity and is independent of upstream store listings. Run the commands below in wxt-dev-wxt with Node 22.12+, npm and Git. Publication also needs GitHub CLI authenticated with release access.

## Prepare

1. Run `npm ci` and make sure your changes are ready for release.
2. Run `npm run release:prepare -- patch "Fix the issue" "Describe another change"`. Use minor for features or major for breaking changes. This increments the package and lockfile versions and prepends a dated entry to releases.json. Review the files and commit them together. Release notes appear in the extension and on GitHub.
3. Run `npm run compile`, `npm test` and `npm run release:package`. Test both builds. Preserve stored settings and keep new host access optional. Verify actual checkout changes with a signed-in test account when available. The upstream pull request release gate requests its own live-claim evidence for version changes. Never report a simulated claim as live.
4. Merge the reviewed changes into main and push to the fork.

## Publish

Run `npm run release:publish` on clean main. It verifies that the fork’s remote main matches HEAD and the version tag is unused, runs the compiler and unit tests, builds both packages, then creates a GitHub release and tag at that commit. The browser ZIPs and SHA256SUMS.txt are also available under dist/releases/vVERSION. Verify the published assets before announcing the release. This command does not publish to browser stores.

Local builds show Dev and a short commit ID, with a UTC timestamp for uncommitted edits. Builds without Git show a Local timestamp. Packaged builds show Release and the tagged commit ID. The browser version changes only when preparing a new release. Unpacked builds require a manual update and reload.

## Upstream testing tools

The inherited release-check and live-claim tools target the original browser store packages and real accounts. The upstream Firefox ID differs from the fork’s ID. Store migration tests do not represent an upgrade path between these independent extensions.
