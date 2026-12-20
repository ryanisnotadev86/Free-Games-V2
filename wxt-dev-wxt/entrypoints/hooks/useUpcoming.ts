import {useEffect, useState} from "react";
import {parseGameDate} from "../utils/gameDates";
import type {FreeGame} from "../types/freeGame";
import {useStorageValue} from "./useStorage";

export function upcoming(games: FreeGame[], now: number) {
    const start = (game: FreeGame) => parseGameDate(game.startDate)?.getTime() ?? Infinity;
    return games.filter(game => start(game) > now && (parseGameDate(game.endDate)?.getTime() ?? Infinity) > now)
        .sort((a,b) => start(a) - start(b))
        .map(game => ({...game, future: true}));
}

// Only refresh the list at a boundary. Ticking clocks should not rerender the library.
export function useUpcoming() {
    const games = useStorageValue<FreeGame[]>("futureGames") ?? [];
    const [revision, refresh] = useState(0);
    const future = upcoming(games, Date.now());
    const next = future.reduce((limit, game) => Math.min(limit,
        parseGameDate(game.startDate)?.getTime() ?? Infinity,
        parseGameDate(game.endDate)?.getTime() ?? Infinity), Infinity);
    useEffect(() => {
        if (!Number.isFinite(next)) return;
        const update = () => refresh(n => n + 1);
        const id = setTimeout(update, Math.min(2147483647, Math.max(0, next - Date.now())));
        document.addEventListener("visibilitychange", update);
        return () => {
            clearTimeout(id);
            document.removeEventListener("visibilitychange", update);
        };
    }, [next, revision]);
    return future;
}

export function upcomingFirst(current: readonly FreeGame[], future: readonly FreeGame[]) {
    return future.length > 0 && current.every(game => game.claimed === true);
}
