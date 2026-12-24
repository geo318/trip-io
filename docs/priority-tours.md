# Priority tours

Georgian Travel Guide's tours and walking routes are saved in `priority_tour`, and the places each
goes by in `priority_tour_stop`. The planner reads how many tours stop at a place, and how many guides
list it, to tell the sights a town is known for from the rest (`guideCounts` in `src/dal/places.ts`).
Only the counts are used: no name, text or route of the site's is shown.

## What is taken, and what is not

Taken: names in Georgian and English, page links, region and town, categories, best season,
duration, distance, difficulty, languages, what is included and excluded, equipment, distances from
towns, opening hours, price as written, telephone, website, meeting address, pins, rating and number
of reviews.

Not taken: descriptions, photographs, reviews, reviewers, credited authors, guides for hire and
email addresses. The links inside a description are followed for the places they name.

We have **no permission** from the site. Its terms forbid scraping, copying, linking to or otherwise
using its content without express written permission, and any commercial use. On **2026-12-04** the
owner chose to take these facts about every tour and route in Georgia. See
[listed-places.md](listed-places.md) for the same choice about its places.

## Places

A stop is another page of the same site that [listed places](listed-places.md) already holds, so
the catalogue place comes from `listed_place`: a pairing corrected there is corrected here. This
import adds and changes nothing in the catalogue.

| `role` | The page is |
| --- | --- |
| `self` | the route's own, which the guide pins |
| `within` | one that contains it: a gorge, a national park |
| `mentioned` | one its description links to, which may be only nearby |

Towns and regions are not places, so they are never stops. A tour's meeting point is kept in
`priority_tour.pins` and is not made into a place.

```sql
SELECT t.name_alt, t.name, s.role, p.name AS place
FROM priority_tour t
JOIN priority_tour_stop s ON s.source = t.source AND s.tour_id = t.source_id
JOIN listed_place l ON l.source = s.source AND l.source_id = s.page_id
JOIN place p ON p.id = l.place_id
WHERE t.region = 'თბილისი';
```

## Running it

```
pnpm catalogue:listed --source georgiantravelguide    first, if the places are not in
pnpm catalogue:tours                                  dry run: writes data/listed/tours.json
pnpm catalogue:tours --write                          and saves
```

Nothing runs it on a schedule. A write replaces every row of the site, so a tour it no longer shows
goes. Pages are shared with `catalogue:listed`, in `data/listed/pages`; deleting that folder reads
the site afresh.

The pages are found through the sitemap. The site's search and map-search addresses, which would
give its own popularity order, are closed by its robots.txt and are not asked, so the tables hold no
ranking.

**To stop:** `DELETE FROM priority_tour`. Deleting the guide's rows from `listed_place` also removes
their stops.

## First import (2026-12-04)

| | Tours | Routes |
| --- | --- | --- |
| saved | 112 | 129 |
| pinned | 106 | 119 |
| with an English name | 56 | 107 |
| with a telephone | 110 | 4 |
| with a price | 10 | 1 |
| rated | 23 | 29 |

17 are filed under Tbilisi. 179 of the 241 go by at least one catalogue place, 232 distinct places
in all. Five have neither a pin nor a place.
