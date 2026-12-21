import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import { Landscape } from "../dashboard/Landscape";
import releases from "../../releases.json";
import "../dashboard/style.css";

function History() {
  const version = browser.runtime.getManifest().version;
  return (
    <main className="wrap guide">
      <div className="hero">
        <Landscape />
        <div className="intro">
          <strong className="eyebrow">FREE GAMES V2</strong>
          <h1>What’s new</h1>
          <div className="actions">
            <a className="primary" href="/dashboard.html">
              Open dashboard
            </a>
            <span>
              Installed v{version} · {import.meta.env.VITE_FG_BUILD}
            </span>
          </div>
        </div>
      </div>
      {releases.map((r) => (
        <section key={r.version}>
          <div className="line">
            <h2>
              {r.baseline ? "Upstream baseline" : "Free Games V2"} · {r.version}
            </h2>
            <time dateTime={r.date}>{r.date}</time>
          </div>
          <ul>
            {r.changes.map((change) => (
              <li key={change}>{change}</li>
            ))}
          </ul>
          {!r.baseline && (
            <a
              href={
                "https://github.com/ryanisnotadev86/Free-Games-V2/releases/tag/v" +
                r.version
              }
              target="_blank"
              rel="noreferrer"
            >
              Release and downloads ↗
            </a>
          )}
        </section>
      ))}
      <a href="/setup.html#credits">Setup and credits</a>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<History />);
