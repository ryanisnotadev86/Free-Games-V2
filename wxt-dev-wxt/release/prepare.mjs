import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const [kind, ...notes] = process.argv.slice(2);
const changes = notes.map((s) => s.trim()).filter(Boolean);
const index = ["major", "minor", "patch"].indexOf(kind);
if (index < 0 || !changes.length)
  throw Error(
    'Usage: npm run release:prepare -- patch "Change one" "Change two"',
  );
const history = JSON.parse(readFileSync("releases.json", "utf8"));
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
if (history[0].version !== pkg.version)
  throw Error("Release history and package versions differ.");
const version = pkg.version
  .split(".")
  .map((n, i) => (i > index ? 0 : Number(n) + (i === index ? 1 : 0)))
  .join(".");
if (version.split(".").some((n) => !Number.isInteger(+n) || +n > 65535))
  throw Error("Invalid extension version.");
if (
  execFileSync("git", ["tag", "--list", "v" + version], {
    encoding: "utf8",
  }).trim()
)
  throw Error("Tag already exists.");
execFileSync(
  process.execPath,
  [
    process.env.npm_execpath,
    "version",
    version,
    "--no-git-tag-version",
    "--ignore-scripts",
  ],
  { stdio: "inherit" },
);
history.unshift({
  version,
  date: new Date().toISOString().slice(0, 10),
  changes,
});
writeFileSync("releases.json", JSON.stringify(history, null, 2) + "\n");
console.log(
  "Review and commit package.json, package-lock.json and releases.json together.",
);
