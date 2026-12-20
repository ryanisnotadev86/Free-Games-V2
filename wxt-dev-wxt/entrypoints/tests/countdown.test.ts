import {expect,it} from "vitest";
import {remaining} from "../components/Countdown";
import {upcoming, upcomingFirst} from "../hooks/useUpcoming";
import {Platforms} from "../enums/platforms";

it("rounds up to the next second and stops at release",()=>{
    expect(remaining(90061000)).toBe("1d 01:01:01");
    expect(remaining(1)).toBe("00:00:01");
    expect(remaining(0)).toBeNull();
    expect(remaining(-1)).toBeNull();
    expect(remaining(NaN)).toBeNull();
});
it("sorts by actual start time, skips started games and keeps undated offers last",()=>{
    const games = ["bad","2026-12-21T12:00Z","2026-12-20T11:00-01:00","2026-12-20T12:01Z"].map(startDate=>({title:startDate,startDate,platform:Platforms.Epic,img:"",link:""}));
    expect(upcoming(games, Date.parse("2026-12-20T12:00Z")).map(g=>g.title)).toEqual([games[3].title,games[1].title,"bad"]);
});

it("promotes upcoming games only when no current game remains unclaimed",()=>{
    const game={title:"Game",platform:Platforms.Epic,img:"",link:""};
    const owned={...game,claimed:true};
    expect(upcomingFirst([owned],[game])).toBe(true);
    expect(upcomingFirst([],[game])).toBe(true);
    expect(upcomingFirst([owned,game],[game])).toBe(false);
    expect(upcomingFirst([owned,{...game,claimed:false}],[game])).toBe(false);
    expect(upcomingFirst([owned],[])).toBe(false);
});
