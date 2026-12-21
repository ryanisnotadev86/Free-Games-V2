import {BuildInfo} from "../components/BuildInfo";
import {t} from "@/entrypoints/utils/i18n.ts";
import {openProblemReport} from "@/entrypoints/utils/problemReport.ts";

function Footer() {
    return (
        <footer className="app-footer">
            <a href="https://github.com/ryanisnotadev86/Free-Games-V2" target="_blank" rel="noopener noreferrer">GitHub</a>
            <button type="button" className="link-button" onClick={() => void openProblemReport()}>
                {t("reportProblemFooter")}
            </button>
            <a href="/setup.html#credits" target="_blank" rel="noopener noreferrer">Credits</a>
            <BuildInfo />
        </footer>
    );
}

export default Footer;
