// The build imports this file to declare only these optional feed hosts.
export const publishers = [
  {
    name: "IGN",
    url: "https://feeds.feedburner.com/ign/games-all",
    domain: "ign.com",
    color: "#ff818a",
  },
  {
    name: "PC Gamer",
    url: "https://www.pcgamer.com/rss/",
    domain: "pcgamer.com",
    color: "#ffad7a",
  },
  {
    name: "GameSpot",
    url: "https://www.gamespot.com/feeds/mashup/",
    domain: "gamespot.com",
    color: "#ffda83",
  },
  {
    name: "Rock Paper Shotgun",
    url: "https://www.rockpapershotgun.com/feed",
    domain: "rockpapershotgun.com",
    color: "#a4dd92",
  },
  {
    name: "Eurogamer",
    url: "https://www.eurogamer.net/feed",
    domain: "eurogamer.net",
    color: "#87beff",
  },
  {
    name: "PCGamesN",
    url: "https://www.pcgamesn.com/mainrss.xml",
    domain: "pcgamesn.com",
    color: "#cd9cff",
  },
  {
    name: "Destructoid",
    url: "https://www.destructoid.com/feed/",
    domain: "destructoid.com",
    color: "#ffa4d4",
  },
  {
    name: "Gematsu",
    url: "https://www.gematsu.com/feed",
    domain: "gematsu.com",
    color: "#5fddd0",
  },
  {
    name: "Nintendo Life",
    url: "https://www.nintendolife.com/feeds/news",
    domain: "nintendolife.com",
    color: "#ff9482",
  },
];
export type Publisher = (typeof publishers)[number];
export const feedOrigin = (source: Publisher) =>
  new URL(source.url).origin + "/*";
