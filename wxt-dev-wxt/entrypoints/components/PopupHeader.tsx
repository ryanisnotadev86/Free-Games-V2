import {useStorageValue} from "@/entrypoints/hooks/useStorage.ts";
import {claimedCountLabel, runStatusLabel} from "@/entrypoints/utils/popupText.ts";
import {isListOnly, LIST_ONLY_KEY} from "@/entrypoints/utils/listOnly.ts";
import {CLAIM_PROGRESS_KEY, readClaimProgress} from "@/entrypoints/utils/claimProgress.ts";


interface PopupHeaderProps {
    // False until the first storage read is back, so the popup doesn't open on "0 games claimed".
    isReady: boolean;
    onOpenClaimed: () => void;
}

function PopupHeader({isReady, onOpenClaimed}: PopupHeaderProps) {
    // Live: claim tabs count up while the popup is open.
    const counter = useStorageValue<number>("counter") ?? 0;
    // Shared with background.ts: also true during an alarm-triggered run.
    const isClaiming = useStorageValue<boolean>("isClaiming") === true;
    // A list-only run claims nothing: "Checking…", as its button says.
    const listOnly = isListOnly(useStorageValue<boolean>(LIST_ONLY_KEY));
    const progress = readClaimProgress(useStorageValue<unknown>(CLAIM_PROGRESS_KEY));

    return (
        <header className="app-header">
            <img className="app-logo" src="/icon/48.png" alt=""/>
            <div className="app-title">
                <h1>Free Games V2</h1>
                <p>
                    {isReady && (
                        <button type="button" className="header-claimed" onClick={onOpenClaimed}>{claimedCountLabel(counter)}</button>
                    )}
                    {isClaiming && <span className="app-claiming">{runStatusLabel(listOnly, progress)}</span>}
                </p>
            </div>
            <a href="/setup.html" target="_blank" rel="noopener">Guide</a>
        </header>
    );
}

export default PopupHeader;
