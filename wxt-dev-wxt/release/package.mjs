import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import AdmZip from "adm-zip";
import assert from "node:assert/strict";

const repo = "ryanisnotadev86/Free-Games-V2";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const npm = (...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    stdio: "inherit",
    env: { ...process.env, FG_RELEASE: "1" },
  });
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const { version } = json("package.json");
const release = json("releases.json")[0];
const tag = "v" + version,
  sha = git("rev-parse", "HEAD");
const publish = process.argv.includes("--publish");
assert.equal(release.version, version);
assert.equal(json("package-lock.json").packages[""].version, version);
assert.equal(
  git("status", "--porcelain"),
  "",
  "Commit changes before packaging.",
);
if (publish) {
  assert.equal(git("branch", "--show-current"), "main");
  assert.equal(
    git(
      "ls-remote",
      "https://github.com/" + repo + ".git",
      "refs/heads/main",
    ).split(/\s/)[0],
    sha,
    "Push main before publishing.",
  );
  assert.equal(
    git("ls-remote", "https://github.com/" + repo + ".git", "refs/tags/" + tag),
    "",
    "Tag already exists.",
  );
  npm("run", "compile");
  npm("test", "--", "--maxWorkers=6");
}
const out = "dist/releases/" + tag;
mkdirSync(out, { recursive: true });
const assets = [],
  hashes = [];
for (const [name, folder, mv] of [
  ["chrome", "chrome-mv3", 3],
  ["firefox", "firefox-mv2", 2],
]) {
  npm("run", name === "chrome" ? "build" : "build:firefox");
  const file = "free-games-v2-" + version + "-" + name + ".zip";
  const zip = new AdmZip();
  zip.addLocalFolder("dist/" + folder);
  const path = out + "/" + file;
  zip.writeZip(path);
  const check = new AdmZip(path);
  assert.ok(check.test());
  const manifest = JSON.parse(check.readAsText("manifest.json"));
  assert.equal(manifest.version, version);
  assert.equal(manifest.manifest_version, mv);
  for (const page of ["popup", "dashboard", "setup", "whats-new"])
    assert.ok(check.getEntry(page + ".html"));
  assert.ok(check.readAsText("LICENSE").includes("GNU GENERAL PUBLIC LICENSE"));
  assert.ok(
    check
      .getEntries()
      .some(
        (entry) =>
          entry.entryName.endsWith(".js") &&
          check.readAsText(entry).includes(sha.slice(0, 8)),
      ),
    "Missing build ID",
  );
  hashes.push(
    createHash("sha256").update(readFileSync(path)).digest("hex") + "  " + file,
  );
  assets.push(path);
}
writeFileSync(out + "/SHA256SUMS.txt", hashes.join("\n") + "\n");
console.log(hashes.join("\n"));
if (publish) {
  assert.equal(git("rev-parse", "HEAD"), sha);
  assert.equal(git("status", "--porcelain"), "");
  const notes = [
    ...release.changes.map((line) => "- " + line),
    "",
    "**Chrome and Edge** — Extract the Chrome ZIP and choose Load unpacked in Developer mode.",
    "**Firefox** — Extract the Firefox ZIP and load manifest.json as a temporary add-on via about:debugging. This package is unsigned.",
    "",
    "For an existing unpacked install, update the same folder and reload the extension to keep its local data.",
    "",
    "[Installation guide](https://github.com/" +
      repo +
      "/blob/" +
      tag +
      "/docs/install.md) · [Source](https://github.com/" +
      repo +
      "/tree/" +
      tag +
      ") · GPL-3.0",
  ].join("\n");
  execFileSync(
    "gh",
    [
      "release",
      "create",
      tag,
      ...assets,
      out + "/SHA256SUMS.txt",
      "--repo",
      repo,
      "--target",
      sha,
      "--title",
      "Free Games V2 " + tag,
      "--notes-file",
      "-",
    ],
    { input: notes, stdio: ["pipe", "inherit", "inherit"] },
  );
}
