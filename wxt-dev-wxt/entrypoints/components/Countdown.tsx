import {useEffect, useState} from "react";
import {parseGameDate} from "../utils/gameDates";

export function remaining(ms: number) {
    if (!Number.isFinite(ms) || ms <= 0) return null;
    const seconds = Math.ceil(ms / 1000);
    const days = Math.floor(seconds / 86400);
    const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
        .map(n => String(n).padStart(2, "0")).join(":");
    return (days ? days + "d " : "") + clock;
}

export function Countdown({start, prefix = ""}: {start?: string; prefix?: string}) {
    const target = parseGameDate(start)?.getTime();
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        if (!target) return;
        const tick = () => setNow(Date.now());
        tick();
        const id = setInterval(tick, 1000);
        document.addEventListener("visibilitychange", tick);
        return () => {
            clearInterval(id);
            document.removeEventListener("visibilitychange", tick);
        };
    }, [target]);
    const label = target && remaining(target - now);
    if (!target || !label) return null;
    const date = new Date(target);
    return <time className="countdown" role="timer" dir="ltr" dateTime={date.toISOString()} title={date.toLocaleString()}>{prefix}{label}</time>;
}
