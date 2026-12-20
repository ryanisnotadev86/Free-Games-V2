import './App.css';
import {useEffect} from "react";
import {markBadgeSeen} from "@/entrypoints/utils/runResult.ts";
import {useStorage} from "@/entrypoints/hooks/useStorage.ts";
import GamesList from "@/entrypoints/components/GamesList.tsx";
import {ActiveTabs} from "@/entrypoints/enums/activeTabs.ts";
import Settings from "@/entrypoints/components/Settings.tsx";
import ClaimedList from "@/entrypoints/components/ClaimedList.tsx";
import Footer from "@/entrypoints/components/Footer.tsx";
import PopupHeader from "@/entrypoints/components/PopupHeader.tsx";
import WelcomeCard from "@/entrypoints/components/WelcomeCard.tsx";
import SignInNotice from "@/entrypoints/components/SignInNotice.tsx";
import {useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {WELCOME_PENDING_KEY} from "@/entrypoints/utils/welcome.ts";
import {useCurrentGames} from "@/entrypoints/hooks/useCurrentGames.ts";
import {useNewGames} from "@/entrypoints/hooks/useNewGames.ts";
import {usePreloadImages} from "@/entrypoints/hooks/usePreloadImages.ts";
import {cardImageUrl} from "@/entrypoints/utils/cardImage.ts";
import {t, tPlural} from "@/entrypoints/utils/i18n.ts";

function App() {
    const [activeTab, setActiveTab] = useStorage<ActiveTabs>("activeTab", ActiveTabs.MAIN);
    const welcome = useStorageValue<boolean>(WELCOME_PENDING_KEY);
    // Read here for both tabs: what's new is decided once, as the popup opens.
    const freeGames = useCurrentGames();
    const newGames = useNewGames(freeGames);
    usePreloadImages(freeGames.map((game) => cardImageUrl(game.img)));
    // On the Settings tab, how many games wait on the other one.
    const tabNewCount = activeTab === ActiveTabs.MAIN ? newGames.count : 0;

    // In an effect, not the render body, so a throw can't take the whole popup down.
    useEffect(() => {
        markBadgeSeen().catch((e: unknown) => console.error("Clearing the badge failed:", e));
    }, []);

    // Picks up sign-ins GOG, IndieGala and Prime Gaming can't report from their
    // own pages. Nothing listens during tests or an extension reload.
    useEffect(() => {
        browser.runtime.sendMessage({target: "background", action: "recheckLogins"}).catch(() => {});
    }, []);

    return (
        <div className="App">
            <PopupHeader isReady={welcome !== null}
                         onOpenClaimed={() => setActiveTab(ActiveTabs.CLAIMED)}/>
            {welcome && <WelcomeCard/>}
            <a className="dashboard-link" href="/dashboard.html" target="_blank" rel="noopener">Open dashboard <span aria-hidden="true">&#8599;</span></a>
            <SignInNotice/>
            <nav className="tabs" aria-label={t("tabsLabel")}>
                <button type="button" onClick={() => setActiveTab(ActiveTabs.MAIN)}
                        className={activeTab === ActiveTabs.MAIN ? 'active' : ''}
                        aria-current={activeTab === ActiveTabs.MAIN ? 'page' : undefined}>{t("settingsTab")}
                </button>
                <button type="button" onClick={() => setActiveTab(ActiveTabs.FREE_GAMES)}
                        className={activeTab === ActiveTabs.FREE_GAMES ? 'active' : ''}
                        aria-current={activeTab === ActiveTabs.FREE_GAMES ? 'page' : undefined}
                        aria-label={tabNewCount > 0 ? `${t("freeGamesTab")}, ${tPlural("newGamesCount", tabNewCount)}` : undefined}>
                    {t("freeGamesTab")}
                    {tabNewCount > 0 && <span className="tab-count">{tabNewCount}</span>}
                </button>
                <button type="button" onClick={() => setActiveTab(ActiveTabs.CLAIMED)}
                        className={activeTab === ActiveTabs.CLAIMED ? 'active' : ''}
                        aria-current={activeTab === ActiveTabs.CLAIMED ? 'page' : undefined}>{t("claimedTab")}
                </button>
            </nav>
            {activeTab === ActiveTabs.MAIN && <Settings newGamesCount={newGames.count}/>}
            {activeTab === ActiveTabs.FREE_GAMES && <GamesList freeGames={freeGames} newGames={newGames}/>}
            {activeTab === ActiveTabs.CLAIMED && <ClaimedList/>}
            <Footer/>
        </div>
    );
}

export default App;
