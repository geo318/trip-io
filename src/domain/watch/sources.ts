// Where detectors 3 and 4 read. A list in code rather than a data file: it is
// typed, reviewed like any other change, and a test can hold it to its own
// rules. Each entry was fetched and read before it was written down, on
// 2026-10-03 unless its note says otherwise; `note` says what was seen, so the next person can tell a feed that
// went quiet from a feed that was never any good.

export type SourceLanguage = "en" | "ka" | "ru";

export type NewsSource = {
  /** Stable. It is `source_item.source` and what a world event names as its source. */
  id: string;
  name: string;
  kind: "rss";
  url: string;
  language: SourceLanguage;
  /** Which detectors may read it. */
  detectors: readonly ("events" | "safety")[];
  enabled: boolean;
  note: string;
};

export const NEWS_SOURCES: readonly NewsSource[] = [
  {
    id: "civil-ge",
    name: "Civil Georgia",
    kind: "rss",
    url: "https://civil.ge/feed",
    language: "en",
    detectors: ["events", "safety"],
    enabled: true,
    note: "English. 10 items, full text in content:encoded. Politics-heavy: most items are not events, which the gate absorbs.",
  },
  {
    id: "jam-news",
    name: "JAMnews",
    kind: "rss",
    url: "https://jam-news.net/feed/",
    language: "en",
    detectors: ["events", "safety"],
    enabled: true,
    note: "English, South Caucasus. 10 items, full text.",
  },
  {
    id: "oc-media",
    name: "OC Media",
    kind: "rss",
    url: "https://oc-media.org/feed/",
    language: "en",
    detectors: ["events", "safety"],
    enabled: true,
    note: "English, Caucasus. 16 items, full text. Titles arrive wrapped in CDATA inside CDATA.",
  },
  {
    id: "netgazeti",
    name: "Netgazeti",
    kind: "rss",
    url: "https://netgazeti.ge/feed/",
    language: "ka",
    detectors: ["events", "safety"],
    enabled: true,
    note: "Georgian. 32 items, summary only. The feed's declared language is wrong (en-US).",
  },
  {
    id: "on-ge",
    name: "On.ge",
    kind: "rss",
    url: "https://on.ge/rss",
    language: "ka",
    detectors: ["events", "safety"],
    enabled: true,
    note: "Georgian. 50 items, summary only.",
  },
  {
    id: "batumelebi",
    name: "Batumelebi",
    kind: "rss",
    url: "https://batumelebi.netgazeti.ge/feed/",
    language: "ka",
    // Same publisher as Netgazeti. Safety waits for two outlets to agree, and
    // these two would be one newsroom counted twice.
    detectors: ["events"],
    enabled: true,
    note: "Georgian, Batumi and Adjara. Summary only. Read 2026-12-26.",
  },
  {
    id: "tabula",
    name: "Tabula",
    kind: "rss",
    url: "https://tabula.ge/ge/rss",
    language: "ka",
    detectors: ["events", "safety"],
    enabled: true,
    note: "Georgian. 20 items, summaries cut short. Read 2026-12-26.",
  },
  {
    id: "travelnews",
    name: "TravelNews Georgia",
    kind: "rss",
    url: "https://travelnews.ge/en/feed/",
    language: "en",
    detectors: ["events"],
    enabled: true,
    note: "English, tourism trade news. Full text. Read 2026-12-26.",
  },
  {
    id: "news-georgia",
    name: "NewsGeorgia",
    kind: "rss",
    url: "https://newsgeorgia.ge/feed/",
    language: "ru",
    detectors: ["events", "safety"],
    enabled: false,
    note: "Russian. 100 items, summary only. Off: Russian-language coverage was not asked for; turn on if the others prove thin.",
  },
];

/**
 * Looked at and not usable as a feed, so nobody checks again without a reason.
 * Not code — the point is the reasons.
 *
 *  - Georgia Today (georgiatoday.ge/feed/): HTTP 500 on every path tried.
 *  - Checked 2026-12-26. Publika: titles only. 1TV's English feed: newest item
 *    from 2025. JAMnews in Georgian: works, but is the same outlet as the
 *    English one. Radio Tavisupleba: robots.txt refuses its feeds. Sputnik
 *    Georgia: works, left out as Russian state media.
 *  - Agenda.ge, InterPressNews: no RSS link in the page; HTML only.
 *  - 1TV, BM.ge, Tbilisi City Hall (tbilisi.gov.ge), georgia.travel: no feed at
 *    the usual paths. georgia.travel/events and yolo.ge/en/posters/festivals
 *    are HTML listings; reading them is an HTML adapter, not an RSS one.
 *  - NEA, the state weather agency: checked 2026-12-26. nea.gov.ge carries no
 *    warnings and sends readers to meteo.gov.ge, whose certificate had expired,
 *    so nothing it says can be verified. No feed was found on either. Ask NEA
 *    for one; until then the forecast is Open-Meteo's.
 *  - georoad.ge/ka/restriction: the Roads Department's own dated notices, in
 *    Georgian, server-rendered HTML. The road-automation spike's source, not a
 *    news feed (context/phase-8-design.md).
 */
export const enabledNewsSources = (): readonly NewsSource[] =>
  NEWS_SOURCES.filter((s) => s.enabled);

export const enabledSources = (
  detector: "events" | "safety",
): readonly NewsSource[] =>
  NEWS_SOURCES.filter((s) => s.enabled && s.detectors.includes(detector));
