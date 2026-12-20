import {t} from "@/entrypoints/utils/i18n.ts";
import {openProblemReport} from "@/entrypoints/utils/problemReport.ts";

function Footer() {
    return (
        <footer className="app-footer">
            <a href="https://github.com/ryanisnotadev86/Free-Games-V2/tree/codex/library-sync" target="_blank" rel="noopener noreferrer">GitHub</a>
            <button type="button" className="link-button" onClick={() => void openProblemReport()}>
                {t("reportProblemFooter")}
            </button>
            <a href="/setup.html#credits" target="_blank" rel="noopener noreferrer">Credits</a>
        </footer>
    );
}

export default Footer;
