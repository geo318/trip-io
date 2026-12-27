# Route guides

The public pages at `/routes`: one popular route through Georgia each, day by day, for somebody who
finds it in a search and has never heard of the app. They need no session, are built as static pages,
and end in "Plan this trip", which opens the planner with the route already said.

## Where things are

| What | Where |
| --- | --- |
| The words of one guide | `src/domain/guides/<slug>.ts` |
| The shape every guide has, and its rules | `src/domain/guides/guide.ts` |
| Which guides are published, in order | `src/domain/guides/index.ts` |
| The pages | `src/app/routes`, drawn from `src/features/route-guide.tsx` |

The sitemap, the index, and the links between guides follow from `index.ts`.

## Writing or changing one

- **Our own words, from sources that are named.** Every passage has `refs` to the guide's `sources`,
  and the page lists them. A test fails when a passage names no source, or a source is not used.
- **Nothing we have no permission to publish.** Not Georgian Travel Guide or the other sites behind
  the listed places (`docs/listed-places.md`), not Tripadvisor, not Google. A test holds the sources
  against that list. Facts from a page may be used and the page credited; its sentences may not.
- **What could strand someone comes first**: closed passes, last departures, permits, opening days.
  Where sources disagree, say so.
- While writing: `node scripts/dev/check-guide.ts src/domain/guides/<slug>.ts`.
- A slug is never changed once published: other sites link to it.

## Keeping them true

Fares, timetables and closures go out of date. `checkedOn` is the day a guide's facts were last read
at their sources, and the page shows it. Change it only after reading them again. Before each season
(April and October) is a good time. What was least certain on 2026-12-27:

- the minibus ban on trips over 150 km, postponed to 2027, which would stop the Kazbegi vans;
- how to get the border permit for Diklo in Tusheti, for which we found no official page;
- the Kukushka train's station in Borjomi and its timetable, days after it reopened;
- Prometheus Cave and Uplistsikhe on Mondays, where official pages contradict each other;
- entry prices for Martvili, Okatse and Sataplia, which rest on one guide from April 2026;
- minibus times almost everywhere: few operators publish any.

## Crawlers

`robots.txt` keeps crawlers out of `/new?…`, and the button is `nofollow`: the planner answers whoever
opens that address, and each answer is a model call.
