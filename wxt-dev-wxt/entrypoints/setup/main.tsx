import { createRoot } from "react-dom/client";
import { Gamepad2 } from "lucide-react";
import { Landscape } from "../dashboard/Landscape";
import "../dashboard/style.css";
const repo = "https://github.com/ryanisnotadev86/Free-Games-V2";
const params = new URLSearchParams(location.search);
const diagnostics = params.get("diagnostics");
function Setup() {
  return (
    <main className="wrap guide">
      <div className="hero" id="setup">
        <Landscape />
        <div className="intro">
          <strong className="eyebrow">
            <Gamepad2 /> GITHUB BUILD
          </strong>
          <h1>Free Games V2</h1>
          <div className="actions">
            <a className="primary" href="/dashboard.html">
              Open dashboard
            </a>
            <a href="/whats-new.html">What’s new</a>
            <a href="#credits">About this build</a>
          </div>
        </div>
      </div>
      {params.has("template") && (
        <section>
          <h2>Local diagnostics</h2>
          <p>
            Nothing has been submitted. Review the details before sharing them.
          </p>
          {diagnostics ? (
            <textarea aria-label="Diagnostics" readOnly value={diagnostics} />
          ) : (
            <p>
              If your browser allowed clipboard access, paste the copied report
              into a private note for review.
            </p>
          )}
        </section>
      )}
      <section>
        <h2>1. Choose how to claim</h2>
        <p>
          Disable other auto-claim extensions first. A new installation
          schedules its first claim after 30 minutes. For a read-only start,
          turn on List only in <a href="/dashboard.html#settings">Settings</a>{" "}
          before that check.
        </p>
        <h2>2. Connect your stores</h2>
        <p>
          Sign in to{" "}
          <a
            href="https://store.steampowered.com/login/"
            target="_blank"
            rel="noreferrer"
          >
            Steam
          </a>{" "}
          and{" "}
          <a
            href="https://store.epicgames.com/"
            target="_blank"
            rel="noreferrer"
          >
            Epic Games
          </a>{" "}
          in this browser. Open <a href="/dashboard.html#library">Library</a>{" "}
          and choose a sync button. Allow the requested store access to read
          your account data.
        </p>
        <h2>3. Explore your collection</h2>
        <p>
          Review purchased, free and unknown entries in Library. Open{" "}
          <a href="/dashboard.html#reports">Reports</a> to see value, genres and
          claim timings. Choose favorite sites in{" "}
          <a href="/dashboard.html#news">News</a> for personalized headlines.
          Pin the toolbar icon for quick access.
        </p>
      </section>
      <section id="privacy">
        <h2>About your data</h2>
        <p>
          Store checks and library sync contact the stores directly. Your
          library, settings and reports stay in this browser profile. Steam
          catalog lookups send app IDs to Steam. News requests only the feeds
          you select. IGN uses FeedBurner. Your game titles and genre
          preferences stay local. Removing the extension deletes local extension
          data.
        </p>
      </section>
      <section id="credits">
        <h2>Credits and source</h2>
        <p>
          Free Games V2 is an independent GitHub build based on{" "}
          <a href="https://github.com/spin311/epic-free-games-claim">
            Free Game Claimer by spin311 and contributors
          </a>
          . Modified December 20, 2026 by the Free Games V2 project. Distributed
          under GPL-3.0 without warranty.
        </p>
        <p>
          <a href={repo}>Source and installation guide</a> ·{" "}
          <a href="/LICENSE" download>
            Download license
          </a>
        </p>
      </section>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Setup />);
if (location.hash)
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
